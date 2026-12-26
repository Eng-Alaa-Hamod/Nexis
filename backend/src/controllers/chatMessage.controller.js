import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { FAIL, SUCCESS } from "../utils/HttpStatusText.js";
import prisma from "../utils/prisma.js";
import { messageSelect } from "../utils/chatSelect.js";
import { ACCEPTED } from "../utils/chatStatus.js";
import { encryptMessage, decryptMessage } from "../utils/messageCrypto.js";

const decryptMessageFields = (message, roomId) => ({
    ...message,
    content: decryptMessage(message.content, roomId),
    ...(message.replyTo
        ? { replyTo: { ...message.replyTo, content: decryptMessage(message.replyTo.content, roomId) } }
        : {}),
});

const uploadChatMedia = asyncWrapper(async (req, res) => {
    const files = req.files && !Array.isArray(req.files)
        ? [...(req.files.image || []), ...(req.files.video || [])]
        : (req.files || []);
    const imageUrls = files
        .filter((file) => file.mimetype?.startsWith("image/"))
        .map((file) => file.path);
    const videoUrls = files
        .filter((file) => file.mimetype?.startsWith("video/"))
        .map((file) => file.path);

    if (imageUrls.length === 0 && videoUrls.length === 0) {
        return res.status(400).json({
            status: FAIL,
            message: "At least one image or video is required",
        });
    }

    res.status(200).json({
        status: SUCCESS,
        message: "Chat media uploaded successfully",
        data: { imageUrls, videoUrls },
    });
});

const getMessages = asyncWrapper(async (req, res, next) => {
    const { roomId } = req.params;
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);

    const messages = await prisma.message.findMany({
        where: { chatRoomId: roomId },
        select: messageSelect,
        orderBy: { createdAt: "desc" },
        take: limit,
    });

    res.status(200).json({
        status: SUCCESS,
        message: "Chat messages fetched successfully",
        data: messages.reverse().map((message) => decryptMessageFields(message, roomId)),
    });
});

const updateMessage = asyncWrapper(async (req, res, next) => {
    const { messageId } = req.params;
    let { content, imageUrls, videoUrls } = req.body;
    const uploadedFiles = req.files && !Array.isArray(req.files)
        ? [...(req.files.image || []), ...(req.files.video || [])]
        : (req.files || []);
    const uploadedImageUrls = uploadedFiles
        .filter((file) => file.mimetype?.startsWith("image/"))
        .map((file) => file.path);
    const uploadedVideoUrls = uploadedFiles
        .filter((file) => file.mimetype?.startsWith("video/"))
        .map((file) => file.path);

    if (uploadedImageUrls.length > 0) {
        if (typeof imageUrls === "string") {
            try {
                imageUrls = JSON.parse(imageUrls);
            } catch {
                imageUrls = [imageUrls];
            }
        }
        imageUrls = [
            ...(Array.isArray(imageUrls) ? imageUrls : req.chatMessage.imageUrls),
            ...uploadedImageUrls,
        ];
    }
    if (uploadedVideoUrls.length > 0) {
        if (typeof videoUrls === "string") {
            try {
                videoUrls = JSON.parse(videoUrls);
            } catch {
                videoUrls = [videoUrls];
            }
        }
        videoUrls = [
            ...(Array.isArray(videoUrls) ? videoUrls : req.chatMessage.videoUrls),
            ...uploadedVideoUrls,
        ];
    }

    if (
        content === undefined &&
        imageUrls === undefined &&
        videoUrls === undefined
    ) {
        return next(AppError("At least one field is required to update", 400, FAIL));
    }

    if (content !== undefined && typeof content !== "string") {
        return next(AppError("Message content must be a string", 400, FAIL));
    }

    if (imageUrls !== undefined && !Array.isArray(imageUrls)) {
        return next(AppError("imageUrls must be an array", 400, FAIL));
    }

    if (videoUrls !== undefined && !Array.isArray(videoUrls)) {
        return next(AppError("videoUrls must be an array", 400, FAIL));
    }

    const data = { isEdited: true };
    if (content !== undefined) data.content = encryptMessage(content.trim() || null, req.chatMessage.chatRoomId);
    if (imageUrls !== undefined) data.imageUrls = imageUrls;
    if (videoUrls !== undefined) data.videoUrls = videoUrls;

    const finalContent = data.content !== undefined
        ? data.content
        : req.chatMessage.content;
    const finalImageUrls = data.imageUrls !== undefined
        ? data.imageUrls
        : req.chatMessage.imageUrls;
    const finalVideoUrls = data.videoUrls !== undefined
        ? data.videoUrls
        : req.chatMessage.videoUrls;

    if (
        !finalContent?.trim() &&
        finalImageUrls.length === 0 &&
        finalVideoUrls.length === 0
    ) {
        return next(AppError("Message content or media is required", 400, FAIL));
    }

    const message = await prisma.message.update({
        where: { id: messageId },
        data,
        select: messageSelect,
    });

    const decryptedMessage = decryptMessageFields(message, message.chatRoomId);
    req.app.get("io")?.to(message.chatRoomId).emit("message_updated", decryptedMessage);

    res.status(200).json({
        status: SUCCESS,
        message: "Message updated successfully",
        data: decryptedMessage,
    });
});

