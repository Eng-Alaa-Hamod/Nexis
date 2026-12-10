import { z } from "zod";

const storyId = z.string({ error: "Story ID is required" })

const page = z.string()
    .regex(/^[1-9]\d{0,3}$/, { error: "Page must be a positive integer no greater than 9999" })
    .optional();

const integerInput = z.union([
    z.number({ error: "Position and angle must be integers" })
        .int({ error: "Position and angle must be integers" }),
    z.string({ error: "Position and angle must be integers" })
        .refine((value) => value.trim() === "" || Number.isInteger(Number(value)), {
            error: "Position and angle must be integers"
        }),
    z.null()
], { error: "Position and angle must be integers or null" }).optional();

const storyBody = z.object({
    content: z.string({ error: "Story content must be text" })
        .max(5000, { error: "Story content must be 5000 characters or fewer" })
        .optional(),
    textX: integerInput,
    textY: integerInput,
    angle: integerInput,
    background: z.union([
        z.string().max(500, { error: "Background must be 500 characters or fewer" }),
        z.null()
    ], { error: "Background must be text or null" }).optional()
});

export const addStorySchema = z.object({
    body: storyBody
});

export const getStoriesSchema = z.object({
    query: z.object({ page })
});

export const storyIdSchema = z.object({
    params: z.object({ id: storyId })
});

export const storyPaginationSchema = z.object({
    params: z.object({ id: storyId }),
    query: z.object({ page })
});

export const recordStoryViewSchema = z.object({
    params: z.object({ id: storyId }),
    body: z.object({
        userId: z.string().min(1, { error: "User ID is required" })
    })
});

export const updateStorySchema = z.object({
    params: z.object({ id: storyId }),
    body: storyBody
});
