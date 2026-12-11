import "dotenv/config";
import http from "http";
import { Server } from "socket.io";
import app from "./app.js";
import allowedOrigins from "./utils/allowedOrigins.js";
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
  }
});


export { io };
export default server;
