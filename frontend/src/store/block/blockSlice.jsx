import { getAuthConfig } from "@/utils/getAuthConfig";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const API_URL =
  import.meta.env.VITE_BACK_END_URL ||
  "http://localhost:5000";

export const getBlockedUsers = createAsyncThunk(
    "block/getBlockedUsers",
    async ({ page = 1 } = {}, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/blocks/blocked-users?${params}`,
                getAuthConfig(token)
            );
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch blocked users"));
        }
    }
);

export const blockUser = createAsyncThunk(
    "block/blockUser",
    async ({ userId }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.post(
                `${API_URL}/api/blocks/${userId}/block`,
                {},
                getAuthConfig(token)
            );
            return res.data.data.blockedUserId;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to block user"));
        }
    }
);

export const unblockUser = createAsyncThunk(
    "block/unblockUser",
    async ({ userId }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.delete(
                `${API_URL}/api/blocks/${userId}/block`,
                getAuthConfig(token)
            );
            return res.data.data.unblockedUserId;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to unblock user"));
        }
    }
);

const blockSlice = createSlice({
    name: "block",
    initialState: {
        blockedUserIds: [],
        blockedUsers: [],
        blockedUsersPage: 0,
        blockedUsersRequestedPage: 1,
        hasMoreBlockedUsers: false,
        isLoadingBlockedUsers: false,
        isBlocking: false,
        isUnblocking: false,
        error: null
    },
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(getBlockedUsers.pending, (state, action) => {
                state.isLoadingBlockedUsers = true;
                state.error = null;
                state.blockedUsersRequestedPage = action.meta.arg?.page ?? 1;
                if (action.meta.arg?.page === 1) {
                    state.blockedUsers = [];
                    state.blockedUserIds = [];
                    state.blockedUsersPage = 0;
                    state.hasMoreBlockedUsers = false;
                }
            })
            .addCase(getBlockedUsers.fulfilled, (state, action) => {
                state.isLoadingBlockedUsers = false;
                state.blockedUsers = action.payload.page > 1
                    ? [...state.blockedUsers, ...action.payload.blockedUsers]
                    : action.payload.blockedUsers;
                state.blockedUsersPage = action.payload.page;
                state.hasMoreBlockedUsers = action.payload.hasMore;
                state.blockedUserIds = state.blockedUsers.map((user) => user.id);
            })
            .addCase(getBlockedUsers.rejected, (state, action) => {
                state.isLoadingBlockedUsers = false;
                state.error = action.payload;
            })
            .addCase(blockUser.pending, (state) => {
                state.isBlocking = true;
                state.error = null;
            })
            .addCase(blockUser.fulfilled, (state, action) => {
                state.isBlocking = false;
                if (!state.blockedUserIds.includes(action.payload)) {
                    state.blockedUserIds.push(action.payload);
                }
            })
            .addCase(blockUser.rejected, (state, action) => {
                state.isBlocking = false;
                state.error = action.payload;
            })
            
            .addCase(unblockUser.pending, (state) => {
                state.isUnblocking = true;
                state.error = null;
            })
            .addCase(unblockUser.fulfilled, (state, action) => {
                state.isUnblocking = false;
                state.blockedUserIds = state.blockedUserIds.filter(
                    (userId) => userId !== action.payload
                );
                state.blockedUsers = state.blockedUsers.filter(
                    (user) => user.id !== action.payload
                );
            })
            .addCase(unblockUser.rejected, (state, action) => {
                state.isUnblocking = false;
                state.error = action.payload;
            });
    }
});

export default blockSlice.reducer;