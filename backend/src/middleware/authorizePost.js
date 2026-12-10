import "dotenv/config";
import prisma from "../utils/prisma.js";
import { asyncWrapper } from "./asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { FAIL } from "../utils/HttpStatusText.js";

export const authorizePost = asyncWrapper(async (req, res, next) => {
    const post = await prisma.post.findUnique({
        where: { id: req.params.id },
        select: { authorId: true }
    });

    if (!post) {
        return next(AppError("Post not found", 404, FAIL));
    }

    if (post.authorId !== req.user.id) {
        return next(AppError("You are not authorized to update or delete this post", 403, FAIL));
    }

    next();
});