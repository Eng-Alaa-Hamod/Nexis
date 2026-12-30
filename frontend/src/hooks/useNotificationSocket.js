import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { getSocket } from "@/utils/socket";
import {
    fetchNotifications,
    getNotificationMessage,
    receiveNotification,
} from "@/store/notification/notificationSlice";

export const useNotificationSocket = () => {
    const dispatch = useDispatch();
    const token = useSelector((state) => state.user.token);

    useEffect(() => {
        if (!token) return;
        dispatch(fetchNotifications());
    }, [dispatch, token]);

    useEffect(() => {
        if (!token) return;

        const socket = getSocket();
        if (!socket) return;

        const handleNewNotification = (notification) => {
            if (!notification?.id) return;

            dispatch(receiveNotification(notification));
            dispatch(fetchNotifications());
            toast.info(getNotificationMessage(notification), { autoClose: 2500 });
        };

        socket.on("notification:new", handleNewNotification);

        return () => {
            socket.off("notification:new", handleNewNotification);
        };
    }, [dispatch, token]);
};
