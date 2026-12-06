
import React, { useEffect, useState } from 'react';
import { getInitials } from '../utils/taskHelpers';
import {
  BoardMark,
  ChartMark,
  PlusMark,
  UsersMark,
  FolderPlusMark,
  SignOutMark,
} from './Icons';

export default function Navbar({
  user,
  workspaces = [],
  activeWorkspace,
  onSelectWorkspace,
  activeTab,
  onChangeTab,
  socketConnected,
  onOpenNewTask,
  onOpenCreateWorkspace,
  onOpenWorkspaceMembers,
  onLogout,
  currentPage = 'home',
  onNavigateHome,
  onOpenProfile,
  theme = 'dark',
  onToggleTheme,
}) {
  const [profileOpen, setProfileOpen] = useState(false);

  const isDashboard = currentPage === 'dashboard';

  useEffect(() => {
    if (!profileOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setProfileOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileOpen]);

  const navigateHome = () => {
    setProfileOpen(false);
    onNavigateHome?.();
  };

  const navigateProfile = () => {
    setProfileOpen(false);
    onOpenProfile?.();
  };

  const buttonClass =
    'rounded-lg transition-colors duration-200 hover:bg-[var(--surface-hover)]';

  return (
    <header className="sticky top-0 z-40 bg-[var(--nav-bg)] backdrop-blur-[20px] border-b border-[var(--border-color)]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-16 flex items-center justify-between gap-2 sm:gap-3">

        {/* Brand and navigation */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={navigateHome}
            aria-label="Go to Home"
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <div className="w-9 h-9 rounded-xl nebula-gradient-avatar flex items-center justify-center shadow-[0_0_20px_-4px_rgba(45,212,191,0.45)]">
              <BoardMark className="w-4 h-4" />
            </div>

            <span className="font-display font-bold text-base tracking-tight nebula-gradient-heading hidden sm:inline">
              FlowBoard
            </span>
          </button>

          <div className="h-5 w-px bg-[var(--border-color)] hidden sm:block" />

          <button
            type="button"
            onClick={navigateHome}
            aria-current={currentPage === 'home' ? 'page' : undefined}
            className={`px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              currentPage === 'home'
                ? 'bg-[#2dd4bf]/15 text-[#2dd4bf]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            Home
          </button>

          {isDashboard && (
            <div className="flex items-center gap-2 min-w-0">
              <select
                aria-label="Active workspace"
                value={activeWorkspace?.id || ''}
                onChange={(event) => onSelectWorkspace?.(event.target.value)}
                className="text-xs sm:text-sm font-medium text-[var(--text-primary)] bg-[var(--surface)] border border-[var(--border-color)] rounded-lg px-2 py-2 max-w-[105px] sm:max-w-[200px] truncate focus:outline-none focus:border-[#2dd4bf]"
              >
                {workspaces.length === 0 && (
                  <option value="">No workspaces</option>
                )}

                {workspaces.map((workspace) => (
                  <option key={workspace.id} value={workspace.id}>
                    {workspace.name} ({workspace.myRole})
                  </option>
                ))}
              </select>

              {activeWorkspace && (
                <button
                  type="button"
                  onClick={onOpenWorkspaceMembers}
                  title="Workspace Members"
                  className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[var(--border-color)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors"
                >
                  <UsersMark className="w-3.5 h-3.5" />
                  Team ({activeWorkspace.members?.length || 1})
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right-side controls */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {isDashboard && (
            <>
              {/* Board / Analytics */}
              <div className="inline-flex p-1 bg-[var(--surface)] border border-[var(--border-color)] rounded-lg">
                <button
                  type="button"
                  onClick={() => onChangeTab('board')}
                  aria-pressed={activeTab === 'board'}
                  className={`inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all ${
                    activeTab === 'board'
                      ? 'bg-[#2dd4bf]/15 text-[#2dd4bf] border border-[#2dd4bf]/30'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  <BoardMark className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Board</span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeTab('analytics')}
                  aria-pressed={activeTab === 'analytics'}
                  className={`inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-all ${
                    activeTab === 'analytics'
                      ? 'bg-[#e879f9]/15 text-[#e879f9] border border-[#e879f9]/30'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  <ChartMark className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Analytics</span>
                </button>
              </div>

              {/* Socket connection */}
              <div
                className={`hidden lg:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full text-[11px] font-medium border ${
                  socketConnected
                    ? 'bg-[#2dd4bf]/10 text-[#2dd4bf] border-[#2dd4bf]/30'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-color)]'
                }`}
                title={socketConnected ? 'Real-time sync active' : 'Reconnecting'}
                role="status"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    socketConnected ? 'bg-[#2dd4bf]' : 'bg-slate-500'
                  }`}
                />
                {socketConnected ? 'SYNC LIVE' : 'OFFLINE'}
              </div>

              {/* New task */}
              {activeWorkspace && (
                <button
                  type="button"
                  onClick={() => onOpenNewTask?.('Pending')}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 nebula-gradient-btn text-xs sm:text-sm font-semibold rounded-lg transition-all"
                >
                  <PlusMark className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">New Task</span>
                </button>
              )}
            </>
          )}

          {/* Create workspace */}
          <button
            type="button"
            onClick={onOpenCreateWorkspace}
            title="Create Workspace"
            aria-label="Create Workspace"
            className={`p-2 border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[#2dd4bf] ${buttonClass}`}
          >
            <FolderPlusMark className="w-4 h-4" />
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className={`w-9 h-9 flex items-center justify-center border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] ${buttonClass}`}
          >
            <span className="text-lg" aria-hidden="true">
              {theme === 'dark' ? '☀' : '☾'}
            </span>
          </button>

          {/* Profile dropdown */}
          <div className="relative pl-1.5 sm:pl-2 border-l border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-label="Open profile menu"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className="flex items-center gap-1.5 sm:gap-2 rounded-lg p-1 hover:bg-[var(--surface-hover)] transition-colors"
            >
              <div className="w-8 h-8 rounded-full nebula-gradient-avatar flex items-center justify-center text-xs font-display font-bold shadow-[0_0_16px_-4px_rgba(232,121,249,0.4)]">
                {getInitials(user?.name || user?.email)}
              </div>

              <span className="hidden lg:block text-sm font-medium text-[var(--text-primary)] max-w-24 truncate">
                {user?.name || 'Profile'}
              </span>

              <span className="text-xs text-[var(--text-secondary)]" aria-hidden="true">
                {profileOpen ? '▴' : '▾'}
              </span>
            </button>

            {profileOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close profile menu"
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setProfileOpen(false)}
                />

                <div
                  role="menu"
                  className="absolute right-0 top-12 z-50 w-64 max-w-[calc(100vw-24px)] rounded-xl border border-[var(--border-color)] bg-[var(--dropdown-bg)] shadow-2xl p-2"
                >
                  <div className="px-3 py-3 border-b border-[var(--border-color)] mb-2">
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {user?.name || 'User'}
                    </p>

                    <p className="text-xs text-[var(--text-secondary)] truncate mt-1">
                      {user?.email}
                    </p>

                    <span className="inline-block mt-2 text-[10px] uppercase tracking-wider text-[#2dd4bf]">
                      {user?.role || 'Member'} account
                    </span>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={navigateProfile}
                    className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    Edit Profile
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={navigateHome}
                    className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    My Home
                  </button>

                  <div className="border-t border-[var(--border-color)] mt-2 pt-2">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        onLogout?.();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <SignOutMark className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
