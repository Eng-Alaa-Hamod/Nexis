import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
    LogOut,
    Search,
    Shield,
    ShieldOff,
    Trash2,
    UserPlus,
    UserX,
    UsersRound,
} from "lucide-react";
import ConfirmActionDialog from "@/components/ui/confirm-action-dialog";
import Spinner from "@/components/spinner/spinner";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import UserAvatar from "@/components/chat/UserAvatar";
import {
    getErrorMessageText,
    getFullName,
    getRoomAvatar,
    getRoomTitle,
} from "@/components/chat/chatUtils";
import {
    changeMemberRole,
    deleteRoom,
    getMembers,
    getRoom,
    inviteMember,
    leaveRoom,
    removeMember,
    updateRoom,
} from "@/store/chat/chatSlice";
import { clearSearchedUsers, searchUsers } from "@/store/user/userSlice";

export default function RoomInfoDrawer({ open, onOpenChange, roomId, room }) {
    const dispatch = useDispatch();
    const user = useSelector((state) => state.user.user);
    const { membersByRoom, isActionLoading } = useSelector(
        (state) => state.chat,
    );
    const { searchedUsers, isLoading: isSearchingUsers } = useSelector(
        (state) => state.user,
    );
    const members = membersByRoom[roomId] || [];
    const roomMembers = room?.chatRoomMembers || [];
    const myMembership =
        members.find((member) => member.userId === user?.id) ||
        roomMembers.find((member) => member.userId === user?.id);
    const isAdmin = myMembership?.role === "ADMIN";

    const [name, setName] = useState(room?.name ?? "");
    const [isPrivate, setIsPrivate] = useState(Boolean(room?.isPrivate));
    const [inviteQuery, setInviteQuery] = useState("");
    const [isSavingRoom, setIsSavingRoom] = useState(false);
    const [pendingMemberId, setPendingMemberId] = useState(null);
    const [invitingUserId, setInvitingUserId] = useState(null);

    useEffect(() => {
        if (!open || !roomId) return;
        dispatch(getMembers(roomId));
        dispatch(clearSearchedUsers());
    }, [dispatch, open, roomId]);

    const handleSaveRoom = async (event) => {
        event.preventDefault();
        if (isSavingRoom || !room?.isGroup) return;
        if (!name.trim()) {
            toast.error("Room name cannot be empty.");
            return;
        }

        setIsSavingRoom(true);
        try {
            await dispatch(
                updateRoom({ roomId, name: name.trim(), isPrivate }),
            ).unwrap();
            await dispatch(getRoom(roomId)).unwrap();
            toast.success("Room updated.");
        } catch (error) {
            toast.error(
                getErrorMessageText(error, "Could not update the room."),
            );
        } finally {
            setIsSavingRoom(false);
        }
    };

    const handleDeleteRoom = async () => {
        await dispatch(deleteRoom(roomId)).unwrap();
        toast.success("Chat room deleted.");
        onOpenChange(false);
    };

    const handleLeaveRoom = async () => {
        await dispatch(leaveRoom(roomId)).unwrap();
        toast.success("You left the chat room.");
        onOpenChange(false);
    };

    const handleChangeRole = async (member) => {
        if (pendingMemberId) return;
        const nextRole = member.role === "ADMIN" ? "MEMBER" : "ADMIN";
        setPendingMemberId(member.userId);
        try {
            await dispatch(
                changeMemberRole({
                    roomId,
                    userId: member.userId,
                    role: nextRole,
                }),
            ).unwrap();
            await dispatch(getMembers(roomId)).unwrap();
            toast.success(
                nextRole === "ADMIN"
                    ? "Member promoted to admin."
                    : "Admin changed to member.",
            );
        } catch (error) {
            toast.error(
                getErrorMessageText(error, "Could not change the role."),
            );
        } finally {
            setPendingMemberId(null);
        }
    };

    const handleRemoveMember = async (userId) => {
        await dispatch(removeMember({ roomId, userId })).unwrap();
        await dispatch(getMembers(roomId)).unwrap();
        toast.success("Member removed.");
    };

    const handleSearchUsers = async (event) => {
        event.preventDefault();
        const username = inviteQuery.trim();
        if (!username || isSearchingUsers) return;
        try {
            await dispatch(searchUsers({ username, page: 1 })).unwrap();
        } catch (error) {
            toast.error(getErrorMessageText(error, "Could not search users."));
        }
    };

    const handleInvite = async (targetUser) => {
        if (invitingUserId) return;
        setInvitingUserId(targetUser.id);
        try {
            const result = await dispatch(
                inviteMember({ roomId, userId: targetUser.id }),
            ).unwrap();
            await dispatch(getMembers(roomId));
            toast.success(
                result?.membership?.status === "PENDING"
                    ? "Invitation sent."
                    : "Member added.",
            );
        } catch (error) {
            toast.error(
                getErrorMessageText(error, "Could not invite the member."),
            );
        } finally {
            setInvitingUserId(null);
        }
    };

    const title = getRoomTitle(room, user?.id);
    const avatarSrc = getRoomAvatar(room, user?.id);

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="right"
                className="w-full overflow-y-auto bg-card sm:max-w-md"
            >
                <SheetHeader className="pr-12">
                    <SheetTitle>Room details</SheetTitle>
                    <SheetDescription>
                        Manage room settings and members.
                    </SheetDescription>
                </SheetHeader>

                <div className="space-y-5 px-4 pb-6">
                    <div className="flex items-center gap-3 rounded-2xl border bg-linear-to-br from-blue-50 via-white to-violet-50 p-3">
                        <UserAvatar
                            src={avatarSrc}
                            isGroup={room?.isGroup}
                            size="lg"
                        />
                        <div className="min-w-0">
                            <p className="truncate font-semibold">{title}</p>
                            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                <span>
                                    {room?.isGroup ? "Group" : "Direct message"}
                                </span>
                                <span>·</span>
                                <span>
                                    {room?.isPrivate ? "Private" : "Public"}
                                </span>
                            </p>
                        </div>
                    </div>

                    {isAdmin && room?.isGroup && (
                        <form
                            onSubmit={handleSaveRoom}
                            className="space-y-3 rounded-2xl border p-3"
                        >
                            <h3 className="text-sm font-semibold">
                                Room settings
                            </h3>
                            <div>
                                <label
                                    htmlFor="room-info-name"
                                    className="mb-1.5 block text-xs font-semibold text-muted-foreground"
                                >
                                    Room name
                                </label>
                                <input
                                    id="room-info-name"
                                    type="text"
                                    value={name}
                                    onChange={(event) =>
                                        setName(event.target.value)
                                    }
                                    maxLength={80}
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
                                Private room
                            </label>
                            <button
                                type="submit"
                                disabled={isSavingRoom || isActionLoading}
                                className="inline-flex h-9 items-center gap-2 rounded-full bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
                            >
                                {isSavingRoom && (
                                    <Spinner className="size-4 text-white" />
                                )}
                                Save changes
                            </button>
                        </form>
                    )}

                    <section className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                                <UsersRound
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Members
                                {members.length > 0 && (
                                    <span className="text-xs font-normal text-muted-foreground">
                                        ({members.length})
                                    </span>
                                )}
                            </h3>
                            {isActionLoading && members.length === 0 && (
                                <Spinner className="size-4" />
                            )}
                        </div>

                        {members.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-3 text-center text-xs text-muted-foreground">
                                Loading members...
                            </p>
                        ) : (
                            <ul className="space-y-1">
                                {members.map((member) => {
                                    const memberUser = member.user;
                                    const isCurrentUser =
                                        member.userId === user?.id;
                                    const isPending =
                                        pendingMemberId === member.userId;
                                    return (
                                        <li
                                            key={member.userId}
                                            className="flex items-center gap-2.5 rounded-xl p-2 hover:bg-muted/50"
                                        >
                                            <UserAvatar
                                                src={memberUser?.avatarUrl}
                                                size="sm"
                                                isOnline={Boolean(
                                                    memberUser?.isOnline,
                                                )}
                                                showOnline
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">
                                                    {getFullName(memberUser)}
                                                    {isCurrentUser && (
                                                        <span className="ml-1 text-xs text-muted-foreground">
                                                            (you)
                                                        </span>
                                                    )}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    @{memberUser?.username} ·{" "}
                                                    {member.role === "ADMIN"
                                                        ? "Admin"
                                                        : "Member"}
                                                </p>
                                            </div>

                                            {isAdmin && !isCurrentUser && (
                                                <div className="flex shrink-0 items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleChangeRole(
                                                                member,
                                                            )
                                                        }
                                                        disabled={Boolean(
                                                            pendingMemberId,
                                                        )}
                                                        aria-label={
                                                            member.role ===
                                                            "ADMIN"
                                                                ? "Change admin to member"
                                                                : "Promote member to admin"
                                                        }
                                                        title={
                                                            member.role ===
                                                            "ADMIN"
                                                                ? "Change to member"
                                                                : "Promote to admin"
                                                        }
                                                        className="rounded-full p-1.5 text-muted-foreground transition hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                                                    >
                                                        {isPending ? (
                                                            <Spinner className="size-3.5" />
                                                        ) : member.role ===
                                                          "ADMIN" ? (
                                                            <ShieldOff
                                                                className="size-3.5"
                                                                aria-hidden="true"
                                                            />
                                                        ) : (
                                                            <Shield
                                                                className="size-3.5"
                                                                aria-hidden="true"
                                                            />
                                                        )}
                                                    </button>
                                                    <ConfirmActionDialog
                                                        trigger={
                                                            <button
                                                                type="button"
                                                                aria-label={`Remove ${getFullName(memberUser)}`}
                                                                title="Remove member"
                                                                disabled={Boolean(
                                                                    pendingMemberId,
                                                                )}
                                                                className="rounded-full p-1.5 text-muted-foreground transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                                            >
                                                                <UserX
                                                                    className="size-3.5"
                                                                    aria-hidden="true"
                                                                />
                                                            </button>
                                                        }
                                                        icon={UserX}
                                                        title="Remove this member?"
                                                        description={`${getFullName(memberUser)} will lose access to this room.`}
                                                        confirmLabel="Remove"
                                                        pendingLabel="Removing..."
                                                        onConfirm={() =>
                                                            handleRemoveMember(
                                                                member.userId,
                                                            )
                                                        }
                                                    />
                                                </div>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>

                    {isAdmin && (
                        <section className="space-y-2 rounded-2xl border p-3">
                            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                                <UserPlus
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Add member
                            </h3>
                            <form
                                onSubmit={handleSearchUsers}
                                className="flex gap-2"
                            >
                                <div className="relative min-w-0 flex-1">
                                    <Search
                                        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                    <input
                                        type="search"
                                        value={inviteQuery}
                                        onChange={(event) =>
                                            setInviteQuery(event.target.value)
                                        }
                                        placeholder="Search by username..."
                                        aria-label="Search users to invite"
                                        className="h-9 w-full rounded-xl border bg-background pl-9 pr-3 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={
                                        !inviteQuery.trim() || isSearchingUsers
                                    }
                                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
                                >
                                    {isSearchingUsers ? (
                                        <Spinner className="size-3.5 text-white" />
                                    ) : (
                                        <Search
                                            className="size-3.5"
                                            aria-hidden="true"
                                        />
                                    )}
                                    Search
                                </button>
                            </form>

                            {searchedUsers.length > 0 && (
                                <ul className="overflow-hidden rounded-xl border">
                                    {searchedUsers.map((result) => (
                                        <li
                                            key={result.id}
                                            className="flex items-center gap-2.5 border-b p-2 last:border-b-0"
                                        >
                                            <UserAvatar
                                                src={result.avatarUrl}
                                                size="sm"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">
                                                    {getFullName(result)}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    @{result.username}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleInvite(result)
                                                }
                                                disabled={Boolean(
                                                    invitingUserId,
                                                )}
                                                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
                                            >
                                                {invitingUserId ===
                                                result.id ? (
                                                    <Spinner className="size-3.5 text-white" />
                                                ) : (
                                                    <UserPlus
                                                        className="size-3.5"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                                Invite
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    )}

                    <section className="space-y-2 border-t pt-4">
                        <ConfirmActionDialog
                            trigger={
                                <button
                                    type="button"
                                    className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium text-slate-700 transition hover:bg-muted"
                                >
                                    <LogOut
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Leave room
                                </button>
                            }
                            icon={LogOut}
                            title="Leave this room?"
                            description="You will stop receiving new messages from this room."
                            confirmLabel="Leave"
                            pendingLabel="Leaving..."
                            onConfirm={handleLeaveRoom}
                        />

                        {isAdmin && (
                            <ConfirmActionDialog
                                trigger={
                                    <button
                                        type="button"
                                        className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-full border border-destructive/40 px-4 text-sm font-semibold text-destructive transition hover:bg-destructive/10"
                                    >
                                        <Trash2
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Delete room
                                    </button>
                                }
                                icon={Trash2}
                                title="Delete this room?"
                                description="This permanently deletes the room and its messages for everyone."
                                confirmLabel="Delete room"
                                pendingLabel="Deleting..."
                                onConfirm={handleDeleteRoom}
                            />
                        )}
                    </section>
                </div>
            </SheetContent>
        </Sheet>
    );
}
