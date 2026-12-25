import "dotenv/config";
import http from "http";
import { Server } from "socket.io";
import app from "./app.js";
import allowedOrigins from "./utils/allowedOrigins.js";
import { socketVerifyTokenTakeUser } from "./middleware/socketVerifyTokenTakeUser.js";
import { registerChatSocket } from "./socket/chat.socket.js";

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
  }
});

app.set("io", io);
io.use(socketVerifyTokenTakeUser);
registerChatSocket(io);


export { io };
export default server;
