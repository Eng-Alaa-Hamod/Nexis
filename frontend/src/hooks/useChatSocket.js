import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getSocket } from "@/utils/socket";

import {
    receiveMessage,
    setMessageLiked,
    setMessageStatus,
    setTyping,
    expireEphemeralMessage,
} from "@/store/chat/chatSlice";

export const useChatSocket = () => {
    const dispatch = useDispatch();
    const activeRoomId = useSelector((state) => state.chat.activeRoomId);

    useEffect(() => {
        const socket = getSocket();
        if (!socket) return;

        const handleMessageSent = (message) => {
            dispatch(receiveMessage(message));
        };

        const handleTypingStart = ({ roomId, userId }) => {
            dispatch(setTyping({ roomId, userId, isTyping: true }));
        };

        const handleTypingStop = ({ roomId, userId }) => {
            dispatch(setTyping({ roomId, userId, isTyping: false }));
        };

        const handleMessageDelivered = ({ messageId, roomId, userId }) => {
            dispatch(setMessageStatus({
                messageId,
                roomId: roomId || activeRoomId,
                userId,
                status: "delivered",
            }));
        };

        const handleMessageRead = ({ messageId, roomId, userId }) => {
            dispatch(setMessageStatus({
                messageId,
                roomId: roomId || activeRoomId,
                userId,
                status: "read",
            }));
        };

        const handleMessageLiked = ({ messageId, roomId, userId, liked }) => {
            dispatch(setMessageLiked({
                messageId,
                roomId: roomId || activeRoomId,
                userId,
                liked,
            }));
        };

        const handleEphemeralExpired = ({ messageId, roomId }) => {
            dispatch(expireEphemeralMessage({
                messageId,
                roomId: roomId || activeRoomId,
            }));
        };

        socket.on("message_sent", handleMessageSent);
        socket.on("typing_start", handleTypingStart);
        socket.on("typing_stop", handleTypingStop);
        socket.on("message_delivered", handleMessageDelivered);
        socket.on("message_read", handleMessageRead);
        socket.on("message_liked", handleMessageLiked);
        socket.on("ephemeral_expired", handleEphemeralExpired);

        return () => {
            socket.off("message_sent", handleMessageSent);
            socket.off("typing_start", handleTypingStart);
            socket.off("typing_stop", handleTypingStop);
            socket.off("message_delivered", handleMessageDelivered);
            socket.off("message_read", handleMessageRead);
            socket.off("message_liked", handleMessageLiked);
            socket.off("ephemeral_expired", handleEphemeralExpired);
        };
    }, [activeRoomId, dispatch]);
};
