const express = require('express');
const { z } = require('zod');
const { authenticate, getPrisma } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../utils/errors');
const {
  normalizeStatus,
  normalizePriority,
  sanitizeRichText,
} = require('../utils/normalize');
const {
  TASK_INCLUDE,
  updateTaskWithOrder,
  runSerializableTransaction,
} = require('../services/taskOrderService');
const { emitWorkspaceEvent } = require('../socket');

const router = express.Router();

router.use(authenticate);

const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  priority: z.string().optional(),
  dueDate: z.string().nullable().optional(),
  order: z.number().int().min(0).optional(),
  assigneeId: z.string().uuid().nullable().optional(),
});

const createTaskBodySchema = z.object({
  workspaceId: z.string().uuid('Valid workspaceId is required'),
  title: z.string().trim().min(1, 'Task title is required').max(200),
  description: z.string().optional().default(''),
  status: z.string().optional(),
  priority: z.string().optional(),
  dueDate: z.string().nullable().optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  order: z.number().int().min(0).optional(),
});

const subtaskSchema = z.object({
  title: z.string().trim().min(1, 'Subtask title is required').max(250),
  isCompleted: z.boolean().optional(),
  order: z.number().int().min(0).optional(),
});

const commentSchema = z.object({
  content: z.string().trim().min(1, 'Comment content is required').max(2000),
});

async function loadTaskAndVerifyMember(req, taskId) {
  const prisma = getPrisma(req);
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: TASK_INCLUDE,
  });

  if (!task) {
    throw new AppError(404, 'Task not found');
  }

  const membership = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId: task.workspaceId,
        userId: req.user.id,
      },
    },
  });

  if (!membership) {
    throw new AppError(403, 'Forbidden: you do not belong to this workspace');
  }

  return { prisma, task, membership };
}

// Create task via /api/tasks
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = createTaskBodySchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.errors[0]?.message || 'Invalid task payload');
    }

    const { workspaceId, title, description, status, priority, dueDate, assigneeId, order } =
      parsed.data;

    const prisma = getPrisma(req);
    const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!workspace) {
      throw new AppError(404, 'Workspace not found');
    }

    const membership = await prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: req.user.id } },
    });
    if (!membership) {
      throw new AppError(403, 'Forbidden: you do not belong to this workspace');
    }

    const normalizedStatus = status ? normalizeStatus(status) : 'Pending';
    if (status && !normalizedStatus) {
      throw new AppError(400, 'Invalid status');
    }

    const normalizedPriority = priority ? normalizePriority(priority) : 'Medium';
    if (priority && !normalizedPriority) {
      throw new AppError(400, 'Invalid priority');
    }

    let parsedDueDate = null;
    if (dueDate) {
      const d = new Date(dueDate);
      if (Number.isNaN(d.getTime())) throw new AppError(400, 'Invalid dueDate');
      parsedDueDate = d;
    }

    const createdTask = await runSerializableTransaction(prisma, async (tx) => {
      const existingInColumn = await tx.task.findMany({
        where: { workspaceId, status: normalizedStatus },
        orderBy: { order: 'asc' },
        select: { id: true, order: true },
      });

      const nextOrder =
        typeof order === 'number'
          ? Math.max(0, Math.min(order, existingInColumn.length))
          : existingInColumn.length;

      if (nextOrder < existingInColumn.length) {
        for (let i = existingInColumn.length - 1; i >= nextOrder; i -= 1) {
          await tx.task.update({
            where: { id: existingInColumn[i].id },
            data: { order: i + 1 },
          });
        }
      }

      return tx.task.create({
        data: {
          title,
          description: sanitizeRichText(description || ''),
          status: normalizedStatus,
          priority: normalizedPriority,
          dueDate: parsedDueDate,
          order: nextOrder,
          workspaceId,
          assigneeId: assigneeId || null,
          creatorId: req.user.id,
          completedAt: normalizedStatus === 'Done' ? new Date() : null,
        },
        include: TASK_INCLUDE,
      });
    });

    emitWorkspaceEvent(req, workspaceId, 'task_created', createdTask);
    res.status(201).json(createdTask);
  })
);

