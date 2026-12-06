export const KANBAN_COLUMNS = [
  {
    id: 'Pending',
    title: 'Pending',
    subtitle: 'Queued & Ready',
    markerColor: 'bg-[#f0a6ff] shadow-[0_0_10px_rgba(240,166,255,0.65)]',
    headerBg: 'bg-white/[0.03] border-white/[0.08]',
    badgeClass: 'bg-[#f0a6ff]/15 text-[#f0a6ff] border border-[#f0a6ff]/30',
    dragOverClass: 'bg-[#f0a6ff]/[0.06] ring-1 ring-inset ring-[#f0a6ff]/30',
  },
  {
    id: 'Processing',
    title: 'Processing',
    subtitle: 'In Progress',
    markerColor: 'bg-[#2dd4bf] shadow-[0_0_10px_rgba(45,212,191,0.75)]',
    headerBg: 'bg-white/[0.03] border-white/[0.08]',
    badgeClass: 'bg-[#2dd4bf]/15 text-[#7fe6dd] border border-[#2dd4bf]/30',
    dragOverClass: 'bg-[#2dd4bf]/[0.07] ring-1 ring-inset ring-[#2dd4bf]/35',
  },
  {
    id: 'Done',
    title: 'Done',
    subtitle: 'Completed',
    markerColor: 'bg-[#e879f9] shadow-[0_0_10px_rgba(232,121,249,0.7)]',
    headerBg: 'bg-white/[0.03] border-white/[0.08]',
    badgeClass: 'bg-[#e879f9]/15 text-[#f0a6ff] border border-[#e879f9]/30',
    dragOverClass: 'bg-[#e879f9]/[0.06] ring-1 ring-inset ring-[#e879f9]/30',
  },
];

export const PRIORITY_STYLES = {
  Low: 'bg-slate-400/10 text-slate-300 border-white/10',
  Medium: 'bg-[#2dd4bf]/10 text-[#7fe6dd] border-[#2dd4bf]/25',
  High: 'bg-[#e879f9]/12 text-[#f0a6ff] border-[#e879f9]/30',
  Urgent: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
};

export function isTaskOverdue(task, now = new Date()) {
  if (!task || task.status === 'Done' || !task.dueDate) return false;
  const dueMs = new Date(task.dueDate).getTime();
  if (Number.isNaN(dueMs)) return false;
  return dueMs < now.getTime();
}

export function formatDueDate(isoString) {
  if (!isoString) return null;
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function toDateInputValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function stripHtml(html) {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function getInitials(nameOrEmail) {
  if (!nameOrEmail) return '?';
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return nameOrEmail.slice(0, 2).toUpperCase();
}

export function computeTaskSummary(tasks, now = new Date()) {
  const totalTasks = tasks.length;
  let pendingTasks = 0;
  let processingTasks = 0;
  let completedTasks = 0;
  let overdueTasks = 0;

  for (const t of tasks) {
    if (t.status === 'Pending') pendingTasks += 1;
    else if (t.status === 'Processing') processingTasks += 1;
    else if (t.status === 'Done') completedTasks += 1;

    if (isTaskOverdue(t, now)) overdueTasks += 1;
  }

  const completionPercentage =
    totalTasks === 0
      ? 0
      : Number(((completedTasks / totalTasks) * 100).toFixed(1));

  return {
    totalTasks,
    pendingTasks,
    processingTasks,
    completedTasks,
    overdueTasks,
    completionPercentage,
  };
}