const deleteMessage = asyncWrapper(async (req, res, next) => {
    const { messageId } = req.params;

    const message = await prisma.message.update({
        where: { id: messageId },
        data: {
            isDeleted: true,
            content: null,
            imageUrls: [],
            videoUrls: [],
        },
        select: messageSelect,
    });

    const decryptedMessage = decryptMessageFields(message, message.chatRoomId);
    req.app.get("io")?.to(message.chatRoomId).emit("message_deleted", decryptedMessage);

    res.status(200).json({
        status: SUCCESS,
        message: "Message deleted successfully",
        data: decryptedMessage,
    });
});

const likedBy = asyncWrapper(async (req, res, next) => {
    const { messageId } = req.params;
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const userId = req.user.id;

    const message = await prisma.message.findUnique({
        where: { id: messageId },
        select: {
            id: true,
            isDeleted: true,
            chatRoomId: true,
            senderId: true,
            receiverId: true,
        },
    });

    if (!message || message.isDeleted) {
        return next(AppError("Message not found", 404, FAIL));
    }

    if (message.chatRoomId) {
        const membership = await prisma.chatRoomMember.findUnique({
            where: {
                userId_roomId: {
                    userId,
                    roomId: message.chatRoomId,
                },
            },
            select: { status: true },
        });

        if (!membership || membership.status !== ACCEPTED) {
            return next(AppError("Chat room not found or access denied", 404, FAIL));
        }

    } else if (message.senderId !== userId && message.receiverId !== userId) {
        return next(AppError("Message not found or access denied", 404, FAIL));
    }

    const [likes, total, currentUserLike] = await Promise.all([
        prisma.likeMessage.findMany({
            where: { messageId },
            select: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        firstName: true,
                        secondName: true,
                        avatarUrl: true,
                        isOnline: true,
                        lastSeenAt: true,
                    },
                },
            },
            take: limit + 1,
            skip: (page - 1) * limit,
        }),

        prisma.likeMessage.count({ where: { messageId } }),
        
        prisma.likeMessage.findUnique({
            where: {
                userId_messageId: {
                    userId,
                    messageId,
                },
            },
            select: { userId: true },
        }),
    ]);

    const hasMore = likes.length > limit;

    res.status(200).json({
        status: SUCCESS,
        message: "Chat message likes fetched successfully",
        data: {
            likes: likes.slice(0, limit).map(({ user }) => ({ user })),
            total,
            page,
            hasMore,
            isLiked: Boolean(currentUserLike),
        },
    });
});

const readBy = asyncWrapper(async (req, res, next) => {
    const { messageId } = req.params;
    const userId = req.user.id;

    const message = await prisma.message.findUnique({
        where: { id: messageId },
        select: {
            id: true,
            isDeleted: true,
            chatRoomId: true,
            senderId: true,
            receiverId: true,
            readBy: {
                select: {
                    id: true,
                    username: true,
                    firstName: true,
                    secondName: true,
                    avatarUrl: true,
                    isOnline: true,
                    lastSeenAt: true,
                },
            },
        },
    });

    if (!message || message.isDeleted) {
        return next(AppError("Message not found", 404, FAIL));
    }

    if (message.chatRoomId) {
        const membership = await prisma.chatRoomMember.findUnique({
            where: {
                userId_roomId: {
                    userId,
                    roomId: message.chatRoomId,
                },
            },
            select: { status: true },
        });

        if (!membership || membership.status !== ACCEPTED) {
            return next(AppError("Chat room not found or access denied", 404, FAIL));
        }
    } else if (message.senderId !== userId && message.receiverId !== userId) {
        return next(AppError("Message not found or access denied", 404, FAIL));
    }

    res.status(200).json({
        status: SUCCESS,
        message: "Chat message read users fetched successfully",
        data: {
            users: message.readBy,
            total: message.readBy.length,
            isReadByCurrentUser: message.readBy.some((user) => user.id === userId),
        },
    });
});

export {
    getMessages,
    uploadChatMedia,
    updateMessage,
    deleteMessage,
    likedBy,
    readBy
};