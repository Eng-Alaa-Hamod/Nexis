import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';
import { FAIL } from '../utils/HttpStatusText.js';

export const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    const [scheme, token] = authHeader?.trim().split(/\s+/, 2) ?? [];

    if (scheme !== 'Bearer' || !token) {
        return next(AppError('A bearer token is required', 401, FAIL));
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET_KEY);
        next();
    } catch {
        return next(AppError('Invalid token', 401, FAIL));
    }
};
