import crypto from "node:crypto";

const PREFIX = "enc:v1:";
const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_BYTES = 32;
const UNREADABLE_PLACEHOLDER = "[Unable to decrypt message]";

let warnedMissing = false;
let warnedInvalid = false;

const parseMasterKey = (raw) => {
    const value = typeof raw === "string" ? raw.trim() : "";
    if (!value) return null;
    const buffer = /^[0-9a-fA-F]{64}$/.test(value)
        ? Buffer.from(value, "hex")
        : Buffer.from(value, "base64");
    return buffer.length === KEY_BYTES ? buffer : null;
};

const getMasterKey = () => {
    const raw = process.env.CHAT_MASTER_KEY;
    if (!raw) {
        if (!warnedMissing) {
            warnedMissing = true;
            console.warn("[messageCrypto] CHAT_MASTER_KEY is not set. Chat messages will be stored as plaintext.");
        }
        return null;
    }
    const key = parseMasterKey(raw);
    if (!key) {
        if (!warnedInvalid) {
            warnedInvalid = true;
            console.warn("[messageCrypto] CHAT_MASTER_KEY is invalid. Use a 32-byte key encoded in base64 or hex. Chat messages will be stored as plaintext.");
        }
        return null;
    }
    return key;
};

const deriveRoomKey = (masterKey, roomId) =>
    crypto.createHmac("sha256", masterKey).update(String(roomId)).digest();

export const encryptMessage = (plaintext, roomId) => {
    if (typeof plaintext !== "string" || plaintext.length === 0) return plaintext;
    if (plaintext.startsWith(PREFIX)) return plaintext;

    const masterKey = getMasterKey();
    if (!masterKey || !roomId) return plaintext;

    try {
        const iv = crypto.randomBytes(IV_BYTES);
        const cipher = crypto.createCipheriv(ALGORITHM, deriveRoomKey(masterKey, roomId), iv);
        const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
        const authTag = cipher.getAuthTag();
        return `${PREFIX}${iv.toString("base64")}:${authTag.toString("base64")}:${ciphertext.toString("base64")}`;
    } catch {
        console.warn("[messageCrypto] Failed to encrypt a chat message. Storing plaintext.");
        return plaintext;
    }
};

export const decryptMessage = (storedText, roomId) => {
    if (typeof storedText !== "string" || !storedText.startsWith(PREFIX)) return storedText;

    const masterKey = getMasterKey();
    if (!masterKey || !roomId) return UNREADABLE_PLACEHOLDER;

    const parts = storedText.split(":");
    if (parts.length !== 5) {
        console.warn("[messageCrypto] Skipped a chat message with a malformed encrypted payload.");
        return UNREADABLE_PLACEHOLDER;
    }

    const [, , ivBase64, authTagBase64, ciphertextBase64] = parts;

    try {
        const iv = Buffer.from(ivBase64, "base64");
        const authTag = Buffer.from(authTagBase64, "base64");
        const ciphertext = Buffer.from(ciphertextBase64, "base64");
        const decipher = crypto.createDecipheriv(ALGORITHM, deriveRoomKey(masterKey, roomId), iv);
        decipher.setAuthTag(authTag);
        return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    } catch {
        console.warn("[messageCrypto] Failed to decrypt a chat message. The key may be wrong or the payload is damaged.");
        return UNREADABLE_PLACEHOLDER;
    }
};
