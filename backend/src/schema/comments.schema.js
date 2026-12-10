import { z } from "zod";

const id = (field) => z.string({ error: `${field} is required` })

const content = z.string({ error: "Comment content is required" })
    .max(2000, { error: "Comment content must be 2000 characters or fewer" })
    .refine((value) => value.trim().length > 0, { error: "Comment content cannot be empty" });

const page = z.string({ error: "Page must be a positive integer" })
    .regex(/^[1-9]\d{0,3}$/, { error: "Page must be a positive integer no greater than 9999" })
    .optional();

export const getPostCommentsSchema = z.object({
    params: z.object({ postId: id("Post ID") }),
    query: z.object({ page })
});

export const getCommentRepliesSchema = z.object({
    params: z.object({ id: id("Comment ID") }),
    query: z.object({ page })
});

export const addCommentSchema = z.object({
    params: z.object({ postId: id("Post ID") }),
    body: z.object({ content })
});

export const replyToCommentSchema = z.object({
    params: z.object({ id: id("Comment ID") }),
    body: z.object({ content })
});

export const commentIdSchema = z.object({
    params: z.object({ id: id("Comment ID") })
});

export const updateCommentSchema = z.object({
    params: z.object({ id: id("Comment ID") }),
    body: z.object({ content })
});
