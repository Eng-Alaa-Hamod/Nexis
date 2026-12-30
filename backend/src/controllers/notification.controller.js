import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { FAIL, SUCCESS } from "../utils/HttpStatusText.js";
import prisma from "../utils/prisma.js";

const selectActor = {
    id: true,
    username: true,
    firstName: true,
    secondName: true,
    avatarUrl: true
};

const getNotifications = asyncWrapper(async (req, res) => {
    const recipientId = req.user.id;

    const [notifications, unreadCount] = await Promise.all([
        prisma.notification.findMany({
            where: { recipientId },
            orderBy: { createdAt: "desc" },
            take: 20,
            select: {
                id: true,
                type: true,
                entityId: true,
                isRead: true,
                createdAt: true,
                actor: { select: selectActor }
            }
        }),
        prisma.notification.count({
            where: { recipientId, isRead: false }
        })
    ]);

    res.status(200).json({
        status: SUCCESS,
        data: { notifications, unreadCount }
    });
});

const markNotificationRead = asyncWrapper(async (req, res, next) => {
    const { id } = req.params;
    const recipientId = req.user.id;

    const notification = await prisma.notification.findFirst({
        where: { id, recipientId },
        select: { id: true, isRead: true }
    });

    if (!notification) {
        return next(AppError("Notification not found", 404, FAIL));
    }

    if (!notification.isRead) {
        await prisma.notification.update({
            where: { id: notification.id },
            data: { isRead: true }
        });
    }

    const unreadCount = await prisma.notification.count({
        where: { recipientId, isRead: false }
    });

    res.status(200).json({
        status: SUCCESS,
        data: { id: notification.id, unreadCount }
    });
});

const markAllNotificationsRead = asyncWrapper(async (req, res) => {
    const recipientId = req.user.id;

    await prisma.notification.updateMany({
        where: { recipientId, isRead: false },
        data: { isRead: true }
    });

    res.status(200).json({
        status: SUCCESS,
        data: { unreadCount: 0 }
    });
});

export {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead
};