// Get single task
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { task } = await loadTaskAndVerifyMember(req, req.params.id);
    res.status(200).json(task);
  })
);

// Update task (details, status, order)
const handleUpdateTask = asyncHandler(async (req, res) => {
  const parsed = updateTaskSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(400, parsed.error.errors[0]?.message || 'Invalid update payload');
  }

  const { prisma, task } = await loadTaskAndVerifyMember(req, req.params.id);
  const data = parsed.data;
  const payload = {};

  if (data.title !== undefined) payload.title = data.title;
  if (data.description !== undefined) payload.description = sanitizeRichText(data.description);

  if (data.status !== undefined) {
    const normStatus = normalizeStatus(data.status);
    if (!normStatus) {
      throw new AppError(400, 'Invalid status (expected Pending, Processing, or Done)');
    }
    payload.status = normStatus;
  }

  if (data.priority !== undefined) {
    const normPriority = normalizePriority(data.priority);
    if (!normPriority) {
      throw new AppError(400, 'Invalid priority (expected Low, Medium, High, or Urgent)');
    }
    payload.priority = normPriority;
  }

  if (data.dueDate !== undefined) {
    if (data.dueDate === null || data.dueDate === '') {
      payload.dueDate = null;
    } else {
      const d = new Date(data.dueDate);
      if (Number.isNaN(d.getTime())) {
        throw new AppError(400, 'Invalid dueDate format');
      }
      payload.dueDate = d;
    }
  }

  if (data.order !== undefined) {
    payload.order = data.order;
  }

  if (data.assigneeId !== undefined) {
    if (data.assigneeId) {
      const assigneeMember = await prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId: task.workspaceId,
            userId: data.assigneeId,
          },
        },
      });
      if (!assigneeMember) {
        throw new AppError(400, 'Assignee must be a member of the workspace');
      }
    }
    payload.assigneeId = data.assigneeId;
  }

  const result = await updateTaskWithOrder(prisma, task, payload);
  if (!result) {
    throw new AppError(404, 'Task not found');
  }

  const { updatedTask, affectedTasks } = result;
  emitWorkspaceEvent(req, task.workspaceId, 'task_updated', updatedTask);
  if (affectedTasks.length > 0) {
    emitWorkspaceEvent(req, task.workspaceId, 'tasks_reordered', {
      workspaceId: task.workspaceId,
      updates: affectedTasks,
    });
  }

  res.status(200).json(updatedTask);
});

router.put('/:id', handleUpdateTask);
router.patch('/:id', handleUpdateTask);

// Delete task
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { prisma, task } = await loadTaskAndVerifyMember(req, req.params.id);

    await runSerializableTransaction(prisma, async (tx) => {
      await tx.task.delete({ where: { id: task.id } });

      // Compact remaining order indices in that column
      const remaining = await tx.task.findMany({
        where: { workspaceId: task.workspaceId, status: task.status },
        orderBy: { order: 'asc' },
        select: { id: true, order: true },
      });

      for (let idx = 0; idx < remaining.length; idx += 1) {
        if (remaining[idx].order !== idx) {
          await tx.task.update({
            where: { id: remaining[idx].id },
            data: { order: idx },
          });
        }
      }
    });

    emitWorkspaceEvent(req, task.workspaceId, 'task_deleted', {
      id: task.id,
      workspaceId: task.workspaceId,
      status: task.status,
    });

    res.status(200).json({ deleted: true, id: task.id });
  })
);

