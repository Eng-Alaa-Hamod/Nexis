import { ACCEPTED } from "../utils/followStatus.js";
import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { FAIL, SUCCESS } from "../utils/HttpStatusText.js";
import { isBlocked } from "../utils/isBlocked.js";
import prisma from "../utils/prisma.js";
import { deleteCloudinaryMedia } from "../utils/deleteMedia.js";
import { createNotification } from "../utils/notifications.js";

const selectAuthor = {
    id: true,
    username: true,
    firstName: true,
    secondName: true,
    avatarUrl: true
}

const checkPostAccess = async (post, userId) => {
    if (post.authorId !== userId && await isBlocked(prisma, userId, post.authorId)) {
        return "You cannot access this post";
    }

    if (post.authorId !== userId && post.author.isPrivate) {
        const follow = await prisma.follow.findUnique({
            where: {
                followerId_followingId: {
                    followerId: userId,
                    followingId: post.authorId
                }
            },
            select: { status: true }
        });

        if (follow?.status !== ACCEPTED) {
            return "You must be an accepted follower to access this post";
        }
    }

    return null;
};

const addComment = asyncWrapper(async (req, res, next) => {
    const { postId } = req.params;
    const { content } = req.body;
    const userId = req.user.id;
    const imageURL = req.file?.fieldname === "image" ? req.file.path : undefined;
    const videoURL = req.file?.fieldname === "video" ? req.file.path : undefined;

    if (!content) {
        return next(AppError("Content is required", 400, FAIL));
    }

    const post = await prisma.post.findUnique({
        where: { id: postId },
        include: { author: { select: { isPrivate: true } } }
    });

    if (!post) {
        return next(AppError("Post not found", 404, FAIL));
    }

    const accessError = await checkPostAccess(post, userId);
    if (accessError) {
        return next(AppError(accessError, 403, FAIL));
    }

    const comment = await prisma.comment.create({
        data: {
            content,
            postId,
            authorId: userId,
            ...(imageURL ? { imageUrl: imageURL } : {}),
            ...(videoURL ? { videoUrl: videoURL } : {})
        },
        include: {
            author: {
                select: selectAuthor
            }
        }
    });

    await createNotification({
        req,
        recipientId: post.authorId,
        actorId: userId,
        type: "post_comment",
        entityId: postId
    });

    res.status(201).json({ status: SUCCESS, data: { comment } });
})

const getPostComments = asyncWrapper(async (req, res, next) => {
    const { postId } = req.params;
    const userId = req.user.id;
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;

    const post = await prisma.post.findUnique({
        where: { id: postId },
        include: { author: { select: { isPrivate: true } } }
    });

    if (!post) {
        return next(AppError("Post not found", 404, FAIL));
    }

    const accessError = await checkPostAccess(post, userId);
    if (accessError) {
        return next(AppError(accessError, 403, FAIL));
    }

    const comments = await prisma.comment.findMany({
        where: { postId, parentId: null },
        include: {
            author: {
                select: selectAuthor
            },
            likes: {
                where: { userId },
                select: { id: true }
            },
            _count: {
                select: { likes: true, replies: true }
            }
        },
        orderBy: { createdAt: "desc" },
        take: limit + 1,
        skip: (page - 1) * limit
    });

    const hasMore = comments.length > limit;
    const commentsWithLikeState = comments.map((comment) => {
        const { likes, ...commentData } = comment;
        return {
            ...commentData,
            isLiked: likes.length > 0
        };
    });

    res.status(200).json({
        status: SUCCESS,
        data: {
            comments: commentsWithLikeState.slice(0, limit),
            page,
            hasMore
        }
    });
});

const getCommentReplies = asyncWrapper(async (req, res, next) => {
    const { id: commentId } = req.params;
    const userId = req.user.id;
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;

    const comment = await prisma.comment.findUnique({
        where: { id: commentId },
        select: {
            parentId: true,
            post: {
                select: {
                    authorId: true,
                    author: { select: { isPrivate: true } }
                }
            }
        }
    });

    if (!comment) {
        return next(AppError("Comment not found", 404, FAIL));
    }

    if (comment.parentId) {
        return next(AppError("Replies can only be loaded for a top-level comment", 400, FAIL));
    }

    const accessError = await checkPostAccess(comment.post, userId);
    if (accessError) {
        return next(AppError(accessError, 403, FAIL));
    }

    const replies = await prisma.comment.findMany({
        where: { parentId: commentId },
        include: {
            author: { select: selectAuthor },
            likes: {
                where: { userId },
                select: { id: true }
            },
            _count: { select: { likes: true } }
        },
        orderBy: { createdAt: "asc" },
        take: limit + 1,
        skip: (page - 1) * limit
    });

    const hasMore = replies.length > limit;
    res.status(200).json({
        status: SUCCESS,
        data: {
            replies: replies.slice(0, limit).map(({ likes, ...reply }) => ({
                ...reply,
                isLiked: likes.length > 0
            })),
            page,
            hasMore
        }
    });
});

