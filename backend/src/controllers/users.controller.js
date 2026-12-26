import bcrypt from "bcrypt";
import { randomInt } from "node:crypto";
import prisma from "../utils/prisma.js";
import { asyncWrapper } from "../middleware/asyncWrapper.js";
import { AppError } from "../utils/AppError.js";
import { ERROR, FAIL, SUCCESS } from "../utils/HttpStatusText.js";
import { generateJWT } from "../utils/generateJWT.js";
import { ACCEPTED } from "../utils/followStatus.js";
import { isBlocked } from "../utils/isBlocked.js";
import { sendVerificationEmail } from "../utils/sendMail.js";
import { deleteCloudinaryMedia } from "../utils/deleteMedia.js";

const resendVerificationCooldowns = new Map();
const RESEND_COOLDOWN_MS = 60 * 1000;

const userSelect = {
    id: true,
    username: true,
    firstName: true,
    secondName: true,
    bio: true,
    isPrivate: true,
    avatarUrl: true,
    coverUrl: true,
    createdAt: true,
    updatedAt: true
};

const register = asyncWrapper(async (req, res, next) => {
    const { username, firstName, secondName, email, password } = req.body;

    if (!firstName || !secondName || !email || !password || !username) {
        return next(AppError("username, first name, second name, email and password are required", 400, FAIL));
    }


    const oldUser = await prisma.user.findUnique({ where: { email } });

    if (oldUser) {
        return next(AppError("email is already in use", 409, FAIL));
    }

    const oldUsername = await prisma.user.findUnique({
        where: { username },
        select: { id: true }
    });

    if (oldUsername) {
        return next(AppError("username is already in use", 409, FAIL));
    }

    const passwordHash = await bcrypt.hash(password, 10);



    const user = await prisma.user.create({
        data: {
            username,
            firstName,
            secondName,
            email,
            passwordHash,
            avatarUrl: req.file?.path
        },
        select: { ...userSelect, email: true }
    });

    const OTP = randomInt(100000, 1000000).toString();
    const verificationCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const emailResult = await sendVerificationEmail(email, OTP);

    if (!emailResult.success) {
        await prisma.user.delete({ where: { id: user.id } });
        return next(AppError("Failed to send verification email", 500, ERROR));
    }

    const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: { verificationCode: OTP, verificationCodeExpiresAt },
        select: { ...userSelect, email: true }
    });

    res.status(201).json({ status: SUCCESS, data: { user: updatedUser } });
});

const verifyAccount = asyncWrapper(async (req, res, next) => {
    const { email, code } = req.body;

    if (!email || !code) {
        return next(AppError("email and verification code are required", 400, FAIL));
    }

    const user = await prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            isVerified: true,
            verificationCode: true,
            verificationCodeExpiresAt: true,
            attemptsToVerify: true,
            attemptsToVerifyExpiresAt: true
        }
    });

    if (!user) {
        return next(AppError("User not found", 404, FAIL));
    }

    if (user.isVerified) {
        return next(AppError("Account is already verified", 400, FAIL));
    }

    const now = new Date();

    if (user.attemptsToVerifyExpiresAt && user.attemptsToVerifyExpiresAt > now) {
        return next(AppError("Too many failed attempts. Please try again later.", 429, FAIL));
    }

    if (user.attemptsToVerifyExpiresAt && user.attemptsToVerifyExpiresAt <= now) {
        await prisma.user.update({
            where: { id: user.id },
            data: { attemptsToVerify: 0, attemptsToVerifyExpiresAt: null }
        });
    }

    if (!user.verificationCodeExpiresAt || user.verificationCodeExpiresAt <= now) {
        return next(AppError("Verification code has expired", 400, FAIL));
    }

    if (user.verificationCode !== String(code)) {
        const updatedUser = await prisma.user.update({
            where: { id: user.id },
            data: {
                attemptsToVerify: { increment: 1 }
            },
            select: { attemptsToVerify: true }
        });

        if (updatedUser.attemptsToVerify >= 5) {
            await prisma.user.update({
                where: { id: user.id },
                data: { attemptsToVerifyExpiresAt: new Date(Date.now() + 60 * 60 * 1000) }
            });
            return next(AppError("Too many failed attempts. Please try again in one hour.", 429, FAIL));
        }

        return next(AppError("Invalid verification code", 400, FAIL));
    }

    const verifiedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
            isVerified: true,
            verificationCode: null,
            verificationCodeExpiresAt: null,
            attemptsToVerify: 0,
            attemptsToVerifyExpiresAt: null
        },
        select: { ...userSelect, email: true, isVerified: true }
    });

    const token = await generateJWT({ email: verifiedUser.email, id: verifiedUser.id });


    res.status(200).json({ status: SUCCESS, data: { user: verifiedUser, token } });
});

