import express from 'express';
import * as commentsController from '../controllers/comments.controller.js';
import { verifyToken } from '../middleware/verifyToken.js';
import { uploadCommentImage, uploadCommentVideo } from '../middleware/multer.js';
import { validate } from '../middleware/validate.js';
import {
    addCommentSchema,
    commentIdSchema,
    getCommentRepliesSchema,
    getPostCommentsSchema,
    replyToCommentSchema,
    updateCommentSchema
} from '../schema/comments.schema.js';

const router = express.Router();

router.route('/:postId/comments')
    .get(verifyToken, validate(getPostCommentsSchema), commentsController.getPostComments)
    .post(verifyToken, uploadCommentImage.single('image'), validate(addCommentSchema), commentsController.addComment);
router.route('/:postId/comments/video')
    .post(verifyToken, uploadCommentVideo.single('video'), validate(addCommentSchema), commentsController.addComment);
router.route('/comments/:id/replies')
    .get(verifyToken, validate(getCommentRepliesSchema), commentsController.getCommentReplies);
router.route('/comments/:id')
    .put(verifyToken, uploadCommentImage.single('image'), validate(updateCommentSchema), commentsController.updateComment)
    .delete(verifyToken, validate(commentIdSchema), commentsController.deleteComment);
router.route('/comments/:id/video')
    .put(verifyToken, uploadCommentVideo.single('video'), validate(updateCommentSchema), commentsController.updateComment);
router.route('/comments/:id/like')
    .post(verifyToken, validate(commentIdSchema), commentsController.toggleLikeComment);
router.route('/comments/:id/reply')
    .post(verifyToken, validate(replyToCommentSchema), commentsController.replyToComment);
export default router;