import { asyncWrapper } from "../middleware/asyncWrapper.js"
import { AppError } from "../utils/AppError.js"
import { FAIL, SUCCESS } from "../utils/HttpStatusText.js"
import { ACCEPTED, PENDING } from "../utils/followStatus.js"
import { isBlocked } from "../utils/isBlocked.js"
import prisma from "../utils/prisma.js"
import { createNotification } from "../utils/notifications.js"

const userSelect = {
    id: true,
    username: true,
    firstName: true,
    secondName: true,
    bio: true,
    avatarUrl: true
}


const followUser = asyncWrapper(async (req, res, next) => {
    const followerId = req.user.id;
    const followingId = req.params.userId;


    if (!followingId) {
        return next(AppError("User ID is required", 400, FAIL));
    }

    if (followerId === followingId) {
        return next(AppError("You cannot follow yourself", 400, FAIL));
    }

    const targetUser = await prisma.user.findUnique({
        where: {
            id: followingId
        },
        select: {
            id: true,
            isPrivate: true
        }
    })

    if (!targetUser) {
        return next(AppError("User not found", 404, FAIL));
    }

    if (await isBlocked(prisma, followerId, followingId)) {
        return next(AppError("You cannot follow this user", 403, FAIL));
    }

    const existingFollow = await prisma.follow.findUnique({
        where: {
            followerId_followingId: { followerId, followingId }
        }
    })

    if (existingFollow) {
        return next(AppError("Follow request already exists", 409, FAIL));
    }

    const status = targetUser.isPrivate ? PENDING : ACCEPTED;

    await prisma.follow.create({
        data: { followerId, followingId, status }
    })

    if (status === PENDING) {
        await createNotification({
            req,
            recipientId: followingId,
            actorId: followerId,
            type: "follow_request",
            entityId: followerId
        });
    }

    res.status(status === ACCEPTED ? 200 : 201).json({
        status: SUCCESS,
        message: status === ACCEPTED ? "User followed successfully" : "Follow request sent",
        data: { followingId, status }
    });

})

const unfollowUser = asyncWrapper(async (req, res, next) => {
    const followerId = req.user.id;
    const followingId = req.params.userId;

    const existingFollow = await prisma.follow.findUnique({
        where: {
            followerId_followingId: { followerId, followingId }
        }
    });

    if (!existingFollow) {
        return next(AppError("Follow or follow request not found", 404, FAIL));
    }

    await prisma.follow.delete({
        where: {
            followerId_followingId: { followerId, followingId }
        }
    })

    res.status(200).json({
        status: SUCCESS,
        message: "Unfollowed or follow request cancelled",
        data: { followingId }
    });

})

const getFollowRequests = asyncWrapper(async (req, res, next) => {
    const userId = req.user.id;
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;
    const requests = await prisma.follow.findMany({
        where: {
            followingId: userId,
            status: PENDING
        },
        select: {
            id: true,
            createdAt: true,
            follower: { select: userSelect }
        },
        orderBy: { createdAt: "desc" },
        take: limit + 1,
        skip: (page - 1) * limit
    });

    const hasMore = requests.length > limit;
    res.status(200).json({
        status: SUCCESS,
        data: { requests: requests.slice(0, limit), page, hasMore }
    });
});

const acceptFollowRequest = asyncWrapper(async (req, res, next) => {
    const followingId = req.user.id;
    const followerId = req.params.userId;


    const pendingRequest = await prisma.follow.findUnique({
        where: {
            followerId_followingId: { followerId, followingId },
            status: PENDING
        }
    });

    if (!pendingRequest) {
        return next(AppError("Follow request not found", 404, FAIL));
    }

    await prisma.follow.update({
        where: {
            followerId_followingId: { followerId, followingId },
            status: PENDING
        },
        data: { status: ACCEPTED }
    });

    await createNotification({
        req,
        recipientId: followerId,
        actorId: followingId,
        type: "follow_accept",
        entityId: followingId
    });

    res.status(200).json({
        status: SUCCESS,
        message: "Follow request accepted",
        data: { followerId }
    });
});

