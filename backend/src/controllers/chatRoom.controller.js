import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { isChatRoomAdmin } from "../utils/chatPermissions.js";
import { ADMIN, MEMBER } from "../utils/chatRole.js";
import { ACCEPTED, PENDING } from "../utils/chatStatus.js";
import { FAIL, SUCCESS } from "../utils/HttpStatusText.js";
import prisma from "../utils/prisma.js";
import { roomSelect, withRoomAvatar } from "../utils/chatSelect.js";
import { decryptMessage } from "../utils/messageCrypto.js";

const getRooms = asyncWrapper(async (req, res, next) => {
    const rooms = await prisma.chatRoom.findMany({
        where: {
            chatRoomMembers: { some: { userId: req.user.id, status: ACCEPTED } },
        },
        select: {
            id: true,
            name: true,
            avatarUrl: true,
            isPrivate: true,
            isGroup: true,
            createdAt: true,
            updatedAt: true,
            messages: {
                take: 1,
                orderBy: { createdAt: "desc" },
                select: {
                    id: true,
                    content: true,
                    createdAt: true,
                    senderId: true,
                },
            },
            chatRoomMembers: {
                where: { status: ACCEPTED },
                select: {
                    userId: true,
                    role: true,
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
            },
        },
        orderBy: { updatedAt: "desc" },
    })

    res.status(200).json({
        status: SUCCESS,
        message: "Chat rooms fetched successfully",
        data: rooms.map((room) => withRoomAvatar({
            ...room,
            messages: room.messages.map((message) => ({
                ...message,
                content: decryptMessage(message.content, room.id),
            })),
        }, req.user.id)),
    });
})

const getPublicRooms = asyncWrapper(async (req, res, next) => {
    const userId = req.user.id;
    const search = req.query.search
        ? req.query.search.trim()
        : "";

    const rooms = await prisma.chatRoom.findMany({
        where: {
            isPrivate: false,
            isGroup: true,
            ...(search
                ? {
                    name: {
                        contains: search,
                        mode: "insensitive",
                    },
                }
                : {}),
        },
        select: {
            id: true,
            name: true,
            avatarUrl: true,
            isPrivate: true,
            isGroup: true,
            createdAt: true,
            updatedAt: true,
            chatRoomMembers: {
                where: { status: ACCEPTED },
                select: { userId: true },
            },
        },
        orderBy: { updatedAt: "desc" },
    });

    const data = rooms.map((room) => ({
        id: room.id,
        name: room.name,
        avatarUrl: room.avatarUrl,
        isPrivate: room.isPrivate,
        isGroup: room.isGroup,
        createdAt: room.createdAt,
        updatedAt: room.updatedAt,
        memberCount: room.chatRoomMembers.length,
        isMember: room.chatRoomMembers.some((member) => member.userId === userId),
    }));

    res.status(200).json({
        status: SUCCESS,
        message: "Public chat rooms fetched successfully",
        data,
    });
});

const joinPublicRoom = asyncWrapper(async (req, res, next) => {
    const userId = req.user.id;
    const { roomId } = req.params;

    const room = await prisma.chatRoom.findUnique({
        where: { id: roomId },
        select: { id: true, name: true, isPrivate: true, isGroup: true },
    });

    if (!room) {
        return next(AppError("Chat room not found", 404, FAIL));
    }

    if (!room.isGroup || room.isPrivate) {
        return next(AppError("Only public group rooms can be joined directly", 403, FAIL));
    }

    const existingMembership = await prisma.chatRoomMember.findUnique({
        where: { userId_roomId: { userId, roomId } },
    });

    if (existingMembership?.status === ACCEPTED) {
        return next(AppError("You are already a member of this chat room", 409, FAIL));
    }

    const membership = await prisma.chatRoomMember.upsert({
        where: { userId_roomId: { userId, roomId } },
        update: {
            role: MEMBER,
            status: ACCEPTED,
            joinedAt: new Date(),
        },
        create: {
            userId,
            roomId,
            role: MEMBER,
            status: ACCEPTED,
            joinedAt: new Date(),
        },
    });

    res.status(200).json({
        status: SUCCESS,
        message: "Joined public chat room successfully",
        data: membership,
    });
});

const getOnlineFriends = asyncWrapper(async (req, res, next) => {
    const userId = req.user.id;

    const friends = await prisma.user.findMany({
        where: {
            id: { not: userId },
            isOnline: true,
            followers: { some: { followerId: userId, status: ACCEPTED } },
            following: { some: { followingId: userId, status: ACCEPTED } },
        },
        select: {
            id: true,
            username: true,
            firstName: true,
            secondName: true,
            avatarUrl: true,
            isOnline: true,
            lastSeenAt: true,
        },
        orderBy: { lastSeenAt: "desc" },
    })

    res.status(200).json({
        status: SUCCESS,
        message: "Online friends fetched successfully",
        data: friends,
    });
});

const createRoom = asyncWrapper(async (req, res, next) => {
    const userId = req.user.id;
    const { name, membersIds = [userId], isPrivate = false, isGroup = false, avatarUrl = null } = req.body;

    if (!isGroup && membersIds.length > 1) {
        return next(AppError("Cannot create a private room with more than 2 members", 400, FAIL));
    }

    if (!isGroup && membersIds.length === 1 && membersIds[0] === userId) {
        return next(AppError("Cannot create a private room with yourself", 400, FAIL));
    }

    if (!name && isGroup) {
        return next(AppError("Group chat must have a name", 400, FAIL));
    }

    const uniqueIds = [...new Set(membersIds)];

    if (!uniqueIds.includes(userId)) {
        uniqueIds.push(userId);
    }

    if (!isGroup && uniqueIds.length < 2) {
        return next(AppError("At least one member is required", 400, FAIL));
    }

    if (!isGroup && uniqueIds.length === 2) {
        const existing = await prisma.chatRoom.findFirst({
            where: {
                isGroup: false,
                chatRoomMembers: {
                    none: {
                        status: ACCEPTED,
                        userId: { notIn: uniqueIds },
                    },
                },
                AND: uniqueIds.map((id) => ({
                    chatRoomMembers: {
                        some: {
                            userId: id,
                            status: ACCEPTED,
                        },
                    },
                })),
            },
            select: roomSelect,
        });

        if (existing && existing.chatRoomMembers.length === 2) {
            return res.status(200).json({
                status: SUCCESS,
                message: "Direct chat room found",
                data: existing,
            });
        }
    }

    const room = await prisma.chatRoom.create({
        data: {
            name,
            avatarUrl: avatarUrl || null,
            isPrivate,
            isGroup,
            chatRoomMembers: {
                create: uniqueIds.map((id) => ({
                    userId: id,
                    role: isGroup ? (id === userId ? ADMIN : MEMBER) : MEMBER,
                    status: id === userId || (!isGroup && uniqueIds.length === 2) || (isGroup && !isPrivate)
                        ? ACCEPTED
                        : PENDING,
                    joinedAt: id === userId || (!isGroup && uniqueIds.length === 2) || (isGroup && !isPrivate)
                        ? new Date()
                        : null,
                })),
            },
        },
        select: roomSelect,
    })

    res.status(200).json({
        status: SUCCESS,
        message: "Chat room fetched successfully",
        data: withRoomAvatar(room, req.user.id),
    });
})

const getRoom = asyncWrapper(async (req, res, next) => {
    const data = await prisma.chatRoom.findUnique({
        where: { id: req.params.roomId },
        select: roomSelect,
    });
    if (!data) return next(AppError("Chat room not found", 404, FAIL));

    res.status(200).json({
        status: SUCCESS,
        message: "Chat room fetched successfully",
        data: withRoomAvatar(data, req.user.id),
    });
});

const deleteRoom = asyncWrapper(async (req, res, next) => {
    const { roomId } = req.params;
    await prisma.chatRoom.delete({ where: { id: roomId } });
    res.status(200).json({
        status: SUCCESS,
        message: "Chat room deleted successfully",
        data: null,
    });
});

const updateRoom = asyncWrapper(async (req, res, next) => {
    const userId = req.user.id;
    const { roomId } = req.params;
    const { name, avatarUrl, isPrivate } = req.body;

    if (!name && !avatarUrl && isPrivate === undefined) {
        return next(AppError("At least one field is required to update", 400, FAIL));
    }

    const isAdmin = await isChatRoomAdmin(roomId, userId);
    if (!isAdmin) {
        return next(AppError("Only room admins can update the privacy setting", 403, FAIL));
    }

    let data = {};

    if (isPrivate !== undefined) {
        await prisma.chatRoom.update({
            where: { id: roomId },
            data: { isPrivate },
        });
        data.isPrivate = isPrivate;
    }

    if (name) {
        await prisma.chatRoom.update({
            where: { id: roomId },
            data: { name },
        });
        data.name = name;
    }

    if (avatarUrl) {
        await prisma.chatRoom.update({
            where: { id: roomId },
            data: { avatarUrl },
        });
        data.avatarUrl = avatarUrl;
    }

    res.status(200).json({
        status: SUCCESS,
        message: "Chat room updated successfully",
        data: { id: roomId, ...data },
    });
});

const getAcceptedChatMembership = async (roomId, userId) => {
    return await prisma.chatRoomMember.findUnique({
        where: { userId_roomId: { userId, roomId } },
        select: { role: true, status: true },
    });
}

export {
    getRooms,
    getPublicRooms,
    joinPublicRoom,
    getOnlineFriends,
    createRoom,
    getRoom,
    deleteRoom,
    updateRoom,
    getAcceptedChatMembership
};