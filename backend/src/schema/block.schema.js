import { z } from "zod";

export const blockUserSchema = z.object({
    params: z.object({
        userId: z.string({ error: "User ID is required" })
    })
});
