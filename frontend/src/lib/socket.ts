import { io, Socket } from "socket.io-client";

// Singleton socket instance
let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    const apiUrl =
      process.env.NEXT_PUBLIC_BACKEND ||
      process.env.NEXT_PUBLIC_BACKEND_API?.replace(/\/api\/?$/, "") ||
      "http://localhost:3001";

    socket = io(apiUrl, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    // Log connection status for debugging
    socket.on("connect", () => {
    });

    socket.on("disconnect", (reason) => {
    });

    socket.on("connect_error", (error) => {
      console.error("Connection error:", error);
    });
  }
  return socket;
};

export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
