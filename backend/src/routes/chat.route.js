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
import { validate } from "../middleware/validate.js";
import {
  changeMemberRoleSchema,
  createRoomSchema,
  getMessagesSchema,
  getPublicRoomsSchema,
  inviteMemberSchema,
  likedBySchema,
  memberParamsSchema,
  messageParamsSchema,
  respondToInviteSchema,
  roomParamsSchema,
  updateMessageSchema,
  updateRoomSchema,
} from "../schema/chat.schema.js";
const router = express.Router();

router.use(verifyToken);

router.get("/online-friends", chatRoomController.getOnlineFriends);
router.get("/rooms/:roomId/invitation", validate(roomParamsSchema), chatMemberController.fetchInvitation);
router.get("/rooms/public", validate(getPublicRoomsSchema), chatRoomController.getPublicRooms);
router.post("/rooms/:roomId/join", validate(roomParamsSchema), chatRoomController.joinPublicRoom);
router.post(
  "/rooms/:roomId/media",
  authorizeChatMember,
  validate(roomParamsSchema),
  uploadChatMedia.fields([
    { name: "image", maxCount: 10 },
    { name: "video", maxCount: 10 },
  ]),
  chatMessageController.uploadChatMedia
);

router.route("/rooms")
  .get(chatRoomController.getRooms)
  .post(validate(createRoomSchema), chatRoomController.createRoom);

router.route("/rooms/:roomId")
  .get(authorizeChatMember, validate(roomParamsSchema), chatRoomController.getRoom)
  .patch(authorizeChatAdmin, validate(updateRoomSchema), chatRoomController.updateRoom)
  .delete(authorizeChatAdmin, validate(roomParamsSchema), chatRoomController.deleteRoom);

router.route("/rooms/:roomId/members")
  .get(authorizeChatMember, validate(roomParamsSchema), chatMemberController.getMembers)
  .post(authorizeChatAdmin, validate(inviteMemberSchema), chatMemberController.inviteMember);

router.route("/rooms/:roomId/members/:userId")
  .patch(authorizeChatInviteOwner, validate(respondToInviteSchema), chatMemberController.respondToInvite)
  .delete(authorizeChatMemberRemoval, validate(memberParamsSchema), chatMemberController.removeMember);

router.patch(
  "/rooms/:roomId/members/:userId/role",
  authorizeChatAdmin,
  validate(changeMemberRoleSchema),
  chatMemberController.changeMemberRole
);

router.route("/rooms/:roomId/messages")
  .get(authorizeChatMember, validate(getMessagesSchema), chatMessageController.getMessages);

router.route("/messages/:messageId")
  .patch(
    authorizeChatMessageOwner,
    uploadChatMedia.fields([
      { name: "image", maxCount: 10 },
      { name: "video", maxCount: 10 },
    ]),
    validate(updateMessageSchema),
    chatMessageController.updateMessage
  )
  .delete(authorizeChatMessageOwner, validate(messageParamsSchema), chatMessageController.deleteMessage);

router.get("/messages/:messageId/liked-by", validate(likedBySchema), chatMessageController.likedBy);
router.get("/messages/:messageId/read-by", validate(messageParamsSchema), chatMessageController.readBy);

router.delete("/rooms/:roomId/leave", authorizeChatMember, validate(roomParamsSchema), chatMemberController.leaveRoom);

export default router;
