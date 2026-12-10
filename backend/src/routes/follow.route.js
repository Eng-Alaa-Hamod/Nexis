import express from 'express';
import { verifyToken } from '../middleware/verifyToken.js';
import * as followController from '../controllers/follow.controller.js';
import { validate } from '../middleware/validate.js';
import { userIdSchema } from '../schema/follow.schema.js';

const router = express.Router();

router.route('/follow-requests')
    .get(verifyToken, followController.getFollowRequests);

router.route('/follow-requests/:userId')
    .patch(verifyToken, validate(userIdSchema), followController.acceptFollowRequest)
    .delete(verifyToken, validate(userIdSchema), followController.rejectFollowRequest);

router.route('/:userId/follow')
    .post(verifyToken, validate(userIdSchema), followController.followUser)
    .delete(verifyToken, validate(userIdSchema), followController.unfollowUser);

router.route('/:userId/follow/status')
    .get(verifyToken, validate(userIdSchema), followController.checkFollowStatus);

router.route('/:userId/followers')
    .get(verifyToken, validate(userIdSchema), followController.getFollowers);

router.route('/:userId/following')
    .get(verifyToken, validate(userIdSchema), followController.getFollowing);

export default router;