import { io } from "socket.io-client";

let socket = null;

export const connectSocket = (token) => {
    if (!token) return null;
    if (socket?.connected) return socket;

    if (socket) {
        socket.auth = { token };
        socket.connect();
        return socket;
    }

    socket = io(import.meta.env.VITE_BACK_END_URL, {
        auth: { token },
    });

    return socket;
};

export const disconnectSocket = () => {
    if (!socket) return;

    socket.disconnect();
    socket = null;
};

export const getSocket = () => socket;
