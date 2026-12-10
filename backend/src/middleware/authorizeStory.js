import "dotenv/config";
import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { FAIL } from "../utils/HttpStatusText.js";
import prisma from "../utils/prisma.js";

export const authorizeStory = asyncWrapper(async (req, res, next) => {
    const story = await prisma.story.findUnique({
        where: { id: req.params.id },
        select: { authorId: true }
    });

    if (!story) {
        return next(AppError("Story not found", 404, FAIL));
    }

    if (story.authorId !== req.user.id) {
        return next(AppError("You are not authorized to update this story", 403, FAIL));
    }

    next();
});