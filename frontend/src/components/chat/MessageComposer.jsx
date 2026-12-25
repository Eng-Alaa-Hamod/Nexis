import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { ImagePlus, Send, Timer, Video, X } from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import { getErrorMessageText } from "@/components/chat/chatUtils";
import { getSocket } from "@/utils/socket";
import { decryptMsg, encryptMsg, initSodium } from "@/crypto/msgCrypto";
import {
    addOptimisticMessage,
    markMessageFailed,
    uploadChatMedia,
} from "@/store/chat/chatSlice";

const ephemeralDurations = [
    { label: "30 seconds", value: 30 },
    { label: "1 minute", value: 60 },
    { label: "5 minutes", value: 300 },
    { label: "1 hour", value: 3600 },
];

export default function MessageComposer({
    roomId,
    receiverId,
    replyingTo,
    onCancelReply,
}) {
    const dispatch = useDispatch();
    const user = useSelector((state) => state.user.user);
    const [content, setContent] = useState("");
    const [images, setImages] = useState([]);
    const [videos, setVideos] = useState([]);
    const [isEphemeral, setIsEphemeral] = useState(false);
    const [ephemeralDuration, setEphemeralDuration] = useState(300);
    const [isSending, setIsSending] = useState(false);
    const imageInputRef = useRef(null);
    const videoInputRef = useRef(null);
    const typingRef = useRef(false);
    const typingTimeoutRef = useRef(null);
    const [sodiumReady, setSodiumReady] = useState(false);
    const roomKey = sessionStorage.getItem(`nexis:roomkey:${roomId}`);

    useEffect(() => {
        initSodium().then(() => setSodiumReady(true));
    }, []);

    let replyPreview = replyingTo?.content;
    if (replyPreview?.startsWith("enc:s1:")) {
        if (!roomKey) {
            replyPreview = "Encrypted message";
        } else if (!sodiumReady) {
            replyPreview = "Decrypting...";
        } else {
            try {
                replyPreview = decryptMsg(replyPreview, roomKey);
            } catch {
                replyPreview = "Unable to decrypt this message.";
            }
        }
    }

    useEffect(
        () => () => {
            clearTimeout(typingTimeoutRef.current);
            const socket = getSocket();
            if (socket && typingRef.current && roomId) {
                socket.emit("typing_stop", { roomId });
            }
            typingRef.current = false;
        },
        [roomId],
    );

    const stopTyping = () => {
        clearTimeout(typingTimeoutRef.current);
        if (!typingRef.current) return;
        typingRef.current = false;
        const socket = getSocket();
        if (socket?.connected) socket.emit("typing_stop", { roomId });
    };

    const handleContentChange = (value) => {
        setContent(value);

        const socket = getSocket();
        if (!socket?.connected || !roomId) return;

        if (value.trim()) {
            if (!typingRef.current) {
                typingRef.current = true;
                socket.emit("typing_start", { roomId });
            }
            clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = setTimeout(stopTyping, 2000);
        } else {
            stopTyping();
        }
    };

    const handleFiles = (event, type) => {
        const selectedFiles = Array.from(event.target.files || []);
        event.target.value = "";
        if (selectedFiles.length === 0) return;

        if (type === "image") {
            setImages((previous) =>
                [...previous, ...selectedFiles].slice(0, 10),
            );
        } else {
            setVideos((previous) =>
                [...previous, ...selectedFiles].slice(0, 10),
            );
        }
    };

    const removeFile = (type, index) => {
        if (type === "image") {
            setImages((previous) =>
                previous.filter((_, itemIndex) => itemIndex !== index),
            );
        } else {
            setVideos((previous) =>
                previous.filter((_, itemIndex) => itemIndex !== index),
            );
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (isSending) return;

        const trimmedContent = content.trim();
        const hasFiles = images.length > 0 || videos.length > 0;
        if (!trimmedContent && !hasFiles) return;

        const socket = getSocket();
        if (!socket?.connected) {
            toast.error("Chat is not connected. Please try again.");
            return;
        }

        const clientTempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const activeReply = replyingTo;
        const isTextOnly = !hasFiles;
        let contentToSend = trimmedContent;
        if (roomKey && trimmedContent) {
            try {
                await initSodium();
                contentToSend = encryptMsg(trimmedContent, roomKey);
            } catch {
                toast.error("Could not encrypt the message. Nothing was sent.");
                return;
            }
        }
        const expiresAt = isEphemeral
            ? new Date(Date.now() + ephemeralDuration * 1000).toISOString()
            : null;

        if (isTextOnly) {
            setContent("");
            stopTyping();
            dispatch(
                addOptimisticMessage({
                    id: clientTempId,
                    clientTempId,
                    chatRoomId: roomId,
                    senderId: user?.id,
                    sender: user
                        ? {
                              id: user.id,
                              username: user.username,
                              avatarUrl: user.avatarUrl,
                          }
                        : null,
                    receiverId: receiverId || null,
                    content: trimmedContent,
                    imageUrls: [],
                    videoUrls: [],
                    isEphemeral,
                    expiresAt,
                    replyToId: activeReply?.id || null,
                    replyTo: activeReply || null,
                    isEdited: false,
                    isDeleted: false,
                    isRead: false,
                    isDelivered: false,
                    createdAt: new Date().toISOString(),
                    status: "sending",
                }),
            );
        }

        onCancelReply?.();

        if (!isTextOnly) setIsSending(true);
        try {
            let imageUrls = [];
            let videoUrls = [];

            if (hasFiles) {
                const uploaded = await dispatch(
                    uploadChatMedia({ roomId, images, videos }),
                ).unwrap();
                imageUrls = uploaded.imageUrls || [];
                videoUrls = uploaded.videoUrls || [];
            }

            const payload = {
                roomId,
                receiverId: receiverId || null,
                content: contentToSend,
                imageUrls,
                videoUrls,
                isEphemeral,
                expiresAt,
                replyToId: activeReply?.id || null,
                clientTempId,
            };

            await new Promise((resolve, reject) => {
                socket
                    .timeout(10000)
                    .emit("send_message", payload, (error, response) => {
                        if (error) {
                            return reject(
                                new Error(
                                    "Message timed out. Please try again.",
                                ),
                            );
                        }
                        if (!response?.ok) {
                            return reject(
                                new Error(
                                    response?.message ||
                                        "Could not send message.",
                                ),
                            );
                        }
                        resolve(response);
                    });
            });

            stopTyping();
            if (!isTextOnly) {
                setContent("");
                setImages([]);
                setVideos([]);
            }
            setIsEphemeral(false);
        } catch (error) {
            if (isTextOnly) {
                dispatch(markMessageFailed({ roomId, clientTempId }));
            }
            toast.error(getErrorMessageText(error, "Could not send message."));
        } finally {
            if (!isTextOnly) setIsSending(false);
        }
    };

    const handleKeyDown = (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.closest("form")?.requestSubmit();
        }
    };

    const hasFiles = images.length > 0 || videos.length > 0;
    const canSend = Boolean(content.trim() || hasFiles);

    return (
        <div className="border-t border-indigo-100 bg-card p-3">
            {hasFiles && (
                <div className="mb-2 flex flex-wrap gap-2">
                    {images.map((file, index) => (
                        <span
                            key={`${file.name}-${index}`}
                            className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs text-indigo-700"
                        >
                            <ImagePlus
                                className="size-3.5 shrink-0"
                                aria-hidden="true"
                            />
                            <span className="max-w-36 truncate">
                                {file.name}
                            </span>
                            <button
                                type="button"
                                onClick={() => removeFile("image", index)}
                                aria-label={`Remove ${file.name}`}
                                className="rounded-full p-0.5 hover:bg-indigo-100"
                            >
                                <X className="size-3" aria-hidden="true" />
                            </button>
                        </span>
                    ))}
                    {videos.map((file, index) => (
                        <span
                            key={`${file.name}-${index}`}
                            className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-xs text-violet-700"
                        >
                            <Video
                                className="size-3.5 shrink-0"
                                aria-hidden="true"
                            />
                            <span className="max-w-36 truncate">
                                {file.name}
                            </span>
                            <button
                                type="button"
                                onClick={() => removeFile("video", index)}
                                aria-label={`Remove ${file.name}`}
                                className="rounded-full p-0.5 hover:bg-violet-100"
                            >
                                <X className="size-3" aria-hidden="true" />
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {replyingTo && (
                <div className="mb-2 flex items-center gap-2 rounded-lg border-l-2 border-indigo-500 bg-indigo-50 px-2.5 py-1.5 text-xs text-indigo-900">
                    <div className="min-w-0 flex-1">
                        <span className="font-semibold">
                            @{replyingTo.sender?.username || "unknown"}
                        </span>
                        <p className="truncate opacity-80">
                            {replyingTo.isDeleted
                                ? "Deleted message"
                                : replyPreview || "Attachment"}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onCancelReply}
                        aria-label="Cancel reply"
                        className="rounded-full p-1 hover:bg-indigo-100"
                    >
                        <X className="size-3.5" aria-hidden="true" />
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit} className="flex items-end gap-2">
                <div className="flex shrink-0 items-center gap-1 my-auto">
                    <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/gif,image/webp"
                        multiple
                        className="hidden"
                        onChange={(event) => handleFiles(event, "image")}
                    />
                    <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/mp4,video/quicktime,video/x-msvideo,video/x-matroska,video/webm"
                        multiple
                        className="hidden"
                        onChange={(event) => handleFiles(event, "video")}
                    />
                    <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        disabled={isSending}
                        aria-label="Attach images"
                        title="Attach images"
                        className="rounded-full p-2 text-muted-foreground transition hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                    >
                        <ImagePlus className="size-5" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={() => videoInputRef.current?.click()}
                        disabled={isSending}
                        aria-label="Attach videos"
                        title="Attach videos"
                        className="rounded-full p-2 text-muted-foreground transition hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                    >
                        <Video className="size-5" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsEphemeral((previous) => !previous)}
                        aria-pressed={isEphemeral}
                        aria-label="Toggle ephemeral message"
                        title="Ephemeral message"
                        className={`rounded-full p-2 transition disabled:opacity-50 ${
                            isEphemeral
                                ? "bg-amber-100 text-amber-700"
                                : "text-muted-foreground hover:bg-indigo-50 hover:text-indigo-700"
                        }`}
                    >
                        <Timer className="size-5" aria-hidden="true" />
                    </button>
                </div>

                <div className="min-w-0 flex-1 ">
                    {isEphemeral && (
                        <div className="mb-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                            <span>Expires in</span>
                            <select
                                value={ephemeralDuration}
                                onChange={(event) =>
                                    setEphemeralDuration(
                                        Number(event.target.value),
                                    )
                                }
                                aria-label="Ephemeral message duration"
                                className="rounded-lg border bg-background px-2 py-1 text-xs outline-none focus-visible:border-ring"
                            >
                                {ephemeralDurations.map((duration) => (
                                    <option
                                        key={duration.value}
                                        value={duration.value}
                                    >
                                        {duration.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                    
                    <textarea
                        value={content}
                        onChange={(event) =>
                            handleContentChange(event.target.value)
                        }
                        onKeyDown={handleKeyDown}
                        onBlur={stopTyping}
                        rows={1}
                        disabled={isSending}
                        placeholder="Write a message..."
                        aria-label="Message"
                        className="mt-2 max-h-32 min-h-10 w-full resize-none rounded-xl border bg-background px-3 py-2 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60"
                    />
                </div>

                <button
                    type="submit"
                    disabled={isSending || !canSend}
                    aria-label="Send message"
                    className="my-auto inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isSending ? (
                        <Spinner className="size-4 text-white" />
                    ) : (
                        <Send className="size-4" aria-hidden="true" />
                    )}
                </button>
            </form>
        </div>
    );
}
