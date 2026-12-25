import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Eye, Heart, X } from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import UserAvatar from "@/components/chat/UserAvatar";
import { getFullName } from "@/components/chat/chatUtils";
import { getMessageLikes, getMessageReadBy } from "@/store/chat/chatSlice";

export default function MessageInfoModal({ message, onClose }) {
    const dispatch = useDispatch();
    const likesData = useSelector(
        (state) => state.chat.likesByMessage[message.id],
    );
    const readData = useSelector(
        (state) => state.chat.readByByMessage[message.id],
    );
    const [isLoading, setIsLoading] = useState(true);
    const [tab, setTab] = useState("likes");
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    useEffect(() => {
        let isActive = true;

        const load = async () => {
            setIsLoading(true);
            await Promise.allSettled([
                dispatch(
                    getMessageLikes({ messageId: message.id, page: 1 }),
                ).unwrap(),
                dispatch(getMessageReadBy(message.id)).unwrap(),
            ]);
            if (isActive) setIsLoading(false);
        };

        load();
        return () => {
            isActive = false;
        };
    }, [dispatch, message.id]);

    const handleLoadMoreLikes = async () => {
        if (isLoadingMore || !likesData?.hasMore) return;
        setIsLoadingMore(true);
        try {
            await dispatch(
                getMessageLikes({
                    messageId: message.id,
                    page: (likesData.page || 1) + 1,
                }),
            ).unwrap();
        } catch {
            // The slice stores the error state.
        } finally {
            setIsLoadingMore(false);
        }
    };

    const likes = likesData?.likes || [];
    const readUsers = readData?.users || [];

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            role="presentation"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Message details"
                onClick={(event) => event.stopPropagation()}
                className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border bg-card shadow-xl"
            >
                <div className="flex items-center justify-between border-b px-4 py-3">
                    <h2 className="text-sm font-semibold">Message details</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close message details"
                        className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                        <X className="size-4" aria-hidden="true" />
                    </button>
                </div>

                <div className="flex gap-1 border-b px-3 py-2">
                    <button
                        type="button"
                        onClick={() => setTab("likes")}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                            tab === "likes"
                                ? "bg-indigo-50 text-indigo-700"
                                : "text-muted-foreground hover:bg-muted"
                        }`}
                    >
                        <Heart className="size-3.5" aria-hidden="true" />
                        Liked by {likesData?.total ?? 0}
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab("reads")}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                            tab === "reads"
                                ? "bg-indigo-50 text-indigo-700"
                                : "text-muted-foreground hover:bg-muted"
                        }`}
                    >
                        <Eye className="size-3.5" aria-hidden="true" />
                        Read by {readData?.total ?? 0}
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-3">
                    {isLoading ? (
                        <div
                            role="status"
                            className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground"
                        >
                            <Spinner className="size-4" />
                            Loading details...
                        </div>
                    ) : tab === "likes" ? (
                        likes.length === 0 ? (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                No likes on this message yet.
                            </p>
                        ) : (
                            <ul className="space-y-1">
                                {likes.map(({ user }) => (
                                    <li
                                        key={user.id}
                                        className="flex items-center gap-3 rounded-xl p-2"
                                    >
                                        <UserAvatar
                                            src={user.avatarUrl}
                                            size="sm"
                                            isOnline={Boolean(user.isOnline)}
                                            showOnline
                                        />
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium">
                                                {getFullName(user)}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                @{user.username}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )
                    ) : readUsers.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No one has read this message yet.
                        </p>
                    ) : (
                        <ul className="space-y-1">
                            {readUsers.map((reader) => (
                                <li
                                    key={reader.id}
                                    className="flex items-center gap-3 rounded-xl p-2"
                                >
                                    <UserAvatar
                                        src={reader.avatarUrl}
                                        size="sm"
                                        isOnline={Boolean(reader.isOnline)}
                                        showOnline
                                    />
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">
                                            {getFullName(reader)}
                                        </p>
                                        <p className="truncate text-xs text-muted-foreground">
                                            @{reader.username}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}

                    {tab === "likes" && likesData?.hasMore && !isLoading && (
                        <button
                            type="button"
                            onClick={handleLoadMoreLikes}
                            disabled={isLoadingMore}
                            className="mt-2 w-full rounded-xl border py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:opacity-60"
                        >
                            {isLoadingMore ? "Loading..." : "Load more likes"}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
