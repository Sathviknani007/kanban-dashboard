/**
 * Pure helper to compute updated order indices when moving a task within or across columns.
 * Guarantees contiguous 0..N-1 ordering without duplicate indices.
 */
function computeColumnRebalance({
  sourceTasks,
  destTasks,
  movedTaskId,
  fromStatus,
  toStatus,
  targetOrder,
}) {
  const updates = [];

  if (fromStatus === toStatus) {
    const filtered = sourceTasks
      .filter((t) => t.id !== movedTaskId)
      .sort((a, b) => a.order - b.order);

    const moved = sourceTasks.find((t) => t.id === movedTaskId);
    if (!moved) return { updates, finalOrder: 0 };

    const clampedOrder =
      typeof targetOrder === 'number' && Number.isFinite(targetOrder)
        ? Math.max(0, Math.min(Math.trunc(targetOrder), filtered.length))
        : filtered.length;

    filtered.splice(clampedOrder, 0, moved);

    filtered.forEach((task, idx) => {
      if (task.order !== idx || task.id === movedTaskId) {
        updates.push({ id: task.id, status: toStatus, order: idx });
      }
    });

    return { updates, finalOrder: clampedOrder };
  }

  // Moving across columns
  const remainingSource = sourceTasks
    .filter((t) => t.id !== movedTaskId)
    .sort((a, b) => a.order - b.order);

  remainingSource.forEach((task, idx) => {
    if (task.order !== idx) {
      updates.push({ id: task.id, status: fromStatus, order: idx });
    }
  });

  const cleanDest = destTasks
    .filter((t) => t.id !== movedTaskId)
    .sort((a, b) => a.order - b.order);

  const moved = sourceTasks.find((t) => t.id === movedTaskId) || { id: movedTaskId };

  const clampedOrder =
    typeof targetOrder === 'number' && Number.isFinite(targetOrder)
      ? Math.max(0, Math.min(Math.trunc(targetOrder), cleanDest.length))
      : cleanDest.length;

  cleanDest.splice(clampedOrder, 0, moved);

  cleanDest.forEach((task, idx) => {
    if (task.id === movedTaskId || task.order !== idx || task.status !== toStatus) {
      updates.push({ id: task.id, status: toStatus, order: idx });
    }
  });

  return { updates, finalOrder: clampedOrder };
}

async function runSerializableTransaction(prisma, fn, maxRetries = 4) {
  let attempt = 0;
  while (true) {
    try {
      return await prisma.$transaction(fn, {
        isolationLevel: 'Serializable',
      });
    } catch (err) {
      // Prisma P2034: Transaction failed due to a write conflict or a deadlock
      if (err && err.code === 'P2034' && attempt < maxRetries) {
        attempt += 1;
        await new Promise((resolve) => setTimeout(resolve, 15 * attempt));
        continue;
      }
      throw err;
    }
  }
}

const TASK_INCLUDE = {
  assignee: {
    select: { id: true, name: true, email: true, role: true },
  },
  creator: {
    select: { id: true, name: true, email: true },
  },
  subtasks: {
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  },
  comments: {
    orderBy: { createdAt: 'asc' },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  },
};

/**
 * Atomically updates a task (including concurrent-safe status & positional order rebalancing).
 */
async function updateTaskWithOrder(prisma, existingTask, payload) {
  const nextStatus = payload.status || existingTask.status;
  const isPositionChanging =
    payload.status !== undefined || payload.order !== undefined;

  return runSerializableTransaction(prisma, async (tx) => {
    // Re-read current task state inside the serializable transaction
    const current = await tx.task.findUnique({
      where: { id: existingTask.id },
    });

    if (!current) {
      return null;
    }

    let finalOrder = current.order;
    const reorderedIds = [];

    if (isPositionChanging) {
      const sourceTasks = await tx.task.findMany({
        where: { workspaceId: current.workspaceId, status: current.status },
        orderBy: [{ order: 'asc' }, { updatedAt: 'asc' }],
        select: { id: true, status: true, order: true },
      });

      const destTasks =
        nextStatus === current.status
          ? sourceTasks
          : await tx.task.findMany({
              where: { workspaceId: current.workspaceId, status: nextStatus },
              orderBy: [{ order: 'asc' }, { updatedAt: 'asc' }],
              select: { id: true, status: true, order: true },
            });

      const requestedOrder =
        payload.order !== undefined
          ? payload.order
          : nextStatus === current.status
          ? current.order
          : destTasks.length;

      const { updates, finalOrder: computedOrder } = computeColumnRebalance({
        sourceTasks,
        destTasks,
        movedTaskId: current.id,
        fromStatus: current.status,
        toStatus: nextStatus,
        targetOrder: requestedOrder,
      });

      finalOrder = computedOrder;

      for (const u of updates) {
        if (u.id === current.id) continue;
        await tx.task.update({
          where: { id: u.id },
          data: { status: u.status, order: u.order },
        });
        reorderedIds.push(u.id);
      }
    }

    let completedAt = current.completedAt;
    if (nextStatus === 'Done' && current.status !== 'Done') {
      completedAt = new Date();
    } else if (nextStatus !== 'Done' && current.status === 'Done') {
      completedAt = null;
    }

    const updateData = {
      status: nextStatus,
      order: finalOrder,
      completedAt,
    };

    if (payload.title !== undefined) updateData.title = payload.title;
    if (payload.description !== undefined) updateData.description = payload.description;
    if (payload.priority !== undefined) updateData.priority = payload.priority;
    if (payload.dueDate !== undefined) updateData.dueDate = payload.dueDate;
    if (payload.assigneeId !== undefined) updateData.assigneeId = payload.assigneeId;

    const updatedTask = await tx.task.update({
      where: { id: current.id },
      data: updateData,
      include: TASK_INCLUDE,
    });

    const affectedTasks = reorderedIds.length
      ? await tx.task.findMany({
          where: { id: { in: reorderedIds } },
          select: { id: true, status: true, order: true, workspaceId: true },
        })
      : [];

    return { updatedTask, affectedTasks };
  });
}

module.exports = {
  TASK_INCLUDE,
  computeColumnRebalance,
  runSerializableTransaction,
  updateTaskWithOrder,
};
