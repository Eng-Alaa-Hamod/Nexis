export const getFullName = (user) =>
    `${user?.firstName ?? ""} ${user?.secondName ?? ""}`.trim() ||
    user?.username ||
    "Unknown user";

export const getErrorMessageText = (error, fallback) =>
    typeof error === "string"
        ? error
        : error instanceof Error
            ? error.message
            : fallback;

export const getOtherMember = (room, userId) => {
    if (!room || room.isGroup) return null;

    const membership = room.chatRoomMembers?.find(
        (member) => member.userId !== userId
    );
    if (membership?.user) return membership.user;

    return room.members?.find((member) => member.id !== userId) ?? null;
};

export const getRoomTitle = (room, userId) => {
    if (!room) return "Chat";
    if (room.name) return room.name;
    if (room.isGroup) return "Group chat";

    const other = getOtherMember(room, userId);
    return other ? getFullName(other) : "Direct message";
};

export const getRoomAvatar = (room, userId) => {
    if (!room) return null;
    if (room.avatarUrl) return room.avatarUrl;

    const other = getOtherMember(room, userId);
    return other?.avatarUrl || null;
};

export const getInitials = (name = "") =>
    name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("") || "U";

export const formatMessageTime = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

export const formatRoomTime = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    return isToday
        ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : date.toLocaleDateString([], { month: "short", day: "numeric" });
};

export const getPresenceLabel = (user) => {
    if (!user) return "";
    if (user.isOnline) return "Online";
    if (!user.lastSeenAt) return "Offline";

    const lastSeen = new Date(user.lastSeenAt);
    if (Number.isNaN(lastSeen.getTime())) return "Offline";

    const diffMinutes = Math.max(
        0,
        Math.floor((Date.now() - lastSeen.getTime()) / 60000)
    );

    if (diffMinutes < 1) return "Last seen just now";
    if (diffMinutes < 60) return `Last seen ${diffMinutes}m ago`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `Last seen ${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `Last seen ${diffDays}d ago`;
};
