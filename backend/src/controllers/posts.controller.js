import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { FAIL, SUCCESS } from "../utils/HttpStatusText.js";
import { ACCEPTED } from "../utils/followStatus.js";
import { isBlocked } from "../utils/isBlocked.js";
import prisma from "../utils/prisma.js";
import { deleteCloudinaryMedia } from "../utils/deleteMedia.js";
import { createNotification } from "../utils/notifications.js";

const selectAuthor = { id: true, username: true, firstName: true, secondName: true, avatarUrl: true }

const selectPost = (userId, { includePrivateAuthor = false } = {}) => ({
    id: true,
    title: true,
    content: true,
    imageUrl: true,
    videoUrl: true,
    imageUrls: true,
    videoUrls: true,
    authorId: true,
    createdAt: true,
    updatedAt: true,
    author: {
        select: includePrivateAuthor ? { ...selectAuthor, isPrivate: true } : selectAuthor
    },
    _count: {
        select: { likes: true, comments: true }
    },
    likes: {
        where: { userId },
        select: { id: true }
    }
});

const rankPosts = (posts) => posts
    .map(({ likes, ...post }) => ({ ...post, isLiked: likes.length > 0 }))
    .sort((a, b) => {
        const aScore = a._count.likes * 2 + a._count.comments * 3;
        const bScore = b._count.likes * 2 + b._count.comments * 3;
        return bScore - aScore;
    });

const checkPostAccess = async (post, userId, action) => {
    if (post.authorId !== userId && await isBlocked(prisma, userId, post.authorId)) {
        return `You cannot ${action} this post`;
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
            return `You must be an accepted follower to ${action} this post`;
        }
    }

    return null;
};

const addPost = asyncWrapper(async (req, res, next) => {
    const { title, content } = req.body;
    const imageFiles = req.files?.filter(({ fieldname }) => fieldname === "image") ?? [];
    const videoFiles = req.files?.filter(({ fieldname }) => fieldname === "video") ?? [];

    if (!title || !content) {
        return next(AppError("Title and content are required", 400, FAIL));
    }

    const post = await prisma.post.create({
        data: {
            title,
            content,
            imageUrl: imageFiles[0]?.path,
            videoUrl: videoFiles[0]?.path,
            imageUrls: imageFiles.map(({ path }) => path),
            videoUrls: videoFiles.map(({ path }) => path),
            authorId: req.user.id
        },
        include: {
            author: {
                select: selectAuthor
            }
        }
    });

    res.status(201).json({ status: SUCCESS, data: { post } });
});

