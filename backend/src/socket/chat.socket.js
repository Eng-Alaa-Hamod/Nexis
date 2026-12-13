import prisma from "../utils/prisma.js";

const replyError = (callback, message) => {
  callback?.({ ok: false, message });
};

const getRoomForUser = (roomId, userId) =>
  prisma.chatRoom.findFirst({
    where: {
      id: roomId,
      chatRoomMembers: {
        some: { userId, status: "ACCEPTED" },
      },
    },
    select: { id: true, isGroup: true },
  });

export const registerChatSocket = (io) => {
  io.on("connection", (socket) => {
    const userId = socket.userId;

    prisma.user.update({
      where: { id: userId },
      data: { isOnline: true, lastSeenAt: new Date() },
    }).catch(console.error);

    prisma.chatRoom.findMany({
      where: {
        chatRoomMembers: {
          some: { userId, status: "ACCEPTED" },
        },
      },
      select: { id: true },
    }).then((rooms) => {
      for (const room of rooms) socket.join(room.id);
    }).catch(console.error);

    socket.broadcast.emit("presence_online", { userId, isOnline: true });

    socket.on("join_room", async ({ roomId } = {}, callback) => {
      if (!roomId) return replyError(callback, "Room ID is required");

      const room = await getRoomForUser(roomId, userId);
      if (!room) return replyError(callback, "Chat room not found");

      await socket.join(room.id);
      callback?.({ ok: true, roomId: room.id });
    });

    socket.on("leave_room", async ({ roomId } = {}, callback) => {
      if (!roomId) return replyError(callback, "Room ID is required");
      await socket.leave(roomId);
      callback?.({ ok: true, roomId });
    });

    socket.on("send_message", async (payload = {}, callback) => {
      const {
        roomId,
        receiverId,
        content,
        imageUrls = [],
        videoUrls = [],
        isEphemeral = false,
        expiresAt,
        replyToId,
      } = payload;

      if (!roomId) return replyError(callback, "Room ID is required");
      if (!content?.trim() && imageUrls.length === 0 && videoUrls.length === 0) {
        return replyError(callback, "Message content or media is required");
      }

      try {
        const room = await getRoomForUser(roomId, userId);
        if (!room) return replyError(callback, "Chat room not found");

        const message = await prisma.message.create({
          data: {
            senderId: userId,
            receiverId: room.isGroup ? null : (receiverId || null),
            chatRoomId: room.id,
            content: content?.trim() || null,
            imageUrls,
            videoUrls,
            isEphemeral,
            expiresAt: isEphemeral && expiresAt ? new Date(expiresAt) : null,
            replyToId: replyToId || null,
          },
          include: {
            sender: {
              select: { id: true, username: true, avatarUrl: true },
            },
          },
        });

        io.to(room.id).emit("message_sent", message);
        callback?.({ ok: true, message });
      } catch (error) {
        console.error(error);
        replyError(callback, "Could not send message");
      }
    });

    socket.on("typing_start", async ({ roomId } = {}) => {
      if (!roomId) return;
      const room = await getRoomForUser(roomId, userId);
      if (room) socket.to(room.id).emit("typing_start", { roomId: room.id, userId });
    });

    socket.on("typing_stop", async ({ roomId } = {}) => {
      if (!roomId) return;
      const room = await getRoomForUser(roomId, userId);
      if (room) socket.to(room.id).emit("typing_stop", { roomId: room.id, userId });
    });

    socket.on("message_delivered", async ({ messageId } = {}, callback) => {
      if (!messageId) return replyError(callback, "Message ID is required");

      try {
        const message = await prisma.message.findUnique({
          where: { id: messageId },
          select: { id: true, chatRoomId: true },
        });
        if (!message?.chatRoomId) return replyError(callback, "Message not found");

        const room = await getRoomForUser(message.chatRoomId, userId);
        if (!room) return replyError(callback, "Chat room not found");

        await prisma.message.update({
          where: { id: message.id },
          data: {
            isDelivered: true,
            deliveredTo: { connect: { id: userId } },
          },
        });

        io.to(room.id).emit("message_delivered", { messageId: message.id, userId });
        callback?.({ ok: true });
      } catch (error) {
        console.error(error);
        replyError(callback, "Could not update delivery");
      }
    });

    socket.on("message_read", async ({ messageId } = {}, callback) => {
      if (!messageId) return replyError(callback, "Message ID is required");

      try {
        const message = await prisma.message.findUnique({
          where: { id: messageId },
          select: { id: true, chatRoomId: true },
        });
        if (!message?.chatRoomId) return replyError(callback, "Message not found");

        const room = await getRoomForUser(message.chatRoomId, userId);
        if (!room) return replyError(callback, "Chat room not found");

        await prisma.message.update({
          where: { id: message.id },
          data: {
            isRead: true,
            readBy: { connect: { id: userId } },
          },
        });

        io.to(room.id).emit("message_read", { messageId: message.id, userId });
        callback?.({ ok: true });
      } catch (error) {
        console.error(error);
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
        if (!message?.chatRoomId) return replyError(callback, "Message not found");

        const room = await getRoomForUser(message.chatRoomId, userId);
        if (!room) return replyError(callback, "Chat room not found");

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
          userId,
          liked: shouldLike,
        });
        callback?.({ ok: true, liked: shouldLike });
      } catch (error) {
        console.error(error);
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
        if (!room) return replyError(callback, "Chat room not found");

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
          io.to(room.id).emit("ephemeral_expired", { messageId: message.id });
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
        console.error(error);
        replyError(callback, "Could not open ephemeral message");
      }
    });

    socket.on("disconnect", () => {
      prisma.user.update({
        where: { id: userId },
        data: { isOnline: false, lastSeenAt: new Date() },
      }).catch(console.error);

      socket.broadcast.emit("presence_offline", { userId, isOnline: false });
    });
  });
};
