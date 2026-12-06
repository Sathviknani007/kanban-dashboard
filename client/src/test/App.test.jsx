import React from 'react';
import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../store/authSlice';
import workspaceReducer from '../store/workspaceSlice';
import taskReducer, {
  optimisticMoveTask,
  socketTaskCreated,
  socketTaskUpdated,
  socketTaskDeleted,
} from '../store/taskSlice';
import SummaryStrip from '../components/SummaryStrip';
import KanbanBoard from '../components/KanbanBoard';
import AuthPage from '../components/AuthPage';
import { SummarySkeleton, BoardSkeleton } from '../components/Skeletons';
import { computeTaskSummary, isTaskOverdue } from '../utils/taskHelpers';

describe('Task helpers & overdue UTC logic', () => {
  test('excludes Done tasks from overdue calculation', () => {
    const now = new Date('2026-12-06T12:00:00.000Z');
    const overduePending = {
      status: 'Pending',
      dueDate: '2026-12-05T23:59:59.000Z',
    };
    const pastDueDone = {
      status: 'Done',
      dueDate: '2026-12-01T00:00:00.000Z',
    };

    expect(isTaskOverdue(overduePending, now)).toBe(true);
    expect(isTaskOverdue(pastDueDone, now)).toBe(false);

    const summary = computeTaskSummary([overduePending, pastDueDone], now);
    expect(summary.totalTasks).toBe(2);
    expect(summary.completedTasks).toBe(1);
    expect(summary.pendingTasks).toBe(1);
    expect(summary.overdueTasks).toBe(1);
    expect(summary.completionPercentage).toBe(50);
  });
});

describe('Redux taskSlice optimistic & socket reducers', () => {
  test('handles optimisticMoveTask and Socket.io events', () => {
    const store = configureStore({
      reducer: {
        auth: authReducer,
        workspaces: workspaceReducer,
        tasks: taskReducer,
      },
    });

    store.dispatch(
      socketTaskCreated({ id: 't1', title: 'Alpha', status: 'Pending', order: 0 })
    );
    store.dispatch(
      socketTaskCreated({ id: 't2', title: 'Beta', status: 'Pending', order: 1 })
    );
    expect(store.getState().tasks.items).toHaveLength(2);

    store.dispatch(
      optimisticMoveTask({
        taskId: 't1',
        sourceStatus: 'Pending',
        destinationStatus: 'Processing',
        sourceIndex: 0,
        destinationIndex: 0,
      })
    );

    const moved = store.getState().tasks.items.find((t) => t.id === 't1');
    expect(moved.status).toBe('Processing');
    expect(moved.order).toBe(0);

    store.dispatch(
      socketTaskUpdated({ id: 't1', title: 'Alpha Updated', status: 'Done', order: 0 })
    );
    expect(store.getState().tasks.items.find((t) => t.id === 't1').title).toBe(
      'Alpha Updated'
    );

    store.dispatch(socketTaskDeleted({ id: 't2' }));
    expect(store.getState().tasks.items).toHaveLength(1);
  });
});

describe('SummaryStrip & KanbanBoard rendering', () => {
  test('renders Pending, Processing, and Done columns with tasks and summary KPIs', () => {
    const tasks = [
      {
        id: 'task-1',
        title: 'Setup PostgreSQL',
        description: '<p>Create schema</p>',
        status: 'Pending',
        priority: 'High',
        order: 0,
        subtasks: [{ id: 's1', title: 'Init', isCompleted: true }],
        comments: [],
      },
      {
        id: 'task-2',
        title: 'Build Socket Sync',
        description: '',
        status: 'Processing',
        priority: 'Urgent',
        order: 0,
        subtasks: [],
        comments: [],
      },
      {
        id: 'task-3',
        title: 'Ship Auth',
        description: '',
        status: 'Done',
        priority: 'Medium',
        order: 0,
        subtasks: [],
        comments: [],
      },
    ];

    const store = configureStore({
      reducer: {
        auth: authReducer,
        workspaces: workspaceReducer,
        tasks: taskReducer,
      },
    });

    render(
      <Provider store={store}>
        <SummaryStrip tasks={tasks} />
        <KanbanBoard
          tasks={tasks}
          members={[]}
          filters={{ search: '', priority: 'All', assigneeId: 'All' }}
          onChangeFilters={() => {}}
          onMoveTask={() => {}}
          onSelectTask={() => {}}
          onOpenNewTask={() => {}}
          onDeleteTask={() => {}}
        />
      </Provider>
    );

    expect(screen.getByTestId('column-Pending')).toBeInTheDocument();
    expect(screen.getByTestId('column-Processing')).toBeInTheDocument();
    expect(screen.getByTestId('column-Done')).toBeInTheDocument();
    expect(screen.getByText('Setup PostgreSQL')).toBeInTheDocument();
    expect(screen.getByText('Build Socket Sync')).toBeInTheDocument();
    expect(screen.getByText('Ship Auth')).toBeInTheDocument();
    expect(screen.getByText('33.3%')).toBeInTheDocument();
  });

  test('renders skeleton loaders and AuthPage with Terms of Service and Privacy Policy links', () => {
    const store = configureStore({
      reducer: {
        auth: authReducer,
        workspaces: workspaceReducer,
        tasks: taskReducer,
      },
    });

    render(
      <Provider store={store}>
        <SummarySkeleton />
        <BoardSkeleton />
        <AuthPage />
      </Provider>
    );

    expect(screen.getByLabelText('Loading summary')).toBeInTheDocument();
    expect(screen.getByLabelText('Loading board')).toBeInTheDocument();
    expect(screen.getByText('Terms of Service')).toBeInTheDocument();
    expect(screen.getByText('Privacy Policy')).toBeInTheDocument();
  });
});