// Create subtask
router.post(
  '/:id/subtasks',
  asyncHandler(async (req, res) => {
    const parsed = subtaskSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.errors[0]?.message || 'Invalid subtask payload');
    }

    const { prisma, task } = await loadTaskAndVerifyMember(req, req.params.id);
    const { title, isCompleted = false, order } = parsed.data;

    const existingCount = await prisma.subtask.count({ where: { taskId: task.id } });
    const subtask = await prisma.subtask.create({
      data: {
        title,
        isCompleted,
        order: typeof order === 'number' ? order : existingCount,
        taskId: task.id,
      },
    });

    const refreshedTask = await prisma.task.findUnique({
      where: { id: task.id },
      include: TASK_INCLUDE,
    });

    emitWorkspaceEvent(req, task.workspaceId, 'task_updated', refreshedTask);
    res.status(201).json(subtask);
  })
);

// Update subtask
const handleUpdateSubtask = asyncHandler(async (req, res) => {
  const parsed = subtaskSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(400, parsed.error.errors[0]?.message || 'Invalid subtask update');
  }

  const { prisma, task } = await loadTaskAndVerifyMember(req, req.params.id);
  const existingSubtask = await prisma.subtask.findFirst({
    where: { id: req.params.subtaskId, taskId: task.id },
  });

  if (!existingSubtask) {
    throw new AppError(404, 'Subtask not found');
  }

  const subtask = await prisma.subtask.update({
    where: { id: existingSubtask.id },
    data: parsed.data,
  });

  const refreshedTask = await prisma.task.findUnique({
    where: { id: task.id },
    include: TASK_INCLUDE,
  });

  emitWorkspaceEvent(req, task.workspaceId, 'task_updated', refreshedTask);
  res.status(200).json(subtask);
});

router.put('/:id/subtasks/:subtaskId', handleUpdateSubtask);
router.patch('/:id/subtasks/:subtaskId', handleUpdateSubtask);

// Delete subtask
router.delete(
  '/:id/subtasks/:subtaskId',
  asyncHandler(async (req, res) => {
    const { prisma, task } = await loadTaskAndVerifyMember(req, req.params.id);
    const existingSubtask = await prisma.subtask.findFirst({
      where: { id: req.params.subtaskId, taskId: task.id },
    });

    if (!existingSubtask) {
      throw new AppError(404, 'Subtask not found');
    }

    await prisma.subtask.delete({ where: { id: existingSubtask.id } });

    const refreshedTask = await prisma.task.findUnique({
      where: { id: task.id },
      include: TASK_INCLUDE,
    });

    emitWorkspaceEvent(req, task.workspaceId, 'task_updated', refreshedTask);
    res.status(200).json({ deleted: true, id: existingSubtask.id });
  })
);

// Create comment
router.post(
  '/:id/comments',
  asyncHandler(async (req, res) => {
    const parsed = commentSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.errors[0]?.message || 'Invalid comment payload');
    }

    const { prisma, task } = await loadTaskAndVerifyMember(req, req.params.id);
    const comment = await prisma.comment.create({
      data: {
        content: parsed.data.content,
        userId: req.user.id,
        taskId: task.id,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    const refreshedTask = await prisma.task.findUnique({
      where: { id: task.id },
      include: TASK_INCLUDE,
    });

    emitWorkspaceEvent(req, task.workspaceId, 'task_updated', refreshedTask);
    res.status(201).json(comment);
  })
);

// Delete comment (author or workspace Admin)
router.delete(
  '/:id/comments/:commentId',
  asyncHandler(async (req, res) => {
    const { prisma, task, membership } = await loadTaskAndVerifyMember(req, req.params.id);
    const comment = await prisma.comment.findFirst({
      where: { id: req.params.commentId, taskId: task.id },
    });

    if (!comment) {
      throw new AppError(404, 'Comment not found');
    }

    if (comment.userId !== req.user.id && membership.role !== 'Admin') {
      throw new AppError(403, 'Forbidden: cannot delete another user comment');
    }

    await prisma.comment.delete({ where: { id: comment.id } });

    const refreshedTask = await prisma.task.findUnique({
      where: { id: task.id },
      include: TASK_INCLUDE,
    });

    emitWorkspaceEvent(req, task.workspaceId, 'task_updated', refreshedTask);
    res.status(200).json({ deleted: true, id: comment.id });
  })
);

module.exports = router;
