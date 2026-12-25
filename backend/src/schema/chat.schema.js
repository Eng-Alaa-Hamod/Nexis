import { z } from "zod";

const roomId = z.string({ error: "Room ID is required" });
const userId = z.string({ error: "User ID is required" }).min(1, { error: "User ID is required" });
const messageId = z.string({ error: "Message ID is required" });

const positiveInt = (field) => z.string({ error: `${field} must be a positive integer` })
    .regex(/^\d+$/, { error: `${field} must be a positive integer` })
    .optional();

const roomParams = z.object({ roomId });
const memberParams = z.object({ roomId, userId });
const messageParams = z.object({ messageId });

const avatarUrl = z.union([
    z.string().url({ error: "Avatar URL must be a valid URL" }),
    z.null()
], { error: "Avatar URL must be a valid URL or null" });

const mediaUrls = z.union([
    z.array(z.string()),
    z.string()
]);

export const getPublicRoomsSchema = z.object({
    query: z.object({
        search: z.string({ error: "Search must be text" }).optional()
    })
});

export const roomParamsSchema = z.object({
    params: roomParams
});

export const createRoomSchema = z.object({
    body: z.object({
        name: z.string({ error: "Room name must be text" })
            .max(100, { error: "Room name must be 100 characters or fewer" })
            .nullish(),
        membersIds: z.array(z.string({ error: "Member IDs must be text" })).optional(),
        isPrivate: z.boolean({ error: "isPrivate must be a boolean" }).optional(),
        isGroup: z.boolean({ error: "isGroup must be a boolean" }).optional(),
        avatarUrl: avatarUrl.optional()
    })
});

export const updateRoomSchema = z.object({
    params: roomParams,
    body: z.object({
        name: z.string({ error: "Room name must be text" })
            .max(100, { error: "Room name must be 100 characters or fewer" })
            .optional(),
        avatarUrl: avatarUrl.optional(),
        isPrivate: z.boolean({ error: "isPrivate must be a boolean" }).optional()
    })
});

export const inviteMemberSchema = z.object({
    params: roomParams,
    body: z.object({ userId })
});

export const respondToInviteSchema = z.object({
    params: memberParams,
    body: z.object({
        status: z.enum(["ACCEPTED", "REJECTED"], { error: "Status must be ACCEPTED or REJECTED" })
    })
});

export const memberParamsSchema = z.object({
    params: memberParams
});

export const changeMemberRoleSchema = z.object({
    params: memberParams,
    body: z.object({
        role: z.enum(["ADMIN", "MEMBER"], { error: "Role must be ADMIN or MEMBER" })
    })
});

export const getMessagesSchema = z.object({
    params: roomParams,
    query: z.object({ limit: positiveInt("Limit") })
});

export const updateMessageSchema = z.object({
    params: messageParams,
    body: z.object({
        content: z.string({ error: "Message content must be a string" })
            .max(10000, { error: "Message content must be 10000 characters or fewer" })
            .optional(),
        imageUrls: mediaUrls.optional(),
        videoUrls: mediaUrls.optional()
    })
});

export const messageParamsSchema = z.object({
    params: messageParams
});

export const likedBySchema = z.object({
    params: messageParams,
    query: z.object({
        page: positiveInt("Page"),
        limit: positiveInt("Limit")
    })
});
