import { z } from "zod";

export const createCallTokenSchema = z.object({
    body: z.object({
        roomId: z.string({ error: "Room ID is required" }).min(1, { error: "Room ID is required" })
    })
});
