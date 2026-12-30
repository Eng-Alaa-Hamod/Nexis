import { ACCEPTED } from "../utils/followStatus.js";
import { isBlocked } from "../utils/isBlocked.js";
import prisma from "../utils/prisma.js";
import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { FAIL, SUCCESS } from "../utils/HttpStatusText.js";
import { deleteCloudinaryMedia } from "../utils/deleteMedia.js";
import { createNotification } from "../utils/notifications.js";
const selectAuthor = { id: true, username: true, firstName: true, secondName: true, avatarUrl: true };

const parseOptionalInteger = (value, fieldName) => {
    if (value === undefined) return undefined;
    if (value === null || String(value).trim() === "") return null;

    const parsed = Number(value);
    if (!Number.isInteger(parsed)) {
        throw AppError(`${fieldName} must be an integer`, 400, FAIL);
    }

    return parsed;
};

const checkStoryAccess = async (story, userId, action) => {

    if (story.expiresAt <= new Date()) {
        return { message: "Story has expired", statusCode: 404 };
    }

    if (story.authorId !== userId && await isBlocked(prisma, userId, story.authorId)) {
        return { message: `You cannot ${action} this story`, statusCode: 403 };
    }

    if (story.authorId !== userId && story.author.isPrivate) {
        const follow = await prisma.follow.findUnique({
            where: {
                followerId_followingId: {
                    followerId: userId,
                    followingId: story.authorId
                }
            },
            select: { status: true }
        });

        if (follow?.status !== ACCEPTED) {
            return {
                message: `You must be an accepted follower to ${action} this story`,
                statusCode: 403
            };
        }
    }

    return null;
};

const addStory = asyncWrapper(async (req, res, next) => {
    const { content, textX, textY, angle, background } = req.body;
    const parsedTextX = parseOptionalInteger(textX, "textX");
    const parsedTextY = parseOptionalInteger(textY, "textY");
    const parsedAngle = parseOptionalInteger(angle, "angle");

    const imageUrl = req.file?.fieldname === "image" ? req.file.path : undefined;
    const videoUrl = req.file?.fieldname === "video" ? req.file.path : undefined;

    if (background !== undefined && background !== null && typeof background !== "string") {
        return next(AppError("background must be a string", 400, FAIL));
    }

    if (!content && !imageUrl && !videoUrl) {
        return next(AppError("Story content or media (image/video) is required", 400, FAIL));
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const story = await prisma.story.create({
        data: {
            ...(parsedTextX !== undefined ? { textX: parsedTextX } : {}),
            ...(parsedTextY !== undefined ? { textY: parsedTextY } : {}),
            ...(parsedAngle !== undefined ? { angle: parsedAngle } : {}),
            ...(background !== undefined ? { background } : {}),
            ...(content !== undefined ? { content } : {}),
            ...(imageUrl ? { imageUrl } : {}),
            ...(videoUrl ? { videoUrl } : {}),
            expiresAt,
            authorId: req.user.id
        },
        include: {
            author: {
                select: selectAuthor
            },
            _count: {
                select: { likes: true }
            }
        }
    });

    res.status(201).json({ status: SUCCESS, data: { story } });
});

const getStories = asyncWrapper(async (req, res, next) => {
    const userId = req.user.id;
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 10;

    const [userFollowing, blocks] = await Promise.all([
        prisma.follow.findMany({
            where: {
                followerId: userId,
                status: ACCEPTED
            },
            select: { followingId: true }
        }),
        prisma.block.findMany({
            where: {
                OR: [
                    { blockerId: userId },
                    { blockedId: userId }
                ]
            },
            select: { blockerId: true, blockedId: true }
        })
    ]);

    const followingIds = userFollowing.map(follow => follow.followingId);
    const blockIds = new Set(
        blocks.map(block => block.blockerId === userId ? block.blockedId : block.blockerId)
    );

    const stories = await prisma.story.findMany({
        where: {
            AND: [
                { authorId: { in: followingIds } },
                { authorId: { notIn: Array.from(blockIds) } },
                { expiresAt: { gt: new Date() } }
            ]
        },
        select: {
            id: true,
            content: true,
            imageUrl: true,
            videoUrl: true,
            textX: true,
            textY: true,
            angle: true,
            background: true,
            createdAt: true,
            author: {
                select: selectAuthor
            },
            _count: {
                select: { likes: true }
            },
            likes: {
                where: { userId },
                select: { id: true }
            }
        },
        orderBy: { createdAt: "desc" },
        take: limit + 1,
        skip: (page - 1) * limit
    });

    const hasMore = stories.length > limit;
    res.status(200).json({
        status: SUCCESS,
        data: {
            stories: stories
                .slice(0, limit)
                .map(({ likes, ...story }) => ({ ...story, isLiked: likes.length > 0 })),
            page,
            hasMore
        }
    });
});

const getMyStories = asyncWrapper(async (req, res, next) => {
    const stories = await prisma.story.findMany({
        where: {
            authorId: req.user.id,
            expiresAt: { gt: new Date() }
        },
        select: {
            id: true,
            content: true,
            imageUrl: true,
            videoUrl: true,
            textX: true,
            textY: true,
            angle: true,
            background: true,
            createdAt: true,
            author: {
                select: selectAuthor
            },
            _count: {
                select: { likes: true }
            },
            likes: {
                where: { userId: req.user.id },
                select: { id: true }
            }
        },
        orderBy: { createdAt: "desc" }
    });

    res.status(200).json({
        status: SUCCESS,
        data: {
            stories: stories.map(({ likes, ...story }) => ({ ...story, isLiked: likes.length > 0 }))
        }
    });
});

const getStoryById = asyncWrapper(async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;

    const story = await prisma.story.findUnique({
        where: { id },
        include: {
            author: {
                select: { ...selectAuthor, isPrivate: true }
            },
            _count: {
                select: { likes: true }
            }
        }
    });

    if (!story) {
        return next(AppError("Story not found", 404, FAIL));
    }

    const accessError = await checkStoryAccess(story, userId, "view");
    if (accessError) {
        return next(AppError(accessError.message, accessError.statusCode, FAIL));
    }

    res.status(200).json({ status: SUCCESS, data: { story } });
});

