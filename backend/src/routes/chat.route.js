import express from "express";
import * as chatRoomController from "../controllers/chatRoom.controller.js";
import * as chatMemberController from "../controllers/chatMember.controller.js";
import * as chatMessageController from "../controllers/chatMessage.controller.js";
import {
  authorizeChatAdmin,
  authorizeChatInviteOwner,
  authorizeChatMember,
  authorizeChatMemberRemoval,
  authorizeChatMessageOwner,
} from "../middleware/authorizeChatRoom.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { uploadChatMedia } from "../middleware/multer.js";
const router = express.Router();

router.use(verifyToken);

router.get("/online-friends", chatRoomController.getOnlineFriends);
router.get("/rooms/:roomId/invitation", chatMemberController.fetchInvitation);
router.get("/rooms/public", chatRoomController.getPublicRooms);
router.post("/rooms/:roomId/join", chatRoomController.joinPublicRoom);
router.post(
  "/rooms/:roomId/media",
  authorizeChatMember,
  uploadChatMedia.fields([
    { name: "image", maxCount: 10 },
    { name: "video", maxCount: 10 },
  ]),
  chatMessageController.uploadChatMedia
);

router.route("/rooms")
  .get(chatRoomController.getRooms)
  .post(chatRoomController.createRoom);

router.route("/rooms/:roomId")
  .get(authorizeChatMember, chatRoomController.getRoom)
  .patch(authorizeChatAdmin, chatRoomController.updateRoom)
  .delete(authorizeChatAdmin, chatRoomController.deleteRoom);

router.route("/rooms/:roomId/members")
  .get(authorizeChatMember, chatMemberController.getMembers)
  .post(authorizeChatAdmin, chatMemberController.inviteMember);

router.route("/rooms/:roomId/members/:userId")
  .patch(authorizeChatInviteOwner, chatMemberController.respondToInvite)
  .delete(authorizeChatMemberRemoval, chatMemberController.removeMember);

router.patch(
  "/rooms/:roomId/members/:userId/role",
  authorizeChatAdmin,
  chatMemberController.changeMemberRole
);

router.route("/rooms/:roomId/messages")
  .get(authorizeChatMember, chatMessageController.getMessages);

router.route("/messages/:messageId")
  .patch(
    authorizeChatMessageOwner,
    uploadChatMedia.fields([
      { name: "image", maxCount: 10 },
      { name: "video", maxCount: 10 },
    ]),
    chatMessageController.updateMessage
  )
  .delete(authorizeChatMessageOwner, chatMessageController.deleteMessage);

router.get("/messages/:messageId/liked-by", chatMessageController.likedBy);
router.get("/messages/:messageId/read-by", chatMessageController.readBy);

router.delete("/rooms/:roomId/leave", authorizeChatMember, chatMemberController.leaveRoom);

export default router;
