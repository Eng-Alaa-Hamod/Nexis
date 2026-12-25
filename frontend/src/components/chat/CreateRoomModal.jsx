import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Check, MessageCircle, Search, UsersRound, X } from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import InlineAlert from "@/components/ui/inline-alert";
import UserAvatar from "@/components/chat/UserAvatar";
import { getErrorMessageText, getFullName } from "@/components/chat/chatUtils";
import { createRoom } from "@/store/chat/chatSlice";
import { getFollowing } from "@/store/follow/followSlice";

export default function CreateRoomModal({ open, onClose }) {
    const dispatch = useDispatch();
    const user = useSelector((state) => state.user.user);
    const {
        following,
        isLoadingFollowing,
        error: followingError,
    } = useSelector((state) => state.follow);
    const isActionLoading = useSelector((state) => state.chat.isActionLoading);
    const [mode, setMode] = useState("direct");
    const [name, setName] = useState("");
    const [isPrivate, setIsPrivate] = useState(true);
    const [selectedIds, setSelectedIds] = useState([]);
    const [query, setQuery] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!open || !user?.id) return;
        dispatch(getFollowing({ userId: user.id, page: 1 }));
    }, [dispatch, open, user?.id]);

    const friends = useMemo(() => {
        const search = query.trim().toLowerCase();
        return following.filter((friend) => {
            if (!friend || friend.id === user?.id) return false;
            const text =
                `${getFullName(friend)} ${friend.username}`.toLowerCase();
            return text.includes(search);
        });
    }, [following, query, user?.id]);

    if (!open) return null;

    const toggleMember = (userId) => {
        if (mode === "direct") {
            setSelectedIds([userId]);
            return;
        }
        setSelectedIds((previous) =>
            previous.includes(userId)
                ? previous.filter((id) => id !== userId)
                : [...previous, userId],
        );
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (isSubmitting) return;

        if (mode === "direct" && selectedIds.length !== 1) {
            toast.error("Choose a person to chat with.");
            return;
        }
        if (mode === "group" && !name.trim()) {
            toast.error("Group name is required.");
            return;
        }
        if (mode === "group" && selectedIds.length === 0) {
            toast.error("Choose at least one member.");
            return;
        }

        setIsSubmitting(true);
        try {
            await dispatch(
                createRoom({
                    ...(mode === "group"
                        ? { name: name.trim(), isGroup: true, isPrivate }
                        : { isGroup: false, isPrivate: true }),
                    membersIds: selectedIds,
                }),
            ).unwrap();
            toast.success(
                mode === "group" ? "Group chat created." : "Direct chat ready.",
            );
            onClose();
        } catch (error) {
            toast.error(
                getErrorMessageText(error, "Could not create the chat."),
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            role="presentation"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Start a new conversation"
                onClick={(event) => event.stopPropagation()}
                className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border bg-card shadow-xl"
            >
                <div className="flex items-center justify-between border-b px-4 py-3">
                    <h2 className="text-sm font-semibold">New conversation</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close new conversation"
                        className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                        <X className="size-4" aria-hidden="true" />
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col overflow-hidden"
                >
                    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
                        <div className="flex gap-1 rounded-xl bg-muted p-1">
                            <button
                                type="button"
                                onClick={() => {
                                    setMode("direct");
                                    setSelectedIds((previous) =>
                                        previous.slice(0, 1),
                                    );
                                }}
                                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                    mode === "direct"
                                        ? "bg-card text-indigo-700 shadow-sm"
                                        : "text-muted-foreground"
                                }`}
                            >
                                <MessageCircle
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Direct
                            </button>
                            <button
                                type="button"
                                onClick={() => setMode("group")}
                                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                    mode === "group"
                                        ? "bg-card text-indigo-700 shadow-sm"
                                        : "text-muted-foreground"
                                }`}
                            >
                                <UsersRound
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Group
                            </button>
                        </div>

                        {mode === "group" && (
                            <div className="space-y-3">
                                <div>
                                    <label
                                        htmlFor="chat-room-name"
                                        className="mb-1.5 block text-xs font-semibold text-muted-foreground"
                                    >
                                        Group name
                                    </label>
                                    <input
                                        id="chat-room-name"
                                        type="text"
                                        value={name}
                                        onChange={(event) =>
                                            setName(event.target.value)
                                        }
                                        maxLength={80}
                                        placeholder="Weekend plans"
                                        className="h-10 w-full rounded-xl border bg-background px-3 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                                    />
                                </div>
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={isPrivate}
                                        onChange={(event) =>
                                            setIsPrivate(event.target.checked)
                                        }
                                        className="size-4 accent-indigo-600"
                                    />
                                    Private group (invited members must accept)
                                </label>
                            </div>
                        )}

                        <div>
                            <label
                                htmlFor="chat-member-search"
                                className="mb-1.5 block text-xs font-semibold text-muted-foreground"
                            >
                                {mode === "group"
                                    ? "Members"
                                    : "Choose a person"}
                            </label>
                            <div className="relative">
                                <Search
                                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <input
                                    id="chat-member-search"
                                    type="search"
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    placeholder="Search people you follow..."
                                    className="h-10 w-full rounded-xl border bg-background pl-9 pr-3 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                                />
                            </div>
                        </div>

                        {followingError && (
                            <InlineAlert
                                message={followingError}
                                onRetry={() =>
                                    user?.id &&
                                    dispatch(
                                        getFollowing({
                                            userId: user.id,
                                            page: 1,
                                        }),
                                    )
                                }
                            />
                        )}

                        {isLoadingFollowing && following.length === 0 ? (
                            <div
                                role="status"
                                className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground"
                            >
                                <Spinner className="size-4" />
                                Loading people...
                            </div>
                        ) : friends.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
                                {following.length === 0
                                    ? "Follow people to start a chat with them."
                                    : "No people match your search."}
                            </p>
                        ) : (
                            <ul className="space-y-1" aria-label="Friends">
                                {friends.map((friend) => {
                                    const isSelected = selectedIds.includes(
                                        friend.id,
                                    );
                                    return (
                                        <li key={friend.id}>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleMember(friend.id)
                                                }
                                                className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                                                    isSelected
                                                        ? "border-indigo-200 bg-indigo-50"
                                                        : "border-transparent hover:bg-muted/60"
                                                }`}
                                            >
                                                <UserAvatar
                                                    src={friend.avatarUrl}
                                                    size="md"
                                                    isOnline={Boolean(
                                                        friend.isOnline,
                                                    )}
                                                    showOnline
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-medium">
                                                        {getFullName(friend)}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        @{friend.username}
                                                    </p>
                                                </div>
                                                {isSelected && (
                                                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                                                        <Check
                                                            className="size-3"
                                                            aria-hidden="true"
                                                        />
                                                    </span>
                                                )}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t px-4 py-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="h-9 rounded-full border px-4 text-sm font-medium transition hover:bg-muted disabled:opacity-60"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || isActionLoading}
                            className="inline-flex h-9 items-center gap-2 rounded-full bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
                        >
                            {isSubmitting && (
                                <Spinner className="size-4 text-white" />
                            )}
                            {mode === "group" ? "Create group" : "Start chat"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
