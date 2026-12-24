import { getAuthConfig } from "@/utils/getAuthConfig";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const API_URL =
  import.meta.env.VITE_BACK_END_URL ||
  "http://localhost:5000";

export const getPostComments = createAsyncThunk(
    "comment/getPostComments",
    async ({ postId, page = 1 }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/posts/${postId}/comments?${params}`,
                getAuthConfig(token)
            );
            return { postId, ...res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch comments"));
        }
    }
);

export const getCommentReplies = createAsyncThunk(
    "comment/getCommentReplies",
    async ({ commentId, page = 1 }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/posts/comments/${commentId}/replies?${params}`,
                getAuthConfig(token)
            );
            return { commentId, ...res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch replies"));
        }
    }
);

export const addComment = createAsyncThunk(
    "comment/addComment",
    async ({ postId, content, image, video }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const formData = new FormData();
            formData.append("content", content);
            if (video) formData.append("video", video);
            else if (image) formData.append("image", image);

            const url = video
                ? `${API_URL}/api/posts/${postId}/comments/video`
                : `${API_URL}/api/posts/${postId}/comments`;

            const res = await axios.post(url, formData, getAuthConfig(token));
            return { postId, comment: res.data.data.comment };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to add comment"));
        }
    }
);

export const updateComment = createAsyncThunk(
    "comment/updateComment",
    async ({ id, content, image, video }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const formData = new FormData();
            formData.append("content", content);
            if (video) formData.append("video", video);
            if (image) formData.append("image", image);

            const url = video
                ? `${API_URL}/api/posts/comments/${id}/video`
                : `${API_URL}/api/posts/comments/${id}`;

            const res = await axios.put(url, formData, getAuthConfig(token));
            return res.data.data.comment;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update comment"));
        }
    }
);

export const deleteComment = createAsyncThunk(
    "comment/deleteComment",
    async (id, { getState, rejectWithValue }) => {
        try {
            const state = getState();
            const token = state.user.token;
            const parentId = Object.entries(state.comment.repliesByCommentId)
                .find(([, replies]) => replies.items?.some((reply) => reply.id === id))?.[0];
            await axios.delete(`${API_URL}/api/posts/comments/${id}`, getAuthConfig(token));
            return { id, parentId };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to delete comment"));
        }
    }
);

export const replyToComment = createAsyncThunk(
    "comment/replyToComment",
    async ({ parentId, content }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.post(
                `${API_URL}/api/posts/comments/${parentId}/reply`,
                { content },
                getAuthConfig(token)
            );
            return { parentId, reply: res.data.data.reply };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to reply"));
        }
    }
);

export const toggleLikeComment = createAsyncThunk(
    "comment/toggleLikeComment",
    async (id, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.post(
                `${API_URL}/api/posts/comments/${id}/like`,
                {},
                getAuthConfig(token)
            );
            return { id, liked: res.data.data?.liked };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update comment like"));
        }
    }
);

const replaceComment = (comments, updatedComment) =>
    comments.map((comment) =>
        comment.id === updatedComment.id
            ? { ...comment, ...updatedComment }
            : {
                ...comment,
                replies: comment.replies?.map((reply) =>
                    reply.id === updatedComment.id
                        ? { ...reply, ...updatedComment }
                        : reply
                )
            }
    );

const updateCommentLike = (comment, { id, liked }) => {
    if (comment.id !== id) return comment;
    const isLiked = liked ?? !comment.isLiked;
    const likeChange = comment.isLiked === isLiked ? 0 : (isLiked ? 1 : -1);
    return {
        ...comment,
        isLiked,
        _count: {
            ...comment._count,
            likes: Math.max(0, (comment._count?.likes ?? 0) + likeChange)
        }
    };
};

