
import React, { useMemo } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import {
  KANBAN_COLUMNS,
  PRIORITY_STYLES,
  isTaskOverdue,
  formatDueDate,
  stripHtml,
  getInitials,
} from '../utils/taskHelpers';
import {
  PlusMark,
  SearchMark,
  CalendarMark,
  CommentMark,
  TrashMark,
  SubtaskBoxMark,
} from './Icons';

export default function KanbanBoard({
  tasks,
  members,
  filters,
  onChangeFilters,
  onMoveTask,
  onSelectTask,
  onOpenNewTask,
  onDeleteTask,
}) {
  const isFiltered =
    Boolean(filters.search.trim()) ||
    filters.priority !== 'All' ||
    filters.assigneeId !== 'All';

  const columnsMap = useMemo(() => {
    const map = {
      Pending: [],
      Processing: [],
      Done: [],
    };

    const query = filters.search.trim().toLowerCase();

    for (const task of tasks) {
      if (query) {
        const hay = `${task.title} ${stripHtml(task.description)}`.toLowerCase();
        if (!hay.includes(query)) continue;
      }

      if (filters.priority !== 'All' && task.priority !== filters.priority) {
        continue;
      }

      if (filters.assigneeId === 'Unassigned' && task.assigneeId) {
        continue;
      } else if (
        filters.assigneeId !== 'All' &&
        filters.assigneeId !== 'Unassigned' &&
        task.assigneeId !== filters.assigneeId
      ) {
        continue;
      }

      if (map[task.status]) {
        map[task.status].push(task);
      }
    }

    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => a.order - b.order);
    }

    return map;
  }, [tasks, filters]);

  const handleDragEnd = (result) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    onMoveTask({
      taskId: draggableId,
      sourceStatus: source.droppableId,
      destinationStatus: destination.droppableId,
      sourceIndex: source.index,
      destinationIndex: destination.index,
    });
  };

  const inputClass =
    'text-sm text-[var(--text-primary)] bg-[var(--surface-secondary)] border border-[var(--border-color)] hover:border-teal-400/50 rounded-xl px-3 py-2 focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20 transition-all duration-200';

  return (
    <div>

      {/* Filter Toolbar */}
      <div className="nebula-glass-panel rounded-2xl p-3.5 mb-6 flex flex-wrap items-center gap-3">

        <div className="relative flex-1 min-w-[200px]">
          <SearchMark className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />

          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChangeFilters({ search: e.target.value })}
            placeholder="Search tasks by title or description..."
            className="w-full pl-9 pr-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] bg-[var(--surface-secondary)] border border-[var(--border-color)] rounded-xl focus:outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20 transition-all duration-200"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Filter
          </span>

          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) => onChangeFilters({ priority: e.target.value })}
            className={inputClass}
          >
            <option value="All">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            aria-label="Filter by assignee"
            value={filters.assigneeId}
            onChange={(e) => onChangeFilters({ assigneeId: e.target.value })}
            className={inputClass}
          >
            <option value="All">All Assignees</option>
            <option value="Unassigned">Unassigned</option>

            {(members || []).map((member) => (
              <option key={member.user.id} value={member.user.id}>
                {member.user.name || member.user.email}
              </option>
            ))}
          </select>

          {isFiltered && (
            <button
              type="button"
              onClick={() =>
                onChangeFilters({
                  search: '',
                  priority: 'All',
                  assigneeId: 'All',
                })
              }
              className="text-xs font-semibold text-teal-600 dark:text-teal-300 hover:text-teal-500 bg-teal-500/10 border border-teal-500/25 rounded-xl px-3 py-2 transition-all duration-200"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex overflow-x-auto md:grid md:grid-cols-3 gap-5 pb-3 items-start snap-x snap-mandatory md:snap-none">

          {KANBAN_COLUMNS.map((col) => {
            const colTasks = columnsMap[col.id] || [];

            return (
              <div
                key={col.id}
                data-testid={`column-${col.id}`}
                className="min-w-[85vw] sm:min-w-[340px] md:min-w-0 snap-start nebula-glass-panel rounded-2xl flex flex-col max-h-[calc(100vh-290px)] min-h-[440px] overflow-hidden"
              >

                {/* Column Header */}
                <div
                  className={`px-4 py-3.5 border-b border-[var(--border-color)] flex items-center justify-between ${col.headerBg || ''}`}
                >
                  <div className="flex items-center gap-3">

                    <span
                      className={`w-2.5 h-2.5 rounded-full ${col.markerColor}`}
                    />

                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-display font-bold text-[var(--text-primary)] tracking-tight">
                          {col.title}
                        </h2>

                        <span
                          className={`text-[11px] font-display font-semibold px-2 py-0.5 rounded-full ${col.badgeClass}`}
                        >
                          {colTasks.length}
                        </span>
                      </div>

                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {col.subtitle}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenNewTask(col.id)}
                    title={`Add task to ${col.title}`}
                    aria-label={`Add task to ${col.title}`}
                    className="p-2 rounded-xl nebula-chip-control text-[var(--text-secondary)] hover:text-teal-500 hover:border-teal-400/50 hover:bg-[var(--surface-secondary)] transition-all duration-200"
                  >
                    <PlusMark className="w-3.5 h-3.5" />
                  </button>

                </div>

                {/* Droppable Column */}
                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`p-3.5 flex-1 overflow-y-auto space-y-3 transition-colors duration-200 ${
                        snapshot.isDraggingOver
                          ? 'bg-teal-500/10 ring-1 ring-inset ring-teal-400/20'
                          : ''
                      }`}
                    >

                      {colTasks.length === 0 && !snapshot.isDraggingOver && (
                        <div className="border border-dashed border-[var(--border-color)] bg-[var(--surface-secondary)] rounded-xl p-6 text-center text-xs text-[var(--text-muted)]">
                          No tasks in {col.title}
                        </div>
                      )}

                      {colTasks.map((task, index) => {
                        const overdue = isTaskOverdue(task);
                        const subtasks = task.subtasks || [];

                        const completedSubtasks = subtasks.filter(
                          (subtask) => subtask.isCompleted
                        ).length;

                        const commentsCount = task.comments?.length || 0;
                        const plainDesc = stripHtml(task.description);

                        return (
                          <Draggable
                            key={task.id}
                            draggableId={task.id}
                            index={index}
                          >
                            {(dragProvided, dragSnapshot) => (
                              <div
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                onClick={() => onSelectTask(task.id)}
                                className={`group rounded-xl border p-3.5 cursor-pointer transition-all duration-200 ${
                                  dragSnapshot.isDragging
                                    ? 'bg-[var(--surface-primary)] border-teal-400 shadow-[0_14px_34px_-8px_rgba(45,212,191,0.3)] ring-1 ring-teal-400/40'
                                    : overdue
                                      ? 'bg-[var(--surface-secondary)] border-rose-400/40 hover:border-rose-400/70 hover:-translate-y-0.5 hover:shadow-lg'
                                      : 'bg-[var(--surface-secondary)] border-[var(--border-color)] hover:border-teal-400/50 hover:-translate-y-0.5 hover:shadow-lg'
                                }`}
                              >

                                {/* Priority and Delete */}
                                <div className="flex items-start justify-between gap-2 mb-2.5">

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                                        PRIORITY_STYLES[task.priority] ||
                                        PRIORITY_STYLES.Medium
                                      }`}
                                    >
                                      {task.priority}
                                    </span>

                                    {overdue && (
                                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-300 border border-rose-400/35">
                                        Overdue
                                      </span>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDeleteTask(task.id);
                                    }}
                                    className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-all duration-150"
                                    title="Delete task"
                                    aria-label="Delete task"
                                  >
                                    <TrashMark className="w-3.5 h-3.5" />
                                  </button>

                                </div>

                                {/* Task Title */}
                                <h3 className="text-sm font-semibold text-[var(--text-primary)] leading-snug mb-1.5">
                                  {task.title}
                                </h3>

                                {/* Task Description */}
                                {plainDesc && (
                                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2 mb-3 leading-relaxed">
                                    {plainDesc}
                                  </p>
                                )}

                                {/* Subtask Progress */}
                                {subtasks.length > 0 && (
                                  <div className="mb-3">

                                    <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1.5">
                                      <span className="inline-flex items-center gap-1">
                                        <SubtaskBoxMark
                                          checked={
                                            completedSubtasks === subtasks.length
                                          }
                                          className="w-3 h-3 text-teal-500"
                                        />
                                        Subtasks
                                      </span>

                                      <span className="font-display font-medium text-[var(--text-primary)]">
                                        {completedSubtasks}/{subtasks.length}
                                      </span>
                                    </div>

                                    <div className="w-full h-1.5 bg-[var(--surface-primary)] border border-[var(--border-color)] rounded-full overflow-hidden">
                                      <div
                                        className="h-full rounded-full transition-all duration-300"
                                        style={{
                                          width: `${Math.round(
                                            (completedSubtasks / subtasks.length) * 100
                                          )}%`,
                                          background:
                                            'linear-gradient(135deg, #2dd4bf, #e879f9)',
                                        }}
                                      />
                                    </div>

                                  </div>
                                )}

                                {/* Task Metadata */}
                                <div className="flex items-center justify-between pt-2.5 border-t border-[var(--border-color)] text-xs text-[var(--text-secondary)]">

                                  <div className="flex items-center gap-3">

                                    {task.dueDate && (
                                      <span
                                        className={`inline-flex items-center gap-1 ${
                                          overdue
                                            ? 'text-rose-500 font-medium'
                                            : ''
                                        }`}
                                      >
                                        <CalendarMark className="w-3 h-3" />
                                        {formatDueDate(task.dueDate)}
                                      </span>
                                    )}

                                    {commentsCount > 0 && (
                                      <span className="inline-flex items-center gap-1">
                                        <CommentMark className="w-3 h-3" />
                                        {commentsCount}
                                      </span>
                                    )}

                                  </div>

                                  {task.assignee ? (
                                    <div
                                      className="w-6 h-6 rounded-full nebula-gradient-avatar flex items-center justify-center text-[10px] font-display font-bold shadow-sm"
                                      title={`Assigned to ${
                                        task.assignee.name ||
                                        task.assignee.email
                                      }`}
                                    >
                                      {getInitials(
                                        task.assignee.name ||
                                        task.assignee.email
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-[var(--text-muted)]">
                                      Unassigned
                                    </span>
                                  )}

                                </div>

                              </div>
                            )}
                          </Draggable>
                        );
                      })}

                      {provided.placeholder}

                    </div>
                  )}
                </Droppable>

              </div>
            );
          })}

        </div>
      </DragDropContext>
    </div>
  );
}
