import { getAuthConfig } from "@/utils/getAuthConfig";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const API_URL =
  import.meta.env.VITE_BACK_END_URL ||
  "http://localhost:5000";

const appendOptional = (formData, key, value) => {
    if (value !== undefined && value !== null) formData.append(key, value);
};

export const getStories = createAsyncThunk(
    "story/getStories",
    async (page = 1, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/stories/get-stories?${params}`,
                getAuthConfig(token)
            );
            return { ...res.data.data, page };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch stories"));
        }
    }
);

export const getMyStories = createAsyncThunk(
    "story/getMyStories",
    async (_, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.get(`${API_URL}/api/stories/get-my-stories`, getAuthConfig(token));
            return res.data.data.stories;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch my stories"));
        }
    }
);

export const getStoryById = createAsyncThunk(
    "story/getStoryById",
    async (id, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const res = await axios.get(`${API_URL}/api/stories/get-story/${id}`, getAuthConfig(token));
            return res.data.data.story;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch story"));
        }
    }
);

export const addStory = createAsyncThunk(
    "story/addStory",
    async ({ content, textX, textY, angle, background, image, video }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const formData = new FormData();
            appendOptional(formData, "content", content);
            appendOptional(formData, "textX", textX);
            appendOptional(formData, "textY", textY);
            appendOptional(formData, "angle", angle);
            appendOptional(formData, "background", background);
            if (video) formData.append("video", video);
            else if (image) formData.append("image", image);

            const url = video
                ? `${API_URL}/api/stories/add-story/video`
                : `${API_URL}/api/stories/add-story`;
            const res = await axios.post(url, formData, getAuthConfig(token));
            return res.data.data.story;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to add story"));
        }
    }
);

export const updateStory = createAsyncThunk(
    "story/updateStory",
    async ({ id, content, textX, textY, angle, background, image, video }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const formData = new FormData();
            appendOptional(formData, "content", content);
            appendOptional(formData, "textX", textX);
            appendOptional(formData, "textY", textY);
            appendOptional(formData, "angle", angle);
            appendOptional(formData, "background", background);
            if (video) formData.append("video", video);
            else if (image) formData.append("image", image);

            const url = video
                ? `${API_URL}/api/stories/update-story/${id}/video`
                : `${API_URL}/api/stories/update-story/${id}`;
            const res = await axios.put(url, formData, getAuthConfig(token));
            return res.data.data.story;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update story"));
        }
    }
);

export const deleteStory = createAsyncThunk(
    "story/deleteStory",
    async (id, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            await axios.delete(`${API_URL}/api/stories/delete-story/${id}`, getAuthConfig(token));
            return id;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to delete story"));
        }
    }
);

export const toggleLikeStory = createAsyncThunk(
    "story/toggleLikeStory",
    async (id, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            await axios.post(`${API_URL}/api/stories/toggle-like-story/${id}`, {}, getAuthConfig(token));
            return id;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update story like"));
        }
    }
);

export const getStoryLikes = createAsyncThunk(
    "story/getStoryLikes",
    async ({ id, page = 1 }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/stories/get-story/${id}/likes?${params}`,
                getAuthConfig(token)
            );
            return { storyId: id, ...res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch story likes"));
        }
    }
);

export const recordStoryView = createAsyncThunk(
    "story/recordStoryView",
    async ({ id, userId }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            await axios.post(
                `${API_URL}/api/stories/record-story-view/${id}`,
                { userId },
                getAuthConfig(token)
            );
            return id;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to record story view"));
        }
    }
);

