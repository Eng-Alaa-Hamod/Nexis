import express from 'express';
import { uploadAvatar, uploadUserCover } from '../middleware/multer.js';
import * as usersController from '../controllers/users.controller.js';
import { verifyToken } from '../middleware/verifyToken.js';
import { validate } from '../middleware/validate.js';
import {
    getUserDataSchema,
    loginSchema,
    registerSchema,
    resendVerificationSchema,
    searchUsersSchema,
    updatePrivacySchema,
    updateUserDataSchema,
    verifyAccountSchema
} from '../schema/users.schema.js';

const router = express.Router();

router.route('/register')
    .post(uploadAvatar.single('avatar'), validate(registerSchema), usersController.register)

router.route('/verify-account')
    .post(validate(verifyAccountSchema), usersController.verifyAccount)

router.route('/resend-verification')
    .post(validate(resendVerificationSchema), usersController.resendVerification)

router.route('/login')
    .post(validate(loginSchema), usersController.login)

router.route('/get-user-data/:id')
    .get(verifyToken, validate(getUserDataSchema), usersController.getUserData)

router.route('/search-users')
    .get(verifyToken, validate(searchUsersSchema), usersController.discoverUsers)

router.route('/update-user-data')
    .patch(verifyToken, uploadAvatar.single('avatar'), validate(updateUserDataSchema), usersController.updatedUserData)

router.route('/update-cover-image')
    .patch(verifyToken, uploadUserCover.single('cover'), usersController.updateUserCover)

router.route('/update-privacy')
    .patch(verifyToken, validate(updatePrivacySchema), usersController.updatePrivacy)

export default router;
