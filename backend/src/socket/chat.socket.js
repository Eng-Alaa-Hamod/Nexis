import prisma from "../utils/prisma.js";
import { ACCEPTED } from "../utils/chatStatus.js";
import { encryptMessage, decryptMessage } from "../utils/messageCrypto.js";

const onlineSockets = new Map();
const presenceUpdates = new Map();

const updatePresence = (userId, isOnline) => {
    const previous = presenceUpdates.get(userId) ?? Promise.resolve();
    const next = previous
        .catch(() => { })
        .then(() =>
            prisma.user.update({
                where: { id: userId },
                data: { isOnline, lastSeenAt: new Date() },
            })
        )
        .catch(console.error);
    presenceUpdates.set(userId, next);
    return next;
};

const replyError = (callback, message) => {
    callback?.({ ok: false, message })
}

const selectSentMessage = {
    id: true,
    content: true,
    imageUrls: true,
    videoUrls: true,
    isDeleted: true,
    isEphemeral: true,
    expiresAt: true,
    openedAt: true,
    isRead: true,
    isEdited: true,
    isDelivered: true,
    createdAt: true,
    updatedAt: true,
    senderId: true,
    receiverId: true,
    chatRoomId: true,
    replyToId: true,
    replyTo: {
        select: {
            id: true,
            content: true,
            isDeleted: true,
            senderId: true,
            sender: {
                select: { id: true, username: true },
            },
        },
    },
};

const decryptMessageFields = (message, roomId) => ({
    ...message,
    content: decryptMessage(message.content, roomId),
    ...(message.replyTo
        ? { replyTo: { ...message.replyTo, content: decryptMessage(message.replyTo.content, roomId) } }
        : {}),
});

const getRoomForUser = (roomId, userId) => {
    return prisma.chatRoom.findFirst({
        where: {
            id: roomId,
            chatRoomMembers: {
                some: { userId, status: ACCEPTED },
            },
        },
        select: { id: true, isGroup: true },
    });
}

