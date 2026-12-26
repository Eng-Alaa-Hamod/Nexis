import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Compass, MessageCircle, Plus, Search, UserPlus } from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonText } from "@/components/ui/skeleton-text";
import EmptyState from "@/components/ui/empty-state";
import InlineAlert from "@/components/ui/inline-alert";
import UserAvatar from "@/components/chat/UserAvatar";
import { decryptMsg, initSodium } from "@/crypto/msgCrypto";
import {
    getErrorMessageText,
    getFullName,
    getRoomAvatar,
    getRoomTitle,
    formatRoomTime,
} from "@/components/chat/chatUtils";
import {
    createRoom,
    getOnlineFriends,
    getPublicRooms,
    getRooms,
    joinPublicRoom,
    clearChatError,
} from "@/store/chat/chatSlice";

const ChatList = ({ onSelectRoom, onOpenCreate }) => {
    const dispatch = useDispatch();
    const user = useSelector((state) => state.user.user);
    const {
        rooms,
        publicRooms,
        onlineFriends,
        activeRoomId,
        typingByRoom,
        unreadByRoom,
        isLoadingRooms,
        isLoadingPublicRooms,
        isActionLoading,
        error,
    } = useSelector((state) => state.chat);
    const [tab, setTab] = useState("chats");
    const [query, setQuery] = useState("");
    const [publicQuery, setPublicQuery] = useState("");
    const [joiningRoomId, setJoiningRoomId] = useState(null);
    const [openingFriendId, setOpeningFriendId] = useState(null);
    const [sodiumReady, setSodiumReady] = useState(false);

    useEffect(() => {
        initSodium().then(() => setSodiumReady(true));
    }, []);

    const getPreviewText = (room, message) => {
        if (!message) return "No messages yet";
        if (!message.content) return "Attachment";
        if (!message.content.startsWith("enc:s1:")) return message.content;
        if (!sodiumReady) return "Encrypted message";

        const roomKey = sessionStorage.getItem(`nexis:roomkey:${room.id}`);
        if (!roomKey) return "Encrypted message";

        try {
            return decryptMsg(message.content, roomKey) || "Encrypted message";
        } catch {
            return "Encrypted message";
        }
    };

    const seenDirectRooms = new Set();
    const roomsList = [...rooms]
        .filter((room) => {
            const title = getRoomTitle(room, user?.id);
            const lastMessage = getPreviewText(room, room.messages?.[0]);
            const searchText = `${title} ${lastMessage}`.toLowerCase();
            return searchText.includes(query.trim().toLowerCase());
        })
        .sort(
            (first, second) =>
                new Date(second.updatedAt || 0).getTime() -
                new Date(first.updatedAt || 0).getTime(),
        )
        .filter((room) => {
            if (room.isGroup) return true;
            const memberIds = (room.chatRoomMembers || [])
                .map((member) => member.userId)
                .filter(Boolean)
                .sort();
            if (memberIds.length !== 2) return true;
            const pairKey = memberIds.join(":");
            if (seenDirectRooms.has(pairKey)) return false;
            seenDirectRooms.add(pairKey);
            return true;
        });

    const handlePublicSearch = (event) => {
        event.preventDefault();
        dispatch(getPublicRooms({ search: publicQuery.trim() }));
    };

    const handleJoinRoom = async (room) => {
        if (joiningRoomId || room.isMember) return;
        setJoiningRoomId(room.id);
        try {
            await dispatch(joinPublicRoom(room.id)).unwrap();
            toast.success(`Joined ${room.name || "chat room"}.`);
            await dispatch(getRooms()).unwrap();
        } catch (error) {
            toast.error(
                getErrorMessageText(error, "Could not join chat room."),
            );
        } finally {
            setJoiningRoomId(null);
        }
    };

    const handleOpenFriendChat = async (friend) => {
        if (openingFriendId) return;
        setOpeningFriendId(friend.id);
        try {
            await dispatch(
                createRoom({
                    membersIds: [friend.id],
                    isPrivate: true,
                    isGroup: false,
                }),
            ).unwrap();
            toast.success("Direct chat ready.");
        } catch (error) {
            toast.error(getErrorMessageText(error, "Could not start chat."));
        } finally {
            setOpeningFriendId(null);
        }
    };

    return (
        <div className="flex h-full min-h-0 flex-col bg-card">
            <div className="border-b border-indigo-100 px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <span className="grid size-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                            <MessageCircle
                                className="size-5"
                                aria-hidden="true"
                            />
                        </span>
                        <h1 className="text-lg font-bold tracking-tight">
                            Messages
                        </h1>
                    </div>
                    <button
                        type="button"
                        onClick={onOpenCreate}
                        aria-label="Start a new conversation"
                        className="inline-flex h-9 items-center gap-2 rounded-full bg-indigo-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
                    >
                        <Plus className="size-4" aria-hidden="true" />
                        <span className="hidden sm:inline">New chat</span>
                    </button>
                </div>

                <div className="mt-4 flex gap-1 rounded-xl bg-muted p-1">
                    <button
                        type="button"
                        onClick={() => setTab("chats")}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                            tab === "chats"
                                ? "bg-card text-indigo-700 shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                        }`}
                    >
                        <MessageCircle className="size-4" aria-hidden="true" />
                        Chats
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setTab("discover");
                            dispatch(
                                getPublicRooms({ search: publicQuery.trim() }),
                            );
                        }}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                            tab === "discover"
                                ? "bg-card text-indigo-700 shadow-sm"
                                : "text-muted-foreground hover:text-foreground"
                        }`}
                    >
                        <Compass className="size-4" aria-hidden="true" />
                        Discover
                    </button>
                </div>

                {tab === "chats" ? (
                    <div className="relative mt-3">
                        <Search
                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <input
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search conversations..."
                            aria-label="Search conversations"
                            className="h-10 w-full rounded-xl border bg-background pl-9 pr-3 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                        />
                    </div>
                ) : (
                    <form
                        onSubmit={handlePublicSearch}
                        className="relative mt-3 flex gap-2"
                    >
                        <div className="relative min-w-0 flex-1">
                            <Search
                                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={publicQuery}
                                onChange={(event) =>
                                    setPublicQuery(event.target.value)
                                }
                                placeholder="Search public rooms..."
                                aria-label="Search public rooms"
                                className="h-10 w-full rounded-xl border bg-background pl-9 pr-3 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isLoadingPublicRooms}
                            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
                        >
                            {isLoadingPublicRooms ? (
                                <Spinner className="size-4 text-white" />
                            ) : (
                                <Search className="size-4" aria-hidden="true" />
                            )}
                            Search
                        </button>
                    </form>
                )}
            </div>

            {tab === "chats" ? (
                <>
                    {onlineFriends.length > 0 && (
                        <div className="border-b border-indigo-100 px-4 py-3">
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Online friends
                            </p>
                            <div className="flex gap-3 overflow-x-auto pb-1">
                                {onlineFriends.map((friend) => (
                                    <button
                                        key={friend.id}
                                        type="button"
                                        onClick={() =>
                                            handleOpenFriendChat(friend)
                                        }
                                        disabled={openingFriendId === friend.id}
                                        aria-label={`Chat with ${getFullName(friend)}`}
                                        className="flex w-16 shrink-0 flex-col items-center gap-1.5 text-center disabled:opacity-60"
                                    >
                                        <UserAvatar
                                            src={friend.avatarUrl}
                                            size="md"
                                            isOnline
                                            showOnline
                                        />
                                        <span className="w-full truncate text-xs text-muted-foreground">
                                            {friend.firstName ||
                                                friend.username}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="px-4 pt-3">
                            <InlineAlert
                                message={error}
                                onRetry={() => {
                                    dispatch(clearChatError());
                                    dispatch(getRooms());
                                    dispatch(getOnlineFriends());
                                }}
                            />
                        </div>
                    )}

                    <div className="min-h-0 flex-1 overflow-y-auto">
                        {isLoadingRooms && rooms.length === 0 ? (
                            <div
                                role="status"
                                aria-busy="true"
                                className="space-y-3 p-4"
                            >
                                <span className="sr-only">
                                    Loading conversations...
                                </span>
                                {Array.from({ length: 4 }, (_, index) => (
                                    <div
                                        key={index}
                                        aria-hidden="true"
                                        className="flex items-center gap-3 rounded-xl border p-3"
                                    >
                                        <Skeleton className="size-11 shrink-0 rounded-full" />
                                        <SkeletonText className="flex-1 max-w-none" />
                                    </div>
                                ))}
                            </div>
                        ) : roomsList.length === 0 ? (
                            rooms.length === 0 ? (
                                <div className="p-4">
                                    <EmptyState
                                        title="No conversations yet"
                                        description="Start a new chat with a friend or join a public room."
                                        icon={MessageCircle}
                                        action={
                                            <button
                                                type="button"
                                                onClick={onOpenCreate}
                                                className="inline-flex h-9 items-center gap-2 rounded-full bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
                                            >
                                                <Plus
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                Start a chat
                                            </button>
                                        }
                                    />
                                </div>
                            ) : (
                                <p className="p-6 text-center text-sm text-muted-foreground">
                                    No conversations match your search.
                                </p>
                            )
                        ) : (
                            <ul aria-label="Conversations" className="p-2">
                                {roomsList.map((room) => {
                                    const title = getRoomTitle(room, user?.id);
                                    const avatarSrc = getRoomAvatar(
                                        room,
                                        user?.id,
                                    );
                                    const other = room.chatRoomMembers?.find(
                                        (member) => member.userId !== user?.id,
                                    )?.user;
                                    const lastMessage = room.messages?.[0];
                                    const typingIds = (
                                        typingByRoom[room.id] || []
                                    ).filter((id) => id !== user?.id);
                                    const unreadCount =
                                        unreadByRoom[room.id] || 0;
                                    const isActive = room.id === activeRoomId;
                                    const preview = lastMessage
                                        ? `${
                                              lastMessage.senderId === user?.id
                                                  ? "You: "
                                                  : ""
                                          }${getPreviewText(room, lastMessage)}`
                                        : "No messages yet";

                                    return (
                                        <li key={room.id}>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onSelectRoom(room.id)
                                                }
                                                className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors ${
                                                    isActive
                                                        ? "bg-indigo-50 text-indigo-950"
                                                        : "hover:bg-muted/60"
                                                }`}
                                            >
                                                <UserAvatar
                                                    src={avatarSrc}
                                                    isGroup={room.isGroup}
                                                    size="lg"
                                                    isOnline={Boolean(
                                                        other?.isOnline,
                                                    )}
                                                    showOnline={
                                                        !room.isGroup &&
                                                        Boolean(other)
                                                    }
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <p className="truncate text-sm font-semibold">
                                                            {title}
                                                        </p>
                                                        <time
                                                            dateTime={
                                                                lastMessage?.createdAt ||
                                                                room.updatedAt
                                                            }
                                                            className="shrink-0 text-[11px] text-muted-foreground"
                                                        >
                                                            {formatRoomTime(
                                                                lastMessage?.createdAt ||
                                                                    room.updatedAt,
                                                            )}
                                                        </time>
                                                    </div>
                                                    <div className="mt-0.5 flex items-center justify-between gap-2">
                                                        <p
                                                            className={`truncate text-xs ${
                                                                typingIds.length >
                                                                0
                                                                    ? "font-medium text-indigo-600"
                                                                    : "text-muted-foreground"
                                                            }`}
                                                        >
                                                            {typingIds.length >
                                                            0
                                                                ? "Typing..."
                                                                : preview}
                                                        </p>
                                                        {unreadCount > 0 && (
                                                            <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                                                {unreadCount >
                                                                99
                                                                    ? "99+"
                                                                    : unreadCount}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                </>
            ) : (
                <div className="min-h-0 flex-1 overflow-y-auto p-3">
                    {error && (
                        <InlineAlert
                            message={error}
                            onRetry={() =>
                                dispatch(
                                    getPublicRooms({
                                        search: publicQuery.trim(),
                                    }),
                                )
                            }
                            className="mb-3"
                        />
                    )}

                    {isLoadingPublicRooms ? (
                        <div
                            role="status"
                            aria-busy="true"
                            className="space-y-3"
                        >
                            <span className="sr-only">
                                Loading public rooms...
                            </span>
                            {Array.from({ length: 3 }, (_, index) => (
                                <div
                                    key={index}
                                    aria-hidden="true"
                                    className="flex items-center gap-3 rounded-xl border p-3"
                                >
                                    <Skeleton className="size-11 shrink-0 rounded-full" />
                                    <SkeletonText className="flex-1 max-w-none" />
                                </div>
                            ))}
                        </div>
                    ) : publicRooms.length === 0 ? (
                        <EmptyState
                            title="No public rooms found"
                            description="Try a different search or create a new group chat."
                            icon={Compass}
                        />
                    ) : (
                        <ul aria-label="Public rooms" className="space-y-2">
                            {publicRooms.map((room) => (
                                <li
                                    key={room.id}
                                    className="flex items-center gap-3 rounded-xl border p-3"
                                >
                                    <UserAvatar
                                        src={room.avatarUrl}
                                        isGroup
                                        size="md"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold">
                                            {room.name || "Group chat"}
                                        </p>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {room.memberCount} member
                                            {room.memberCount === 1 ? "" : "s"}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={
                                            room.isMember || isActionLoading
                                        }
                                        onClick={() => handleJoinRoom(room)}
                                        className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors disabled:opacity-60 ${
                                            room.isMember
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-indigo-600 text-white hover:bg-indigo-700"
                                        }`}
                                    >
                                        {joiningRoomId === room.id ? (
                                            <Spinner className="size-3.5 text-white" />
                                        ) : (
                                            <UserPlus
                                                className="size-3.5"
                                                aria-hidden="true"
                                            />
                                        )}
                                        {room.isMember ? "Joined" : "Join"}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
};

export default ChatList;
