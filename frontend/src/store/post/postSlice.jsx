import { getAuthConfig } from "@/utils/getAuthConfig";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { blockUser } from "../block/blockSlice";

const API_URL =
  import.meta.env.VITE_BACK_END_URL ||
  "http://localhost:5000";

const appendOptional = (formData, key, value) => {
    if (value !== undefined && value !== null) formData.append(key, value);
};

export const getFeed = createAsyncThunk(
    "post/getFeed",
    async (_, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.get(`${API_URL}/api/posts/feed`, getAuthConfig(token));
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch feed"));
        }
    },
    {
        condition: (_, { getState }) => !getState().post.isFeedLoading
    }
);

export const getUserPosts = createAsyncThunk(
    "post/getUserPosts",
    async ({ userId, page = 1 }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/posts/get-user-posts/${userId}?${params}`,
                getAuthConfig(token)
            );
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch user posts"));
        }
    }
);

export const getPostById = createAsyncThunk(
    "post/getPostById",
    async (id, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.get(`${API_URL}/api/posts/get-post/${id}`, getAuthConfig(token));
            return res.data.data.post;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch post"));
        }
    }
);

export const getPostByTitle = createAsyncThunk(
    "post/getPostByTitle",
    async ({ title, page = 1 }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.get(
                `${API_URL}/api/posts/get-post-by-title/${encodeURIComponent(title)}?page=${page}`,
                getAuthConfig(token)
            );
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to search posts"));
        }
    }
);

export const addPost = createAsyncThunk(
    "post/addPost",
    async ({ title, content, images, videos, image, video }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const imageFiles = images ?? (image ? [image] : []);
            const videoFiles = videos ?? (video ? [video] : []);
            const formData = new FormData();

            formData.append("title", title);
            formData.append("content", content);

            imageFiles.forEach((file) => formData.append("image", file));
            videoFiles.forEach((file) => formData.append("video", file));

            const url = videoFiles.length
                ? `${API_URL}/api/posts/add-post/video`
                : `${API_URL}/api/posts/add-post`;
            const res = await axios.post(url, formData, getAuthConfig(token));
            return res.data.data.post;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to create post"));
        }
    }
);

export const updatePost = createAsyncThunk(
    "post/updatePost",
    async ({ id, title, content, images, videos, image, video }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;

            const imageFiles = images ?? (image ? [image] : []);
            const videoFiles = videos ?? (video ? [video] : []);
            const formData = new FormData();

            appendOptional(formData, "title", title);
            appendOptional(formData, "content", content);
            imageFiles.forEach((file) => formData.append("image", file));
            videoFiles.forEach((file) => formData.append("video", file));

            const url = videoFiles.length
                ? `${API_URL}/api/posts/update-post/${id}/video`
                : `${API_URL}/api/posts/update-post/${id}`;
            const res = await axios.put(url, formData, getAuthConfig(token));
            return res.data.data.post;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update post"));
        }
    }
);

export const deletePost = createAsyncThunk(
    "post/deletePost",
    async (id, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            await axios.delete(`${API_URL}/api/posts/delete-post/${id}`, getAuthConfig(token));
            return id;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to delete post"));
        }
    }
);

export const toggleLikePost = createAsyncThunk(
    "post/toggleLikePost",
    async (id, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.post(
                `${API_URL}/api/posts/toggle-like-post/${id}`,
                {},
                getAuthConfig(token)
            );
            return { postId: id, ...res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update post like"));
        }
    }
);

export const getPostLikes = createAsyncThunk(
    "post/getPostLikes",
    async ({ postId, page = 1 }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/posts/get-post/${postId}/likes?${params}`,
                getAuthConfig(token)
            );
            return { postId, ...res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch post likes"));
        }
    }
);

const replacePost = (posts, updatedPost) =>
    posts.map((post) => (post.id === updatedPost.id ? updatedPost : post));

