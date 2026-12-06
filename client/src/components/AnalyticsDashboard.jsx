
import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { fetchAnalytics } from '../store/workspaceSlice';
import { RefreshMark } from './Icons';
import { AnalyticsSkeleton } from './Skeletons';

const NEBULA_CHART_PALETTE = [
  '#2dd4bf',
  '#e879f9',
  '#7fe6dd',
  '#f0a6ff',
  '#38bdf8',
  '#a78bfa',
];

const chartAxisStyle = {
  fontSize: 11,
  fill: 'var(--text-secondary)',
};

const chartAxisLine = {
  stroke: 'var(--border-color)',
};

const chartTooltipStyle = {
  backgroundColor: 'var(--surface-primary)',
  border: '1px solid var(--border-color)',
  borderRadius: '12px',
  color: 'var(--text-primary)',
  fontSize: '12px',
  boxShadow: '0 12px 32px rgba(0, 0, 0, 0.12)',
  backdropFilter: 'blur(12px)',
};

const chartLegendStyle = {
  fontSize: '12px',
  color: 'var(--text-secondary)',
};

export default function AnalyticsDashboard({ workspaceId, taskCount }) {
  const dispatch = useDispatch();

  const { analytics, analyticsLoading } = useSelector(
    (state) => state.workspaces
  );

  useEffect(() => {
    if (workspaceId) {
      dispatch(fetchAnalytics(workspaceId));
    }
  }, [dispatch, workspaceId, taskCount]);

  if (!analytics && analyticsLoading) {
    return <AnalyticsSkeleton />;
  }

  if (!analytics) {
    return (
      <div className="nebula-glass-panel rounded-2xl p-12 text-center text-sm text-[var(--text-secondary)]">
        Select a workspace to view productivity analytics.
      </div>
    );
  }

  const pieData = (analytics.distributionByAssignee || []).filter(
    (item) => item.count > 0
  );

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold nebula-gradient-heading tracking-tight">
            Productivity & Analytics
          </h2>

          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            Completion velocity, workload distribution by assignee, and UTC overdue exposure
          </p>
        </div>

        <button
          type="button"
          onClick={() => dispatch(fetchAnalytics(workspaceId))}
          disabled={analyticsLoading}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] nebula-chip-control hover:border-teal-400/50 hover:bg-[var(--surface-secondary)] rounded-xl transition-all duration-200 disabled:opacity-60"
        >
          <RefreshMark
            className={`w-3.5 h-3.5 text-teal-500 ${
              analyticsLoading ? 'animate-spin' : ''
            }`}
          />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">

        <div className="nebula-glass-panel rounded-2xl p-5 transition-all duration-200 hover:-translate-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Total Tasks
          </span>

          <p className="text-3xl font-display font-bold tabular-nums text-[var(--text-primary)] mt-2">
            {analytics.totalTasks}
          </p>
        </div>

        <div className="nebula-glass-panel rounded-2xl p-5 transition-all duration-200 hover:-translate-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Completed
          </span>

          <p className="text-3xl font-display font-bold tabular-nums text-teal-500 mt-2">
            {analytics.completedTasks}
          </p>
        </div>

        <div className="nebula-glass-panel rounded-2xl p-5 transition-all duration-200 hover:-translate-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Pending
          </span>

          <p className="text-3xl font-display font-bold tabular-nums text-fuchsia-500 mt-2">
            {analytics.pendingTasks}
          </p>
        </div>

        <div className="nebula-glass-panel rounded-2xl p-5 transition-all duration-200 hover:-translate-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Overdue
          </span>

          <p className="text-3xl font-display font-bold tabular-nums text-rose-500 mt-2">
            {analytics.overdueTasks}
          </p>

          <p className="text-[11px] text-[var(--text-muted)] mt-1">
            Excludes Done
          </p>
        </div>

        <div className="nebula-glass-panel rounded-2xl p-5 col-span-2 sm:col-span-1 transition-all duration-200 hover:-translate-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Completion Rate
          </span>

          <p className="text-3xl font-display font-bold tabular-nums text-teal-500 mt-2">
            {analytics.completionPercentage}%
          </p>

          <div className="w-full h-2 bg-[var(--surface-secondary)] border border-[var(--border-color)] rounded-full overflow-hidden mt-3">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${analytics.completionPercentage}%`,
                background: 'linear-gradient(135deg, #2dd4bf, #e879f9)',
              }}
            />
          </div>
        </div>

      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Completion over time */}
        <div className="nebula-glass-panel rounded-2xl p-5 sm:p-6 min-w-0">
          <h3 className="text-base font-display font-bold text-[var(--text-primary)] mb-1">
            Tasks Completed Over Time
          </h3>

          <p className="text-xs text-[var(--text-secondary)] mb-5">
            Daily completions and cumulative progress (UTC)
          </p>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.completedOverTime || []}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-color)"
                />

                <XAxis
                  dataKey="date"
                  tick={chartAxisStyle}
                  axisLine={chartAxisLine}
                  tickLine={false}
                  tickFormatter={(value) => value.slice(5)}
                />

                <YAxis
                  allowDecimals={false}
                  tick={chartAxisStyle}
                  axisLine={chartAxisLine}
                  tickLine={false}
                />

                <Tooltip
                  contentStyle={chartTooltipStyle}
                  labelStyle={{ color: 'var(--text-primary)' }}
                  itemStyle={{ color: 'var(--text-secondary)' }}
                />

                <Legend wrapperStyle={chartLegendStyle} />

                <Line
                  type="monotone"
                  dataKey="count"
                  name="Completed (Daily)"
                  stroke="#2dd4bf"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#2dd4bf', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#7fe6dd' }}
                />

                <Line
                  type="monotone"
                  dataKey="cumulative"
                  name="Cumulative Completed"
                  stroke="#e879f9"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Assignee distribution */}
        <div className="nebula-glass-panel rounded-2xl p-5 sm:p-6 min-w-0">
          <h3 className="text-base font-display font-bold text-[var(--text-primary)] mb-1">
            Task Distribution by Assignee
          </h3>

          <p className="text-xs text-[var(--text-secondary)] mb-5">
            Assigned workload across workspace members
          </p>

          <div className="h-72 w-full">
            {pieData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
                No tasks available to chart yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={92}
                    paddingAngle={3}
                    stroke="var(--page-bg)"
                    strokeWidth={2}
                    label={({ name, percent }) =>
                      `${name} (${Math.round(percent * 100)}%)`
                    }
                    labelLine={{ stroke: 'var(--text-muted)' }}
                  >
                    {pieData.map((entry, idx) => (
                      <Cell
                        key={entry.assigneeId || entry.name}
                        fill={
                          NEBULA_CHART_PALETTE[
                            idx % NEBULA_CHART_PALETTE.length
                          ]
                        }
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    labelStyle={{ color: 'var(--text-primary)' }}
                    itemStyle={{ color: 'var(--text-secondary)' }}
                  />

                  <Legend wrapperStyle={chartLegendStyle} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>

      {/* Priority breakdown */}
      <div className="nebula-glass-panel rounded-2xl overflow-hidden">

        <div className="px-5 py-4 bg-[var(--surface-secondary)] border-b border-[var(--border-color)]">
          <h3 className="text-xs font-display font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Workload Breakdown by Priority
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-color)]">
          {(analytics.distributionByPriority || []).map((item) => (
            <div
              key={item.priority}
              className="p-4 flex items-center justify-between gap-2"
            >
              <span className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                {item.priority}
              </span>

              <span className="text-xl font-display font-bold tabular-nums text-[var(--text-primary)]">
                {item.count}
              </span>
            </div>
          ))}
        </div>

      </div>

    </div>
  );
}
