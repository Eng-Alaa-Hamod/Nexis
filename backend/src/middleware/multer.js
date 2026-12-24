import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import { cloudinary } from "../config/cloudinary.config.js";

const uploadTypes = {
    image: {
        formats: ["jpg", "jpeg", "png", "gif", "webp"],
        mimeTypes: ["image/jpeg", "image/jpg", "image/pjpeg", "image/png", "image/gif", "image/webp"],
    },
    video: {
        formats: ["mp4", "mov", "avi", "mkv", "webm"],
        mimeTypes: ["video/mp4", "video/quicktime", "video/x-msvideo", "video/x-matroska", "video/webm"],
    }
};

const createUpload = (folder, type) => {
    const { formats, mimeTypes } = uploadTypes[type];

    const storage = new CloudinaryStorage({
        cloudinary,
        params: {
            folder,
            allowed_formats: formats,
            resource_type: type
        }
    });

    const limits = {
        fileSize: type === "video" ? 50 * 1024 * 1024 : 5 * 1024 * 1024 // 50MB for video, 5MB for image
    };

    return multer({
        storage,
        limits,
        fileFilter(req, file, callback) {
            if (!mimeTypes.includes(file.mimetype)) {
                const error = new Error("Unsupported file type");
                error.statusCode = 400;
                return callback(error);
            }
            callback(null, true);
        }
    });
};

export const uploadAvatar = createUpload("social-media/avatars", "image");
export const uploadUserCover = createUpload("social-media/covers", "image");
export const uploadPostImage = createUpload("social-media/posts/images", "image");
export const uploadPostVideo = createUpload("social-media/posts/videos", "video");
export const uploadStoryImage = createUpload("social-media/stories/images", "image");
export const uploadStoryVideo = createUpload("social-media/stories/videos", "video");
export const uploadCommentImage = createUpload("social-media/comments/images", "image");
export const uploadCommentVideo = createUpload("social-media/comments/videos", "video");
export const uploadChatImage = createUpload("social-media/chat/images", "image");
export const uploadChatVideo = createUpload("social-media/chat/videos", "video");