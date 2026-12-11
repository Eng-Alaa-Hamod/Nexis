import { useEffect } from "react";
import { useSelector } from "react-redux";

import { connectSocket, disconnectSocket } from "@/utils/socket";

export const useSocket = () => {
  const token = useSelector((state) => state.user.token);

  useEffect(() => {
    if (!token) {
      disconnectSocket();
      return;
    }

    const socket = connectSocket(token);

    return () => {
      if (socket) disconnectSocket();
    };
  }, [token]);
};
