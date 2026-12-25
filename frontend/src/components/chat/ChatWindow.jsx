import { useEffect, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeft, Info, Lock, Phone, UsersRound, Video } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import InlineAlert from "@/components/ui/inline-alert";
import UserAvatar from "@/components/chat/UserAvatar";
import MessageBubble from "@/components/chat/MessageBubble";
import MessageComposer from "@/components/chat/MessageComposer";
import {
    getFullName,
    getOtherMember,
    getPresenceLabel,
    getRoomAvatar,
    getRoomTitle,
} from "@/components/chat/chatUtils";
import { getSocket } from "@/utils/socket";
import {
    clearChatError,
    clearRoomUnread,
    getMessages,
} from "@/store/chat/chatSlice";
import { fetchCallToken } from "@/store/call/callSlice";

export default function ChatWindow({ room, onBack, onOpenInfo }) {
    const dispatch = useDispatch();
    const user = useSelector((state) => state.user.user);
    const {
        messagesByRoom,
        typingByRoom,
        membersByRoom,
        isLoadingMessages,
        error,
    } = useSelector((state) => state.chat);
    const { isStartingCall, activeCall } = useSelector((state) => state.call);
    const roomId = room.id;
    const messages = useMemo(
        () => messagesByRoom[roomId] || [],
        [messagesByRoom, roomId],
    );
    const typingIds = (typingByRoom[roomId] || []).filter(
        (id) => id !== user?.id,
    );
    const members = membersByRoom[roomId] || [];
    const roomMembers = room.chatRoomMembers || [];
    const otherMember = getOtherMember(room, user?.id);
    const title = getRoomTitle(room, user?.id);
    const avatarSrc = getRoomAvatar(room, user?.id);
    const memberCount = roomMembers.length || members.length;
    const acknowledgedRef = useRef(new Set());
    const endRef = useRef(null);

    useEffect(() => {
        acknowledgedRef.current = new Set();
    }, [roomId]);

    useEffect(() => {
        const socket = getSocket();
        if (!socket?.connected || !roomId) return;

        const deliveredIds = [];
        const readIds = [];
        messages.forEach((message) => {
            if (message.senderId === user?.id || message.isDeleted) return;
            if (String(message.id).startsWith("temp-")) return;

            const deliveredKey = `delivered:${message.id}`;
            if (
                !message.isDelivered &&
                !acknowledgedRef.current.has(deliveredKey)
            ) {
                acknowledgedRef.current.add(deliveredKey);
                deliveredIds.push(message.id);
            }

            const readKey = `read:${message.id}`;
            if (!message.isRead && !acknowledgedRef.current.has(readKey)) {
                acknowledgedRef.current.add(readKey);
                readIds.push(message.id);
            }
        });

        if (deliveredIds.length > 0) {
            socket.emit("message_delivered", {
                roomId,
                messageIds: deliveredIds,
            });
        }
        if (readIds.length > 0) {
            socket.emit("message_read", { roomId, messageIds: readIds });
        }

        dispatch(clearRoomUnread(roomId));
    }, [dispatch, messages, roomId, user?.id]);

    useEffect(() => {
        endRef.current?.scrollIntoView({ block: "end" });
    }, [messages.length, roomId]);

    const handleStartCall = (callType) => {
        if (!roomId || isStartingCall || activeCall) return;
        const socket = getSocket();
        socket?.emit("call_invite", { roomId, callType });
        dispatch(fetchCallToken({ roomId, callType }))
            .unwrap()
            .catch(() => {
                socket?.emit("call_end", { roomId });
            });
    };

    const getTypingName = (userId) => {
        const membership =
            members.find((member) => member.userId === userId) ||
            roomMembers.find((member) => member.userId === userId);
        return membership?.user ? getFullName(membership.user) : "Someone";
    };

    const typingNames = typingIds.map(getTypingName);
    const typingText =
        typingNames.length === 0
            ? ""
            : typingNames.length === 1
              ? `${typingNames[0]} is typing...`
              : `${typingNames.length} people are typing...`;

    const subtitle = room.isGroup
        ? `${memberCount} member${memberCount === 1 ? "" : "s"}${
              room.isPrivate ? " private" : " public"
          }`
        : otherMember
          ? getPresenceLabel(otherMember)
          : "Direct message";

    return (
        <div className="flex h-full min-h-0 flex-1 flex-col bg-slate-50/60">
            <header className="flex items-center gap-3 border-b border-indigo-100 bg-card px-3 py-3 sm:px-4">
                <button
                    type="button"
                    onClick={onBack}
                    aria-label="Back to conversations"
                    className="rounded-full p-2 text-muted-foreground transition hover:bg-indigo-50 hover:text-indigo-700 md:hidden"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                </button>

                <UserAvatar
                    src={avatarSrc}
                    isGroup={room.isGroup}
                    size="md"
                    isOnline={Boolean(otherMember?.isOnline)}
                    showOnline={!room.isGroup && Boolean(otherMember)}
                />

                <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-semibold sm:text-base">
                        {title}
                    </h2>
                    <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                        {room.isPrivate && (
                            <Lock
                                className="size-3 shrink-0"
                                aria-hidden="true"
                            />
                        )}
                        {room.isGroup && (
                            <UsersRound
                                className="size-3 shrink-0"
                                aria-hidden="true"
                            />
                        )}
                        {subtitle}
                    </p>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={() => handleStartCall("audio")}
                        disabled={isStartingCall || Boolean(activeCall)}
                        aria-label="Audio call"
                        title="Audio call"
                        className="rounded-full p-2 text-muted-foreground transition hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                    >
                        <Phone className="size-4" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={() => handleStartCall("video")}
                        disabled={isStartingCall || Boolean(activeCall)}
                        aria-label="Video call"
                        title="Video call"
                        className="rounded-full p-2 text-muted-foreground transition hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                    >
                        <Video className="size-4" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={onOpenInfo}
                        aria-label="Room details"
                        title="Room details"
                        className="rounded-full p-2 text-muted-foreground transition hover:bg-indigo-50 hover:text-indigo-700"
                    >
                        <Info className="size-4" aria-hidden="true" />
                    </button>
                </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-4">
                {isLoadingMessages && messages.length === 0 && (
                    <div role="status" aria-busy="true" className="space-y-4">
                        <span className="sr-only">Loading messages...</span>
                        {Array.from({ length: 4 }, (_, index) => (
                            <div
                                key={index}
                                aria-hidden="true"
                                className={`flex ${
                                    index % 2 === 0
                                        ? "justify-start"
                                        : "justify-end"
                                }`}
                            >
                                <Skeleton className="h-12 w-2/3 rounded-2xl" />
                            </div>
                        ))}
                    </div>
                )}

                {error && !isLoadingMessages && (
                    <InlineAlert
                        message={error}
                        onRetry={() => {
                            dispatch(clearChatError());
                            dispatch(getMessages({ roomId }));
                        }}
                        className="mb-4"
                    />
                )}

                {!isLoadingMessages && !error && messages.length === 0 && (
                    <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                        <UserAvatar
                            src={avatarSrc}
                            isGroup={room.isGroup}
                            size="lg"
                            className="mb-3"
                        />
                        <p className="font-semibold">{title}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            No messages yet. Start the conversation.
                        </p>
                    </div>
                )}

                <div className="space-y-4">
                    {messages.map((message) => (
                        <MessageBubble
                            key={message.id}
                            message={message}
                            roomId={roomId}
                            currentUserId={user?.id}
                            isGroup={room.isGroup}
                        />
                    ))}
                </div>
                <div ref={endRef} />
            </div>

            <div className="min-h-5 px-4 text-xs text-indigo-600">
                {typingText}
            </div>

            <MessageComposer
                key={roomId}
                roomId={roomId}
                receiverId={room.isGroup ? null : (otherMember?.id ?? null)}
            />
        </div>
    );
}
