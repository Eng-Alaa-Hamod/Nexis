import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { createCallToken } from "../controllers/call.controller.js";

const router = express.Router();

router.use(verifyToken);
router.post("/token", createCallToken);

export default router;
