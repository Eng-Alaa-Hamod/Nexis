import express from 'express';
import * as storiesController from '../controllers/stories.controller.js';
import { verifyToken } from '../middleware/verifyToken.js';
import { uploadStoryImage, uploadStoryVideo } from '../middleware/multer.js';
import { authorizeStory } from '../middleware/authorizeStory.js';
import { validate } from '../middleware/validate.js';
import {
    addStorySchema,
    getStoriesSchema,
    recordStoryViewSchema,
    storyIdSchema,
    storyPaginationSchema,
    updateStorySchema
} from '../schema/stories.schema.js';
const router = express.Router();

router.route('/add-story')
    .post(verifyToken, uploadStoryImage.single('image'), validate(addStorySchema), storiesController.addStory);
router.route('/add-story/video')
    .post(verifyToken, uploadStoryVideo.single('video'), validate(addStorySchema), storiesController.addStory);
router.route('/get-stories')
    .get(verifyToken, validate(getStoriesSchema), storiesController.getStories);
router.route('/get-my-stories')
    .get(verifyToken, storiesController.getMyStories);
router.route('/get-story/:id')
    .get(verifyToken, validate(storyIdSchema), storiesController.getStoryById);
router.route('/get-story/:id/likes')
    .get(verifyToken, validate(storyPaginationSchema), storiesController.getStoryLikes);
router.route('/record-story-view/:id')
    .post(verifyToken, validate(recordStoryViewSchema), storiesController.recordStoryView);
router.route('/get-story/:id/views')
    .get(verifyToken, validate(storyPaginationSchema), storiesController.getStoryViews);
router.route('/update-story/:id')
    .put(verifyToken, authorizeStory, uploadStoryImage.single('image'), validate(updateStorySchema), storiesController.updateStory);
router.route('/update-story/:id/video')
    .put(verifyToken, authorizeStory, uploadStoryVideo.single('video'), validate(updateStorySchema), storiesController.updateStory);
router.route('/delete-story/:id')
    .delete(verifyToken, validate(storyIdSchema), storiesController.deleteStory);
router.route('/toggle-like-story/:id')
    .post(verifyToken, validate(storyIdSchema), storiesController.toggleLikeStory);

export default router;