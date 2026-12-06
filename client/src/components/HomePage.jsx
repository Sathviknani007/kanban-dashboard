
import React from 'react';
import { useSelector } from 'react-redux';

const features = [
  {
    icon: '▦',
    title: 'Visual task boards',
    description:
      'Organize tasks, manage priorities, and move projects forward with a visual Kanban workflow.',
  },
  {
    icon: '◉',
    title: 'Team collaboration',
    description:
      'Bring your team together, assign responsibilities, and keep everyone aligned.',
  },
  {
    icon: '↗',
    title: 'Project insights',
    description:
      'Understand your progress, monitor completed work, and make better decisions.',
  },
  {
    icon: '⌘',
    title: 'One mission control',
    description:
      'Keep your projects, tasks, and team activity organized in one central place.',
  },
  {
    icon: '⚡',
    title: 'Faster workflows',
    description:
      'Spend less time organizing work and more time making meaningful progress.',
  },
  {
    icon: '◇',
    title: 'Flexible workspaces',
    description:
      'Create separate workspaces for different projects, teams, and goals.',
  },
];

function WorkspaceSkeleton() {
  return (
    <div
      className="nebula-glass-panel rounded-2xl p-6 animate-pulse"
      aria-hidden="true"
    >
      <div className="mb-6 flex justify-between">
        <div className="h-11 w-11 rounded-xl bg-[var(--surface-secondary)]" />
        <div className="h-6 w-16 rounded-full bg-[var(--surface-secondary)]" />
      </div>
      <div className="mb-3 h-5 w-2/3 rounded bg-[var(--surface-secondary)]" />
      <div className="mb-2 h-3 w-full rounded bg-[var(--surface-secondary)]" />
      <div className="h-3 w-1/2 rounded bg-[var(--surface-secondary)]" />
      <div className="mt-6 border-t border-[var(--border-color)] pt-4">
        <div className="h-3 w-1/3 rounded bg-[var(--surface-secondary)]" />
      </div>
    </div>
  );
}

function HomePage({ onOpenWorkspace, onCreateWorkspace }) {
  const user = useSelector((state) => state.auth.user);

  const {
    list: workspaces = [],
    loading: workspacesLoading,
  } = useSelector((state) => state.workspaces);

  const firstName = user?.name?.trim()?.split(/\s+/)[0] || 'there';

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
      {/* Welcome / Hero */}
      <section className="relative mb-14 overflow-hidden rounded-3xl border border-[var(--border-color)] bg-[var(--surface-primary)] px-6 py-10 sm:px-10 sm:py-14">
        <div
          className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full opacity-20 blur-3xl"
          style={{ background: 'var(--accent-primary)' }}
        />

        <div
          className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full opacity-10 blur-3xl"
          style={{ background: '#8b5cf6' }}
        />

        <div className="relative z-10 max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--surface-secondary)] px-3 py-1.5">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              YOUR MISSION CONTROL IS READY
            </span>
          </div>

          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
            Welcome back, {firstName}
          </p>

          <h1 className="text-3xl font-bold leading-tight text-[var(--text-primary)] sm:text-5xl sm:leading-tight">
            Your Work. Your Team.
            <span className="block nebula-gradient-heading">
              One Mission Control.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-[var(--text-secondary)] sm:text-base">
            Everything your team needs to plan projects, organize tasks, and
            move great ideas forward. Pick up where you left off or launch
            something new.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onCreateWorkspace}
              className="nebula-gradient-btn rounded-xl px-5 py-3 text-sm font-semibold text-white transition duration-200 hover:scale-[1.02]"
            >
              + Create workspace
            </button>

            <button
              type="button"
              onClick={() =>
                document.getElementById('your-workspaces')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                })
              }
              className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-secondary)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)]"
            >
              Explore workspaces ↓
            </button>
          </div>
        </div>
      </section>

      {/* Workspace Section */}
      <section id="your-workspaces" className="scroll-mt-24">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-primary)]">
              YOUR PROJECTS
            </p>

            <h2 className="text-2xl font-bold text-[var(--text-primary)]">
              Your workspaces
            </h2>

            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Manage your projects and collaborate with your team.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!workspacesLoading && (
              <span className="rounded-full border border-[var(--border-color)] bg-[var(--surface-secondary)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
                {workspaces.length}{' '}
                {workspaces.length === 1 ? 'workspace' : 'workspaces'}
              </span>
            )}

            <button
              type="button"
              onClick={onCreateWorkspace}
              className="rounded-lg border border-[var(--border-color)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              + New
            </button>
          </div>
        </div>

        {workspacesLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <WorkspaceSkeleton key={item} />
            ))}
          </div>
        ) : workspaces.length === 0 ? (
          <div className="nebula-glass-panel rounded-2xl px-6 py-16 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--surface-secondary)] text-3xl text-[var(--accent-primary)]">
              +
            </div>

            <h3 className="text-xl font-semibold text-[var(--text-primary)]">
              Your first workspace starts here
            </h3>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[var(--text-secondary)]">
              Create a workspace to organize tasks, manage projects, and
              collaborate with your team. Your next big project starts here.
            </p>

            <button
              type="button"
              onClick={onCreateWorkspace}
              className="nebula-gradient-btn mt-7 rounded-xl px-5 py-3 text-sm font-semibold text-white transition hover:scale-[1.02]"
            >
              Create your first workspace
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {workspaces.map((workspace) => (
              <button
                type="button"
                key={workspace.id}
                onClick={() => onOpenWorkspace(workspace.id)}
                aria-label={`Open workspace ${workspace.name}`}
                className="nebula-glass-panel group rounded-2xl p-6 text-left transition duration-200 hover:-translate-y-1 hover:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              >
                <div className="mb-6 flex items-start justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-color)] bg-[var(--surface-secondary)] text-lg font-bold text-[var(--accent-primary)]">
                    {workspace.name?.charAt(0)?.toUpperCase() || 'W'}
                  </div>

                  <span className="rounded-full border border-[var(--border-color)] bg-[var(--surface-secondary)] px-3 py-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                    {workspace.myRole || 'Member'}
                  </span>
                </div>

                <h3 className="text-lg font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                  {workspace.name}
                </h3>

                <p className="mt-2 min-h-10 line-clamp-2 text-sm leading-6 text-[var(--text-secondary)]">
                  {workspace.description || 'No description added yet.'}
                </p>

                <div className="mt-6 flex items-center justify-between border-t border-[var(--border-color)] pt-4">
                  <span className="text-xs text-[var(--text-muted)]">
                    {Array.isArray(workspace.members)
                      ? `${workspace.members.length} members`
                      : 'Workspace'}
                  </span>

                  <span className="text-sm font-semibold text-[var(--accent-primary)] transition-transform group-hover:translate-x-1">
                    Open workspace →
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Features */}
      <section className="mt-20">
        <div className="mb-7">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-primary)]">
            BUILT FOR PRODUCTIVITY
          </p>

          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            Everything in one place
          </h2>

          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            A simpler way to keep your projects and people moving forward.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="nebula-glass-panel rounded-2xl p-6 transition duration-200 hover:-translate-y-1 hover:border-[var(--accent-primary)]"
            >
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--surface-secondary)] text-2xl text-[var(--accent-primary)]">
                {feature.icon}
              </div>

              <h3 className="font-semibold text-[var(--text-primary)]">
                {feature.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-20 border-t border-[var(--border-color)] py-7 text-center">
        <p className="text-sm font-semibold text-[var(--text-secondary)]">
          FlowBoard
        </p>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Plan better. Work smarter. Move forward together.
        </p>
      </footer>
    </main>
  );
}

export default HomePage;
