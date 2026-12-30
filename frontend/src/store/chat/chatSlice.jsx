import { getAuthConfig } from "@/utils/getAuthConfig";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const API_URL =
    import.meta.env.VITE_BACK_END_URL ||
    "http://localhost:5000";
const chatUrl = (path) => `${API_URL}/api/chat${path}`;

export const getOnlineFriends = createAsyncThunk(
    "chat/getOnlineFriends",
    async (_, { getState, rejectWithValue }) => {
        try {
            const res = await axios.get(chatUrl("/online-friends"), getAuthConfig(getState().user.token));
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch online friends"));
        }
    }
);

export const getRooms = createAsyncThunk(
    "chat/getRooms",
    async (_, { getState, rejectWithValue }) => {
        try {
            const res = await axios.get(chatUrl("/rooms"), getAuthConfig(getState().user.token));
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch chat rooms"));
        }
    }
);

export const getPublicRooms = createAsyncThunk(
    "chat/getPublicRooms",
    async ({ search = "" } = {}, { getState, rejectWithValue }) => {
        try {
            const params = new URLSearchParams();
            if (search) params.set("search", search);
            const query = params.toString();
            const res = await axios.get(
                chatUrl(`/rooms/public${query ? `?${query}` : ""}`),
                getAuthConfig(getState().user.token)
            );
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch public rooms"));
        }
    }
);

export const getRoom = createAsyncThunk(
    "chat/getRoom",
    async (roomId, { getState, rejectWithValue }) => {
        try {
            const res = await axios.get(chatUrl(`/rooms/${roomId}`), getAuthConfig(getState().user.token));
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch chat room"));
        }
    }
);

export const createRoom = createAsyncThunk(
    "chat/createRoom",
    async (payload, { getState, rejectWithValue }) => {
        try {
            const res = await axios.post(chatUrl("/rooms"), payload, getAuthConfig(getState().user.token));
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to create chat room"));
        }
    }
);

