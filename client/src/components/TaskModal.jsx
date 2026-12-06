
import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import RichTextEditor from './RichTextEditor';
import {
  createTask,
  updateTask,
  deleteTask,
  addSubtask,
  toggleSubtask,
  deleteSubtask,
  addComment,
  deleteComment,
} from '../store/taskSlice';
import {
  toDateInputValue,
  getInitials,
  isTaskOverdue,
} from '../utils/taskHelpers';
import {
  CloseMark,
  TrashMark,
  SubtaskBoxMark,
  CommentMark,
  CalendarMark,
  PlusMark,
} from './Icons';

export default function TaskModal({
  mode,
  initialStatus = 'Pending',
  task,
  workspaceId,
  members = [],
  currentUser,
  myRole,
  onClose,
}) {
  const dispatch = useDispatch();
  const isEdit = mode === 'edit' && Boolean(task);

  const [title, setTitle] = useState(isEdit ? task.title : '');
  const [description, setDescription] = useState(
    isEdit ? task.description || '' : ''
  );
  const [status, setStatus] = useState(
    isEdit ? task.status : initialStatus
  );
  const [priority, setPriority] = useState(
    isEdit ? task.priority : 'Medium'
  );
  const [dueDate, setDueDate] = useState(
    isEdit ? toDateInputValue(task.dueDate) : ''
  );
  const [assigneeId, setAssigneeId] = useState(
    isEdit ? task.assigneeId || '' : ''
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const [newComment, setNewComment] = useState('');
  const [actionError, setActionError] = useState('');

  const inputClass =
    'theme-input w-full px-3.5 py-2.5 text-sm rounded-lg focus:outline-none focus:border-[#2dd4bf] focus:ring-2 focus:ring-[#2dd4bf]/25 transition-all duration-200';

  const labelClass =
    'theme-muted block text-[11px] font-medium uppercase tracking-wider mb-1.5';

  const panelStyle = {
    backgroundColor: 'var(--surface-primary)',
    color: 'var(--text-primary)',
    borderColor: 'var(--border-color)',
  };

  const sectionStyle = {
    borderColor: 'var(--border-color)',
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      setError('Task title is required');
      return;
    }

    setSaving(true);
    setError('');

    const payload = {
      title: title.trim(),
      description,
      status,
      priority,
      dueDate: dueDate
        ? new Date(`${dueDate}T23:59:59.000Z`).toISOString()
        : null,
      assigneeId: assigneeId || null,
    };

    try {
      if (isEdit) {
        await dispatch(
          updateTask({ taskId: task.id, ...payload })
        ).unwrap();
      } else {
        await dispatch(
          createTask({ workspaceId, ...payload })
        ).unwrap();
      }

      onClose();
    } catch (err) {
      setError(
        typeof err === 'string'
          ? err
          : err?.message || 'Failed to save task'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddSubtask = async (e) => {
    e.preventDefault();

    if (!newSubtask.trim() || !isEdit) return;

    setActionError('');

    try {
      await dispatch(
        addSubtask({
          taskId: task.id,
          title: newSubtask.trim(),
        })
      ).unwrap();

      setNewSubtask('');
    } catch (err) {
      setActionError(
        typeof err === 'string' ? err : 'Failed to add subtask'
      );
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();

    if (!newComment.trim() || !isEdit) return;

    setActionError('');

    try {
      await dispatch(
        addComment({
          taskId: task.id,
          content: newComment.trim(),
        })
      ).unwrap();

      setNewComment('');
    } catch (err) {
      setActionError(
        typeof err === 'string' ? err : 'Failed to post comment'
      );
    }
  };

  const handleDeleteTask = async () => {
    if (!isEdit) return;

    const confirmed = window.confirm(
      'Are you sure you want to delete this task? This action cannot be undone.'
    );

    if (!confirmed) return;

    setSaving(true);
    setError('');

    try {
      await dispatch(deleteTask(task.id)).unwrap();
      onClose();
    } catch (err) {
      setError(
        typeof err === 'string' ? err : 'Failed to delete task'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSubtask = async (sub) => {
    try {
      await dispatch(
        toggleSubtask({
          taskId: task.id,
          subtaskId: sub.id,
          isCompleted: !sub.isCompleted,
        })
      ).unwrap();
    } catch {
      setActionError('Failed to update subtask');
    }
  };

  const handleDeleteSubtask = async (subtaskId) => {
    try {
      await dispatch(
        deleteSubtask({
          taskId: task.id,
          subtaskId,
        })
      ).unwrap();
    } catch {
      setActionError('Failed to delete subtask');
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await dispatch(
        deleteComment({
          taskId: task.id,
          commentId,
        })
      ).unwrap();
    } catch {
      setActionError('Failed to delete comment');
    }
  };

  const subtasks = isEdit ? task.subtasks || [] : [];
  const comments = isEdit ? task.comments || [] : [];
  const overdue = isEdit && isTaskOverdue(task);

  const completedSubtasks = subtasks.filter(
    (sub) => sub.isCompleted
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-md"
      style={{ backgroundColor: 'rgba(0,0,0,0.72)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        className="nebula-modal-enter w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          ...panelStyle,
          boxShadow: '0 24px 64px -12px rgba(0,0,0,0.55)',
        }}
      >
        {/* Header */}
        <div
          className="px-5 sm:px-6 py-4 border-b flex items-center justify-between gap-3"
          style={{
            ...sectionStyle,
            backgroundColor: 'var(--surface-secondary)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <h2
              id="task-modal-title"
              className="text-base font-display font-bold nebula-gradient-heading tracking-tight"
            >
              {isEdit ? 'Task Details' : 'Create New Task'}
            </h2>

            {overdue && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-400/35 shrink-0">
                Overdue
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="p-1.5 rounded-lg theme-muted hover:bg-black/5 dark:hover:bg-white/[0.08] transition-colors disabled:opacity-50"
          >
            <CloseMark className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-400/35 text-sm text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          {actionError && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-400/35 text-xs text-rose-600 dark:text-rose-300">
              {actionError}
            </div>
          )}

          {/* Main Task Form */}
          <form
            id="task-form"
            onSubmit={handleSave}
            className="space-y-4"
          >
            <div>
              <label className={labelClass}>Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Implement OAuth2 login flow"
                required
                maxLength={200}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={`${inputClass} theme-select`}
                >
                  <option value="Pending">Pending</option>
                  <option value="Processing">
                    Processing (In Progress)
                  </option>
                  <option value="Done">Done (Completed)</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className={`${inputClass} theme-select`}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Assignee</label>
                <select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className={`${inputClass} theme-select`}
                >
                  <option value="">Unassigned</option>

                  {members.map((member) => (
                    <option
                      key={member.user.id}
                      value={member.user.id}
                    >
                      {member.user.name || member.user.email} (
                      {member.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass}>Due Date (UTC)</label>

                <div className="relative">
                  <CalendarMark className="w-4 h-4 text-teal-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />

                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className={labelClass}>
                Description (Rich Text)
              </label>

              <RichTextEditor
                value={description}
                onChange={setDescription}
              />
            </div>
          </form>

          {/* Subtasks and Comments are available when editing */}
          {isEdit && (
            <>
              {/* Subtasks */}
              <section
                className="pt-5 border-t"
                style={sectionStyle}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-display uppercase tracking-wider font-bold theme-primary flex items-center gap-2">
                    <SubtaskBoxMark
                      checked={false}
                      className="w-4 h-4 text-teal-500"
                    />
                    Subtasks ({completedSubtasks}/{subtasks.length})
                  </h3>
                </div>

                {subtasks.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {subtasks.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-colors"
                        style={{
                          ...sectionStyle,
                          backgroundColor: 'var(--surface-secondary)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleSubtask(sub)}
                          className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                        >
                          <SubtaskBoxMark
                            checked={sub.isCompleted}
                            className={`w-4 h-4 shrink-0 ${
                              sub.isCompleted
                                ? 'text-teal-500'
                                : 'theme-muted'
                            }`}
                          />

                          <span
                            className={`text-sm truncate ${
                              sub.isCompleted
                                ? 'line-through theme-muted'
                                : 'theme-primary'
                            }`}
                          >
                            {sub.title}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteSubtask(sub.id)
                          }
                          className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Delete subtask"
                          aria-label="Delete subtask"
                        >
                          <TrashMark className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {subtasks.length === 0 && (
                  <p className="text-xs theme-muted mb-3">
                    No subtasks yet. Break this task into smaller steps.
                  </p>
                )}

                <form
                  onSubmit={handleAddSubtask}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={newSubtask}
                    onChange={(e) =>
                      setNewSubtask(e.target.value)
                    }
                    placeholder="Add a checklist item..."
                    maxLength={200}
                    className={`${inputClass} flex-1 min-w-0`}
                  />

                  <button
                    type="submit"
                    disabled={!newSubtask.trim()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-teal-500/10 hover:bg-teal-500/20 text-teal-600 dark:text-teal-300 border border-teal-500/30 rounded-lg transition-all disabled:opacity-50"
                  >
                    <PlusMark className="w-3.5 h-3.5" />
                    Add
                  </button>
                </form>
              </section>

              {/* Comments */}
              <section
                className="pt-5 border-t"
                style={sectionStyle}
              >
                <h3 className="text-xs font-display uppercase tracking-wider font-bold theme-primary flex items-center gap-2 mb-3">
                  <CommentMark className="w-4 h-4 text-fuchsia-500" />
                  Comments ({comments.length})
                </h3>

                <div className="space-y-2.5 mb-3 max-h-48 overflow-y-auto">
                  {comments.length === 0 && (
                    <p className="text-xs theme-muted">
                      No comments yet. Start the discussion.
                    </p>
                  )}

                  {comments.map((comment) => {
                    const canDelete =
                      comment.userId === currentUser?.id ||
                      myRole === 'Admin';

                    return (
                      <div
                        key={comment.id}
                        className="p-3 rounded-xl border flex items-start justify-between gap-3"
                        style={{
                          ...sectionStyle,
                          backgroundColor: 'var(--surface-secondary)',
                        }}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-full nebula-gradient-avatar flex items-center justify-center text-[11px] font-display font-bold shrink-0">
                            {getInitials(
                              comment.user?.name ||
                                comment.user?.email
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold theme-primary">
                                {comment.user?.name ||
                                  comment.user?.email ||
                                  'User'}
                              </span>

                              <span className="text-[11px] theme-muted">
                                {comment.createdAt
                                  ? new Date(
                                      comment.createdAt
                                    ).toLocaleString()
                                  : ''}
                              </span>
                            </div>

                            <p className="text-sm theme-secondary mt-0.5 break-words">
                              {comment.content}
                            </p>
                          </div>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteComment(comment.id)
                            }
                            className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 shrink-0 transition-colors"
                            title="Delete comment"
                            aria-label="Delete comment"
                          >
                            <TrashMark className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleAddComment}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) =>
                      setNewComment(e.target.value)
                    }
                    placeholder="Write a comment..."
                    maxLength={2000}
                    className={`${inputClass} flex-1 min-w-0`}
                  />

                  <button
                    type="submit"
                    disabled={!newComment.trim()}
                    className="px-4 py-2 text-xs font-semibold bg-fuchsia-500/10 hover:bg-fuchsia-500/20 text-fuchsia-600 dark:text-fuchsia-300 border border-fuchsia-500/30 rounded-lg transition-all disabled:opacity-50"
                  >
                    Post
                  </button>
                </form>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-5 sm:px-6 py-4 border-t flex flex-wrap items-center justify-between gap-3"
          style={{
            ...sectionStyle,
            backgroundColor: 'var(--surface-secondary)',
          }}
        >
          <div>
            {isEdit && (
              <button
                type="button"
                onClick={handleDeleteTask}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 border border-rose-400/30 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg transition-all disabled:opacity-50"
              >
                <TrashMark className="w-3.5 h-3.5" />
                Delete Task
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm font-medium theme-secondary theme-input hover:opacity-80 rounded-lg transition-all disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              form="task-form"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold nebula-gradient-btn disabled:opacity-60 rounded-lg transition-all"
            >
              {saving
                ? 'Saving...'
                : isEdit
                  ? 'Save Changes'
                  : 'Create Task'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
