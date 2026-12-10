import express from 'express';
import { verifyToken } from '../middleware/verifyToken.js';
import * as blockController from '../controllers/block.controller.js';
import { validate } from '../middleware/validate.js';
import { blockUserSchema } from '../schema/block.schema.js';

const router = express.Router();

router.route('/blocked-users')
    .get(verifyToken, blockController.getBlockedUsers);

router.route('/:userId/block')
    .post(verifyToken, validate(blockUserSchema), blockController.blockUser)
    .delete(verifyToken, validate(blockUserSchema), blockController.unblockUser);

export default router;