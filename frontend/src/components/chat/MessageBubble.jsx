import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
    Check,
    CheckCheck,
    Clock3,
    Heart,
    Info,
    MessageCircleReply,
    Pencil,
    Send,
    Timer,
    Trash2,
} from "lucide-react";
import ConfirmActionDialog from "@/components/ui/confirm-action-dialog";
import Spinner from "@/components/spinner/spinner";
import UserAvatar from "@/components/chat/UserAvatar";
import MessageInfoModal from "@/components/chat/MessageInfoModal";
import {
    formatMessageTime,
    getErrorMessageText,
    getFullName,
} from "@/components/chat/chatUtils";
import { getSocket } from "@/utils/socket";
import { decryptMsg, encryptMsg, initSodium } from "@/crypto/msgCrypto";
import { openImageViewer } from "@/utils/imageViewer";
import {
    deleteMessage,
    expireEphemeralMessage,
    getMessageLikes,
    updateMessage,
} from "@/store/chat/chatSlice";

export default function MessageBubble({
    message,
    roomId,
    currentUserId,
    isGroup,
    onReply,
}) {
    const dispatch = useDispatch();
    const likesData = useSelector(
        (state) => state.chat.likesByMessage[message.id],
    );
    const replyTarget = useSelector(
        (state) =>
            message.replyTo ||
            (message.replyToId
                ? state.chat.messagesByRoom[roomId]?.find(
                      (item) => item.id === message.replyToId,
                  )
                : null),
    );
    const [isEditing, setIsEditing] = useState(false);
    const [editContent, setEditContent] = useState(message.content ?? "");
    const [isSavingEdit, setIsSavingEdit] = useState(false);
    const [isLiking, setIsLiking] = useState(false);
    const [isRevealed, setIsRevealed] = useState(false);
    const [isInfoOpen, setIsInfoOpen] = useState(false);
    const [sodiumReady, setSodiumReady] = useState(false);
    const roomKey = sessionStorage.getItem(`nexis:roomkey:${roomId}`);

    useEffect(() => {
        initSodium().then(() => setSodiumReady(true));
    }, []);

    const getPlainText = (text) => {
        if (!text?.startsWith("enc:s1:")) return text;
        if (!roomKey) return "Encrypted message";
        if (!sodiumReady) return "Decrypting...";
        try {
            return decryptMsg(text, roomKey);
        } catch {
            return "Unable to decrypt this message.";
        }
    };

    const displayContent = getPlainText(message.content);
    const replyContent = getPlainText(replyTarget?.content);

    const isOwn = message.senderId === currentUserId;
    const isPending = String(message.id).startsWith("temp-");
    const statusLabel =
        message.status === "sending"
            ? "Sending..."
            : message.status === "failed"
              ? "Failed"
              : message.isRead
                ? "Read"
                : message.isDelivered
                  ? "Delivered"
                  : "Sent";
    const isDeleted = message.isDeleted;
    const isEphemeral = message.isEphemeral;
    const senderName = getFullName(message.sender ?? { username: "Unknown" });
    const currentlyLiked =
        Boolean(likesData?.isLiked) ||
        Boolean(message.likedByIds?.includes(currentUserId));
    const likeCount = likesData?.total ?? message.likedByIds?.length ?? 0;

    useEffect(() => {
        if (!isEphemeral || !message.expiresAt || isDeleted) return undefined;

        const remaining = new Date(message.expiresAt).getTime() - Date.now();
        if (remaining <= 0) {
            dispatch(expireEphemeralMessage({ messageId: message.id, roomId }));
            return undefined;
        }

        const timer = setTimeout(() => {
            dispatch(expireEphemeralMessage({ messageId: message.id, roomId }));
        }, remaining);

        return () => clearTimeout(timer);
    }, [
        dispatch,
        isEphemeral,
        message.expiresAt,
        message.id,
        isDeleted,
        roomId,
    ]);

    const handleOpenEphemeral = () => {
        if (isRevealed) return;

        const socket = getSocket();
        if (!socket?.connected) {
            toast.error("Chat is not connected. Please try again.");
            return;
        }

        socket.emit("ephemeral_open", { messageId: message.id }, (response) => {
            if (!response?.ok) {
                toast.error(
                    response?.message || "Could not open this message.",
                );
                if (response?.expired) {
                    dispatch(
                        expireEphemeralMessage({
                            messageId: message.id,
                            roomId,
                        }),
                    );
                }
                return;
            }
            setIsRevealed(true);
        });
    };

    const handleToggleLike = () => {
        if (isLiking) return;

        const socket = getSocket();
        if (!socket?.connected) {
            toast.error("Chat is not connected. Please try again.");
            return;
        }

        setIsLiking(true);
        socket.emit(
            "message_like",
            { messageId: message.id, liked: !currentlyLiked },
            (response) => {
                setIsLiking(false);
                if (!response?.ok) {
                    toast.error(response?.message || "Could not update like.");
                    return;
                }
                dispatch(getMessageLikes({ messageId: message.id, page: 1 }));
            },
        );
    };

    const handleSaveEdit = async () => {
        if (isSavingEdit) return;
        if (!editContent.trim()) {
            toast.error("Message cannot be empty.");
            return;
        }

        setIsSavingEdit(true);
        try {
            let contentToSave = editContent.trim();
            if (roomKey) {
                try {
                    await initSodium();
                    contentToSave = encryptMsg(contentToSave, roomKey);
                } catch {
                    toast.error(
                        "Could not encrypt the message. Nothing was saved.",
                    );
                    return;
                }
            }
            await dispatch(
                updateMessage({
                    messageId: message.id,
                    content: contentToSave,
                }),
            ).unwrap();
            setIsEditing(false);
            toast.success("Message updated.");
        } catch (error) {
            toast.error(
                getErrorMessageText(error, "Could not update message."),
            );
        } finally {
            setIsSavingEdit(false);
        }
    };

    const handleDelete = async () => {
        await dispatch(deleteMessage(message.id)).unwrap();
        toast.success("Message deleted.");
    };

    const bubbleTone = isDeleted
        ? "bg-muted/70 text-muted-foreground"
        : isOwn
          ? "bg-indigo-600 text-white"
          : "bg-muted text-foreground";

    const showEphemeralCover =
        isEphemeral && !isDeleted && !isOwn && !isRevealed;

    return (
        <div
            className={`group flex gap-2 ${isOwn ? "justify-end" : "justify-start"}`}
        >
            {!isOwn && isGroup && (
                <UserAvatar
                    src={message.sender?.avatarUrl}
                    size="sm"
                    className="mt-auto"
                />
            )}

            <div
                className={`flex max-w-[85%] flex-col sm:max-w-[75%] ${isOwn ? "items-end" : "items-start"}`}
            >
                {isGroup && !isOwn && (
                    <span className="mb-1 px-1 text-[11px] font-medium text-muted-foreground">
                        {senderName}
                    </span>
                )}

                <div
                    className={`rounded-2xl px-3 py-2 ${bubbleTone} ${isOwn ? "rounded-br-md" : "rounded-bl-md"}`}
                >
                    {isDeleted ? (
                        <p className="text-sm italic">
                            {isEphemeral
                                ? "This ephemeral message expired."
                                : "This message was deleted."}
                        </p>
                    ) : isEditing ? (
                        <div className="w-64 max-w-full space-y-2">
                            <textarea
                                value={editContent}
                                onChange={(event) =>
                                    setEditContent(event.target.value)
                                }
                                rows={2}
                                aria-label="Edit message"
                                className="w-full resize-none rounded-lg border border-white/30 bg-white/95 px-2 py-1.5 text-sm text-slate-900 outline-none"
                            />
                            <div className="flex justify-end gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsEditing(false);
                                        setEditContent(displayContent ?? "");
                                    }}
                                    disabled={isSavingEdit}
                                    className="rounded-lg px-2 py-1 text-xs font-medium opacity-80 hover:opacity-100"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveEdit}
                                    disabled={isSavingEdit}
                                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 disabled:opacity-60"
                                >
                                    {isSavingEdit ? (
                                        <Spinner className="size-3" />
                                    ) : (
                                        <Send
                                            className="size-3"
                                            aria-hidden="true"
                                        />
                                    )}
                                    Save
                                </button>
                            </div>
                        </div>
                    ) : showEphemeralCover ? (
                        <button
                            type="button"
                            onClick={handleOpenEphemeral}
                            className="flex items-center gap-2 text-sm font-medium underline-offset-2 hover:underline"
                        >
                            <Timer className="size-4" aria-hidden="true" />
                            Tap to view ephemeral message
                        </button>
                    ) : (
                        <div className="space-y-1.5">
                            {replyTarget && (
                                <div className="rounded-lg border-l-2 border-current/40 bg-black/5 px-2 py-1 text-xs opacity-80">
                                    <span className="font-semibold">
                                        @
                                        {replyTarget.sender?.username ||
                                            "unknown"}
                                    </span>
                                    <p className="line-clamp-2">
                                        {replyTarget.isDeleted
                                            ? "Deleted message"
                                            : replyContent || "Attachment"}
                                    </p>
                                </div>
                            )}

                            {displayContent && (
                                <p className="whitespace-pre-wrap wrap-break-word text-sm">
                                    {displayContent}
                                </p>
                            )}

                            {message.imageUrls?.length > 0 && (
                                <div
                                    className={`grid gap-1.5 ${
                                        message.imageUrls.length === 1
                                            ? "grid-cols-1"
                                            : "grid-cols-2"
                                    }`}
                                >
                                    {message.imageUrls.map((url) => (
                                        <img
                                            key={url}
                                            src={url}
                                            alt="Message attachment"
                                            title="Click to view full size"
                                            onClick={() => openImageViewer(url, "Message attachment")}
                                            className="max-h-64 w-full cursor-zoom-in object-cover"
                                        />
                                    ))}
                                </div>
                            )}

                            {message.videoUrls?.length > 0 && (
                                <div className="space-y-1.5">
                                    {message.videoUrls.map((url) => (
                                        <video
                                            key={url}
                                            src={url}
                                            controls
                                            className="max-h-64 w-full rounded-xl bg-black"
                                        />
                                    ))}
                                </div>
                            )}

                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] opacity-80">
                                {isEphemeral && (
                                    <span className="inline-flex items-center gap-0.5">
                                        <Timer
                                            className="size-3"
                                            aria-hidden="true"
                                        />
                                        Ephemeral
                                    </span>
                                )}
                                {message.isEdited && <span>Edited</span>}
                            </div>
                        </div>
                    )}
                </div>

                <div
                    className={`mt-1 flex items-center gap-1.5 px-1 ${
                        isOwn ? "justify-end" : "justify-start"
                    }`}
                >
                    <time
                        dateTime={message.createdAt}
                        className="text-[10px] text-muted-foreground"
                    >
                        {formatMessageTime(message.createdAt)}
                    </time>

                    {isOwn && !isDeleted && !isEditing && (
                        <span
                            className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground"
                            title={statusLabel}
                        >
                            {message.isRead ? (
                                <CheckCheck
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                            ) : message.isDelivered ? (
                                <Check
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                            ) : (
                                <Clock3
                                    className="size-3.5"
                                    aria-hidden="true"
                                />
                            )}
                            {statusLabel}
                        </span>
                    )}

                    {!isDeleted && !isEditing && !isPending && (
                        <div className="flex items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            {onReply && !isEphemeral && (
                                <button
                                    type="button"
                                    onClick={() => onReply(message)}
                                    aria-label="Reply to message"
                                    title="Reply"
                                    className="rounded-full p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                                >
                                    <MessageCircleReply
                                        className="size-3.5"
                                        aria-hidden="true"
                                    />
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handleToggleLike}
                                disabled={isLiking}
                                aria-label={
                                    currentlyLiked
                                        ? "Unlike message"
                                        : "Like message"
                                }
                                className={`inline-flex items-center gap-0.5 rounded-full p-1 transition hover:bg-muted ${
                                    currentlyLiked
                                        ? "text-rose-600"
                                        : "text-muted-foreground"
                                }`}
                            >
                                <Heart
                                    className={`size-3.5 ${currentlyLiked ? "fill-current" : ""}`}
                                    aria-hidden="true"
                                />
                                {likeCount > 0 && (
                                    <span className="text-[10px] font-medium">
                                        {likeCount}
                                    </span>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsInfoOpen(true)}
                                aria-label="View message likes and reads"
                                className="rounded-full p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                            >
                                <Info className="size-3.5" aria-hidden="true" />
                            </button>

                            {isOwn && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditContent(
                                                displayContent ?? "",
                                            );
                                            setIsEditing(true);
                                        }}
                                        aria-label="Edit message"
                                        className="rounded-full p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                                    >
                                        <Pencil
                                            className="size-3.5"
                                            aria-hidden="true"
                                        />
                                    </button>

                                    <ConfirmActionDialog
                                        trigger={
                                            <button
                                                type="button"
                                                aria-label="Delete message"
                                                className="rounded-full p-1 text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
                                            >
                                                <Trash2
                                                    className="size-3.5"
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        }
                                        icon={Trash2}
                                        title="Delete this message?"
                                        description="This removes the message content for everyone in the conversation."
                                        confirmLabel="Delete"
                                        pendingLabel="Deleting..."
                                        onConfirm={handleDelete}
                                    />
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {isInfoOpen && (
                <MessageInfoModal
                    message={message}
                    onClose={() => setIsInfoOpen(false)}
                />
            )}
        </div>
    );
}
