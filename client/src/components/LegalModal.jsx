
import React from 'react';
import { CloseMark } from './Icons';

export default function LegalModal({ section, onClose }) {
  const isTos = section === 'tos';

  const headingClass =
    'font-display font-semibold mb-1';

  const paragraphStyle = {
    color: 'var(--text-secondary)',
  };

  return (
    <div
      className="fixed inset-0 z-50 backdrop-blur-md flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.65)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
        className="nebula-modal-enter backdrop-blur-xl rounded-2xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--surface-primary)',
          border: '1px solid var(--border-color)',
        }}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-4 flex items-center justify-between"
          style={{
            backgroundColor: 'var(--surface-secondary)',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <h2
            id="legal-modal-title"
            className="text-base font-display font-bold nebula-gradient-heading tracking-tight"
          >
            {isTos ? 'Terms of Service' : 'Privacy Policy'}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal dialog"
            className="p-1.5 rounded-lg transition-colors duration-200 hover:bg-teal-500/10 hover:text-teal-500"
            style={{ color: 'var(--text-muted)' }}
          >
            <CloseMark className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div
          className="p-6 overflow-y-auto text-sm space-y-4 leading-relaxed"
          style={{ color: 'var(--text-secondary)' }}
        >
          {isTos ? (
            <>
              <p className="text-xs uppercase tracking-wider text-teal-500 font-medium">
                Effective Date: December 2026
              </p>

              <p>
                FlowBoard provides collaborative Kanban task management, workspace role controls,
                and productivity analytics for registered teams. By creating an account or accessing
                a workspace, you agree to use the service solely for lawful project coordination.
              </p>

              <div>
                <h3 className={headingClass} style={{ color: 'var(--text-primary)' }}>
                  1. Workspace Access & Roles
                </h3>
                <p style={paragraphStyle}>
                  Workspace Administrators are responsible for managing member invitations and role
                  assignments (Admin vs. Member). Unauthorized access attempts to workspaces you do
                  not belong to are prohibited and rejected by server authorization controls.
                </p>
              </div>

              <div>
                <h3 className={headingClass} style={{ color: 'var(--text-primary)' }}>
                  2. User Content
                </h3>
                <p style={paragraphStyle}>
                  You retain ownership of tasks, rich text descriptions, subtasks, and comments
                  created in your workspaces. HTML input is sanitized to prevent script injection.
                </p>
              </div>

              <div>
                <h3 className={headingClass} style={{ color: 'var(--text-primary)' }}>
                  3. Service Availability
                </h3>
                <p style={paragraphStyle}>
                  Real-time synchronization relies on WebSocket connections and transactional
                  PostgreSQL persistence. Concurrent position updates are serialized to preserve
                  consistent column order.
                </p>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs uppercase tracking-wider text-fuchsia-500 font-medium">
                Last Updated: December 2026
              </p>

              <p>
                FlowBoard collects only the account and workspace information necessary to
                authenticate your session, enforce workspace permissions, and render team analytics.
              </p>

              <div>
                <h3 className={headingClass} style={{ color: 'var(--text-primary)' }}>
                  1. Data We Store
                </h3>
                <p style={paragraphStyle}>
                  We store your email address, display name, bcrypt-hashed password, workspace
                  memberships, tasks, subtasks, and comments in PostgreSQL. Plaintext passwords are
                  never stored.
                </p>
              </div>

              <div>
                <h3 className={headingClass} style={{ color: 'var(--text-primary)' }}>
                  2. Authentication Tokens
                </h3>
                <p style={paragraphStyle}>
                  Signed JSON Web Tokens (JWT) are stored in browser localStorage (`kanban_token`)
                  and sent via Authorization headers and Socket.io handshakes to verify identity.
                </p>
              </div>

              <div>
                <h3 className={headingClass} style={{ color: 'var(--text-primary)' }}>
                  3. Workspace Isolation
                </h3>
                <p style={paragraphStyle}>
                  Task data, comments, and analytics are strictly scoped to members of the
                  corresponding workspace and are never shared across unaffiliated workspaces.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-6 py-3.5 flex justify-end"
          style={{
            backgroundColor: 'var(--surface-secondary)',
            borderTop: '1px solid var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold rounded-lg nebula-gradient-btn transition-all duration-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
