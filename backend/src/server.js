import "dotenv/config";
import server from "./socket.io.js";
import { cleanupExpiredStories } from "./utils/cleanupExpiredStories.js";

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);

  const runCleanup = () => {
    cleanupExpiredStories().catch((error) => {
      console.error("Expired story cleanup failed:", error);
    });
  };

  runCleanup();
  setInterval(runCleanup, 15 * 60 * 1000);
});
