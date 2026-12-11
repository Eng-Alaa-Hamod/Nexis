import { getAuthConfig } from "@/utils/getAuthConfig";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const API_URL = import.meta.env.VITE_BACK_END_URL ?? "http://localhost:5000/api";

const updateLoadingState = (state) => {
    state.isLoading = state.isLoadingRequests
        || state.isLoadingFollowers
        || state.isLoadingFollowing
        || state.isLoadingStatus
        || state.isActionLoading;
};

export const getFollowRequests = createAsyncThunk(
    "follow/getFollowRequests",
    async ({ page = 1 } = {}, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/users/follow-requests?${params}`,
                getAuthConfig(token)
            );
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch follow requests"));
        }
    }
);

export const getFollowers = createAsyncThunk(
    "follow/getFollowers",
    async ({ userId, page = 1 }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/users/${userId}/followers?${params}`,
                getAuthConfig(token)
            );
            return { userId, ...res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch followers"));
        }
    }
);

export const getFollowing = createAsyncThunk(
    "follow/getFollowing",
    async ({ userId, page = 1 }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/users/${userId}/following?${params}`,
                getAuthConfig(token)
            );
            return { userId, ...res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch following"));
        }
    }
);

export const checkFollowStatus = createAsyncThunk(
    "follow/checkFollowStatus",
    async ({ userId }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.get(
                `${API_URL}/api/users/${userId}/follow/status`,
                getAuthConfig(token)
            );
            return { userId, status: res.data.data.status };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to check follow status"));
        }
    }
);

export const followUser = createAsyncThunk(
    "follow/followUser",
    async ({ userId }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.post(
                `${API_URL}/api/users/${userId}/follow`,
                {},
                getAuthConfig(token)
            );
            return {
                userId,
                status: res.data.data.status === "PENDING" ? "REQUESTED" : "FOLLOWING"
            };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to follow user"));
        }
    }
);

export const unfollowUser = createAsyncThunk(
    "follow/unfollowUser",
    async ({ userId }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            await axios.delete(
                `${API_URL}/api/users/${userId}/follow`,
                getAuthConfig(token)
            );
            return { userId, status: "NONE" };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to unfollow user"));
        }
    }
);

export const acceptFollowRequest = createAsyncThunk(
    "follow/acceptFollowRequest",
    async ({ userId }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.patch(
                `${API_URL}/api/users/follow-requests/${userId}`,
                {},
                getAuthConfig(token)
            );
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to accept follow request"));
        }
    }
);

export const rejectFollowRequest = createAsyncThunk(
    "follow/rejectFollowRequest",
    async ({ userId }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.delete(
                `${API_URL}/api/users/follow-requests/${userId}`,
                getAuthConfig(token)
            );
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to reject follow request"));
        }
    }
);

const followSlice = createSlice({
    name: "follow",
    initialState: {
        requests: [],
        followers: [],
        following: [],
        requestsPage: 0,
        requestsRequestedPage: 1,
        hasMoreRequests: false,
        followersPage: 0,
        followersRequestedPage: 1,
        hasMoreFollowers: false,
        followingPage: 0,
        followingRequestedPage: 1,
        hasMoreFollowing: false,
        followStatuses: {},
        isLoading: false,
        isLoadingRequests: false,
        isLoadingFollowers: false,
        isLoadingFollowing: false,
        isLoadingStatus: false,
        isActionLoading: false,
        error: null
    },
    reducers: {
        clearFollowError: (state) => {
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getFollowRequests.pending, (state, action) => {
                state.isLoadingRequests = true;
                state.error = null;
                state.requestsRequestedPage = action.meta.arg?.page ?? 1;
                if ((action.meta.arg?.page ?? 1) === 1) {
                    state.requests = [];
                    state.requestsPage = 0;
                    state.hasMoreRequests = false;
                }
                updateLoadingState(state);
            })
            .addCase(getFollowRequests.fulfilled, (state, action) => {
                state.isLoadingRequests = false;
                state.requests = action.payload.page > 1
                    ? [...state.requests, ...action.payload.requests]
                    : action.payload.requests;
                state.requestsPage = action.payload.page;
                state.hasMoreRequests = action.payload.hasMore;
                updateLoadingState(state);
            })
            .addCase(getFollowRequests.rejected, (state, action) => {
                state.isLoadingRequests = false;
                state.error = action.payload;
                updateLoadingState(state);
            })
            
            .addCase(getFollowers.pending, (state, action) => {
                state.isLoadingFollowers = true;
                state.error = null;
                state.followersRequestedPage = action.meta.arg.page ?? 1;
                if (action.meta.arg.page === 1) {
                    state.followers = [];
                    state.followersPage = 0;
                    state.hasMoreFollowers = false;
                }
                updateLoadingState(state);
            })
            .addCase(getFollowers.fulfilled, (state, action) => {
                state.isLoadingFollowers = false;
                state.followers = action.payload.page > 1
                    ? [...state.followers, ...action.payload.followers]
                    : action.payload.followers;
                state.followersPage = action.payload.page;
                state.hasMoreFollowers = action.payload.hasMore;
                updateLoadingState(state);
            })
            .addCase(getFollowers.rejected, (state, action) => {
                state.isLoadingFollowers = false;
                state.error = action.payload;
                updateLoadingState(state);
            })

            .addCase(getFollowing.pending, (state, action) => {
                state.isLoadingFollowing = true;
                state.error = null;
                state.followingRequestedPage = action.meta.arg.page ?? 1;
                if (action.meta.arg.page === 1) {
                    state.following = [];
                    state.followingPage = 0;
                    state.hasMoreFollowing = false;
                }
                updateLoadingState(state);
            })
            .addCase(getFollowing.fulfilled, (state, action) => {
                state.isLoadingFollowing = false;
                state.following = action.payload.page > 1
                    ? [...state.following, ...action.payload.following]
                    : action.payload.following;
                state.followingPage = action.payload.page;
                state.hasMoreFollowing = action.payload.hasMore;
                updateLoadingState(state);
            })
            .addCase(getFollowing.rejected, (state, action) => {
                state.isLoadingFollowing = false;
                state.error = action.payload;
                updateLoadingState(state);
            })

            .addCase(checkFollowStatus.pending, (state) => {
                state.isLoadingStatus = true;
                state.error = null;
                updateLoadingState(state);
            })
            .addCase(checkFollowStatus.fulfilled, (state, action) => {
                state.isLoadingStatus = false;
                state.followStatuses[action.payload.userId] = action.payload.status;
                updateLoadingState(state);
            })
            .addCase(checkFollowStatus.rejected, (state, action) => {
                state.isLoadingStatus = false;
                state.error = action.payload;
                updateLoadingState(state);
            })

            .addCase(followUser.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
                updateLoadingState(state);
            })
            .addCase(followUser.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.followStatuses[action.payload.userId] = action.payload.status;
                updateLoadingState(state);
            })
            .addCase(followUser.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
                updateLoadingState(state);
            })

            .addCase(unfollowUser.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
                updateLoadingState(state);
            })
            .addCase(unfollowUser.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.followStatuses[action.payload.userId] = action.payload.status;
                updateLoadingState(state);
            })
            .addCase(unfollowUser.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
                updateLoadingState(state);
            })
            
            .addCase(acceptFollowRequest.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
                updateLoadingState(state);
            })
            .addCase(acceptFollowRequest.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.requests = state.requests.filter(
                    (request) => request.follower.id !== action.payload.followerId
                );
                updateLoadingState(state);
            })
            .addCase(acceptFollowRequest.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
                updateLoadingState(state);
            })
            
            .addCase(rejectFollowRequest.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
                updateLoadingState(state);
            })
            .addCase(rejectFollowRequest.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.requests = state.requests.filter(
                    (request) => request.follower.id !== action.payload.followerId
                );
                updateLoadingState(state);
            })
            .addCase(rejectFollowRequest.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
                updateLoadingState(state);
            });
    }
});

export const { clearFollowError } = followSlice.actions;
export default followSlice.reducer;
