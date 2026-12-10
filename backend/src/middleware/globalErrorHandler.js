import { ERROR, FAIL } from "../utils/HttpStatusText.js";
import { Prisma } from "../generated/prisma/client.ts";

export const globalErrorHandler = (error, req, res, next) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
            return res.status(409).json({
                status: FAIL,
                message: "Unique constraint failed",
                code: "P2002",
                data: null
            });
        }
    }
    
    const statusCode = error.statusCode || error.status || 500;

    // for development purposes, log the error to the console
    const isInternalError = statusCode >= 500;

    if (isInternalError) {
        console.error(error);
    }

    res.status(statusCode).json({
        status: error.statusText || ERROR,
        message: isInternalError && process.env.NODE_ENV === "production"
            ? "Internal server error"
            : error.message,
        code: statusCode,
        data: null
    });
}