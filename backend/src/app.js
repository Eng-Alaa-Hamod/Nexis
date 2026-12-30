import express from "express";
import "dotenv/config";
import cors from "cors";
import helmet from "helmet";
import usersRouter from "./routes/users.route.js";
import postsRouter from "./routes/posts.route.js";
import commentsRouter from "./routes/comments.route.js";
import storiesRouter from "./routes/stories.route.js";
import blockRouter from "./routes/block.route.js";
import followRouter from "./routes/follow.route.js";
import chatRouter from "./routes/chat.route.js";
import callsRouter from "./routes/call.route.js";
import notificationsRouter from "./routes/notifications.route.js";
import { FAIL } from "./utils/HttpStatusText.js";
import { globalErrorHandler } from "./middleware/globalErrorHandler.js";
import allowedOrigins from "./utils/allowedOrigins.js";
import { globalApiLimiter } from "./middleware/rateLimiter.js";

const app = express();
app.set("trust proxy", 1);
app.use(helmet());

app.use(cors({
    origin: allowedOrigins
}));

app.use("/api", globalApiLimiter);
app.use(express.json());

app.get("/health", (req, res) => {
    res.status(200).json({ ok: true });
});

app.use("/api/users", usersRouter);
app.use("/api/posts", postsRouter);
app.use("/api/posts", commentsRouter);
app.use("/api/stories", storiesRouter);
app.use("/api/blocks", blockRouter);
app.use("/api/users", followRouter);
app.use("/api/chat", chatRouter);
app.use("/api/calls", callsRouter);
app.use("/api/notifications", notificationsRouter);

app.use((req, res) => {
    res.status(404).json({ status: FAIL, message: "This resource is not available" });
});

app.use(globalErrorHandler);

export default app;