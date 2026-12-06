
import React from 'react';
import { computeTaskSummary } from '../utils/taskHelpers';

export default function SummaryStrip({ tasks = [] }) {
  const {
    totalTasks,
    pendingTasks,
    processingTasks,
    completedTasks,
    overdueTasks,
    completionPercentage,
  } = computeTaskSummary(tasks);

  const metrics = [
    {
      label: 'Total Tasks',
      value: totalTasks,
      color: '#64748b',
    },
    {
      label: 'Pending',
      value: pendingTasks,
      color: '#c084fc',
    },
    {
      label: 'Processing',
      value: processingTasks,
      color: '#0d9488',
    },
    {
      label: 'Completed',
      value: completedTasks,
      color: '#14b8a6',
    },
    {
      label: 'Overdue',
      value: overdueTasks,
      color: overdueTasks > 0 ? '#f43f5e' : '#64748b',
    },
  ];

  const cardClass =
    'nebula-glass-panel rounded-2xl px-4 py-3.5 flex flex-col justify-between min-h-[100px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-12px_rgba(45,212,191,0.22)]';

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mb-6">
      {metrics.map((item) => (
        <div key={item.label} className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[11px] font-medium uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              {item.label}
            </span>

            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
            />
          </div>

          <span
            className="text-2xl sm:text-3xl font-display font-bold tabular-nums mt-2"
            style={{ color: 'var(--text-primary)' }}
          >
            {item.value}
          </span>
        </div>
      ))}

      {/* Completion Card */}
      <div className={cardClass}>
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[11px] font-medium uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            Completion
          </span>

          <span className="text-sm font-display font-bold tabular-nums text-teal-500">
            {completionPercentage}%
          </span>
        </div>

        <div
          className="w-full h-2 rounded-full overflow-hidden mt-3"
          style={{
            backgroundColor: 'var(--surface-secondary)',
            border: '1px solid var(--border-color)',
          }}
        >
          <div
            className="h-full rounded-full transition-all duration-500 ease-out"
            style={{
              width: `${completionPercentage}%`,
              background: 'linear-gradient(135deg, #2dd4bf, #e879f9)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
