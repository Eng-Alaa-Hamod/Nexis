import "dotenv/config";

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

export default allowedOrigins;