const feed = asyncWrapper(async (req, res, next) => {
    const userId = req.user.id;
    const limit = 3;

    const [userFollowing, blocks] = await Promise.all([
        prisma.follow.findMany({
            where: {
                followerId: userId,
                status: ACCEPTED,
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
    const excludedIds = Array.from(blockIds);

    const posts = await prisma.post.findMany({
        where: {
            AND: [
                { authorId: { in: followingIds } },
                { authorId: { notIn: excludedIds } },
                { feedDeliveries: { none: { userId } } }
            ],
        },
        select: selectPost(userId),
        orderBy: { createdAt: 'desc' },
        take: limit
    });

    let hasMore = posts.length > 0;

    if (posts.length) {
        await prisma.feedDelivery.createMany({
            data: posts.map(({ id }) => ({ userId, postId: id })),
            skipDuplicates: true
        });
    }

    let rankedPosts = rankPosts(posts);

    if (!rankedPosts.length) {
        const bestPublicPosts = await prisma.post.findMany({
            where: {
                AND: [
                    { author: { isPrivate: false } },
                    { authorId: { notIn: excludedIds } },
                    { feedDeliveries: { none: { userId } } }
                ],
            },
            select: selectPost(userId),
            orderBy: { createdAt: "desc" },
            take: limit
        });

        hasMore = bestPublicPosts.length === limit;
        rankedPosts = rankPosts(bestPublicPosts);

        if (rankedPosts.length) {
            await prisma.feedDelivery.createMany({
                data: rankedPosts.map(({ id }) => ({ userId, postId: id })),
                skipDuplicates: true
            });
        }
    }

    if (!rankedPosts.length) {
        const recentPosts = await prisma.post.findMany({
            where: {
                AND: [
                    { authorId: { notIn: excludedIds } },
                    {
                        OR: [
                            { authorId: { in: [...followingIds, userId] } },
                            { author: { isPrivate: false } }
                        ]
                    }
                ],
            },
            select: selectPost(userId),
            orderBy: { createdAt: "desc" },
            take: limit
        });

        hasMore = recentPosts.length === limit;
        rankedPosts = rankPosts(recentPosts);
    }

    res.status(200).json({ status: SUCCESS, data: { rankedPosts, hasMore } });
});

const getUserPosts = asyncWrapper(async (req, res, next) => {
    const { userId } = req.params;
    const viewerId = req.user.id;
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;

    const author = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, isPrivate: true }
    });

    if (!author) {
        return next(AppError("User not found", 404, FAIL));
    }

    if (await isBlocked(prisma, viewerId, userId)) {
        return next(AppError("You cannot view this user's posts", 403, FAIL));
    }

    if (viewerId !== userId && author.isPrivate) {
        const follow = await prisma.follow.findUnique({
            where: {
                followerId_followingId: {
                    followerId: viewerId,
                    followingId: userId
                }
            },
            select: { status: true }
        });

        if (follow?.status !== ACCEPTED) {
            return next(AppError("You must be an accepted follower to view this user's posts", 403, FAIL));
        }
    }

    const [posts, total] = await Promise.all([
        prisma.post.findMany({
            where: { authorId: userId },
            select: selectPost(viewerId),
            orderBy: { createdAt: "desc" },
            take: limit + 1,
            skip: (page - 1) * limit
        }),
        prisma.post.count({ where: { authorId: userId } })
    ]);

    const hasMore = posts.length > limit;
    res.status(200).json({
        status: SUCCESS,
        data: {
            posts: posts.slice(0, limit).map(({ likes, ...post }) => ({
                ...post,
                isLiked: likes.length > 0
            })),
            total,
            page,
            hasMore
        }
    });
});

const getPostById = asyncWrapper(async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;

    const post = await prisma.post.findUnique({
        where: { id },
        select: selectPost(userId, { includePrivateAuthor: true })
    });

    if (!post) {
        return next(AppError("Post not found", 404, FAIL));
    }

    const accessError = await checkPostAccess(post, userId, "view");
    if (accessError) {
        return next(AppError(accessError, 403, FAIL));
    }

    const { likes, ...postData } = post;
    res.status(200).json({
        status: SUCCESS,
        data: { post: { ...postData, isLiked: likes.length > 0 } }
    });
});

const getPostByTitle = asyncWrapper(async (req, res, next) => {
    const { title } = req.params;
    const userId = req.user.id;
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 10;

    const [acceptedFollows, blocks] = await Promise.all([
        prisma.follow.findMany({
            where: { followerId: userId, status: ACCEPTED },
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

    const acceptedFollowingIds = acceptedFollows.map(({ followingId }) => followingId);
    const blockedUserIds = blocks.map(({ blockerId, blockedId }) =>
        blockerId === userId ? blockedId : blockerId
    );

    const posts = await prisma.post.findMany({
        where: {
            AND: [
                {
                    title: {
                        contains: title,
                        mode: "insensitive"
                    }
                },
                { authorId: { notIn: blockedUserIds } },
                {
                    OR: [
                        { authorId: userId },
                        { author: { isPrivate: false } },
                        { authorId: { in: acceptedFollowingIds } }
                    ]
                }
            ]
        },
        include: {
            author: {
                select: selectAuthor
            },
            _count: {
                select: { likes: true, comments: true }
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

    if (!posts.length && page === 1) {
        return next(AppError("No posts found", 404, FAIL));
    }

    const hasMore = posts.length > limit;
    res.status(200).json({
        status: SUCCESS,
        data: {
            posts: posts.slice(0, limit).map(({ likes, ...post }) => ({
                ...post,
                isLiked: likes.length > 0
            })),
            page,
            hasMore
        }
    });
});

const updatePost = asyncWrapper(async (req, res, next) => {
    const { id } = req.params;
    const { title, content } = req.body;
    const imageFiles = req.files?.filter(({ fieldname }) => fieldname === "image") ?? [];
    const videoFiles = req.files?.filter(({ fieldname }) => fieldname === "video") ?? [];

    const post = await prisma.post.findUnique({
        where: { id }
    });

    if (!post) {
        return next(AppError("Post not found", 404, FAIL));
    }

    if (post.authorId !== req.user.id) {
        return next(AppError("You are not authorized to update this post", 403, FAIL));
    }

    const updatedPost = await prisma.post.update({
        where: { id },
        data: {
            title: title || post.title,
            content: content || post.content,
            ...(imageFiles.length ? {
                imageUrl: imageFiles[0].path,
                imageUrls: [...post.imageUrls, ...imageFiles.map(({ path }) => path)]
            } : {}),
            ...(videoFiles.length ? {
                videoUrl: videoFiles[0].path,
                videoUrls: [...post.videoUrls, ...videoFiles.map(({ path }) => path)]
            } : {})
        },
        include: {
            author: {
                select: selectAuthor
            },
            _count: {
                select: { likes: true, comments: true }
            },
            likes: {
                where: { userId: req.user.id },
                select: { id: true }
            }
        }
    });

    const { likes, ...postData } = updatedPost;
    res.status(200).json({
        status: SUCCESS,
        data: { post: { ...postData, isLiked: likes.length > 0 } }
    });
})

const deletePost = asyncWrapper(async (req, res, next) => {
    const { id } = req.params;

    const post = await prisma.post.findUnique({
        where: { id }
    });

    if (!post) {
        return next(AppError("Post not found", 404, FAIL));
    }

    if (post.authorId !== req.user.id) {
        return next(AppError("You are not authorized to delete this post", 403, FAIL));
    }

    const comments = await prisma.comment.findMany({
        where: { postId: id },
        select: { imageUrl: true, videoUrl: true }
    });

    const mediaUrls = new Set([
        post.imageUrl,
        post.videoUrl,
        ...post.imageUrls,
        ...post.videoUrls,
        ...comments.flatMap(({ imageUrl, videoUrl }) => [imageUrl, videoUrl])
    ].filter(Boolean));

    await prisma.$transaction([
        prisma.comment.deleteMany({
            where: { postId: id }
        }),
        prisma.like.deleteMany({
            where: { postId: id }
        }),
        prisma.post.delete({
            where: { id }
        })
    ]);

    await Promise.all([...mediaUrls].map(deleteCloudinaryMedia));

    res.status(200).json({ status: SUCCESS, message: "Post deleted successfully", data: null });
});

const toggleLikePost = asyncWrapper(async (req, res, next) => {
    const { id: postId } = req.params;
    const userId = req.user.id;

    const post = await prisma.post.findUnique({
        where: { id: postId },
        include: { author: { select: { isPrivate: true } } }
    });

    if (!post) {
        return next(AppError("Post not found", 404, FAIL));
    }

    const accessError = await checkPostAccess(post, userId, "interact with");

    if (accessError) {
        return next(AppError(accessError, 403, FAIL));
    }

    const existingLike = await prisma.like.findUnique({
        where: {
            userId_postId: {
                userId, postId
            }
        }
    })

    let message;

    if (existingLike) {
        await prisma.like.delete({
            where: {
                id: existingLike.id
            }
        });
        message = "Like removed successfully";
    } else {
        await prisma.like.create({
            data: {
                userId,
                postId
            }
        });
        await createNotification({
            req,
            recipientId: post.authorId,
            actorId: userId,
            type: "post_like",
            entityId: postId
        });
        message = "Post liked successfully";
    }

    res.status(200).json({
        status: SUCCESS,
        message,
        data: {
            isLiked: !existingLike,
            total: await prisma.like.count({ where: { postId } })
        }
    });

})

const getPostLikes = asyncWrapper(async (req, res, next) => {
    const { id: postId } = req.params;
    const userId = req.user.id;
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 20;

    const post = await prisma.post.findUnique({
        where: { id: postId },
        include: { author: { select: { id: true, isPrivate: true } } }
    });

    if (!post) {
        return next(AppError("Post not found", 404, FAIL));
    }

    const accessError = await checkPostAccess(post, userId, "view");
    if (accessError) {
        return next(AppError(accessError, 403, FAIL));
    }

    const [likes, total] = await Promise.all([
        prisma.like.findMany({
            where: { postId },
            select: {
                user: {
                    select: selectAuthor
                }
            },
            orderBy: { createdAt: "desc" },
            take: limit + 1,
            skip: (page - 1) * limit
        }),
        prisma.like.count({ where: { postId } })
    ]);

    const hasMore = likes.length > limit;
    res.status(200).json({
        status: SUCCESS,
        data: {
            likes: likes.slice(0, limit).map(({ user }) => ({ user })),
            total,
            page,
            hasMore
        }
    });
});



export {
    addPost,
    feed,
    getUserPosts,
    getPostById,
    getPostByTitle,
    updatePost,
    deletePost,
    toggleLikePost,
    getPostLikes,
};