import "dotenv/config";
import http from "http";
import { Server } from "socket.io";
import app from "./app.js";
import allowedOrigins from "./utils/allowedOrigins.js";
const server = http.createServer(app);
import { socketVerifyTokenTakeUser } from "./middleware/socketVerifyTokenTakeUser.js";

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
  }
});

io.use(socketVerifyTokenTakeUser);

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});


export { io };
export default server;