const updateStory = asyncWrapper(async (req, res, next) => {
    const { id } = req.params;
    const { content, textX, textY, angle, background } = req.body;
    const parsedTextX = parseOptionalInteger(textX, "textX");
    const parsedTextY = parseOptionalInteger(textY, "textY");
    const parsedAngle = parseOptionalInteger(angle, "angle");
    const imageUrl = req.file?.fieldname === "image" ? req.file.path : undefined;
    const videoUrl = req.file?.fieldname === "video" ? req.file.path : undefined;

    if (background !== undefined && background !== null && typeof background !== "string") {
        return next(AppError("background must be a string", 400, FAIL));
    }

    const story = await prisma.story.findUnique({
        where: { id }
    });

    if (!story) {
        return next(AppError("Story not found", 404, FAIL));
    }

    if (story.authorId !== req.user.id) {
        return next(AppError("You are not authorized to update this story", 403, FAIL));
    }

    const updatedStory = await prisma.story.update({
        where: { id },
        data: {
            content: content !== undefined ? content : story.content,
            ...(parsedTextX !== undefined ? { textX: parsedTextX } : {}),
            ...(parsedTextY !== undefined ? { textY: parsedTextY } : {}),
            ...(parsedAngle !== undefined ? { angle: parsedAngle } : {}),
            ...(background !== undefined ? { background } : {}),
            ...(imageUrl ? { imageUrl: imageUrl } : {}),
            ...(videoUrl ? { videoUrl: videoUrl } : {})
        },
        include: {
            author: {
                select: selectAuthor
            },
            _count: {
                select: { likes: true }
            }
        }
    });

    if (story.imageUrl && imageUrl) {
        await deleteCloudinaryMedia(story.imageUrl);
    }

    if (story.videoUrl && videoUrl) {
        await deleteCloudinaryMedia(story.videoUrl);
    }

    res.status(200).json({ status: SUCCESS, data: { story: updatedStory } });
});

const deleteStory = asyncWrapper(async (req, res, next) => {
    const { id } = req.params;

    const story = await prisma.story.findUnique({
        where: { id }
    });

    if (!story) {
        return next(AppError("Story not found", 404, FAIL));
    }

    if (story.authorId !== req.user.id) {
        return next(AppError("You are not authorized to delete this story", 403, FAIL));
    }

    await prisma.$transaction([
        prisma.like.deleteMany({
            where: { storyId: id }
        }),
        prisma.story.delete({
            where: { id }
        })
    ]);

    if (story.imageUrl) {
        await deleteCloudinaryMedia(story.imageUrl);
    }

    if (story.videoUrl) {
        await deleteCloudinaryMedia(story.videoUrl);
    }

    res.status(200).json({ status: SUCCESS, message: "Story deleted successfully", data: null });
});

