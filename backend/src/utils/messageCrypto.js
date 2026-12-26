import crypto from "node:crypto";

const ALGO = "aes-256-gcm";
const key = Buffer.from(process.env.CHAT_MASTER_KEY, "hex");

export function encryptMessage(text) {
    if (!text || !key.length) return text;

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGO, key, iv);

    const encrypted = Buffer.concat([
        cipher.update(text, "utf8"),
        cipher.final(),
    ]);
    const tag = cipher.getAuthTag();

    return `${iv.toString("base64")}.${tag.toString("base64")}.${encrypted.toString("base64")}`;
}

export function decryptMessage(payload) {
    if (!payload || !payload.includes(".")) return payload;

    const [ivB64, tagB64, dataB64] = payload.split(".");
    const decipher = crypto.createDecipheriv(
        ALGO,
        key,
        Buffer.from(ivB64, "base64")
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));

    return Buffer.concat([
        decipher.update(Buffer.from(dataB64, "base64")),
        decipher.final(),
    ]).toString("utf8");
}
