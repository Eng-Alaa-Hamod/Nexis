import { z } from "zod";

const nonEmptyText = (field, max) => z.string({ error: `${field} is required` })
    .max(max, { error: `${field} must be ${max} characters or fewer` })
    .refine((value) => value.trim().length > 0, { error: `${field} cannot be empty` });

const email = z.string({ error: "Email is required" })
    .email({ error: "Enter a valid email address" });

const userId = z.string({ error: "User ID is required" })

const page = z.string()
    .regex(/^[1-9]\d{0,3}$/, { error: "Page must be a positive integer no greater than 9999" })
    .optional();

export const registerSchema = z.object({
    body: z.object({
        username: z.string({ error: "Username is required" })
            .min(3, { error: "Username must be at least 3 characters" })
            .max(30, { error: "Username must be 30 characters or fewer" })
            .refine((value) => value.trim().length > 0, { error: "Username cannot be empty" }),
        firstName: nonEmptyText("First name", 80),
        secondName: nonEmptyText("Second name", 80),
        email,
        password: z.string({ error: "Password is required" })
            .min(8, { error: "Password must be at least 8 characters" })
    })
});

export const verifyAccountSchema = z.object({
    body: z.object({
        email,
        code: z.string({ error: "Verification code is required" })
            .regex(/^\d{6}$/, { error: "Verification code must contain exactly 6 digits" })
    })
});

export const resendVerificationSchema = z.object({
    body: z.object({ email })
});

export const forgotPasswordSchema = z.object({
    body: z.object({ email })
});

export const verifyResetOtpSchema = z.object({
    body: z.object({
        email,
        otp: z.string({ error: "Reset code is required" })
            .regex(/^\d{6}$/, { error: "Reset code must contain exactly 6 digits" })
    })
});

export const resetPasswordSchema = z.object({
    body: z.object({
        resetToken: z.string({ error: "Reset token is required" })
            .min(1, { error: "Reset token is required" }),
        newPassword: z.string({ error: "Password is required" })
            .min(8, { error: "Password must be at least 8 characters" })
    })
});

export const loginSchema = z.object({
    body: z.object({
        email,
        password: z.string({ error: "Password is required" }).min(8, { error: "Password is required" })
    })
});

export const getUserDataSchema = z.object({
    params: z.object({ id: userId })
});

export const searchUsersSchema = z.object({
    query: z.object({
        username: nonEmptyText("Username", 30),
        page
    })
});

export const updateUserDataSchema = z.object({
    body: z.object({
        firstName: nonEmptyText("First name", 80).optional(),
        secondName: nonEmptyText("Second name", 80).optional(),
        avatarUrl: z.union([
            z.string().url({ error: "Avatar URL must be a valid URL" }),
            z.null()
        ], { error: "Avatar URL must be a valid URL or null" }).optional(),
        bio: z.union([
            z.string().max(500, { error: "Bio must be 500 characters or fewer" }),
            z.null()
        ], { error: "Bio must be text or null" }).optional()
    })
});

export const updatePrivacySchema = z.object({
    body: z.object({
        isPrivate: z.boolean({ error: "isPrivate must be a boolean" })
    })
});
