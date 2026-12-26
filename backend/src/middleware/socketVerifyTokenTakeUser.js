import jwt from "jsonwebtoken";
import prisma from "../utils/prisma.js";
import "dotenv/config";
import { AppError } from "../utils/AppError.js";
import { FAIL } from "../utils/HttpStatusText.js";

export const socketVerifyTokenTakeUser = async (socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
        return next(AppError("Authentication required", 401, FAIL));
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET_KEY);

        const user = await prisma.user.findUnique({
            where: { id: payload.id },
            select: { id: true, username: true, firstName: true, secondName: true, avatarUrl: true },
        });

        if (!user) {
            return next(AppError("Invalid user", 401, FAIL));
        }

        socket.user = user;
        socket.username = user.username;
        socket.userId = user.id;
        next();
    } catch {
        return next(AppError("Invalid token", 401, FAIL));
    }
};