export const getStoryViews = createAsyncThunk(
    "story/getStoryViews",
    async ({ id, page = 1 }, { getState, rejectWithValue }) => {
        try {
            const token = getState().user.token;
            const params = new URLSearchParams({ page: String(page) });
            const res = await axios.get(
                `${API_URL}/api/stories/get-story/${id}/views?${params}`,
                getAuthConfig(token)
            );
            return { storyId: id, ...res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch story views"));
        }
    }
);

const replaceStory = (stories, updatedStory) =>
    stories.map((story) => (story.id === updatedStory.id ? updatedStory : story));

const storySlice = createSlice({
    name: "story",
    initialState: {
        stories: [],
        storiesPage: 0,
        hasMoreStories: false,
        myStories: [],
        selectedStory: null,
        storyLikes: {},
        storyViews: {},
        isLoading: false,
        isActionLoading: false,
        error: null
    },
    reducers: {
        clearSelectedStory: (state) => {
            state.selectedStory = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getStories.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(getStories.fulfilled, (state, action) => {
                state.isLoading = false;
                state.stories = action.payload.page > 1
                    ? [...state.stories, ...action.payload.stories]
                    : action.payload.stories;
                state.storiesPage = action.payload.page;
                state.hasMoreStories = action.payload.hasMore;
            })
            .addCase(getStories.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            .addCase(getMyStories.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(getMyStories.fulfilled, (state, action) => {
                state.isLoading = false;
                state.myStories = action.payload;
            })
            .addCase(getMyStories.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            .addCase(getStoryById.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(getStoryById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedStory = action.payload;
            })
            .addCase(getStoryById.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            .addCase(addStory.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(addStory.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.myStories.unshift(action.payload);
            })
            .addCase(addStory.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            .addCase(updateStory.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(updateStory.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.stories = replaceStory(state.stories, action.payload);
                state.myStories = replaceStory(state.myStories, action.payload);
                if (state.selectedStory?.id === action.payload.id) {
                    state.selectedStory = action.payload;
                }
            })
            .addCase(updateStory.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            .addCase(deleteStory.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(deleteStory.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.stories = state.stories.filter((story) => story.id !== action.payload);
                state.myStories = state.myStories.filter((story) => story.id !== action.payload);
                if (state.selectedStory?.id === action.payload) {
                    state.selectedStory = null;
                }
            })
            .addCase(deleteStory.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            .addCase(toggleLikeStory.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(toggleLikeStory.fulfilled, (state, action) => {
                state.isActionLoading = false;
                [state.stories, state.myStories].forEach((list) => {
                    const story = list.find((item) => item.id === action.payload);
                    if (story) {
                        const liked = story.isLiked === true;
                        story.isLiked = !liked;
                        if (story._count) {
                            story._count.likes = Math.max(
                                0,
                                (story._count.likes ?? 0) + (liked ? -1 : 1)
                            );
                        }
                    }
                });
                if (state.selectedStory?.id === action.payload) {
                    const liked = state.selectedStory.isLiked === true;
                    state.selectedStory.isLiked = !liked;
                    if (state.selectedStory._count) {
                        state.selectedStory._count.likes = Math.max(
                            0,
                            (state.selectedStory._count.likes ?? 0) + (liked ? -1 : 1)
                        );
                    }
                }
            })
            .addCase(toggleLikeStory.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            .addCase(getStoryLikes.fulfilled, (state, action) => {
                const previous = state.storyLikes[action.payload.storyId]?.likes ?? [];
                state.storyLikes[action.payload.storyId] = {
                    likes: action.payload.page > 1
                        ? [...previous, ...action.payload.likes]
                        : action.payload.likes,
                    total: action.payload.total,
                    page: action.payload.page,
                    hasMore: action.payload.hasMore,
                    isLiked: action.payload.isLiked
                };
            })

            .addCase(recordStoryView.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(recordStoryView.fulfilled, (state) => {
                state.isActionLoading = false;
            })
            .addCase(recordStoryView.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload;
            })

            .addCase(getStoryViews.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(getStoryViews.fulfilled, (state, action) => {
                state.isLoading = false;
                const previous = state.storyViews[action.payload.storyId]?.views ?? [];
                state.storyViews[action.payload.storyId] = {
                    views: action.payload.page > 1
                        ? [...previous, ...action.payload.views]
                        : action.payload.views,
                    total: action.payload.total,
                    page: action.payload.page,
                    hasMore: action.payload.hasMore
                };
            })
            .addCase(getStoryViews.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            });
    }
});

export const { clearSelectedStory } = storySlice.actions;
export default storySlice.reducer;
