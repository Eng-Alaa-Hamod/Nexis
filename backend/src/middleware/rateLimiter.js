import { rateLimit } from "express-rate-limit";
import { FAIL } from "../utils/HttpStatusText.js";

export const createRateLimiter = ({
  windowMs,
  limit,
  message = "Too many requests, please try again later",
}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message,
  });

export const globalApiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  message: {
    status: FAIL,
    message: "Too many requests, please try again later",
  },
});
