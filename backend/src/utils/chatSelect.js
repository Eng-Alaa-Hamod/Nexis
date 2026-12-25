export const roomSelect = {
  id: true,
  name: true,
  avatarUrl: true,
  isPrivate: true,
  isGroup: true,
  createdAt: true,
  updatedAt: true,
  chatRoomMembers: {
    where: { status: "ACCEPTED" },
    select: {
      userId: true,
      role: true,
      status: true,
      user: {
        select: { id: true, username: true, firstName: true, secondName: true, avatarUrl: true, isOnline: true, lastSeenAt: true },
      },
    },
  },
};

export const messageSelect = {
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
  sender: {
    select: { id: true, username: true, firstName: true, secondName: true, avatarUrl: true, isOnline: true, lastSeenAt: true },
  },
  replyTo: {
    select: {
      id: true,
      content: true,
      isDeleted: true,
      senderId: true,
      sender: { select: { id: true, username: true } },
    },
  },
};

export const withRoomAvatar = (room, userId) => {
  if (!room || room.isGroup) return room;

  const otherMembership = room.chatRoomMembers?.find((member) => member.userId !== userId);
  const otherMember = otherMembership?.user ?? room.members?.find((member) => member.id !== userId);
  return {
    ...room,
    avatarUrl: otherMember?.avatarUrl || null,
  };
};