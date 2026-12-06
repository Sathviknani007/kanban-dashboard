
import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  createWorkspace,
  inviteMember,
  updateMemberRole,
  removeMember,
} from '../store/workspaceSlice';
import { getInitials } from '../utils/taskHelpers';
import { CloseMark, TrashMark } from './Icons';

const inputClass =
  'w-full px-3.5 py-2.5 text-sm rounded-lg border focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all duration-200';

const inputStyle = {
  color: 'var(--text-primary)',
  backgroundColor: 'var(--surface-secondary)',
  borderColor: 'var(--border-color)',
};

const labelClass =
  'block text-[11px] font-medium uppercase tracking-wider mb-1.5';

const modalOverlay =
  'fixed inset-0 z-50 backdrop-blur-md flex items-center justify-center p-4';

const modalStyle = {
  backgroundColor: 'var(--surface-primary)',
  border: '1px solid var(--border-color)',
  boxShadow: '0 24px 64px -12px rgba(0,0,0,0.55)',
};

function ModalHeader({ title, subtitle, onClose }) {
  return (
    <div
      className="px-6 py-4 flex items-center justify-between"
      style={{
        backgroundColor: 'var(--surface-secondary)',
        borderBottom: '1px solid var(--border-color)',
      }}
    >
      <div>
        <h2 className="text-base font-display font-bold nebula-gradient-heading">
          {title}
        </h2>
        {subtitle && (
          <p
            className="text-xs mt-0.5"
            style={{ color: 'var(--text-muted)' }}
          >
            {subtitle}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close modal"
        className="p-1.5 rounded-lg hover:bg-teal-500/10 hover:text-teal-500 transition-colors"
        style={{ color: 'var(--text-muted)' }}
      >
        <CloseMark className="w-4 h-4" />
      </button>
    </div>
  );
}

function ErrorMessage({ children }) {
  if (!children) return null;

  return (
    <div
      role="alert"
      className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500"
    >
      {children}
    </div>
  );
}

export function CreateWorkspaceModal({ onClose }) {
  const dispatch = useDispatch();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!name.trim()) {
      setError('Please enter a workspace name.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await dispatch(
        createWorkspace({
          name: name.trim(),
          description: description.trim(),
        })
      ).unwrap();

      onClose();
    } catch (err) {
      setError(
        typeof err === 'string'
          ? err
          : err?.message || 'Failed to create workspace'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={modalOverlay}
      style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-workspace-title"
        className="nebula-modal-enter rounded-2xl w-full max-w-md overflow-hidden"
        style={modalStyle}
        onClick={(event) => event.stopPropagation()}
      >
        <ModalHeader
          title="Create Workspace"
          onClose={onClose}
        />

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <ErrorMessage>{error}</ErrorMessage>

          <div>
            <label
              htmlFor="workspace-name"
              className={labelClass}
              style={{ color: 'var(--text-muted)' }}
            >
              Workspace Name
            </label>

            <input
              id="workspace-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Q4 Engineering Sprint"
              required
              maxLength={100}
              className={inputClass}
              style={inputStyle}
            />
          </div>

          <div>
            <label
              htmlFor="workspace-description"
              className={labelClass}
              style={{ color: 'var(--text-muted)' }}
            >
              Description (Optional)
            </label>

            <textarea
              id="workspace-description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Team goals and workflow scope..."
              className={`${inputClass} resize-y`}
              style={inputStyle}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border transition-all duration-200 hover:bg-[var(--surface-hover)]"
              style={{
                color: 'var(--text-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="px-4 py-2 text-sm font-semibold nebula-gradient-btn disabled:opacity-60 rounded-lg transition-all duration-200"
            >
              {loading ? 'Creating...' : 'Create Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function WorkspaceMembersModal({ workspace, onClose }) {
  const dispatch = useDispatch();

  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Member');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isAdmin = workspace?.myRole === 'Admin';

  const handleInvite = async (event) => {
    event.preventDefault();

    if (!email.trim()) return;

    setLoading(true);
    setError('');

    try {
      await dispatch(
        inviteMember({
          workspaceId: workspace.id,
          email: email.trim(),
          role,
        })
      ).unwrap();

      setEmail('');
    } catch (err) {
      setError(
        typeof err === 'string'
          ? err
          : err?.message || 'Failed to invite member'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await dispatch(
        updateMemberRole({
          workspaceId: workspace.id,
          userId,
          role: newRole,
        })
      ).unwrap();
    } catch (err) {
      setError(
        typeof err === 'string'
          ? err
          : err?.message || 'Failed to update member role'
      );
    }
  };

  const handleRemoveMember = async (userId) => {
    const confirmed = window.confirm(
      'Are you sure you want to remove this member from the workspace?'
    );

    if (!confirmed) return;

    try {
      await dispatch(
        removeMember({
          workspaceId: workspace.id,
          userId,
        })
      ).unwrap();
    } catch (err) {
      setError(
        typeof err === 'string'
          ? err
          : err?.message || 'Failed to remove member'
      );
    }
  };

  return (
    <div
      className={modalOverlay}
      style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="workspace-members-title"
        className="nebula-modal-enter rounded-2xl w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col"
        style={modalStyle}
        onClick={(event) => event.stopPropagation()}
      >
        <ModalHeader
          title={`${workspace.name} — Team`}
          subtitle={`Your role: ${workspace.myRole}`}
          onClose={onClose}
        />

        <div className="p-6 space-y-5 overflow-y-auto">
          {isAdmin ? (
            <form onSubmit={handleInvite} className="space-y-3">
              <label
                htmlFor="invite-email"
                className={labelClass}
                style={{ color: 'var(--text-muted)' }}
              >
                Invite Registered User
              </label>

              <ErrorMessage>{error}</ErrorMessage>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="invite-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="teammate@company.com"
                  required
                  className={`${inputClass} flex-1 min-w-0`}
                  style={inputStyle}
                />

                <select
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  aria-label="Invitation role"
                  className="px-3 py-2 text-sm rounded-lg border focus:outline-none focus:border-teal-500"
                  style={inputStyle}
                >
                  <option value="Member">Member</option>
                  <option value="Admin">Admin</option>
                </select>

                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 nebula-gradient-btn text-sm font-semibold rounded-lg transition-all duration-200 disabled:opacity-60"
                >
                  {loading ? 'Inviting...' : 'Invite'}
                </button>
              </div>
            </form>
          ) : (
            <div
              className="p-3 rounded-xl border text-xs"
              style={{
                backgroundColor: 'var(--surface-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-secondary)',
              }}
            >
              Only workspace Admins can invite or manage member roles.
            </div>
          )}

          {!isAdmin && <ErrorMessage>{error}</ErrorMessage>}

          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {(workspace.members || []).map((member) => {
              const isOwner = member.userId === workspace.ownerId;

              return (
                <div
                  key={member.id || member.userId}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors"
                  style={{
                    backgroundColor: 'var(--surface-secondary)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full nebula-gradient-avatar flex items-center justify-center text-xs font-display font-bold shrink-0">
                      {getInitials(
                        member.user?.name || member.user?.email
                      )}
                    </div>

                    <div className="min-w-0">
                      <p
                        className="text-sm font-semibold truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {member.user?.name || member.user?.email}

                        {isOwner && (
                          <span className="ml-2 text-[10px] font-medium uppercase px-2 py-0.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-500">
                            Owner
                          </span>
                        )}
                      </p>

                      <p
                        className="text-xs truncate"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {member.user?.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isAdmin && !isOwner ? (
                      <>
                        <select
                          value={member.role}
                          onChange={(event) =>
                            handleRoleChange(
                              member.userId,
                              event.target.value
                            )
                          }
                          aria-label={`Role for ${member.user?.name || member.user?.email}`}
                          className="text-xs rounded-lg px-2 py-1 border focus:outline-none focus:border-teal-500"
                          style={inputStyle}
                        >
                          <option value="Member">Member</option>
                          <option value="Admin">Admin</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member.userId)}
                          className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Remove member"
                          aria-label="Remove member"
                        >
                          <TrashMark className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                          member.role === 'Admin'
                            ? 'bg-fuchsia-500/10 text-fuchsia-500 border-fuchsia-500/30'
                            : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-color)]'
                        }`}
                      >
                        {member.role}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {(!workspace.members || workspace.members.length === 0) && (
              <p
                className="text-sm text-center py-6"
                style={{ color: 'var(--text-muted)' }}
              >
                No members found in this workspace.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
