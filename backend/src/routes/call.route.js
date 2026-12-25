import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { createCallToken } from "../controllers/call.controller.js";
import { validate } from "../middleware/validate.js";
import { createCallTokenSchema } from "../schema/call.schema.js";

const router = express.Router();

router.use(verifyToken);
router.post("/token", validate(createCallTokenSchema), createCallToken);

export default router;
