import { useEffect } from "react";
import { useSelector } from "react-redux";

import { connectSocket, disconnectSocket } from "@/utils/socket";
import { useChatSocket } from "@/hooks/useChatSocket";
import { useNotificationSocket } from "@/hooks/useNotificationSocket";

export const useSocket = () => {
  const token = useSelector((state) => state.user.token);

  useEffect(() => {
    if (!token) {
      disconnectSocket();
      return;
    }

    connectSocket(token);

    return () => {
      disconnectSocket();
    };
  }, [token]);

  useChatSocket();
  useNotificationSocket();
};
