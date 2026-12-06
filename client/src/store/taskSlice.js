import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../api/client';

export const fetchTasks = createAsyncThunk(
  'tasks/fetchAll',
  async (workspaceId, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get(`/workspaces/${workspaceId}/tasks`);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load tasks');
    }
  }
);

export const createTask = createAsyncThunk(
  'tasks/create',
  async ({ workspaceId, ...payload }, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post(`/workspaces/${workspaceId}/tasks`, payload);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create task');
    }
  }
);

export const updateTask = createAsyncThunk(
  'tasks/update',
  async ({ taskId, ...payload }, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.put(`/tasks/${taskId}`, payload);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update task');
    }
  }
);

export const deleteTask = createAsyncThunk(
  'tasks/delete',
  async (taskId, { rejectWithValue }) => {
    try {
      await apiClient.delete(`/tasks/${taskId}`);
      return taskId;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete task');
    }
  }
);

export const addSubtask = createAsyncThunk(
  'tasks/addSubtask',
  async ({ taskId, title }, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post(`/tasks/${taskId}/subtasks`, { title });
      return { taskId, subtask: data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to add subtask');
    }
  }
);

export const toggleSubtask = createAsyncThunk(
  'tasks/toggleSubtask',
  async ({ taskId, subtaskId, isCompleted }, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.patch(`/tasks/${taskId}/subtasks/${subtaskId}`, {
        isCompleted,
      });
      return { taskId, subtask: data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update subtask');
    }
  }
);

export const deleteSubtask = createAsyncThunk(
  'tasks/deleteSubtask',
  async ({ taskId, subtaskId }, { rejectWithValue }) => {
    try {
      await apiClient.delete(`/tasks/${taskId}/subtasks/${subtaskId}`);
      return { taskId, subtaskId };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete subtask');
    }
  }
);

export const addComment = createAsyncThunk(
  'tasks/addComment',
  async ({ taskId, content }, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post(`/tasks/${taskId}/comments`, { content });
      return { taskId, comment: data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to post comment');
    }
  }
);

export const deleteComment = createAsyncThunk(
  'tasks/deleteComment',
  async ({ taskId, commentId }, { rejectWithValue }) => {
    try {
      await apiClient.delete(`/tasks/${taskId}/comments/${commentId}`);
      return { taskId, commentId };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to delete comment');
    }
  }
);

function upsertTask(items, incoming) {
  const index = items.findIndex((t) => t.id === incoming.id);
  if (index !== -1) {
    items[index] = incoming;
  } else {
    items.push(incoming);
  }
}

const taskSlice = createSlice({
  name: 'tasks',
  initialState: {
    items: [],
    loading: false,
    error: null,
    selectedTaskId: null,
    filters: {
      search: '',
      priority: 'All',
      assigneeId: 'All',
    },
  },
  reducers: {
    setSelectedTaskId(state, action) {
      state.selectedTaskId = action.payload;
    },
    setFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearTasks(state) {
      state.items = [];
      state.loading = false;
      state.error = null;
      state.selectedTaskId = null;
    },
    optimisticMoveTask(state, action) {
      const { taskId, sourceStatus, destinationStatus, destinationIndex } = action.payload;
      const movedTask = state.items.find((t) => t.id === taskId);
      if (!movedTask) return;

      const sourceCol = state.items
        .filter((t) => t.status === sourceStatus && t.id !== taskId)
        .sort((a, b) => a.order - b.order);

      if (sourceStatus === destinationStatus) {
        sourceCol.splice(destinationIndex, 0, movedTask);
        sourceCol.forEach((t, idx) => {
          t.order = idx;
        });
      } else {
        sourceCol.forEach((t, idx) => {
          t.order = idx;
        });

        const destCol = state.items
          .filter((t) => t.status === destinationStatus && t.id !== taskId)
          .sort((a, b) => a.order - b.order);

        movedTask.status = destinationStatus;
        destCol.splice(destinationIndex, 0, movedTask);
        destCol.forEach((t, idx) => {
          t.order = idx;
        });
      }
    },
    rollbackTasks(state, action) {
      state.items = action.payload;
    },
    socketTaskCreated(state, action) {
      upsertTask(state.items, action.payload);
    },
    socketTaskUpdated(state, action) {
      upsertTask(state.items, action.payload);
    },
    socketTasksReordered(state, action) {
      const { updates = [] } = action.payload || {};
      for (const u of updates) {
        const found = state.items.find((t) => t.id === u.id);
        if (found) {
          found.status = u.status;
          found.order = u.order;
        }
      }
    },
    socketTaskDeleted(state, action) {
      const deletedId = action.payload?.id || action.payload;
      state.items = state.items.filter((t) => t.id !== deletedId);
      if (state.selectedTaskId === deletedId) {
        state.selectedTaskId = null;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createTask.fulfilled, (state, action) => {
        upsertTask(state.items, action.payload);
      })
      .addCase(updateTask.fulfilled, (state, action) => {
        upsertTask(state.items, action.payload);
      })
      .addCase(deleteTask.fulfilled, (state, action) => {
        state.items = state.items.filter((t) => t.id !== action.payload);
        if (state.selectedTaskId === action.payload) {
          state.selectedTaskId = null;
        }
      })
      .addCase(addSubtask.fulfilled, (state, action) => {
        const task = state.items.find((t) => t.id === action.payload.taskId);
        if (task) {
          task.subtasks = task.subtasks || [];
          if (!task.subtasks.some((s) => s.id === action.payload.subtask.id)) {
            task.subtasks.push(action.payload.subtask);
          }
        }
      })
      .addCase(toggleSubtask.fulfilled, (state, action) => {
        const task = state.items.find((t) => t.id === action.payload.taskId);
        if (task && task.subtasks) {
          const idx = task.subtasks.findIndex((s) => s.id === action.payload.subtask.id);
          if (idx !== -1) task.subtasks[idx] = action.payload.subtask;
        }
      })
      .addCase(deleteSubtask.fulfilled, (state, action) => {
        const task = state.items.find((t) => t.id === action.payload.taskId);
        if (task && task.subtasks) {
          task.subtasks = task.subtasks.filter((s) => s.id !== action.payload.subtaskId);
        }
      })
      .addCase(addComment.fulfilled, (state, action) => {
        const task = state.items.find((t) => t.id === action.payload.taskId);
        if (task) {
          task.comments = task.comments || [];
          if (!task.comments.some((c) => c.id === action.payload.comment.id)) {
            task.comments.push(action.payload.comment);
          }
        }
      })
      .addCase(deleteComment.fulfilled, (state, action) => {
        const task = state.items.find((t) => t.id === action.payload.taskId);
        if (task && task.comments) {
          task.comments = task.comments.filter((c) => c.id !== action.payload.commentId);
        }
      });
  },
});

export const {
  setSelectedTaskId,
  setFilters,
  clearTasks,
  optimisticMoveTask,
  rollbackTasks,
  socketTaskCreated,
  socketTaskUpdated,
  socketTasksReordered,
  socketTaskDeleted,
} = taskSlice.actions;

export default taskSlice.reducer;
