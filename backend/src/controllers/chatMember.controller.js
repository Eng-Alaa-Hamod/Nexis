import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { ADMIN, MEMBER } from "../utils/chatRole.js";
import { ACCEPTED, PENDING, REJECTED, REMOVED } from "../utils/chatStatus.js";
import { FAIL, SUCCESS } from "../utils/HttpStatusText.js";
import prisma from "../utils/prisma.js";

const getMembers = asyncWrapper(async (req, res, next) => {
    const { roomId } = req.params;
    const memberships = await prisma.chatRoomMember.findMany({
        where: { roomId, status: ACCEPTED },
        orderBy: { createdAt: "asc" },
        include: {
            user: {
                select: { id: true, username: true, firstName: true, secondName: true, avatarUrl: true, isOnline: true, lastSeenAt: true },
            },
        },
    });

    res.status(200).json({
        status: SUCCESS,
        message: "Chat room members fetched successfully",
        data: memberships,
    });
});



const inviteMember = asyncWrapper(async (req, res, next) => {
    const userId = req.body.userId;
    const { roomId } = req.params;

    if (!userId) {
        return next(AppError("User ID is required", 400, FAIL));
    }

    if (userId === req.user.id) {
        return next(AppError("You cannot invite yourself", 400, FAIL));
    }

    const targetUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true },
    });

    if (!targetUser) {
        return next(AppError("User not found", 404, FAIL));
    }

    const room = await prisma.chatRoom.findUnique({
        where: { id: roomId },
        select: { id: true, isPrivate: true, isGroup: true },
    });

    if (!room) {
        return next(AppError("Chat room not found", 404, FAIL));
    }

    const invitationStatus = room.isGroup && !room.isPrivate ? ACCEPTED : PENDING;

    const isMemberExists = await prisma.chatRoomMember.findUnique({
        where: { userId_roomId: { userId, roomId } },
    })

    if (isMemberExists?.status === ACCEPTED) {
        return next(AppError("User is already a member", 409, FAIL));
    }
    if (isMemberExists?.status === PENDING && invitationStatus === PENDING) {
        return next(AppError("Invitation is already pending", 409, FAIL));
    }

    const membership = await prisma.chatRoomMember.upsert({
        where: {
            userId_roomId: { userId, roomId }
        },
        update: {
            status: invitationStatus,
            role: MEMBER,
            joinedAt: invitationStatus === ACCEPTED ? new Date() : null
        },
        create: {
            userId,
            roomId,
            role: MEMBER,
            status: invitationStatus,
            joinedAt: invitationStatus === ACCEPTED ? new Date() : null
        },
    })

    res.status(201).json({
        status: SUCCESS,
        message: "Member invitation sent successfully",
        data: membership,
    });

})

const fetchInvitation = asyncWrapper(async (req, res, next) => {
    const userId = req.user.id;
    const { roomId } = req.params;

    const invitation = await prisma.chatRoomMember.findUnique({
        where: {
            userId_roomId: { userId, roomId },
        },
        include: {
            room: {
                select: {
                    id: true,
                    name: true,
                    avatarUrl: true,
                    isPrivate: true,
                    isGroup: true,
                    createdAt: true,
                    admins: {
                        select: {
                            id: true,
                            username: true,
                            firstName: true,
                            secondName: true,
                            avatarUrl: true,
                        },
                    },
                },
            },
        },
    });

    if (!invitation || invitation.status !== PENDING) {
        return next(AppError("Invitation not found", 404, FAIL));
    }

    res.status(200).json({
        status: SUCCESS,
        message: "Chat room invitation fetched successfully",
        data: invitation,
    });
});

const respondToInvite = asyncWrapper(async (req, res, next) => {
    const { roomId, userId } = req.params;
    const { status } = req.body;

    if (req.user.id !== userId) {
        return next(AppError("You can only respond to your own invitation", 403, FAIL));
    }

    if (![ACCEPTED, REJECTED].includes(status)) {
        return next(AppError("Status must be ACCEPTED or REJECTED", 400, FAIL));
    }

    const membership = await prisma.chatRoomMember.findUnique({
        where: { userId_roomId: { userId, roomId } },
    });

    if (!membership || membership.status !== PENDING) {
        return next(AppError("Invitation not found", 404, FAIL));
    }

    const updatedMembership = await prisma.chatRoomMember.update({
        where: { userId_roomId: { userId, roomId } },
        data: {
            status,
            joinedAt: status === ACCEPTED ? new Date() : null,
        },
    });

    res.status(200).json({
        status: SUCCESS,
        message: status === ACCEPTED
            ? "Chat room invitation accepted successfully"
            : "Chat room invitation rejected successfully",
        data: updatedMembership,
    });
});

const removeMember = asyncWrapper(async (req, res, next) => {
    const { roomId, userId } = req.params;

    const membership = await prisma.chatRoomMember.update({
        where: { userId_roomId: { userId, roomId } },
        data: {
            status: REMOVED,
            joinedAt: null,
        },
    });

    res.status(200).json({
        status: SUCCESS,
        message: req.user.id === userId
            ? "Left chat room successfully"
            : "Chat room member removed successfully",
        data: membership,
    });
});

const leaveRoom = asyncWrapper(async (req, res, next) => {
    const { roomId } = req.params;
    const userId = req.user.id;

    const membership = await prisma.chatRoomMember.findUnique({
        where: {
            userId_roomId: { userId, roomId },
        },
    });

    if (!membership || membership.status !== ACCEPTED) {
        return next(AppError("Chat room membership not found", 404, FAIL));
    }

    if (membership.role === ADMIN) {
        const adminCount = await prisma.chatRoomMember.count({
            where: { roomId, status: ACCEPTED, role: ADMIN },
        });

        if (adminCount === 1) {
            return next(AppError("The last admin cannot leave the chat room", 409, FAIL));
        }
    }

    const updatedMembership = await prisma.chatRoomMember.update({
        where: {
            userId_roomId: { userId, roomId },
        },
        data: {
            status: REMOVED,
            joinedAt: null,
        },
    });

    res.status(200).json({
        status: SUCCESS,
        message: "Left chat room successfully",
        data: updatedMembership,
    });
});

const changeMemberRole = asyncWrapper(async (req, res, next) => {
    const { roomId, userId } = req.params;
    const { role } = req.body;

    if (![ADMIN, MEMBER].includes(role)) {
        return next(AppError("Role must be ADMIN or MEMBER", 400, FAIL));
    }

    const membership = await prisma.chatRoomMember.findUnique({
        where: { userId_roomId: { userId, roomId } },
    });

    if (!membership || membership.status !== ACCEPTED) {
        return next(AppError("Chat room member not found", 404, FAIL));
    }

    if (membership.role === role) {
        return next(AppError(`Member is already ${role}`, 409, FAIL));
    }

    if (membership.role === ADMIN && role === MEMBER) {
        const adminCount = await prisma.chatRoomMember.count({
            where: { roomId, status: ACCEPTED, role: ADMIN },
        });

        if (adminCount === 1) {
            return next(AppError("The last admin cannot be changed to MEMBER", 409, FAIL));
        }
    }

    const updatedMembership = await prisma.chatRoomMember.update({
        where: { userId_roomId: { userId, roomId } },
        data: { role },
    });

    res.status(200).json({
        status: SUCCESS,
        message: role === ADMIN
            ? "Member promoted to admin successfully"
            : "Admin changed to member successfully",
        data: updatedMembership,
    });
});

export {
    getMembers,
    inviteMember,
    fetchInvitation,
    leaveRoom,
    removeMember,
    respondToInvite,
    changeMemberRole
};
