import { z } from "zod";

const postId = z.string({ error: "Post ID is required" })
const page = z.string()
    .regex(/^[1-9]\d{0,3}$/, { error: "Page must be a positive integer no greater than 9999" })
    .optional();

const nonEmptyText = (field, max) => z.string({ error: `${field} is required` })
    .max(max, { error: `${field} must be ${max} characters or fewer` })
    .refine((value) => value.trim().length > 0, { error: `${field} cannot be empty` });

export const addPostSchema = z.object({
    body: z.object({
        title: nonEmptyText("Title", 200),
        content: nonEmptyText("Content", 10000)
    })
});

export const postIdSchema = z.object({
    params: z.object({ id: postId })
});

export const postLikesSchema = z.object({
    params: z.object({ id: postId }),
    query: z.object({ page })
});

export const userIdSchema = z.object({
    params: z.object({ userId: postId })
});

export const getUserPostsSchema = z.object({
    params: z.object({ userId: postId }),
    query: z.object({ page })
});

export const postTitleSchema = z.object({
    params: z.object({
        title: nonEmptyText("Title", 200)
    })
});

export const updatePostSchema = z.object({
    params: z.object({ id: postId }),
    body: z.object({
        title: nonEmptyText("Title", 200).optional(),
        content: nonEmptyText("Content", 10000).optional()
    })
});
