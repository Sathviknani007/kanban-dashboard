
import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { fetchCurrentUser, logout } from './store/authSlice';

import {
  fetchWorkspaces,
  setActiveWorkspaceId,
  resetWorkspaces,
} from './store/workspaceSlice';

import {
  fetchTasks,
  updateTask,
  deleteTask,
  setSelectedTaskId,
  setFilters,
  clearTasks,
  optimisticMoveTask,
  rollbackTasks,
  socketTaskCreated,
  socketTaskUpdated,
  socketTasksReordered,
  socketTaskDeleted,
} from './store/taskSlice';

import {
  connectSocket,
  disconnectSocket,
  getSocket,
} from './socket/socketClient';

import AuthPage from './components/AuthPage';
import Navbar from './components/Navbar';
import HomePage from './components/HomePage';
import ProfilePage from './components/ProfilePage';
import SummaryStrip from './components/SummaryStrip';
import KanbanBoard from './components/KanbanBoard';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import TaskModal from './components/TaskModal';

import {
  CreateWorkspaceModal,
  WorkspaceMembersModal,
} from './components/WorkspaceModal';

import { SummarySkeleton, BoardSkeleton } from './components/Skeletons';
import LegalModal from './components/LegalModal';

export default function App() {
  const dispatch = useDispatch();

  const { token, user, initializing } = useSelector(
    (state) => state.auth
  );

  const {
    list: workspaces,
    activeWorkspaceId,
    loading: workspacesLoading,
  } = useSelector((state) => state.workspaces);

  const {
    items: tasks,
    loading: tasksLoading,
    selectedTaskId,
    filters,
  } = useSelector((state) => state.tasks);

  // Navigation
  const [currentPage, setCurrentPage] = useState('home');
  const [activeTab, setActiveTab] = useState('board');

  // Application state
  const [socketConnected, setSocketConnected] = useState(false);
  const [createTaskStatus, setCreateTaskStatus] = useState(null);
  const [showCreateWorkspace, setShowCreateWorkspace] = useState(false);
  const [showWorkspaceMembers, setShowWorkspaceMembers] = useState(false);
  const [legalModal, setLegalModal] = useState(null);

  // Theme initialization: saved preference first, OS preference otherwise
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem('flowboard_theme');

    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }

    return window.matchMedia?.('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'dark';
  });

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || null;

  const selectedTask =
    tasks.find((t) => t.id === selectedTaskId) || null;

  const activeWorkspaceIdRef = useRef(activeWorkspaceId);

  // Keep the latest workspace ID available to Socket.io callbacks
  useEffect(() => {
    activeWorkspaceIdRef.current = activeWorkspaceId;
  }, [activeWorkspaceId]);

  // Apply and persist theme
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('flowboard_theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((previousTheme) =>
      previousTheme === 'dark' ? 'light' : 'dark'
    );
  };

  // Restore authenticated user
  useEffect(() => {
    if (token && !user) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch, token, user]);

  // Load workspaces after authentication
  useEffect(() => {
    if (token && user) {
      dispatch(fetchWorkspaces());
    }
  }, [dispatch, token, user]);

  // Socket.io connection and real-time events
  useEffect(() => {
    if (!token || !user) {
      disconnectSocket();
      setSocketConnected(false);
      return;
    }

    const socket = connectSocket(token);

    socket.on('connect', () => {
      setSocketConnected(true);

      if (activeWorkspaceIdRef.current) {
        socket.emit('join_workspace', activeWorkspaceIdRef.current);
      }
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('task_created', (task) => {
      dispatch(socketTaskCreated(task));
    });

    socket.on('task_updated', (task) => {
      dispatch(socketTaskUpdated(task));
    });

    socket.on('tasks_reordered', (payload) => {
      dispatch(socketTasksReordered(payload));
    });

    socket.on('task_deleted', (payload) => {
      dispatch(socketTaskDeleted(payload));
    });

    return () => {
      disconnectSocket();
      setSocketConnected(false);
    };
  }, [dispatch, token, user]);

  // Fetch tasks whenever the active workspace changes
  useEffect(() => {
    if (!activeWorkspaceId || !token || !user) {
      dispatch(clearTasks());
      return;
    }

    dispatch(fetchTasks(activeWorkspaceId));

    const socket = getSocket();

    if (socket) {
      socket.emit('join_workspace', activeWorkspaceId);
    }

    return () => {
      const currentSocket = getSocket();

      if (currentSocket) {
        currentSocket.emit('leave_workspace', activeWorkspaceId);
      }
    };
  }, [dispatch, activeWorkspaceId, token, user]);

  // Navigate to a workspace dashboard
  const handleOpenWorkspace = (workspaceId) => {
    dispatch(setActiveWorkspaceId(workspaceId));
    setActiveTab('board');
    setCurrentPage('dashboard');
  };

  // Switch workspace from the navbar
  const handleSelectWorkspace = (workspaceId) => {
    if (!workspaceId) return;

    dispatch(setActiveWorkspaceId(workspaceId));
    setActiveTab('board');
    setCurrentPage('dashboard');
  };

  // Move tasks with optimistic UI updates
  const handleMoveTask = async ({
    taskId,
    sourceStatus,
    destinationStatus,
    sourceIndex,
    destinationIndex,
  }) => {
    const previousSnapshot = tasks.map((task) => ({ ...task }));

    dispatch(
      optimisticMoveTask({
        taskId,
        sourceStatus,
        destinationStatus,
        sourceIndex,
        destinationIndex,
      })
    );

    try {
      await dispatch(
        updateTask({
          taskId,
          status: destinationStatus,
          order: destinationIndex,
        })
      ).unwrap();
    } catch {
      dispatch(rollbackTasks(previousSnapshot));
    }
  };

  // Logout
  const handleLogout = () => {
    disconnectSocket();

    dispatch(clearTasks());
    dispatch(resetWorkspaces());
    dispatch(logout());

    setCurrentPage('home');
    setActiveTab('board');
    setCreateTaskStatus(null);
    setShowCreateWorkspace(false);
    setShowWorkspaceMembers(false);
  };

  // Authentication initialization screen
  if (initializing) {
    return (
      <div className="relative min-h-screen bg-[var(--app-bg)]">
        <div className="nebula-aurora-bg">
          <div className="nebula-blob-teal" />
          <div className="nebula-blob-magenta" />
          <div className="nebula-grid-overlay" />
        </div>

        <div className="relative z-10">
          <div className="h-16 border-b border-[var(--border-color)] bg-[var(--nav-bg)] backdrop-blur-xl" />

          <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
            <SummarySkeleton />
            <BoardSkeleton />
          </main>
        </div>
      </div>
    );
  }

  // Logged-out users see authentication
  if (!token || !user) {
    return <AuthPage />;
  }

  return (
    <div className="relative min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)] flex flex-col transition-colors duration-300">

      {/* Background */}
      <div className="nebula-aurora-bg">
        <div className="nebula-blob-teal" />
        <div className="nebula-blob-magenta" />
        <div className="nebula-grid-overlay" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">

        {/* Navigation */}
        <Navbar
          user={user}
          workspaces={workspaces}
          activeWorkspace={activeWorkspace}
          onSelectWorkspace={handleSelectWorkspace}
          activeTab={activeTab}
          onChangeTab={(tab) => {
            setActiveTab(tab);
            setCurrentPage('dashboard');
          }}
          socketConnected={socketConnected}
          onOpenNewTask={(status) => setCreateTaskStatus(status)}
          onOpenCreateWorkspace={() => setShowCreateWorkspace(true)}
          onOpenWorkspaceMembers={() => setShowWorkspaceMembers(true)}
          onLogout={handleLogout}
          currentPage={currentPage}
          onNavigateHome={() => setCurrentPage('home')}
          onNavigateProfile={() => setCurrentPage('profile')}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />

        {/* Main content */}
        <main className="flex-1 w-full">

          {currentPage === 'home' && (
            <HomePage
              onOpenWorkspace={handleOpenWorkspace}
              onCreateWorkspace={() => setShowCreateWorkspace(true)}
            />
          )}

          {currentPage === 'profile' && (
            <ProfilePage
              onBack={() => setCurrentPage('home')}
            />
          )}

          {currentPage === 'dashboard' && (
            <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">

              {!activeWorkspace && !workspacesLoading ? (
                <div className="nebula-glass-panel rounded-2xl p-12 text-center max-w-lg mx-auto mt-10">
                  <h2 className="text-xl font-display font-bold nebula-gradient-heading">
                    No workspace selected
                  </h2>

                  <p className="text-sm text-[var(--text-secondary)] mt-2 mb-6">
                    Create or select a workspace to start managing tasks.
                  </p>

                  <button
                    type="button"
                    onClick={() => setCurrentPage('home')}
                    className="px-5 py-2.5 nebula-gradient-btn text-sm font-semibold rounded-lg"
                  >
                    Back to Home
                  </button>
                </div>
              ) : (
                activeWorkspace && (
                  <>
                    <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <h1 className="text-xl sm:text-2xl font-display font-bold nebula-gradient-heading tracking-tight">
                          {activeWorkspace.name}
                        </h1>

                        <p className="text-xs text-[var(--text-secondary)] mt-1">
                          {activeTab === 'board'
                            ? 'Real-time Kanban command center across Pending, Processing, and Done stages'
                            : 'Team velocity, completion trends, and overdue risk telemetry'}
                        </p>
                      </div>
                    </div>

                    {tasksLoading && tasks.length === 0 ? (
                      <SummarySkeleton />
                    ) : (
                      <SummaryStrip tasks={tasks} />
                    )}

                    {activeTab === 'board' ? (
                      tasksLoading && tasks.length === 0 ? (
                        <BoardSkeleton />
                      ) : (
                        <KanbanBoard
                          tasks={tasks}
                          members={activeWorkspace.members || []}
                          filters={filters}
                          onChangeFilters={(patch) =>
                            dispatch(setFilters(patch))
                          }
                          onMoveTask={handleMoveTask}
                          onSelectTask={(id) =>
                            dispatch(setSelectedTaskId(id))
                          }
                          onOpenNewTask={(status) =>
                            setCreateTaskStatus(status)
                          }
                          onDeleteTask={(id) =>
                            dispatch(deleteTask(id))
                          }
                        />
                      )
                    ) : (
                      <AnalyticsDashboard
                        workspaceId={activeWorkspace.id}
                        taskCount={tasks.length}
                      />
                    )}
                  </>
                )
              )}
            </div>
          )}

        </main>

        {/* Footer */}
        <footer className="border-t border-[var(--border-color)] bg-[var(--nav-bg)] backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">

            <span>
              FlowBoard — Collaborative Kanban & Analytics
            </span>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setLegalModal('tos')}
                className="hover:text-[var(--accent-color)] transition-colors"
              >
                Terms of Service
              </button>

              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="hover:text-[var(--accent-secondary)] transition-colors"
              >
                Privacy Policy
              </button>
            </div>
          </div>
        </footer>

      </div>

      {/* Create task modal */}
      {createTaskStatus && activeWorkspace && (
        <TaskModal
          mode="create"
          initialStatus={createTaskStatus}
          workspaceId={activeWorkspace.id}
          members={activeWorkspace.members || []}
          currentUser={user}
          myRole={activeWorkspace.myRole}
          onClose={() => setCreateTaskStatus(null)}
        />
      )}

      {/* Edit task modal */}
      {selectedTask && activeWorkspace && (
        <TaskModal
          mode="edit"
          task={selectedTask}
          workspaceId={activeWorkspace.id}
          members={activeWorkspace.members || []}
          currentUser={user}
          myRole={activeWorkspace.myRole}
          onClose={() => dispatch(setSelectedTaskId(null))}
        />
      )}

      {/* Create workspace modal */}
      {showCreateWorkspace && (
        <CreateWorkspaceModal
          onClose={() => setShowCreateWorkspace(false)}
        />
      )}

      {/* Workspace members modal */}
      {showWorkspaceMembers && activeWorkspace && (
        <WorkspaceMembersModal
          workspace={activeWorkspace}
          onClose={() => setShowWorkspaceMembers(false)}
        />
      )}

      {/* Legal modal */}
      {legalModal && (
        <LegalModal
          section={legalModal}
          onClose={() => setLegalModal(null)}
        />
      )}

    </div>
  );
}