const replyToComment = asyncWrapper(async (req, res, next) => {
    const parentId = req.params.id;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content) {
        return next(AppError("Content is required", 400, FAIL));
    }

    const parentComment = await prisma.comment.findUnique({
        where: {
            id: parentId
        },
        select: {
            postId: true,
            parentId: true,
            authorId: true,
            post: {
                select: {
                    authorId: true,
                    author: {
                        select: { isPrivate: true }
                    }
                }
            }
        }
    });

    if (!parentComment) {
        return next(AppError("Parent comment not found", 404, FAIL));
    }

    if (!parentComment) {
        return next(AppError("Comment not found", 404, FAIL));
    }

    const accessError = await checkPostAccess(parentComment.post, userId);
    if (accessError) {
        return next(AppError(accessError, 403, FAIL));
    }

    const reply = await prisma.comment.create({
        data: {
            content,
            postId: parentComment.postId,
            authorId: userId,
            parentId: parentComment.parentId ?? parentId
        },
        include: {
            author: {
                select: selectAuthor,
            },
            _count: {
                select: { likes: true }
            }
        },
    })

    await createNotification({
        req,
        recipientId: parentComment.authorId,
        actorId: userId,
        type: "post_reply",
        entityId: parentComment.postId
    });

    res.status(201).json({ status: SUCCESS, data: { reply } });
})

const updateComment = asyncWrapper(async (req, res, next) => {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.user.id;
    const imageUrl = req.file?.fieldname === "image" ? req.file.path : undefined;
    const videoUrl = req.file?.fieldname === "video" ? req.file.path : undefined;

    if (!content) {
        return next(AppError("Comment content is required", 400, FAIL));
    }

    const comment = await prisma.comment.findUnique({
        where: { id }
    });

    if (!comment) {
        return next(AppError("Comment not found", 404, FAIL));
    }

    if (comment.authorId !== userId) {
        return next(AppError("You are not authorized to update this comment", 403, FAIL));
    }


    const updatedComment = await prisma.comment.update({
        where: { id },
        data: {
            content,
            ...(imageUrl ? { imageUrl: imageUrl } : {}),
            ...(videoUrl ? { videoUrl: videoUrl } : {}),
        },
        include: {
            author: {
                select: selectAuthor
            }
        }
    });

    if (imageUrl && comment.imageUrl) {
        await deleteCloudinaryMedia(comment.imageUrl);
    }

    if (videoUrl && comment.videoUrl) {
        await deleteCloudinaryMedia(comment.videoUrl);
    }

    res.status(200).json({ status: SUCCESS, data: { comment: updatedComment } });
});

const deleteComment = asyncWrapper(async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;

    const comment = await prisma.comment.findUnique({
        where: { id }
    });

    if (!comment) {
        return next(AppError("Comment not found", 404, FAIL));
    }

    if (comment.authorId !== userId) {
        return next(AppError("You are not authorized to delete this comment", 403, FAIL));
    }

    await prisma.comment.delete({
        where: { id }
    });

    if (comment.imageUrl) {
        await deleteCloudinaryMedia(comment.imageUrl);
    }
    if (comment.videoUrl) {
        await deleteCloudinaryMedia(comment.videoUrl);
    }

    res.status(200).json({ status: SUCCESS, message: "Comment deleted successfully", data: null });
});

const toggleLikeComment = asyncWrapper(async (req, res, next) => {
    const { id: commentId } = req.params;
    const userId = req.user.id;

    const comment = await prisma.comment.findUnique({
        where: { id: commentId },
        include: {
            post: {
                select: {
                    authorId: true,
                    author: { select: { isPrivate: true } }
                }
            }
        }
    });

    if (!comment) {
        return next(AppError("Comment not found", 404, FAIL));
    }

    const accessError = await checkPostAccess(comment.post, userId);
    if (accessError) {
        return next(AppError(accessError, 403, FAIL));
    }

    const existingLike = await prisma.like.findUnique({
        where: {
            userId_commentId: { userId, commentId }
        }
    });

    if (existingLike) {
        await prisma.like.delete({
            where: { id: existingLike.id }
        });

        return res.status(200).json({
            status: SUCCESS,
            message: "Like removed successfully",
            data: { liked: false }
        });
    }

    await prisma.like.create({
        data: { userId, commentId }
    });

    res.status(200).json({
        status: SUCCESS,
        message: "Comment liked successfully",
        data: { liked: true }
    });
});

export {
    addComment,
    getPostComments,
    getCommentReplies,
    replyToComment,
    updateComment,
    deleteComment,
    toggleLikeComment
}