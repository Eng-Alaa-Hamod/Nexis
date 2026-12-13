import prisma from "./prisma.js";
import { deleteCloudinaryMedia } from "./deleteMedia.js";

export const cleanupExpiredChatMessages = async (io) => {
  const messages = await prisma.message.findMany({
    where: {
      isEphemeral: true,
      isDeleted: false,
      expiresAt: { lte: new Date() },
    },
    select: {
      id: true,
      chatRoomId: true,
      imageUrls: true,
      videoUrls: true,
    },
    take: 50,
  });

  for (const message of messages) {
    try {
      await Promise.all(
        [...message.imageUrls, ...message.videoUrls]
          .filter(Boolean)
          .map(deleteCloudinaryMedia)
      );

      await prisma.message.update({
        where: { id: message.id },
        data: {
          isDeleted: true,
          content: null,
          imageUrls: [],
          videoUrls: [],
        },
      });

      if (message.chatRoomId) {
        io.to(message.chatRoomId).emit("ephemeral_expired", {
          messageId: message.id,
        });
      }
    } catch (error) {
      console.error(`Failed to clean up expired chat message ${message.id}:`, error);
    }
  }
};