const postSlice = createSlice({
    name: "post",
    initialState: {
        feed: [],
        feedHasMore: false,
        feedError: null,
        userPosts: [],
        userPostsTotal: 0,
        userPostsPage: 0,
        userPostsRequestedPage: 1,
        hasMoreUserPosts: false,
        isUserPostsLoading: false,
        userPostsError: null,
        selectedPost: null,
        postLikes: {},
        isFeedLoading: false,
        isLoading: false,
        isActionLoading: false,
        error: null
    },
    reducers: {
        clearPostError: (state) => { state.error = null; },
        clearSelectedPost: (state) => { state.selectedPost = null; }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getFeed.pending, (state) => {
                state.isFeedLoading = true;
                state.isLoading = true;
                state.feedError = null;
            })
            .addCase(getFeed.fulfilled, (state, action) => {
                state.isFeedLoading = false;
                state.isLoading = false;
                const feedById = new Map(state.feed.map((post) => [post.id, post]));
                action.payload.rankedPosts.forEach((post) => feedById.set(post.id, post));
                state.feed = Array.from(feedById.values());
                state.feedHasMore = action.payload.hasMore;
                state.feedError = null;
            })
            .addCase(getFeed.rejected, (state, action) => {
                state.isFeedLoading = false;
                state.isLoading = false;
                state.feedError = action.payload;
            })

            .addCase(getUserPosts.pending, (state, action) => {
                state.userPostsRequestedPage = action.meta.arg.page ?? 1;
                if (action.meta.arg.page === 1) {
                    state.userPosts = [];
                    state.userPostsTotal = 0;
                    state.userPostsPage = 0;
                    state.hasMoreUserPosts = false;
                }
                state.isUserPostsLoading = true;
                state.userPostsError = null;
            })
            .addCase(getUserPosts.fulfilled, (state, action) => {
                state.isUserPostsLoading = false;
                state.userPosts = action.payload.page > 1
                    ? [...state.userPosts, ...action.payload.posts]
                    : action.payload.posts;
                state.userPostsTotal = action.payload.total;
                state.userPostsPage = action.payload.page;
                state.hasMoreUserPosts = action.payload.hasMore;
            })
            .addCase(getUserPosts.rejected, (state, action) => {
                state.isUserPostsLoading = false;
                state.userPostsError = action.payload;
            })

            .addCase(getPostById.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(getPostById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedPost = action.payload;
            })
            .addCase(getPostById.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            .addCase(getPostByTitle.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(getPostByTitle.fulfilled, (state) => {
                state.isLoading = false;
            })
            .addCase(getPostByTitle.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            .addCase(addPost.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(addPost.fulfilled, (state) => {
                state.isActionLoading = false;
            })
            .addCase(addPost.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            .addCase(updatePost.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(updatePost.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.feed = replacePost(state.feed, action.payload);
                state.userPosts = replacePost(state.userPosts, action.payload);
                if (state.selectedPost?.id === action.payload.id) state.selectedPost = action.payload;
            })
            .addCase(updatePost.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            .addCase(deletePost.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(deletePost.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.feed = state.feed.filter((post) => post.id !== action.payload);
                const userPostsLength = state.userPosts.length;
                state.userPosts = state.userPosts.filter((post) => post.id !== action.payload);
                if (state.userPosts.length < userPostsLength) {
                    state.userPostsTotal = Math.max(0, state.userPostsTotal - 1);
                }
                if (state.selectedPost?.id === action.payload) state.selectedPost = null;
            })
            .addCase(deletePost.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            .addCase(toggleLikePost.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(toggleLikePost.fulfilled, (state, action) => {
                state.isActionLoading = false;
                [
                    state.feed,
                    state.userPosts
                ].forEach((list) => {
                    list.forEach((post) => {
                        if (post.id === action.payload.postId) {
                            post.isLiked = action.payload.isLiked;
                            if (post._count) post._count.likes = action.payload.total;
                        }
                    });
                });
                if (state.selectedPost?.id === action.payload.postId) {
                    state.selectedPost.isLiked = action.payload.isLiked;
                    if (state.selectedPost._count) {
                        state.selectedPost._count.likes = action.payload.total;
                    }
                }
            })
            .addCase(toggleLikePost.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            .addCase(getPostLikes.pending, (state, action) => {
                const { postId, page = 1 } = action.meta.arg;
                state.postLikes[postId] = {
                    ...state.postLikes[postId],
                    requestedPage: page,
                    isLoading: true,
                    error: null
                };
            })
            .addCase(getPostLikes.fulfilled, (state, action) => {
                const previous = state.postLikes[action.payload.postId]?.likes ?? [];
                state.postLikes[action.payload.postId] = {
                    likes: action.payload.page > 1
                        ? [...previous, ...action.payload.likes]
                        : action.payload.likes,
                    total: action.payload.total,
                    page: action.payload.page,
                    requestedPage: action.payload.page,
                    hasMore: action.payload.hasMore,
                    isLoading: false,
                    error: null
                };
            })
            .addCase(getPostLikes.rejected, (state, action) => {
                const postId = action.meta.arg.postId;
                state.postLikes[postId] = {
                    ...state.postLikes[postId],
                    isLoading: false,
                    error: action.payload
                };
            })
            .addCase(blockUser.fulfilled, (state, action) => {
                const isNotBlockedAuthor = (post) =>
                    String(post.author?.id ?? post.authorId) !== String(action.payload);
                state.feed = state.feed.filter(isNotBlockedAuthor);
                state.userPosts = state.userPosts.filter(isNotBlockedAuthor);
                if (state.selectedPost && !isNotBlockedAuthor(state.selectedPost)) {
                    state.selectedPost = null;
                }
            });
    }
});

export const { clearPostError, clearSelectedPost } = postSlice.actions;
export default postSlice.reducer;