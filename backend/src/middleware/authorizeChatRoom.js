import { asyncWrapper } from "./asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { FAIL } from "../utils/HttpStatusText.js";
import { getAcceptedChatMembership, isChatRoomAdmin } from "../utils/chatPermissions.js";
import prisma from "../utils/prisma.js";
import { REJECTED, PENDING, ACCEPTED, REMOVED } from "../utils/chatStatus.js";
import { ADMIN, MEMBER } from "../utils/chatRole.js";

export const authorizeChatMember = asyncWrapper(async (req, res, next) => {
  const roomId = req.params.roomId;
  const membership = await getAcceptedChatMembership(roomId, req.user.id);

  if (!membership) {
    return next(AppError("Chat room not found or access denied", 404, FAIL));
  }

  req.chatMembership = membership;
  next();
});

export const authorizeChatAdmin = asyncWrapper(async (req, res, next) => {
  const roomId = req.params.roomId;
  const isAdmin = await isChatRoomAdmin(roomId, req.user.id);

  if (!isAdmin) {
    return next(AppError("Only room admins can perform this action", 403, FAIL));
  }

  next();
});

export const authorizeChatMemberRemoval = asyncWrapper(async (req, res, next) => {
  const { roomId, userId } = req.params;

  if (!req.user?.id) {
    return next(AppError("Authentication required", 401, FAIL));
  }

  const targetMembership = await prisma.chatRoomMember.findUnique({
    where: { userId_roomId: { userId, roomId } },
  });

  if (!targetMembership) {
    return next(AppError("Chat room member not found", 404, FAIL));
  }

  if (targetMembership.status === REMOVED) {
    return next(AppError("Chat room member not found", 404, FAIL));
  }

  const actingMembership = await getAcceptedChatMembership(roomId, req.user.id);
  if (!actingMembership) {
    return next(AppError("Chat room not found or access denied", 404, FAIL));
  }

  if (req.user.id !== userId && actingMembership.role !== ADMIN) {
    return next(AppError("Only room admins can remove other members", 403, FAIL));
  }

  if (targetMembership.status === ACCEPTED && targetMembership.role === ADMIN) {
    const adminCount = await prisma.chatRoomMember.count({
      where: { roomId, status: ACCEPTED, role: ADMIN },
    });

    if (adminCount === 1) {
      return next(AppError("The last admin cannot be removed", 409, FAIL));
    }
  }

  req.chatTargetMembership = targetMembership;
  next();
});

export const authorizeChatInviteOwner = asyncWrapper(async (req, res, next) => {
  const { roomId, userId } = req.params;

  if (req.user.id !== userId) {
    return next(AppError("You can only respond to your own invitation", 403, FAIL));
  }

  const membership = await prisma.chatRoomMember.findUnique({
    where: { userId_roomId: { userId, roomId } },
  });

  if (!membership || membership.status !== PENDING) {
    return next(AppError("Invitation not found", 404, FAIL));
  }

  req.chatInvitation = membership;
  next();
});

export const authorizeChatMessageOwner = asyncWrapper(async (req, res, next) => {
  const message = await prisma.message.findUnique({
    where: { id: req.params.messageId },
    select: {
      id: true,
      senderId: true,
      chatRoomId: true,
      isDeleted: true,
      content: true,
      imageUrls: true,
      videoUrls: true,
    },
  });

  if (!message || message.isDeleted) {
    return next(AppError("Message not found", 404, FAIL));
  }

  if (message.senderId !== req.user.id) {
    return next(AppError("You are not authorized to update or delete this message", 403, FAIL));
  }

  if (message.chatRoomId) {
    const membership = await getAcceptedChatMembership(message.chatRoomId, req.user.id);
    if (!membership) {
      return next(AppError("Chat room not found or access denied", 404, FAIL));
    }
  }

  req.chatMessage = message;
  next();
});
