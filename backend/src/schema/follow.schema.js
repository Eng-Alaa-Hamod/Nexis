import { z } from "zod";

const userId = z.string({ error: "User ID is required" })

export const userIdSchema = z.object({
    params: z.object({ userId })
});