export const registerChatSocket = (io) => {
    io.on("connection", (socket) => {
        const userId = socket.userId;

        socket.data.acceptedRooms = new Map();
        socket.join(`user:${userId}`);
        onlineSockets.set(userId, (onlineSockets.get(userId) || 0) + 1);
        updatePresence(userId, true);

        prisma.chatRoom.findMany({
            where: {
                chatRoomMembers: {
                    some: { userId, status: ACCEPTED },
                },
            },
            select: { id: true, isGroup: true }
        }).then((rooms) => {
            for (const room of rooms) {
                socket.data.acceptedRooms.set(room.id, room);
                socket.join(room.id);
            }
        })

        socket.on("join_room", async ({ roomId }, callback) => {
            if (!roomId) {
                return replyError(callback, "Room ID is required");
            }

            const room = await getRoomForUser(roomId, userId);

            if (!room) {
                return replyError(callback, "Chat room not found");

            }

            socket.data.acceptedRooms.set(room.id, room);
            await socket.join(room.id);
            callback?.({ ok: true, roomId: room.id });
        });

        socket.on("leave_room", async ({ roomId }, callback) => {
            if (!roomId) {
                return replyError(callback, "Room ID is required");
            }

            socket.data.acceptedRooms.delete(roomId);
            await socket.leave(roomId);
            callback?.({ ok: true, roomId });
        });

        socket.on("send_message", async (payload, callback) => {
            const { roomId, receiverId, content, imageUrls = [], videoUrls = [], isEphemeral = false, expiresAt, replyToId, clientTempId, } = payload;

            if (!roomId) {
                return replyError(callback, "Room ID is required");
            }

            if (!content?.trim() && imageUrls.length === 0 && videoUrls.length === 0) {
                return replyError(callback, "Message content or media is required");
            }

            try {
                let room = socket.data.acceptedRooms.get(roomId);
                if (!room) {
                    room = await getRoomForUser(roomId, userId);
                    if (!room) return replyError(callback, "Chat room not found");
                    socket.data.acceptedRooms.set(room.id, room);
                }

                let validReplyToId = null;
                if (replyToId) {
                    const replyTarget = await prisma.message.findFirst({
                        where: { id: replyToId, chatRoomId: room.id },
                        select: { id: true },
                    });
                    validReplyToId = replyTarget?.id || null;
                }

                const message = await prisma.message.create({
                    data: {
                        senderId: userId,
                        receiverId: room.isGroup ? null : (receiverId || null),
                        chatRoomId: room.id,
                        content: encryptMessage(content?.trim() || null, room.id),
                        imageUrls,
                        videoUrls,
                        isEphemeral,
                        expiresAt: isEphemeral && expiresAt ? new Date(expiresAt) : null,
                        replyToId: validReplyToId,
                    },
                    select: selectSentMessage,
                });

                const sender = {
                    id: socket.user.id,
                    username: socket.user.username,
                    firstName: socket.user.firstName,
                    secondName: socket.user.secondName,
                    avatarUrl: socket.user.avatarUrl,
                };
                const decryptedMessage = decryptMessageFields({ ...message, sender }, room.id);
                const sentMessage = clientTempId ? { ...decryptedMessage, clientTempId } : decryptedMessage;
                io.to(room.id).emit("message_sent", sentMessage);
                callback?.({ ok: true, message: sentMessage });

                prisma.chatRoom
                    .update({ where: { id: room.id }, data: { updatedAt: new Date() } })
                    .catch(console.error);
            } catch (error) {
                replyError(callback, "Could not send message");
            }

        });

        socket.on("typing_start", async ({ roomId }) => {
            if (!roomId) return;
            if (socket.rooms.has(roomId)) {
                return socket.to(roomId).emit("typing_start", { roomId, userId });
            }
            const room = await getRoomForUser(roomId, userId);
            if (room) {
                socket.to(room.id).emit("typing_start", { roomId: room.id, userId });
            }
        });

        socket.on("typing_stop", async ({ roomId }) => {
            if (!roomId) return;
            if (socket.rooms.has(roomId)) {
                return socket.to(roomId).emit("typing_stop", { roomId, userId });
            }
            const room = await getRoomForUser(roomId, userId);
            if (room) {
                socket.to(room.id).emit("typing_stop", { roomId: room.id, userId });
            }
        });

        socket.on("message_delivered", async ({ roomId, messageIds } = {}, callback) => {
            if (!roomId || !Array.isArray(messageIds) || messageIds.length === 0) {
                return replyError(callback, "Message IDs are required");
            }

            try {
                let room = socket.data.acceptedRooms?.get(roomId);
                if (!room) {
                    room = await getRoomForUser(roomId, userId);
                    if (!room) return replyError(callback, "Chat room not found");
                    socket.data.acceptedRooms?.set(room.id, room);
                }

                const updated = await prisma.message.updateManyAndReturn({
                    where: { id: { in: messageIds }, chatRoomId: room.id, senderId: { not: userId } },
                    data: { isDelivered: true },
                    select: { id: true },
                });
                const validIds = [...new Set(updated.map((message) => message.id))];

                io.to(room.id).emit("message_delivered", { messageIds: validIds, roomId: room.id, userId });
                callback?.({ ok: true });

                if (validIds.length > 0) {
                    prisma.user.update({
                        where: { id: userId },
                        data: { deliveredMessages: { connect: validIds.map((id) => ({ id })) } },
                    }).catch(console.error);
                }
            } catch (error) {
                replyError(callback, "Could not update delivery");
            }
        });

        socket.on("message_read", async ({ roomId, messageIds } = {}, callback) => {
            if (!roomId || !Array.isArray(messageIds) || messageIds.length === 0) {
                return replyError(callback, "Message IDs are required");
            }

            try {
                let room = socket.data.acceptedRooms?.get(roomId);
                if (!room) {
                    room = await getRoomForUser(roomId, userId);
                    if (!room) return replyError(callback, "Chat room not found");
                    socket.data.acceptedRooms?.set(room.id, room);
                }

                const updated = await prisma.message.updateManyAndReturn({
                    where: { id: { in: messageIds }, chatRoomId: room.id, senderId: { not: userId } },
                    data: { isRead: true, isDelivered: true },
                    select: { id: true },
                });
                const validIds = [...new Set(updated.map((message) => message.id))];

                io.to(room.id).emit("message_read", { messageIds: validIds, roomId: room.id, userId });
                callback?.({ ok: true });

                if (validIds.length > 0) {
                    prisma.user.update({
                        where: { id: userId },
                        data: {
                            readMessages: { connect: validIds.map((id) => ({ id })) },
                            deliveredMessages: { connect: validIds.map((id) => ({ id })) },
                        },
                    }).catch(console.error);
                }
            } catch (error) {
                replyError(callback, "Could not update read status");
            }
        });

        socket.on("message_like", async ({ messageId, liked } = {}, callback) => {
            if (!messageId) return replyError(callback, "Message ID is required");

            try {
                const message = await prisma.message.findUnique({
                    where: { id: messageId },
                    select: { id: true, chatRoomId: true },
                });
                if (!message?.chatRoomId) {
                    return replyError(callback, "Message not found");
                }

                const room = await getRoomForUser(message.chatRoomId, userId);
                if (!room) {
                    return replyError(callback, "Chat room not found");
                }

                const existingLike = await prisma.likeMessage.findUnique({
                    where: { userId_messageId: { userId, messageId: message.id } },
                });
                const shouldLike = typeof liked === "boolean" ? liked : !existingLike;

                if (shouldLike && !existingLike) {
                    await prisma.likeMessage.create({
                        data: { userId, messageId: message.id },
                    });
                } else if (!shouldLike && existingLike) {
                    await prisma.likeMessage.delete({
                        where: { userId_messageId: { userId, messageId: message.id } },
                    });
                }

                io.to(room.id).emit("message_liked", {
                    messageId: message.id,
                    roomId: room.id,
                    userId,
                    liked: shouldLike,
                });
                callback?.({ ok: true, liked: shouldLike });
            } catch (error) {
                replyError(callback, "Could not update message like");
            }
        });

        socket.on("ephemeral_open", async ({ messageId } = {}, callback) => {
            if (!messageId) return replyError(callback, "Message ID is required");

            try {
                const message = await prisma.message.findUnique({
                    where: { id: messageId },
                    select: {
                        id: true,
                        chatRoomId: true,
                        isEphemeral: true,
                        expiresAt: true,
                        openedAt: true,
                    },
                });
                if (!message?.isEphemeral || !message.chatRoomId) {
                    return replyError(callback, "Ephemeral message not found");
                }

                const room = await getRoomForUser(message.chatRoomId, userId);
                if (!room) {
                    return replyError(callback, "Chat room not found");
                }

                if (message.expiresAt && message.expiresAt <= new Date()) {
                    await prisma.message.update({
                        where: { id: message.id },
                        data: {
                            isDeleted: true,
                            content: null,
                            imageUrls: [],
                            videoUrls: [],
                        },
                    });
                    io.to(room.id).emit("ephemeral_expired", { messageId: message.id, roomId: room.id });
                    callback?.({ ok: false, expired: true });
                    return;
                }

                await prisma.message.update({
                    where: { id: message.id },
                    data: {
                        openedAt: message.openedAt ?? new Date(),
                        viewedBy: { connect: { id: userId } },
                    },
                });

                io.to(room.id).emit("ephemeral_opened", { messageId: message.id, userId });
                callback?.({ ok: true });
            } catch (error) {
                replyError(callback, "Could not open ephemeral message");
            }
        });

        const getCallRoom = async (roomId) => {
            let room = socket.data.acceptedRooms.get(roomId);
            if (!room) {
                room = await getRoomForUser(roomId, userId);
                if (room) socket.data.acceptedRooms.set(room.id, room);
            }
            return room;
        };

        const callUser = () => ({
            id: socket.user?.id || userId,
            username: socket.user?.username || "user",
        });

        const relayCallEvent = (event) => async ({ roomId } = {}, callback) => {
            if (!roomId) return replyError(callback, "Room ID is required");

            try {
                const room = await getCallRoom(roomId);
                if (!room) return replyError(callback, "Chat room not found");

                socket.to(room.id).emit(event, { roomId: room.id, user: callUser() });
                callback?.({ ok: true });
            } catch (error) {
                replyError(callback, "Could not update call");
            }
        };

        socket.on("call_invite", async ({ roomId, callType } = {}, callback) => {
            if (!roomId) return replyError(callback, "Room ID is required");

            try {
                const room = await getCallRoom(roomId);
                if (!room) return replyError(callback, "Chat room not found");

                socket.to(room.id).emit("call_invite", {
                    roomId: room.id,
                    callType: callType === "video" ? "video" : "audio",
                    caller: callUser(),
                });
                callback?.({ ok: true });
            } catch (error) {
                replyError(callback, "Could not start call");
            }
        });

        socket.on("call_accept", relayCallEvent("call_accept"));
        socket.on("call_decline", relayCallEvent("call_decline"));
        socket.on("call_end", relayCallEvent("call_end"));

        socket.on("disconnect", () => {
            const remaining = (onlineSockets.get(userId) || 1) - 1;

            if (remaining > 0) {
                onlineSockets.set(userId, remaining);
                return;
            }

            onlineSockets.delete(userId);
            updatePresence(userId, false);
        });

    })
}