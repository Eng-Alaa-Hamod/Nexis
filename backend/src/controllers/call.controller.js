import { AccessToken } from "livekit-server-sdk";
import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { FAIL, SUCCESS } from "../utils/HttpStatusText.js";
import { getAcceptedChatMembership } from "../utils/chatPermissions.js";
import prisma from "../utils/prisma.js";

const createCallToken = asyncWrapper(async (req, res, next) => {
    const { roomId } = req.body || {};

    if (!roomId) {
        return next(AppError("Room ID is required", 400, FAIL));
    }

    const membership = await getAcceptedChatMembership(roomId, req.user.id);
    if (!membership) {
        return next(AppError("Chat room not found or access denied", 404, FAIL));
    }

    const wsUrl = process.env.LIVEKIT_URL;
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;

    if (!wsUrl || !apiKey || !apiSecret) {
        return next(AppError("Call service is not configured", 503, FAIL));
    }

    const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { username: true, firstName: true, secondName: true },
    });

    if (!user) {
        return next(AppError("User not found", 404, FAIL));
    }

    const name =
        [user.firstName, user.secondName].filter(Boolean).join(" ").trim() ||
        user.username;

    const accessToken = new AccessToken(apiKey, apiSecret, {
        identity: req.user.id,
        name,
        ttl: "2h",
    });

    accessToken.addGrant({
        roomJoin: true,
        room: roomId,
        canPublish: true,
        canSubscribe: true,
    });

    const token = await accessToken.toJwt();

    res.status(200).json({
        status: SUCCESS,
        data: { token, wsUrl, roomName: roomId },
    });
});

export { createCallToken };
