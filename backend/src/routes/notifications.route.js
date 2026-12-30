import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import * as notificationController from "../controllers/notification.controller.js";

const router = express.Router();

router.route("/")
    .get(verifyToken, notificationController.getNotifications);

router.route("/read-all")
    .patch(verifyToken, notificationController.markAllNotificationsRead);

router.route("/:id/read")
    .patch(verifyToken, notificationController.markNotificationRead);

export default router;
