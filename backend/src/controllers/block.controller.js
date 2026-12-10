import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { FAIL, SUCCESS } from "../utils/HttpStatusText.js";
import prisma from "../utils/prisma.js";

const getBlockedUsers = asyncWrapper(async (req, res) => {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;
    const blocks = await prisma.block.findMany({
        where: { blockerId: req.user.id },
        select: {
            blocked: {
                select: {
                    id: true,
                    username: true,
                    firstName: true,
                    secondName: true,
                    avatarUrl: true
                }
            }
        },
        orderBy: { createdAt: "desc" },
        take: limit + 1,
        skip: (page - 1) * limit
    });

    const hasMore = blocks.length > limit;
    res.status(200).json({
        status: SUCCESS,
        data: {
            blockedUsers: blocks.slice(0, limit).map(({ blocked }) => blocked),
            page,
            hasMore
        }
    });
});

const blockUser = asyncWrapper(async (req, res, next) => {
    const blockedId = req.params.userId;
    const blockerId = req.user.id;

    if (!blockedId) {
        return next(AppError("User ID is required", 400, FAIL));
    }

    if (blockedId === blockerId) {
        return next(AppError("You cannot block yourself", 400, FAIL));
    }

    const user = await prisma.user.findUnique({
        where: { id: blockedId },
        select: { id: true }
    });

    if (!user) {
        return next(AppError("User not found", 404, FAIL));
    }

    await prisma.$transaction([
        prisma.follow.deleteMany({
            where: {
                OR: [
                    { followerId: blockerId, followingId: blockedId },
                    { followerId: blockedId, followingId: blockerId }
                ]
            }
        }),
        prisma.block.upsert({
            where: {
                blockerId_blockedId: { blockerId, blockedId }
            },
            create: { blockerId, blockedId },
            update: {}
        })
    ]);

    res.status(200).json({
        status: SUCCESS,
        message: "User blocked successfully",
        data: { blockedUserId: blockedId }
    });
});

const unblockUser = asyncWrapper(async (req, res, next) => {
    const blockedId = req.params.userId;
    const blockerId = req.user.id;

    if (!blockedId) {
        return next(AppError("User ID is required", 400, FAIL));
    }

    const existingBlock = await prisma.block.findUnique({
        where: {
            blockerId_blockedId: { blockerId, blockedId }
        }
    });

    if (!existingBlock) {
        return next(AppError("Blocked user not found", 404, FAIL));
    }

    await prisma.block.delete({
        where: {
            blockerId_blockedId: { blockerId, blockedId }
        }
    });

    res.status(200).json({
        status: SUCCESS,
        message: "User unblocked successfully",
        data: { unblockedUserId: blockedId }
    });
});

export { getBlockedUsers, blockUser, unblockUser };