const rejectFollowRequest = asyncWrapper(async (req, res, next) => {
    const followingId = req.user.id;
    const followerId = req.params.userId;

    const pendingRequest = await prisma.follow.findUnique({
        where: {
            followerId_followingId: { followerId, followingId },
            status: PENDING
        }
    });

    if (!pendingRequest) {
        return next(AppError("Follow request not found", 404, FAIL));
    }

    await prisma.follow.delete({
        where: {
            followerId_followingId: { followerId, followingId }
        }
    });

    res.status(200).json({
        status: SUCCESS,
        message: "Follow request rejected",
        data: { followerId }
    });
});

const canSeeFollowList = async (viewerId, targetUser) => {
    if (viewerId === targetUser.id || !targetUser.isPrivate) {
        return true;
    }

    const follow = await prisma.follow.findUnique({
        where: {
            followerId_followingId: {
                followerId: viewerId,
                followingId: targetUser.id
            }
        },
        select: { status: true }
    });

    return follow?.status === ACCEPTED;
}

const getFollowers = asyncWrapper(async (req, res, next) => {
    const viewerId = req.user.id;
    const targetUserId = req.params.userId;
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;

    const targetUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, isPrivate: true }
    });

    if (!targetUser) {
        return next(AppError("User not found", 404, FAIL));
    }

    if (!viewerId) {
        return next(AppError("Authentication is required to view this list", 401, FAIL));
    }

    if (await isBlocked(prisma, viewerId, targetUserId)) {
        return next(AppError("You cannot view this account", 403, FAIL));
    }

    if (!(await canSeeFollowList(viewerId, targetUser))) {
        return next(AppError("You must be an accepted follower to view this list", 403, FAIL));
    }

    const results = await prisma.follow.findMany({
        where: { followingId: targetUserId, status: ACCEPTED },
        select: { follower: { select: userSelect } },
        orderBy: { createdAt: "desc" },
        take: limit + 1,
        skip: (page - 1) * limit
    });

    const hasMore = results.length > limit;
    res.status(200).json({
        status: SUCCESS,
        data: {
            followers: results.slice(0, limit).map((record) => record.follower),
            page,
            hasMore
        }
    });
})

const getFollowing = asyncWrapper(async (req, res, next) => {
    const viewerId = req.user.id;
    const targetUserId = req.params.userId;
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;

    const targetUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, isPrivate: true }
    });

    if (!targetUser) {
        return next(AppError("User not found", 404, FAIL));
    }

    if (!viewerId) {
        return next(AppError("Authentication is required to view this list", 401, FAIL));
    }

    if (await isBlocked(prisma, viewerId, targetUserId)) {
        return next(AppError("You cannot view this account", 403, FAIL));
    }

    if (!(await canSeeFollowList(viewerId, targetUser))) {
        return next(AppError("You must be an accepted follower to view this list", 403, FAIL));
    }

    const results = await prisma.follow.findMany({
        where: { followerId: targetUserId, status: ACCEPTED },
        select: { following: { select: userSelect } },
        orderBy: { createdAt: "desc" },
        take: limit + 1,
        skip: (page - 1) * limit
    });

    const hasMore = results.length > limit;
    res.status(200).json({
        status: SUCCESS,
        data: {
            following: results.slice(0, limit).map((record) => record.following),
            page,
            hasMore
        }
    });
})

const checkFollowStatus = asyncWrapper(async (req, res, next) => {
    const followerId = req.user.id;
    const followingId = req.params.userId;

    const targetUser = await prisma.user.findUnique({
        where: { id: followingId },
        select: { id: true }
    });

    if (!targetUser) {
        return next(AppError("User not found", 404, FAIL));
    }

    const follow = await prisma.follow.findUnique({
        where: {
            followerId_followingId: { followerId, followingId }
        },
        select: { status: true }
    });

    let status = "NONE";
    if (follow?.status === ACCEPTED) status = "FOLLOWING";
    if (follow?.status === PENDING) status = "REQUESTED";

    res.status(200).json({
        status: SUCCESS,
        data: { status }
    });
});

export {
    followUser,
    unfollowUser,
    getFollowRequests,
    acceptFollowRequest,
    rejectFollowRequest,
    getFollowers,
    getFollowing,
    checkFollowStatus
}