import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Check, MessageCircle, UserPlus, X } from "lucide-react";
import Spinner from "@/components/spinner/spinner";
import EmptyState from "@/components/ui/empty-state";
import ChatList from "@/components/chat/ChatList";
import ChatWindow from "@/components/chat/ChatWindow";
import CreateRoomModal from "@/components/chat/CreateRoomModal";
import RoomInfoDrawer from "@/components/chat/RoomInfoDrawer";
import { getErrorMessageText } from "@/components/chat/chatUtils";
import { getSocket } from "@/utils/socket";
import {
    clearActiveRoom,
    clearChatError,
    clearRoomUnread,
    getInvitation,
    getMessages,
    getOnlineFriends,
    getRoom,
    getRooms,
    respondToInvite,
    setActiveRoom,
} from "@/store/chat/chatSlice";

export default function Chat() {
    const dispatch = useDispatch();
    const [searchParams, setSearchParams] = useSearchParams();
    const { user, token } = useSelector((state) => state.user);
    const { rooms, activeRoomId, roomDetails, invitation } = useSelector(
        (state) => state.chat,
    );
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isInfoOpen, setIsInfoOpen] = useState(false);
    const [isRespondingInvite, setIsRespondingInvite] = useState(false);
    const inviteRoomId = searchParams.get("invite");

    useEffect(() => {
        dispatch(getRooms());
        dispatch(getOnlineFriends());
    }, [dispatch]);

    useEffect(() => {
        if (!inviteRoomId) return;
        dispatch(getInvitation(inviteRoomId))
            .unwrap()
            .catch((error) => {
                toast.error(
                    getErrorMessageText(error, "Invitation not found."),
                );
            });
    }, [dispatch, inviteRoomId]);

    useEffect(() => {
        if (!activeRoomId) return;
        dispatch(clearChatError());
        dispatch(getRoom(activeRoomId));
        dispatch(getMessages({ roomId: activeRoomId, limit: 50 }));
        dispatch(clearRoomUnread(activeRoomId));
    }, [activeRoomId, dispatch]);

    useEffect(() => {
        const socket = getSocket();
        if (!socket || !activeRoomId) return undefined;

        const joinRoom = () => {
            socket.emit("join_room", { roomId: activeRoomId }, (response) => {
                if (response && !response.ok) {
                    toast.error(
                        response.message || "Could not join chat room.",
                    );
                }
            });
        };

        if (socket.connected) joinRoom();
        socket.on("connect", joinRoom);

        return () => {
            socket.off("connect", joinRoom);
            socket.emit("leave_room", { roomId: activeRoomId });
        };
    }, [activeRoomId, token]);

    const roomFromList = rooms.find((room) => room.id === activeRoomId) || null;
    const details = activeRoomId ? roomDetails[activeRoomId] : null;
    const hasRoomData = Boolean(roomFromList || details);
    const activeRoom =
        activeRoomId && hasRoomData
            ? { ...(roomFromList || {}), ...(details || {}), id: activeRoomId }
            : null;

    const handleSelectRoom = (roomId) => {
        dispatch(clearChatError());
        dispatch(setActiveRoom(roomId));
        setIsInfoOpen(false);
    };

    const handleBack = () => {
        dispatch(clearActiveRoom());
        setIsInfoOpen(false);
    };

    const handleRespondInvite = async (status) => {
        if (!invitation || isRespondingInvite || !user?.id) return;
        const targetRoomId = invitation.roomId || invitation.room?.id;
        setIsRespondingInvite(true);
        try {
            await dispatch(
                respondToInvite({
                    roomId: targetRoomId,
                    userId: user.id,
                    status,
                }),
            ).unwrap();
            toast.success(
                status === "ACCEPTED"
                    ? "Invitation accepted."
                    : "Invitation rejected.",
            );
            const nextParams = new URLSearchParams(searchParams);
            nextParams.delete("invite");
            setSearchParams(nextParams, { replace: true });
            if (status === "ACCEPTED") {
                await dispatch(getRooms()).unwrap();
                dispatch(setActiveRoom(targetRoomId));
            }
        } catch (error) {
            toast.error(
                getErrorMessageText(
                    error,
                    "Could not respond to the invitation.",
                ),
            );
        } finally {
            setIsRespondingInvite(false);
        }
    };

    return (
        <main className="mx-auto w-full px-2 py-3 sm:px-4 sm:py-6">
            {invitation && (
                <div className="mb-3 flex flex-col gap-3 rounded-2xl border border-indigo-100 bg-linear-to-r from-blue-50 via-white to-violet-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                            <UserPlus className="size-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold">
                                Chat invitation
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                                You were invited to join{" "}
                                {invitation.room?.name || "a chat room"}.
                            </p>
                        </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                        <button
                            type="button"
                            disabled={isRespondingInvite}
                            onClick={() => handleRespondInvite("ACCEPTED")}
                            className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-full bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 sm:flex-none"
                        >
                            {isRespondingInvite ? (
                                <Spinner className="size-4 text-white" />
                            ) : (
                                <Check className="size-4" aria-hidden="true" />
                            )}
                            Accept
                        </button>
                        <button
                            type="button"
                            disabled={isRespondingInvite}
                            onClick={() => handleRespondInvite("REJECTED")}
                            className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-full border border-destructive/40 px-4 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60 sm:flex-none"
                        >
                            <X className="size-4" aria-hidden="true" />
                            Reject
                        </button>
                    </div>
                </div>
            )}

            <div className="flex h-[calc(100svh-8rem)] min-h-130 overflow-hidden rounded-2xl border bg-card shadow-sm sm:h-[calc(100svh-7rem)]">
                <aside
                    className={`${
                        activeRoomId ? "hidden md:flex" : "flex"
                    } w-full shrink-0 flex-col border-r border-indigo-100 md:w-80 lg:w-96`}
                >
                    <ChatList
                        onSelectRoom={handleSelectRoom}
                        onOpenCreate={() => setIsCreateOpen(true)}
                    />
                </aside>

                <section
                    className={`${
                        activeRoomId ? "flex" : "hidden md:flex"
                    } min-w-0 flex-1 flex-col`}
                >
                    {activeRoomId && activeRoom ? (
                        <ChatWindow
                            room={activeRoom}
                            onBack={handleBack}
                            onOpenInfo={() => setIsInfoOpen(true)}
                        />
                    ) : activeRoomId ? (
                        <div
                            role="status"
                            className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground"
                        >
                            <Spinner className="size-5" />
                            Loading conversation...
                        </div>
                    ) : (
                        <div className="flex flex-1 items-center justify-center p-6">
                            <EmptyState
                                title="Select a chat to start messaging"
                                description="Choose a conversation from the list or start a new one."
                                icon={MessageCircle}
                                className="w-full max-w-md"
                            />
                        </div>
                    )}
                </section>
            </div>

            {isCreateOpen && (
                <CreateRoomModal open onClose={() => setIsCreateOpen(false)} />
            )}

            {isInfoOpen && activeRoomId && activeRoom && (
                <RoomInfoDrawer
                    key={activeRoomId}
                    open
                    onOpenChange={setIsInfoOpen}
                    roomId={activeRoomId}
                    room={activeRoom}
                />
            )}
        </main>
    );
}
