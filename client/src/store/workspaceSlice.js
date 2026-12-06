
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../api/client';

// Fetch all workspaces
export const fetchWorkspaces = createAsyncThunk(
  'workspaces/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get('/workspaces');
      return data;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || 'Failed to load workspaces'
      );
    }
  }
);

// Create workspace
export const createWorkspace = createAsyncThunk(
  'workspaces/create',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post('/workspaces', payload);
      return data;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || 'Failed to create workspace'
      );
    }
  }
);

// Invite member
export const inviteMember = createAsyncThunk(
  'workspaces/inviteMember',
  async ({ workspaceId, email, role }, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.post(
        `/workspaces/${workspaceId}/invite`,
        { email, role }
      );

      return { workspaceId, member: data };
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || 'Failed to invite member'
      );
    }
  }
);

// Update member role
export const updateMemberRole = createAsyncThunk(
  'workspaces/updateMemberRole',
  async ({ workspaceId, userId, role }, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.patch(
        `/workspaces/${workspaceId}/members/${userId}`,
        { role }
      );

      return { workspaceId, member: data };
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || 'Failed to update role'
      );
    }
  }
);

// Remove member
export const removeMember = createAsyncThunk(
  'workspaces/removeMember',
  async ({ workspaceId, userId }, { rejectWithValue }) => {
    try {
      await apiClient.delete(
        `/workspaces/${workspaceId}/members/${userId}`
      );

      return { workspaceId, userId };
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || 'Failed to remove member'
      );
    }
  }
);

// Fetch workspace analytics
export const fetchAnalytics = createAsyncThunk(
  'workspaces/fetchAnalytics',
  async (workspaceId, { rejectWithValue }) => {
    try {
      const { data } = await apiClient.get(
        `/workspaces/${workspaceId}/analytics`
      );

      return data;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || 'Failed to load analytics'
      );
    }
  }
);

const workspaceSlice = createSlice({
  name: 'workspaces',

  initialState: {
    list: [],
    activeWorkspaceId: localStorage.getItem('kanban_workspace_id') || null,
    analytics: null,
    loading: false,
    analyticsLoading: false,
    error: null,
  },

  reducers: {
    // Set active workspace
    setActiveWorkspaceId(state, action) {
      state.activeWorkspaceId = action.payload;

      if (action.payload) {
        localStorage.setItem('kanban_workspace_id', action.payload);
      } else {
        localStorage.removeItem('kanban_workspace_id');
      }
    },

    // Clear workspace error
    clearWorkspaceError(state) {
      state.error = null;
    },

    // Reset workspace state during logout
    resetWorkspaces(state) {
      state.list = [];
      state.activeWorkspaceId = null;
      state.analytics = null;
      state.loading = false;
      state.analyticsLoading = false;
      state.error = null;

      localStorage.removeItem('kanban_workspace_id');
    },
  },

  extraReducers: (builder) => {
    builder

      // Fetch workspaces
      .addCase(fetchWorkspaces.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchWorkspaces.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;

        const exists = action.payload.some(
          (workspace) => workspace.id === state.activeWorkspaceId
        );

        if (!exists) {
          state.activeWorkspaceId = action.payload[0]?.id || null;

          if (state.activeWorkspaceId) {
            localStorage.setItem(
              'kanban_workspace_id',
              state.activeWorkspaceId
            );
          } else {
            localStorage.removeItem('kanban_workspace_id');
          }
        }
      })

      .addCase(fetchWorkspaces.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Create workspace
      .addCase(createWorkspace.fulfilled, (state, action) => {
        const exists = state.list.some(
          (workspace) => workspace.id === action.payload.id
        );

        if (!exists) {
          state.list.push(action.payload);
        }

        state.activeWorkspaceId = action.payload.id;

        localStorage.setItem(
          'kanban_workspace_id',
          action.payload.id
        );
      })

      // Invite member
      .addCase(inviteMember.fulfilled, (state, action) => {
        const workspace = state.list.find(
          (w) => w.id === action.payload.workspaceId
        );

        if (workspace) {
          workspace.members = workspace.members || [];

          const exists = workspace.members.some(
            (member) =>
              member.userId === action.payload.member.userId
          );

          if (!exists) {
            workspace.members.push(action.payload.member);
          }
        }
      })

      // Update member role
      .addCase(updateMemberRole.fulfilled, (state, action) => {
        const workspace = state.list.find(
          (w) => w.id === action.payload.workspaceId
        );

        if (workspace && workspace.members) {
          const index = workspace.members.findIndex(
            (member) =>
              member.userId === action.payload.member.userId
          );

          if (index !== -1) {
            workspace.members[index] = action.payload.member;
          }
        }
      })

      // Remove member
      .addCase(removeMember.fulfilled, (state, action) => {
        const workspace = state.list.find(
          (w) => w.id === action.payload.workspaceId
        );

        if (workspace && workspace.members) {
          workspace.members = workspace.members.filter(
            (member) => member.userId !== action.payload.userId
          );
        }
      })

      // Fetch analytics
      .addCase(fetchAnalytics.pending, (state) => {
        state.analyticsLoading = true;
      })

      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        state.analyticsLoading = false;
        state.analytics = action.payload;
      })

      .addCase(fetchAnalytics.rejected, (state) => {
        state.analyticsLoading = false;
      });
  },
});

export const {
  setActiveWorkspaceId,
  clearWorkspaceError,
  resetWorkspaces,
} = workspaceSlice.actions;

export default workspaceSlice.reducer;
