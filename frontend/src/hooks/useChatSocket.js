import { getSocket } from "@/utils/socket";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    clearCallForRoom,
    clearIncomingCallForRoom,
    setIncomingCall,
} from "@/store/call/callSlice";
import {
    expireEphemeralMessage,
    markEphemeralOpened,
    receiveDeletedMessage,
    receiveMessage,
    getMessages,
    receiveUpdatedMessage,
    setMessageLiked,
    setMessageStatus,
    setTyping,
} from "@/store/chat/chatSlice";

export const useChatSocket = () => {
    const dispatch = useDispatch();
    const activeRoomId = useSelector((state) => state.chat.activeRoomId);
    const token = useSelector((state) => state.user.token);

    useEffect(() => {
        const socket = getSocket();
        if (!socket) return;

        const handleMessageSent = (message) => {
            dispatch(receiveMessage(message));

            if (
                message?.chatRoomId &&
                ((message.imageUrls?.length || 0) > 0 ||
                    (message.videoUrls?.length || 0) > 0)
            ) {
                dispatch(getMessages({ roomId: message.chatRoomId, limit: 50 }));
            }
        };

        const handleMessageUpdated = (message) => {
            dispatch(receiveUpdatedMessage(message));
        };

        const handleMessageDeleted = (message) => {
            dispatch(receiveDeletedMessage(message));
        };

        const handleTypingStart = ({ roomId, userId }) => {
            dispatch(setTyping({ roomId, userId, isTyping: true }));
        };

        const handleTypingStop = ({ roomId, userId }) => {
            dispatch(setTyping({ roomId, userId, isTyping: false }));
        };

        const handleMessageDelivered = ({ messageId, messageIds, roomId, userId }) => {
            dispatch(setMessageStatus({
                messageId,
                messageIds,
                roomId: roomId || activeRoomId,
                userId,
                status: "delivered",
            }));
        };

        const handleMessageRead = ({ messageId, messageIds, roomId, userId }) => {
            dispatch(setMessageStatus({
                messageId,
                messageIds,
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

        const handleEphemeralOpened = ({ messageId, roomId, userId }) => {
            dispatch(markEphemeralOpened({
                messageId,
                roomId: roomId || activeRoomId,
                userId,
            }));
        };

        const handleCallInvite = ({ roomId, callType, caller }) => {
            if (!roomId) return;
            dispatch(setIncomingCall({ roomId, callType, caller }));
        };

        const handleCallAccept = () => {
            // accept handle function
        };

        const handleCallDecline = ({ roomId }) => {
            if (!roomId) return;
            dispatch(clearIncomingCallForRoom(roomId));
        };

        const handleCallEnd = ({ roomId }) => {
            if (!roomId) return;
            dispatch(clearCallForRoom(roomId));
        };

        socket.on("message_sent", handleMessageSent);
        socket.on("message_updated", handleMessageUpdated);
        socket.on("message_deleted", handleMessageDeleted);
        socket.on("typing_start", handleTypingStart);
        socket.on("typing_stop", handleTypingStop);
        socket.on("message_delivered", handleMessageDelivered);
        socket.on("message_read", handleMessageRead);
        socket.on("message_liked", handleMessageLiked);
        socket.on("ephemeral_expired", handleEphemeralExpired);
        socket.on("ephemeral_opened", handleEphemeralOpened);
        socket.on("call_invite", handleCallInvite);
        socket.on("call_accept", handleCallAccept);
        socket.on("call_decline", handleCallDecline);
        socket.on("call_end", handleCallEnd);

        return () => {
            socket.off("message_sent", handleMessageSent);
            socket.off("message_updated", handleMessageUpdated);
            socket.off("message_deleted", handleMessageDeleted);
            socket.off("typing_start", handleTypingStart);
            socket.off("typing_stop", handleTypingStop);
            socket.off("message_delivered", handleMessageDelivered);
            socket.off("message_read", handleMessageRead);
            socket.off("message_liked", handleMessageLiked);
            socket.off("ephemeral_expired", handleEphemeralExpired);
            socket.off("ephemeral_opened", handleEphemeralOpened);
            socket.off("call_invite", handleCallInvite);
            socket.off("call_accept", handleCallAccept);
            socket.off("call_decline", handleCallDecline);
            socket.off("call_end", handleCallEnd);
        };
    }, [activeRoomId, dispatch, token]);
};
