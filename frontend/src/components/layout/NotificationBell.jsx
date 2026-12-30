import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import UserAvatar from "@/components/chat/UserAvatar";
import {
    fetchNotifications,
    getNotificationLink,
    getNotificationMessage,
    markAllNotificationsRead,
    markNotificationRead,
} from "@/store/notification/notificationSlice";

const PANEL_WIDTH = 336;

const formatNotificationTime = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

export default function NotificationBell({ className = "", floating = false }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { items, unreadCount, isLoading } = useSelector((state) => state.notification);
    const [open, setOpen] = useState(false);
    const [position, setPosition] = useState({ left: 8, top: 8, width: PANEL_WIDTH });
    const buttonRef = useRef(null);
    const panelRef = useRef(null);

    const updatePosition = () => {
        const rect = buttonRef.current?.getBoundingClientRect();
        if (!rect) return;

        const width = Math.min(PANEL_WIDTH, window.innerWidth - 16);
        const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
        const openAbove = window.innerHeight - rect.bottom < 360 && rect.top > 400;

        setPosition(
            openAbove
                ? { left, width, bottom: window.innerHeight - rect.top + 8 }
                : { left, width, top: rect.bottom + 8 }
        );
    };

    useEffect(() => {
        if (!open) return;

        updatePosition();
        dispatch(fetchNotifications());

        const handlePointerDown = (event) => {
            if (
                panelRef.current?.contains(event.target) ||
                buttonRef.current?.contains(event.target)
            ) {
                return;
            }
            setOpen(false);
        };
        const handleKeyDown = (event) => {
            if (event.key === "Escape") setOpen(false);
        };

        document.addEventListener("mousedown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);

        return () => {
            document.removeEventListener("mousedown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
        };
    }, [open, dispatch]);

    const handleItemClick = (notification) => {
        if (!notification.isRead) {
            dispatch(markNotificationRead(notification.id));
        }
        setOpen(false);
        navigate(getNotificationLink(notification));
    };

    return (
        <div className={className}>
            <button
                ref={buttonRef}
                type="button"
                onClick={() => setOpen((value) => !value)}
                aria-label={
                    unreadCount > 0
                        ? `Notifications, ${unreadCount} unread`
                        : "Notifications"
                }
                aria-expanded={open}
                aria-haspopup="true"
                className={
                    floating
                        ? "relative grid size-11 place-items-center rounded-full border border-indigo-100 bg-white text-indigo-700 shadow-lg shadow-indigo-200/70 transition-colors hover:bg-indigo-50"
                        : "relative grid size-9 place-items-center rounded-xl text-indigo-700 transition-colors hover:bg-indigo-50"
                }
            >
                <Bell className="size-5" aria-hidden="true" />
                {unreadCount > 0 && (
                    <span
                        className="absolute -right-1 -top-1 inline-flex min-w-4.5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-[18px] text-white ring-2 ring-white"
                        aria-hidden="true"
                    >
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div
                    ref={panelRef}
                    style={position}
                    className="fixed z-50 overflow-hidden rounded-2xl border border-indigo-100 bg-white text-slate-700 shadow-2xl shadow-indigo-200/60"
                >
                    <div className="flex items-center justify-between gap-3 border-b border-indigo-100 px-4 py-3">
                        <div className="flex items-center gap-2">
                            <Bell className="size-4 text-indigo-600" aria-hidden="true" />
                            <h2 className="text-sm font-semibold text-indigo-950">Notifications</h2>
                        </div>
                        <button
                            type="button"
                            disabled={unreadCount === 0}
                            onClick={() => dispatch(markAllNotificationsRead())}
                            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <CheckCheck className="size-3.5" aria-hidden="true" />
                            Mark all read
                        </button>
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                        {isLoading && items.length === 0 ? (
                            <p className="px-4 py-6 text-center text-sm text-slate-500">
                                Loading notifications...
                            </p>
                        ) : items.length === 0 ? (
                            <p className="px-4 py-6 text-center text-sm text-slate-500">
                                No notifications yet.
                            </p>
                        ) : (
                            <ul>
                                {items.map((notification) => (
                                    <li key={notification.id}>
                                        <button
                                            type="button"
                                            onClick={() => handleItemClick(notification)}
                                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-indigo-50/70 ${
                                                notification.isRead ? "" : "bg-indigo-50/50"
                                            }`}
                                        >
                                            <UserAvatar
                                                src={notification.actor?.avatarUrl}
                                                size="sm"
                                            />
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-sm leading-snug text-slate-700">
                                                    {getNotificationMessage(notification)}
                                                </span>
                                                <span className="mt-0.5 block text-[11px] text-slate-500">
                                                    {formatNotificationTime(notification.createdAt)}
                                                </span>
                                            </span>
                                            {!notification.isRead && (
                                                <span
                                                    className="mt-1.5 size-2 shrink-0 rounded-full bg-red-500"
                                                    aria-label="Unread"
                                                />
                                            )}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