const toggleLikeStory = asyncWrapper(async (req, res, next) => {
    const { id: storyId } = req.params;
    const userId = req.user.id;

    const story = await prisma.story.findUnique({
        where: { id: storyId },
        include: { author: { select: { isPrivate: true } } }
    });

    if (!story) {
        return next(AppError("Story not found", 404, FAIL));
    }

    const accessError = await checkStoryAccess(story, userId, "interact with");
    if (accessError) {
        return next(AppError(accessError.message, accessError.statusCode, FAIL));
    }

    const existingLike = await prisma.like.findUnique({
        where: {
            userId_storyId: {
                userId,
                storyId
            }
        }
    });

    let message;

    if (existingLike) {
        await prisma.like.delete({
            where: {
                id: existingLike.id
            }
        });
        message = "Like removed successfully";
    } else {
        await prisma.$transaction(async (transaction) => {
            await transaction.like.create({
                data: {
                    userId,
                    storyId
                }
            });

            if (story.authorId !== userId) {
                await transaction.storyView.upsert({
                    where: {
                        storyId_userId: { storyId, userId }
                    },
                    create: { storyId, userId },
                    update: {}
                });
            }
        });
        await createNotification({
            req,
            recipientId: story.authorId,
            actorId: userId,
            type: "story_like",
            entityId: storyId
        });
        message = "Story liked successfully";
    }

    res.status(200).json({
        status: SUCCESS,
        message
    });
});

const getStoryLikes = asyncWrapper(async (req, res, next) => {
    const { id: storyId } = req.params;
    const userId = req.user.id;
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;

    const story = await prisma.story.findUnique({
        where: { id: storyId },
        include: { author: { select: { isPrivate: true } } }
    });

    if (!story) {
        return next(AppError("Story not found", 404, FAIL));
    }

    const accessError = await checkStoryAccess(story, userId, "view");
    if (accessError) {
        return next(AppError(accessError.message, accessError.statusCode, FAIL));
    }

    const [likes, total, currentUserLike] = await Promise.all([
        prisma.like.findMany({
            where: { storyId },
            select: {
                user: {
                    select: selectAuthor
                }
            },
            orderBy: { createdAt: "desc" },
            take: limit + 1,
            skip: (page - 1) * limit
        }),
        prisma.like.count({ where: { storyId } }),
        prisma.like.findUnique({
            where: { userId_storyId: { userId, storyId } },
            select: { id: true }
        })
    ]);

    const hasMore = likes.length > limit;
    res.status(200).json({
        status: SUCCESS,
        data: {
            likes: likes.slice(0, limit).map(({ user }) => ({ user })),
            total,
            page,
            hasMore,
            isLiked: Boolean(currentUserLike)
        }
    });
});

const recordStoryView = asyncWrapper(async (req, res, next) => {
    const { id: storyId } = req.params;
    const { userId } = req.body;

    if (userId !== req.user.id) {
        return next(AppError("You can only record your own story view", 403, FAIL));
    }

    const story = await prisma.story.findUnique({
        where: { id: storyId },
        include: { author: { select: { isPrivate: true } } }
    });

    if (!story) {
        return next(AppError("Story not found", 404, FAIL));
    }

    const accessError = await checkStoryAccess(story, userId, "view");
    if (accessError) {
        return next(AppError(accessError.message, accessError.statusCode, FAIL));
    }

    if (story.authorId !== userId) {
        await prisma.storyView.upsert({
            where: {
                storyId_userId: { storyId, userId }
            },
            create: { storyId, userId },
            update: {}
        });
    }

    res.status(200).json({ status: SUCCESS, message: "Story view recorded successfully" });
});

const getStoryViews = asyncWrapper(async (req, res, next) => {
    const { id: storyId } = req.params;
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;

    const story = await prisma.story.findUnique({
        where: { id: storyId },
        select: { authorId: true }
    });

    if (!story) {
        return next(AppError("Story not found", 404, FAIL));
    }

    if (story.authorId !== req.user.id) {
        return next(AppError("You are not authorized to view this story's viewers", 403, FAIL));
    }

    const [views, total] = await Promise.all([
        prisma.storyView.findMany({
            where: { storyId },
            select: {
                userId: true,
                viewedAt: true,
                user: { select: selectAuthor }
            },
            orderBy: { viewedAt: "desc" },
            take: limit + 1,
            skip: (page - 1) * limit
        }),
        prisma.storyView.count({ where: { storyId } })
    ]);

    const hasMore = views.length > limit;
    res.status(200).json({
        status: SUCCESS,
        data: {
            views: views.slice(0, limit).map(({ user, viewedAt }) => ({ user, viewedAt })),
            total,
            page,
            hasMore
        }
    });
});

export {
    addStory,
    getStories,
    getMyStories,
    getStoryById,
    updateStory,
    deleteStory,
    toggleLikeStory,
    getStoryLikes,
    recordStoryView,
    getStoryViews
};