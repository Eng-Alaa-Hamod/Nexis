import prisma from "./prisma.js";

export const getAcceptedChatMembership = (roomId, userId) =>
  prisma.chatRoomMember.findUnique({
    where: { userId_roomId: { userId, roomId } },
  }).then((membership) =>
    membership?.status === "ACCEPTED" ? membership : null
  );

export const isChatRoomAdmin = async (roomId, userId) => {
  const membership = await getAcceptedChatMembership(roomId, userId);
  return membership?.role === "ADMIN";
};