const resendVerification = asyncWrapper(async (req, res, next) => {
    const { email } = req.body;
    const cooldownUntil = resendVerificationCooldowns.get(email);

    if (cooldownUntil && cooldownUntil > Date.now()) {
        return next(AppError("Please wait 60 seconds before requesting a new verification code", 429, FAIL));
    }

    const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, isVerified: true }
    });

    if (!user) {
        return next(AppError("User not found", 404, FAIL));
    }

    if (user.isVerified) {
        return next(AppError("Account is already verified", 400, FAIL));
    }

    const OTP = randomInt(100000, 1000000).toString();
    const verificationCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const emailResult = await sendVerificationEmail(email, OTP);

    if (!emailResult.success) {
        return next(AppError("Failed to send verification email", 500, ERROR));
    }

    await prisma.user.update({
        where: { id: user.id },
        data: { verificationCode: OTP, verificationCodeExpiresAt }
    });

    const expiresAt = Date.now() + RESEND_COOLDOWN_MS;
    resendVerificationCooldowns.set(email, expiresAt);
    const cleanup = setTimeout(() => {
        if (resendVerificationCooldowns.get(email) === expiresAt) {
            resendVerificationCooldowns.delete(email);
        }
    }, RESEND_COOLDOWN_MS);
    cleanup.unref();

    res.status(200).json({
        status: SUCCESS,
        message: "Verification code sent successfully"
    });
});

const login = asyncWrapper(async (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return next(AppError("email and password are required", 400, FAIL));
    }

    const user = await prisma.user.findUnique({
        where: {
            email
        },
        select: {
            ...userSelect,
            email: true,
            passwordHash: true,
            isVerified: true
        }
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return next(AppError("invalid email or password", 401, FAIL));
    }

    if (!user.isVerified) {
        const OTP = randomInt(100000, 1000000).toString();
        const verificationCodeExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

        const emailResult = await sendVerificationEmail(email, OTP);
        if (!emailResult.success) {
            return next(AppError("Failed to send verification email", 500, ERROR));
        }

        await prisma.user.update({
            where: { id: user.id },
            data: { verificationCode: OTP, verificationCodeExpiresAt }
        });

        return next(AppError("Account is not verified. We have sent a verification code to your email.", 403, FAIL));
    }

    const token = await generateJWT({ email: user.email, id: user.id });
    const userData = { ...user };
    delete userData.passwordHash;
    delete userData.isVerified;

    res.json({ status: SUCCESS, data: { user: userData, token } });
});

const getUserData = asyncWrapper(async (req, res, next) => {
    const id = req.params.id;
    const sercherId = req.user.id;

    const user = await prisma.user.findUnique({
        where: { id },
        select: userSelect
    });

    if (!user) {
        return next(AppError("User not found", 404, FAIL));
    }

    if (sercherId !== id) {
        if (await isBlocked(prisma, sercherId, id)) {
            return next(AppError("You cannot view this profile", 403, FAIL));
        }

        if (user.isPrivate) {
            const follow = await prisma.follow.findUnique({
                where: {
                    followerId_followingId: {
                        followerId: sercherId,
                        followingId: id
                    }
                },
                select: { status: true }
            });

            if (follow?.status !== ACCEPTED) {
                return next(AppError("You must be an accepted follower to view this profile", 403, FAIL));
            }
        }
    }
    const [postsCount, followersCount, followingCount] = await Promise.all([
        prisma.post.count({ where: { authorId: id } }),
        prisma.follow.count({
            where: { followingId: id, status: ACCEPTED }
        }),
        prisma.follow.count({
            where: { followerId: id, status: ACCEPTED }
        })
    ]);

    res.status(200).json({
        status: SUCCESS,
        data: {
            user: {
                ...user,
                stats: {
                    posts: postsCount,
                    followers: followersCount,
                    following: followingCount
                }
            }
        }
    });
});