export const updateRoom = createAsyncThunk(
    "chat/updateRoom",
    async ({ roomId, ...payload }, { getState, rejectWithValue }) => {
        try {
            const res = await axios.patch(chatUrl(`/rooms/${roomId}`), payload, getAuthConfig(getState().user.token));
            return { roomId, ...res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update chat room"));
        }
    }
);

export const deleteRoom = createAsyncThunk(
    "chat/deleteRoom",
    async (roomId, { getState, rejectWithValue }) => {
        try {
            await axios.delete(chatUrl(`/rooms/${roomId}`), getAuthConfig(getState().user.token));
            return roomId;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to delete chat room"));
        }
    }
);

export const joinPublicRoom = createAsyncThunk(
    "chat/joinPublicRoom",
    async (roomId, { getState, rejectWithValue }) => {
        try {
            const res = await axios.post(chatUrl(`/rooms/${roomId}/join`), {}, getAuthConfig(getState().user.token));
            return { roomId, membership: res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to join chat room"));
        }
    }
);

export const getInvitation = createAsyncThunk(
    "chat/getInvitation",
    async (roomId, { getState, rejectWithValue }) => {
        try {
            const res = await axios.get(chatUrl(`/rooms/${roomId}/invitation`), getAuthConfig(getState().user.token));
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch invitation"));
        }
    }
);

export const getMembers = createAsyncThunk(
    "chat/getMembers",
    async (roomId, { getState, rejectWithValue }) => {
        try {
            const res = await axios.get(chatUrl(`/rooms/${roomId}/members`), getAuthConfig(getState().user.token));
            return { roomId, members: res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch chat room members"));
        }
    }
);

export const inviteMember = createAsyncThunk(
    "chat/inviteMember",
    async ({ roomId, userId }, { getState, rejectWithValue }) => {
        try {
            const res = await axios.post(
                chatUrl(`/rooms/${roomId}/members`),
                { userId },
                getAuthConfig(getState().user.token)
            );
            return { roomId, membership: res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to invite member"));
        }
    }
);

export const respondToInvite = createAsyncThunk(
    "chat/respondToInvite",
    async ({ roomId, userId, status }, { getState, rejectWithValue }) => {
        try {
            const res = await axios.patch(
                chatUrl(`/rooms/${roomId}/members/${userId}`),
                { status },
                getAuthConfig(getState().user.token)
            );
            return { roomId, membership: res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to respond to invitation"));
        }
    }
);

export const removeMember = createAsyncThunk(
    "chat/removeMember",
    async ({ roomId, userId }, { getState, rejectWithValue }) => {
        try {
            await axios.delete(chatUrl(`/rooms/${roomId}/members/${userId}`), getAuthConfig(getState().user.token));
            return { roomId, userId };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to remove member"));
        }
    }
);

export const changeMemberRole = createAsyncThunk(
    "chat/changeMemberRole",
    async ({ roomId, userId, role }, { getState, rejectWithValue }) => {
        try {
            const res = await axios.patch(
                chatUrl(`/rooms/${roomId}/members/${userId}/role`),
                { role },
                getAuthConfig(getState().user.token)
            );
            return { roomId, membership: res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to change member role"));
        }
    }
);

export const leaveRoom = createAsyncThunk(
    "chat/leaveRoom",
    async (roomId, { getState, rejectWithValue }) => {
        try {
            await axios.delete(chatUrl(`/rooms/${roomId}/leave`), getAuthConfig(getState().user.token));
            return roomId;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to leave chat room"));
        }
    }
);

export const getMessages = createAsyncThunk(
    "chat/getMessages",
    async ({ roomId, limit = 50 }, { getState, rejectWithValue }) => {
        try {
            const res = await axios.get(
                chatUrl(`/rooms/${roomId}/messages?limit=${limit}`),
                getAuthConfig(getState().user.token)
            );
            return { roomId, messages: res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch messages"));
        }
    }
);

export const uploadChatMedia = createAsyncThunk(
    "chat/uploadChatMedia",
    async ({ roomId, images = [], videos = [] }, { getState, rejectWithValue }) => {
        try {
            const formData = new FormData();
            images.forEach((file) => formData.append("image", file));
            videos.forEach((file) => formData.append("video", file));
            const res = await axios.post(
                chatUrl(`/rooms/${roomId}/media`),
                formData,
                getAuthConfig(getState().user.token)
            );
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to upload media"));
        }
    }
);

export const getMessageLikes = createAsyncThunk(
    "chat/getMessageLikes",
    async ({ messageId, page = 1, limit = 20 }, { getState, rejectWithValue }) => {
        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: String(limit),
            });
            const res = await axios.get(
                chatUrl(`/messages/${messageId}/liked-by?${params}`),
                getAuthConfig(getState().user.token)
            );
            return { messageId, ...res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch message likes"));
        }
    }
);

export const getMessageReadBy = createAsyncThunk(
    "chat/getMessageReadBy",
    async (messageId, { getState, rejectWithValue }) => {
        try {
            const res = await axios.get(
                chatUrl(`/messages/${messageId}/read-by`),
                getAuthConfig(getState().user.token)
            );
            return { messageId, ...res.data.data };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to fetch message read users"));
        }
    }
);

export const updateMessage = createAsyncThunk(
    "chat/updateMessage",
    async ({ messageId, ...payload }, { getState, rejectWithValue }) => {
        try {
            const res = await axios.patch(chatUrl(`/messages/${messageId}`), payload, getAuthConfig(getState().user.token));
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to update message"));
        }
    }
);

export const deleteMessage = createAsyncThunk(
    "chat/deleteMessage",
    async (messageId, { getState, rejectWithValue }) => {
        try {
            const res = await axios.delete(chatUrl(`/messages/${messageId}`), getAuthConfig(getState().user.token));
            return res.data.data;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error, "Failed to delete message"));
        }
    }
);

const upsertRoom = (rooms, room) => {
    const index = rooms.findIndex((item) => item.id === room.id);
    if (index === -1) rooms.unshift(room);
    else rooms[index] = { ...rooms[index], ...room };
};

const initialState = {
    rooms: [],
    publicRooms: [],
    onlineFriends: [],
    activeRoomId: null,
    roomDetails: {},
    membersByRoom: {},
    messagesByRoom: {},
    likesByMessage: {},
    readByByMessage: {},
    typingByRoom: {},
    unreadByRoom: {},
    invitation: null,
    isLoading: false,
    isLoadingRooms: false,
    isLoadingPublicRooms: false,
    isLoadingOnlineFriends: false,
    isLoadingRoom: false,
    isLoadingMessages: false,
    isActionLoading: false,
    error: null,
};

const chatSlice = createSlice({
    name: "chat",
    initialState,
    reducers: {
        setActiveRoom(state, action) {
            state.activeRoomId = action.payload;
        },
        clearChatError(state) {
            state.error = null;
        },
        clearActiveRoom(state) {
            state.activeRoomId = null;
        },
        clearRoomUnread(state, action) {
            state.unreadByRoom[action.payload] = 0;
        },
        addOptimisticMessage(state, action) {
            const message = action.payload;
            if (!message?.chatRoomId) return;

            const messages = state.messagesByRoom[message.chatRoomId] || [];
            state.messagesByRoom[message.chatRoomId] = [...messages, message];
        },
        markMessageFailed(state, action) {
            const { roomId, clientTempId } = action.payload;
            const messages = state.messagesByRoom[roomId] || [];

            state.messagesByRoom[roomId] = messages.map((message) =>
                message.clientTempId === clientTempId
                    ? { ...message, status: "failed" }
                    : message
            );
        },
        receiveMessage(state, action) {
            const message = action.payload;
            if (!message?.chatRoomId) return;

            const messages = state.messagesByRoom[message.chatRoomId] || [];
            const tempIndex = message.clientTempId
                ? messages.findIndex(
                    (item) => item.clientTempId === message.clientTempId && item.id !== message.id
                )
                : -1;

            if (tempIndex !== -1) {
                const nextMessages = [...messages];
                nextMessages[tempIndex] = message;
                state.messagesByRoom[message.chatRoomId] = nextMessages;
            } else if (!messages.some((item) => item.id === message.id)) {
                state.messagesByRoom[message.chatRoomId] = [...messages, message];
            }

            const roomIndex = state.rooms.findIndex((room) => room.id === message.chatRoomId);
            if (roomIndex !== -1) {
                state.rooms[roomIndex] = {
                    ...state.rooms[roomIndex],
                    updatedAt: message.updatedAt || message.createdAt,
                    messages: [message],
                };
            }

            if (message.chatRoomId !== state.activeRoomId) {
                state.unreadByRoom[message.chatRoomId] = (state.unreadByRoom[message.chatRoomId] || 0) + 1;
            }
        },
        receiveUpdatedMessage(state, action) {
            const message = action.payload;
            if (!message?.chatRoomId) return;

            const messages = state.messagesByRoom[message.chatRoomId] || [];
            state.messagesByRoom[message.chatRoomId] = messages.map((item) =>
                item.id === message.id ? message : item
            );

            const roomIndex = state.rooms.findIndex((room) => room.id === message.chatRoomId);
            if (roomIndex !== -1) {
                state.rooms[roomIndex] = {
                    ...state.rooms[roomIndex],
                    updatedAt: message.updatedAt || message.createdAt,
                    messages: [message],
                };
            }
        },
        receiveDeletedMessage(state, action) {
            const message = action.payload;
            if (!message?.chatRoomId) return;

            const messages = state.messagesByRoom[message.chatRoomId] || [];
            state.messagesByRoom[message.chatRoomId] = messages.map((item) =>
                item.id === message.id ? message : item
            );
        },
        setTyping(state, action) {
            const { roomId, userId, isTyping } = action.payload;
            const typingUsers = state.typingByRoom[roomId] || [];

            state.typingByRoom[roomId] = isTyping
                ? [...new Set([...typingUsers, userId])]
                : typingUsers.filter((id) => id !== userId);
        },
        setMessageStatus(state, action) {
            const { messageId, messageIds, roomId, status, userId } = action.payload;
            const ids = messageIds || (messageId ? [messageId] : []);
            const messages = state.messagesByRoom[roomId] || [];

            state.messagesByRoom[roomId] = messages.map((message) => {
                if (!ids.includes(message.id)) return message;

                if (status === "delivered") {
                    return { ...message, isDelivered: true };
                }

                if (status === "read") {
                    return {
                        ...message,
                        isRead: true,
                        readByIds: [...new Set([...(message.readByIds || []), userId])],
                    };
                }
                
                return message;
            });
        },
        setMessageLiked(state, action) {
            const { messageId, roomId, liked, userId } = action.payload;
            const messages = state.messagesByRoom[roomId] || [];

            state.messagesByRoom[roomId] = messages.map((message) =>
                message.id === messageId
                    ? {
                        ...message,
                        likedByIds: liked
                            ? [...new Set([...(message.likedByIds || []), userId])]
                            : (message.likedByIds || []).filter((id) => id !== userId),
                    }
                    : message
            );
        },
        expireEphemeralMessage(state, action) {
            const { messageId, roomId } = action.payload;
            const messages = state.messagesByRoom[roomId] || [];
            state.messagesByRoom[roomId] = messages.map((message) =>
                message.id === messageId
                    ? { ...message, isDeleted: true, content: null, imageUrls: [], videoUrls: [] }
                    : message
            );
        },
        markEphemeralOpened(state, action) {
            const { messageId, roomId, userId } = action.payload;
            const messages = state.messagesByRoom[roomId] || [];
            state.messagesByRoom[roomId] = messages.map((message) =>
                message.id === messageId
                    ? {
                        ...message,
                        openedAt: message.openedAt || new Date().toISOString(),
                        viewedByIds: userId
                            ? [...new Set([...(message.viewedByIds || []), userId])]
                            : message.viewedByIds,
                    }
                    : message
            );
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(getRooms.pending, (state) => {
                state.isLoadingRooms = true;
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(getRooms.fulfilled, (state, action) => {
                state.isLoadingRooms = false;
                state.isActionLoading = false;
                state.error = null;
                state.rooms = action.payload;
            })
            .addCase(getRooms.rejected, (state, action) => {
                state.isLoadingRooms = false;
                state.isActionLoading = false;
                state.error = action.payload || "Failed to fetch chat rooms";
            })
            .addCase(getPublicRooms.pending, (state) => {
                state.isLoadingPublicRooms = true;
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(getPublicRooms.fulfilled, (state, action) => {
                state.isLoadingPublicRooms = false;
                state.isActionLoading = false;
                state.error = null;
                state.publicRooms = action.payload;
            })
            .addCase(getPublicRooms.rejected, (state, action) => {
                state.isLoadingPublicRooms = false;
                state.isActionLoading = false;
                state.error = action.payload || "Failed to fetch public rooms";
            })
            .addCase(getOnlineFriends.pending, (state) => {
                state.isLoadingOnlineFriends = true;
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(getOnlineFriends.fulfilled, (state, action) => {
                state.isLoadingOnlineFriends = false;
                state.isActionLoading = false;
                state.error = null;
                state.onlineFriends = action.payload;
            })
            .addCase(getOnlineFriends.rejected, (state, action) => {
                state.isLoadingOnlineFriends = false;
                state.isActionLoading = false;
                state.error = action.payload || "Failed to fetch online friends";
            })
            .addCase(getRoom.pending, (state) => {
                state.isLoadingRoom = true;
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(getRoom.fulfilled, (state, action) => {
                state.isLoadingRoom = false;
                state.isActionLoading = false;
                state.error = null;
                state.roomDetails[action.payload.id] = action.payload;
            })
            .addCase(getRoom.rejected, (state, action) => {
                state.isLoadingRoom = false;
                state.isActionLoading = false;
                state.error = action.payload || "Failed to fetch chat room";
            })
            .addCase(createRoom.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(createRoom.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                upsertRoom(state.rooms, action.payload);
                state.roomDetails[action.payload.id] = action.payload;
                state.activeRoomId = action.payload.id;
            })
            .addCase(createRoom.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to create chat room";
            })
            .addCase(updateRoom.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(updateRoom.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                upsertRoom(state.rooms, action.payload);
                if (state.roomDetails[action.payload.roomId]) {
                    state.roomDetails[action.payload.roomId] = {
                        ...state.roomDetails[action.payload.roomId],
                        ...action.payload,
                    };
                }
            })
            .addCase(updateRoom.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to update chat room";
            })
            .addCase(deleteRoom.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(deleteRoom.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                state.rooms = state.rooms.filter((room) => room.id !== action.payload);
                delete state.roomDetails[action.payload];
                if (state.activeRoomId === action.payload) state.activeRoomId = null;
            })
            .addCase(deleteRoom.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to delete chat room";
            })
            .addCase(joinPublicRoom.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(joinPublicRoom.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                state.publicRooms = state.publicRooms.map((room) =>
                    room.id === action.payload.roomId ? { ...room, isMember: true } : room
                );
            })
            .addCase(joinPublicRoom.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to join chat room";
            })
            .addCase(getInvitation.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(getInvitation.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                state.invitation = action.payload;
            })
            .addCase(getInvitation.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to fetch invitation";
            })
            .addCase(getMembers.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(getMembers.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                state.membersByRoom[action.payload.roomId] = action.payload.members;
            })
            .addCase(getMembers.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to fetch chat room members";
            })
            .addCase(inviteMember.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(inviteMember.fulfilled, (state) => {
                state.isActionLoading = false;
                state.error = null;
            })
            .addCase(inviteMember.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to invite member";
            })
            .addCase(respondToInvite.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(respondToInvite.fulfilled, (state) => {
                state.isActionLoading = false;
                state.error = null;
                state.invitation = null;
            })
            .addCase(respondToInvite.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to respond to invitation";
            })
            .addCase(removeMember.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(removeMember.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                state.membersByRoom[action.payload.roomId] =
                    (state.membersByRoom[action.payload.roomId] || [])
                        .filter((member) => member.userId !== action.payload.userId);
            })
            .addCase(removeMember.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to remove member";
            })
            .addCase(changeMemberRole.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(changeMemberRole.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                const members = state.membersByRoom[action.payload.roomId] || [];
                const membership = action.payload.membership;
                state.membersByRoom[action.payload.roomId] = members.map((member) =>
                    member.userId === membership.userId
                        ? { ...member, role: membership.role }
                        : member
                );
            })
            .addCase(changeMemberRole.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to change member role";
            })
            .addCase(leaveRoom.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(leaveRoom.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                state.rooms = state.rooms.filter((room) => room.id !== action.payload);
                if (state.activeRoomId === action.payload) state.activeRoomId = null;
            })
            .addCase(leaveRoom.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to leave chat room";
            })
            .addCase(getMessages.pending, (state) => {
                state.isLoadingMessages = true;
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(getMessages.fulfilled, (state, action) => {
                state.isLoadingMessages = false;
                state.isActionLoading = false;
                state.error = null;
                state.messagesByRoom[action.payload.roomId] = action.payload.messages;
            })
            .addCase(getMessages.rejected, (state, action) => {
                state.isLoadingMessages = false;
                state.isActionLoading = false;
                state.error = action.payload || "Failed to fetch messages";
            })
            .addCase(uploadChatMedia.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(uploadChatMedia.fulfilled, (state) => {
                state.isActionLoading = false;
                state.error = null;
            })
            .addCase(uploadChatMedia.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to upload media";
            })
            .addCase(getMessageLikes.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(getMessageLikes.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                const { messageId, likes, page } = action.payload;
                const existing = state.likesByMessage[messageId];
                state.likesByMessage[messageId] = {
                    ...action.payload,
                    likes: page > 1 && existing
                        ? [...existing.likes, ...likes]
                        : likes,
                };
            })
            .addCase(getMessageLikes.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to fetch message likes";
            })
            .addCase(getMessageReadBy.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(getMessageReadBy.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                state.readByByMessage[action.payload.messageId] = action.payload;
            })
            .addCase(getMessageReadBy.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to fetch message read users";
            })
            .addCase(updateMessage.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(updateMessage.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                if (!action.payload?.chatRoomId) return;
                state.messagesByRoom[action.payload.chatRoomId] =
                    (state.messagesByRoom[action.payload.chatRoomId] || [])
                        .map((message) => message.id === action.payload.id ? action.payload : message);
            })
            .addCase(updateMessage.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to update message";
            })
            .addCase(deleteMessage.pending, (state) => {
                state.isActionLoading = true;
                state.error = null;
            })
            .addCase(deleteMessage.fulfilled, (state, action) => {
                state.isActionLoading = false;
                state.error = null;
                if (!action.payload?.chatRoomId) return;
                state.messagesByRoom[action.payload.chatRoomId] =
                    (state.messagesByRoom[action.payload.chatRoomId] || [])
                        .map((message) => message.id === action.payload.id ? action.payload : message);
            })
            .addCase(deleteMessage.rejected, (state, action) => {
                state.isActionLoading = false;
                state.error = action.payload || "Failed to delete message";
            });
    },
});

export const selectTotalUnreadMessages = (state) =>
    Object.values(state.chat.unreadByRoom || {}).reduce(
        (total, count) => total + (Number(count) || 0),
        0
    );

export const {
    setActiveRoom,
    clearChatError,
    clearActiveRoom,
    clearRoomUnread,
    addOptimisticMessage,
    markMessageFailed,
    receiveMessage,
    setTyping,
    setMessageStatus,
    setMessageLiked,
    expireEphemeralMessage,
    markEphemeralOpened,
    receiveUpdatedMessage,
    receiveDeletedMessage,
} = chatSlice.actions;

export default chatSlice.reducer;
