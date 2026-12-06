/**
 * Computes workspace productivity metrics and chart datasets.
 * Overdue calculation compares stored UTC dueDate against current UTC timestamp,
 * ignoring tasks marked as 'Done'.
 */
function computeWorkspaceAnalytics(tasks, now = new Date()) {
  const nowMs = now.getTime();

  const totalTasks = tasks.length;
  let pendingTasks = 0;
  let processingTasks = 0;
  let completedTasks = 0;
  let overdueTasks = 0;

  const priorityCounts = {
    Low: 0,
    Medium: 0,
    High: 0,
    Urgent: 0,
  };

  const assigneeMap = new Map();
  const completedByDateMap = new Map();

  for (const task of tasks) {
    if (task.status === 'Pending') pendingTasks += 1;
    else if (task.status === 'Processing') processingTasks += 1;
    else if (task.status === 'Done') completedTasks += 1;

    if (task.priority && priorityCounts[task.priority] !== undefined) {
      priorityCounts[task.priority] += 1;
    }

    // Overdue: dueDate < now (UTC) and not 'Done'
    if (task.status !== 'Done' && task.dueDate) {
      const dueMs = new Date(task.dueDate).getTime();
      if (!Number.isNaN(dueMs) && dueMs < nowMs) {
        overdueTasks += 1;
      }
    }

    // Distribution by assignee
    const assigneeKey = task.assigneeId || 'unassigned';
    const assigneeName = task.assignee
      ? task.assignee.name || task.assignee.email
      : 'Unassigned';
    const assigneeEmail = task.assignee ? task.assignee.email : null;

    if (!assigneeMap.has(assigneeKey)) {
      assigneeMap.set(assigneeKey, {
        assigneeId: task.assigneeId || null,
        name: assigneeName,
        email: assigneeEmail,
        count: 0,
        completedCount: 0,
      });
    }
    const entry = assigneeMap.get(assigneeKey);
    entry.count += 1;
    if (task.status === 'Done') {
      entry.completedCount += 1;
    }

    // Completed over time (UTC YYYY-MM-DD)
    if (task.status === 'Done') {
      const completionTimestamp = task.completedAt || task.updatedAt || task.createdAt;
      if (completionTimestamp) {
        const dateKey = new Date(completionTimestamp).toISOString().slice(0, 10);
        completedByDateMap.set(dateKey, (completedByDateMap.get(dateKey) || 0) + 1);
      }
    }
  }

  const completionPercentage =
    totalTasks === 0
      ? 0
      : Number(((completedTasks / totalTasks) * 100).toFixed(1));

  // Build continuous 14-day UTC series ending today (plus any older completion dates if present)
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const dateSet = new Set(completedByDateMap.keys());
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(todayUtc.getTime() - i * 86400000);
    dateSet.add(d.toISOString().slice(0, 10));
  }

  const sortedDates = Array.from(dateSet).sort();
  let cumulative = 0;
  const completedOverTime = sortedDates.map((date) => {
    const count = completedByDateMap.get(date) || 0;
    cumulative += count;
    return { date, count, cumulative };
  });

  const distributionByAssignee = Array.from(assigneeMap.values()).sort(
    (a, b) => b.count - a.count
  );

  const distributionByStatus = [
    { status: 'Pending', count: pendingTasks },
    { status: 'Processing', count: processingTasks },
    { status: 'Done', count: completedTasks },
  ];

  const distributionByPriority = Object.entries(priorityCounts).map(
    ([priority, count]) => ({ priority, count })
  );

  return {
    totalTasks,
    pendingTasks,
    processingTasks,
    completedTasks,
    overdueTasks,
    completionPercentage,
    completedOverTime,
    distributionByAssignee,
    distributionByStatus,
    distributionByPriority,
  };
}

module.exports = { computeWorkspaceAnalytics };