const commentSlice = createSlice({
    name: "comment",
    initialState: {
        commentsByPostId: {},
        commentsPaginationByPostId: {},
        repliesByCommentId: {},
        isLoading: false,
        isActionLoading: false,
        error: null
    },
    reducers: {},
    extraReducers: (builder) => {
        builder
            // Fetch comments for a post
            .addCase(getPostComments.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(getPostComments.fulfilled, (state, action) => {
                state.isLoading = false;
                const { postId, comments, page, hasMore } = action.payload;
                state.commentsByPostId[postId] = page > 1
                    ? [...(state.commentsByPostId[postId] ?? []), ...comments]
                    : comments;
                state.commentsPaginationByPostId[postId] = { page, hasMore };
            })
            .addCase(getPostComments.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })
            .addCase(getCommentReplies.pending, (state, action) => {
                const { commentId, page = 1 } = action.meta.arg;
                state.repliesByCommentId[commentId] = {
                    ...state.repliesByCommentId[commentId],
                    isLoading: true,
                    error: null,
                    page: page === 1 ? 0 : (state.repliesByCommentId[commentId]?.page ?? 0)
                };
            })
            .addCase(getCommentReplies.fulfilled, (state, action) => {
                const { commentId, replies, page, hasMore } = action.payload;
                const previous = state.repliesByCommentId[commentId]?.items ?? [];
                state.repliesByCommentId[commentId] = {
                    items: page > 1 ? [...previous, ...replies] : replies,
                    page,
                    hasMore,
                    isLoading: false,
                    error: null
                };
            })
            .addCase(getCommentReplies.rejected, (state, action) => {
                const commentId = action.meta.arg.commentId;
                state.repliesByCommentId[commentId] = {
                    ...state.repliesByCommentId[commentId],
                    isLoading: false,
                    error: action.payload
                };
            })

            // Add a comment
            .addCase(addComment.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(addComment.fulfilled, (state, action) => {
                state.isActionLoading = false;
                const comments = state.commentsByPostId[action.payload.postId] ?? [];
                state.commentsByPostId[action.payload.postId] = [action.payload.comment, ...comments];
            })
            .addCase(addComment.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            // Update a comment
            .addCase(updateComment.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(updateComment.fulfilled, (state, action) => {
                state.isActionLoading = false;
                Object.keys(state.commentsByPostId).forEach((postId) => {
                    state.commentsByPostId[postId] = replaceComment(
                        state.commentsByPostId[postId],
                        action.payload
                    );
                });
                Object.keys(state.repliesByCommentId).forEach((commentId) => {
                    const replies = state.repliesByCommentId[commentId];
                    replies.items = (replies.items ?? []).map((reply) =>
                        reply.id === action.payload.id
                            ? { ...reply, ...action.payload }
                            : reply
                    );
                });
            })
            .addCase(updateComment.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            // Delete a comment or reply
            .addCase(deleteComment.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(deleteComment.fulfilled, (state, action) => {
                state.isActionLoading = false;
                const { id, parentId } = action.payload;
                Object.keys(state.commentsByPostId).forEach((postId) => {
                    state.commentsByPostId[postId] = state.commentsByPostId[postId]
                        .filter((comment) => comment.id !== id)
                        .map((comment) => {
                            if (comment.id !== parentId) return comment;
                            return {
                                ...comment,
                                _count: {
                                    ...comment._count,
                                    replies: Math.max(0, (comment._count?.replies ?? 1) - 1)
                                }
                            };
                        });
                });
                if (!parentId) delete state.repliesByCommentId[id];
                Object.keys(state.repliesByCommentId).forEach((commentId) => {
                    const replies = state.repliesByCommentId[commentId];
                    replies.items = (replies.items ?? []).filter((reply) => reply.id !== id);
                });
            })
            .addCase(deleteComment.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            // Reply to a comment
            .addCase(replyToComment.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(replyToComment.fulfilled, (state, action) => {
                state.isActionLoading = false;
                Object.keys(state.commentsByPostId).forEach((postId) => {
                    state.commentsByPostId[postId] = state.commentsByPostId[postId].map((comment) =>
                        comment.id === action.payload.parentId
                            ? {
                                ...comment,
                                _count: {
                                    ...comment._count,
                                    replies: (comment._count?.replies ?? 0) + 1
                                }
                            }
                            : comment
                    );
                });
                const replies = state.repliesByCommentId[action.payload.parentId];
                if (replies) {
                    replies.items = replies.items ?? [];
                    replies.items.push(action.payload.reply);
                    const rootComment = Object.values(state.commentsByPostId)
                        .flat()
                        .find((comment) => comment.id === action.payload.parentId);
                    replies.hasMore =
                        replies.items.length < (rootComment?._count?.replies ?? replies.items.length);
                }
            })
            .addCase(replyToComment.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            // Toggle a comment like
            .addCase(toggleLikeComment.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(toggleLikeComment.fulfilled, (state, action) => {
                state.isActionLoading = false;
                Object.keys(state.commentsByPostId).forEach((postId) => {
                    state.commentsByPostId[postId] = state.commentsByPostId[postId].map(
                        (comment) => updateCommentLike(comment, action.payload)
                    );
                });
                Object.keys(state.repliesByCommentId).forEach((commentId) => {
                    const replies = state.repliesByCommentId[commentId];
                    replies.items = (replies.items ?? []).map((reply) =>
                        updateCommentLike(reply, action.payload)
                    );
                });
            })
            .addCase(toggleLikeComment.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            });
    }
});

export default commentSlice.reducer;
