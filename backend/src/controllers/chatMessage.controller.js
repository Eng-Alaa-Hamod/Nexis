import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { FAIL, SUCCESS } from "../utils/HttpStatusText.js";
import prisma from "../utils/prisma.js";
import { messageSelect } from "../utils/chatSelect.js";

const getMessages = asyncWrapper(async (req, res, next) => {
    const { roomId } = req.params;
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);

    const messages = await prisma.message.findMany({
        where: {
            chatRoomId: roomId,
            isDeleted: false,
        },
        select: messageSelect,
        orderBy: { createdAt: "desc" },
        take: limit,
    });

    res.status(200).json({
        status: SUCCESS,
        message: "Chat messages fetched successfully",
        data: messages.reverse(),
    });
});

const updateMessage = asyncWrapper(async (req, res, next) => {
    const { messageId } = req.params;
    const { content, imageUrls, videoUrls } = req.body;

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
    if (content !== undefined) data.content = content.trim() || null;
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

    res.status(200).json({
        status: SUCCESS,
        message: "Message updated successfully",
        data: message,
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

    res.status(200).json({
        status: SUCCESS,
        message: "Message deleted successfully",
        data: message,
    });
});

export {
    getMessages,
    updateMessage,
    deleteMessage,
};