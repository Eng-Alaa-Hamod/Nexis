import express from 'express';
import * as postsController from '../controllers/posts.controller.js';
import { verifyToken } from '../middleware/verifyToken.js';
import { uploadPostImage, uploadPostVideo } from '../middleware/multer.js';
import { authorizePost } from "../middleware/authorizePost.js"
import { validate } from '../middleware/validate.js';
import { addPostSchema, getUserPostsSchema, postIdSchema, postLikesSchema, postTitleSchema, updatePostSchema } from '../schema/posts.schema.js';
const router = express.Router();

router.route('/add-post')
    .post(verifyToken, uploadPostImage.array('image', 10), validate(addPostSchema), postsController.addPost);
router.route('/add-post/video')
    .post(verifyToken, uploadPostVideo.array('video', 10), validate(addPostSchema), postsController.addPost);
router.route('/feed')
    .get(verifyToken, postsController.feed);
router.route('/get-user-posts/:userId')
    .get(verifyToken, validate(getUserPostsSchema), postsController.getUserPosts);
router.route('/get-post/:id')
    .get(verifyToken, validate(postIdSchema), postsController.getPostById);
router.route('/get-post-by-title/:title')
    .get(verifyToken, validate(postTitleSchema), postsController.getPostByTitle);
router.route('/update-post/:id')
    .put(verifyToken, authorizePost, uploadPostImage.array('image', 10), validate(updatePostSchema), postsController.updatePost);
router.route('/update-post/:id/video')
    .put(verifyToken, authorizePost, uploadPostVideo.array('video', 10), validate(updatePostSchema), postsController.updatePost);
router.route('/delete-post/:id')
    .delete(verifyToken, validate(postIdSchema), postsController.deletePost);
router.route('/toggle-like-post/:id')
    .post(verifyToken, validate(postIdSchema), postsController.toggleLikePost);
router.route('/get-post/:id/likes')
    .get(verifyToken, validate(postLikesSchema), postsController.getPostLikes);

export default router;