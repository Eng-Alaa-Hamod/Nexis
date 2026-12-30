import { getAuthConfig } from "@/utils/getAuthConfig";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const API_URL =
    import.meta.env.VITE_BACK_END_URL ||
    "http://localhost:5000";
const notificationsUrl = (path = "") => `${API_URL}/api/notifications${path}`;

export const fetchNotifications = createAsyncThunk(
    "notification/fetchNotifications",
    async (_, { getState, rejectWithValue }) => {
        try {
            const res = await axios.get(
                notificationsUrl(),
                getAuthConfig(getState().user.token)
            );
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch notifications"));
        }
    }
);

export const markNotificationRead = createAsyncThunk(
    "notification/markNotificationRead",
    async (id, { getState, rejectWithValue }) => {
        try {
            const res = await axios.patch(
                notificationsUrl(`/${id}/read`),
                {},
                getAuthConfig(getState().user.token)
            );
            return { id, unreadCount: res.data.data.unreadCount };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update notification"));
        }
    }
);

export const markAllNotificationsRead = createAsyncThunk(
    "notification/markAllNotificationsRead",
    async (_, { getState, rejectWithValue }) => {
        try {
            const res = await axios.patch(
                notificationsUrl("/read-all"),
                {},
                getAuthConfig(getState().user.token)
            );
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update notifications"));
        }
    }
);

const getActorName = (actor) => {
    if (!actor) return "Someone";
    return [actor.firstName, actor.secondName].filter(Boolean).join(" ") || actor.username || "Someone";
};

export const getNotificationMessage = (notification) => {
    const name = getActorName(notification?.actor);

    switch (notification?.type) {
        case "post_like":
            return `${name} liked your post`;
        case "post_comment":
            return `${name} commented on your post`;
        case "post_reply":
            return `${name} replied to your comment`;
        case "story_like":
            return `${name} liked your story`;
        case "follow_request":
            return `${name} sent you a follow request`;
        case "follow_accept":
            return `${name} accepted your follow request`;
        default:
            return "You have a new notification";
    }
};

export const getNotificationLink = (notification) => {
    switch (notification?.type) {
        case "post_like":
        case "post_comment":
        case "post_reply":
            return `/posts/${notification.entityId}`;
        case "story_like":
            return "/feed";
        case "follow_request":
            return "/follow/requests";
        case "follow_accept":
            return `/users/${notification.actor?.id || notification.entityId}`;
        default:
            return "/feed";
    }
};

const initialState = {
    items: [],
    unreadCount: 0,
    isLoading: false,
    error: null,
};

const notificationSlice = createSlice({
    name: "notification",
    initialState,
    reducers: {
        receiveNotification(state, action) {
            const notification = action.payload;
            if (!notification?.id) return;

            const exists = state.items.some((item) => item.id === notification.id);
            if (!exists) {
                state.items.unshift(notification);
                if (state.items.length > 20) {
                    state.items.length = 20;
                }
                state.unreadCount += 1;
            }
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchNotifications.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(fetchNotifications.fulfilled, (state, action) => {
                state.isLoading = false;
                state.error = null;
                state.items = action.payload.notifications || [];
                state.unreadCount = action.payload.unreadCount || 0;
            })
            .addCase(fetchNotifications.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload || "Failed to fetch notifications";
            })
            .addCase(markNotificationRead.fulfilled, (state, action) => {
                const { id, unreadCount } = action.payload;
                const item = state.items.find((notification) => notification.id === id);
                if (item) {
                    item.isRead = true;
                }
                state.unreadCount = unreadCount;
            })
            .addCase(markAllNotificationsRead.fulfilled, (state) => {
                state.items.forEach((notification) => {
                    notification.isRead = true;
                });
                state.unreadCount = 0;
            });
    },
});

export const { receiveNotification } = notificationSlice.actions;

export default notificationSlice.reducer;