const updatedUserData = asyncWrapper(async (req, res, next) => {
    const id = req.user.id;
    const { firstName, secondName, avatarUrl, bio } = req.body;

    const user = await prisma.user.findUnique({
        where: { id },
        select: { id: true, avatarUrl: true }
    });

    if (!user) {
        return next(AppError("User not found", 404, FAIL));
    }

    const data = {};
    if (firstName !== undefined) data.firstName = firstName;
    if (secondName !== undefined) data.secondName = secondName;
    if (bio !== undefined) data.bio = bio;

    const updatedAvatarUrl = req.file?.path ?? avatarUrl;

    if (updatedAvatarUrl !== undefined) {
        data.avatarUrl = updatedAvatarUrl;
    }

    if (Object.keys(data).length === 0) {
        return next(AppError("At least one profile field is required", 400, FAIL));
    }

    const updatedUser = await prisma.user.update({
        where: { id },
        data,
        select: userSelect
    });

    if (updatedAvatarUrl !== undefined && user.avatarUrl && user.avatarUrl !== updatedUser.avatarUrl) {
        await deleteCloudinaryMedia(user.avatarUrl);
    }

    res.status(200).json({ status: SUCCESS, data: { user: updatedUser } });
});

const updateUserCover = asyncWrapper(async (req, res, next) => {
    if (!req.file?.path) {
        return next(AppError("Cover image is required", 400, FAIL));
    }

    const id = req.user.id;
    const user = await prisma.user.findUnique({
        where: { id },
        select: { id: true, coverUrl: true }
    });

    if (!user) {
        return next(AppError("User not found", 404, FAIL));
    }

    const updatedUser = await prisma.user.update({
        where: { id },
        data: { coverUrl: req.file.path },
        select: userSelect
    });

    if (user.coverUrl && user.coverUrl !== updatedUser.coverUrl) {
        await deleteCloudinaryMedia(user.coverUrl);
    }

    res.status(200).json({ status: SUCCESS, data: { user: updatedUser } });
});

const discoverUsers = asyncWrapper(async (req, res, next) => {
    const username = req.query.username;
    const page = parseInt(req.query.page) || 1;
    const limit = 5;

    if (!username) {
        return next(AppError("username search is required", 400, FAIL));
    }

    const users = await prisma.user.findMany({
        where: {
            username: {
                contains: username
            },
            id: { not: req.user.id }
        },
        select: {
            id: true,
            username: true,
            firstName: true,
            secondName: true,
            avatarUrl: true
        },
        orderBy: { username: "asc" },
        take: limit,
        skip: (page - 1) * limit
    });

    res.status(200).json({ status: SUCCESS, data: { users } });
});

const updatePrivacy = asyncWrapper(async (req, res, next) => {
    const id = req.user.id;
    const { isPrivate } = req.body;

    if (isPrivate === undefined || typeof isPrivate !== 'boolean') {
        return next(AppError("isPrivate boolean value is required", 400, FAIL));
    }

    const updatedUser = await prisma.user.update({
        where: { id },
        data: { isPrivate },
        select: userSelect
    });

    res.status(200).json({ status: SUCCESS, data: { user: updatedUser } });
});

export {
    updatePrivacy,
    register,
    verifyAccount,
    resendVerification,
    login,
    getUserData,
    updatedUserData,
    updateUserCover,
    discoverUsers
};
