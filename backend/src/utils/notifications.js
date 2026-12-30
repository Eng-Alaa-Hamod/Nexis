import { randomUUID } from "node:crypto";
import prisma from "./prisma.js";

export const createNotification = async ({ req, recipientId, actorId, type, entityId }) => {
    if (!recipientId || !actorId || !entityId || recipientId === actorId) {
        return null;
    }

    try {
        const notification = {
            id: randomUUID(),
            recipientId,
            actorId,
            type,
            entityId,
            isRead: false,
            createdAt: new Date()
        };

        const result = await prisma.notification.createMany({
            data: [notification],
            skipDuplicates: true
        });

        if (!result.count) {
            return null;
        }

        try {
            req.app?.get("io")?.to(`user:${recipientId}`).emit("notification:new", notification);
        } catch (error) {
            console.error("Notification socket emit failed:", error);
        }

        return notification;
    } catch (error) {
        console.error("Notification create failed:", error);
        return null;
    }
};
