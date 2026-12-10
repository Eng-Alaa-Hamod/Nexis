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
import { FAIL } from "./utils/HttpStatusText.js";
import { globalErrorHandler } from "./middleware/globalErrorHandler.js";

const app = express();
app.use(helmet());

let allowedOrigins = [];

if (process.env.NODE_ENV === "production") {
    const clientUrl = process.env.CLIENT_URL?.trim();

    if (!clientUrl) {
        throw new Error("CLIENT_URL must be set in production.");
    }

    let url;
    try {
        url = new URL(clientUrl);
    } catch {
        throw new Error("CLIENT_URL must be a valid HTTP(S) URL in production.");
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error("CLIENT_URL must be a valid HTTP(S) URL in production.");
    }

    allowedOrigins = [url.origin];
}

if (process.env.NODE_ENV === "development") {
    allowedOrigins = ["http://localhost:5173"];
}

app.use(cors({
    origin: allowedOrigins
}));

app.use(express.json());

app.use("/api/users", usersRouter);
app.use("/api/posts", postsRouter);
app.use("/api/posts", commentsRouter);
app.use("/api/stories", storiesRouter);
app.use("/api/blocks", blockRouter);
app.use("/api/users", followRouter);

app.use((req, res) => {
    res.status(404).json({ status: FAIL, message: "This resource is not available" });
});

app.use(globalErrorHandler);

export default app;