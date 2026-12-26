import { z } from "zod";

const avatarSchema = z.preprocess(
    (value) => {
        if (typeof FileList !== "undefined" && value instanceof FileList) {
            return value.item(0) ?? undefined;
        }

        return value;
    },
    z.file()
        .max(5 * 1024 * 1024, "Profile photo must be 5 MB or smaller")
        .mime(["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"], "Choose a JPG, PNG, GIF, or WEBP photo")
        .optional()
);

export const loginSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Please 8 char at least"),
});

export const forgotPasswordSchema = z.object({
    email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z
    .object({
        newPassword: z.string().min(8, "Please 8 char at least"),
        confirmPassword: z.string().min(8, "Please 8 char at least"),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: "Your passwords are not identical",
        path: ["confirmPassword"],
    });

export const SignUpSchema = z
    .object({
        username: z.string()
            .min(3, "Username must be at least 3 characters")
            .max(30, "Username must be 30 characters or fewer")
            .refine((value) => value.trim().length > 0, "Username cannot be empty"),
        firstName: z.string()
            .max(80, "First name must be 80 characters or fewer")
            .refine((value) => value.trim().length > 0, "First name cannot be empty"),
        secondName: z.string()
            .max(80, "Second name must be 80 characters or fewer")
            .refine((value) => value.trim().length > 0, "Second name cannot be empty"),
        email: z.string().email("Invalid email address"),
        password: z.string().min(8, "Please 8 char at least"),
        confirmPassword: z.string().min(8, "Please 8 char at least"),
        avatar: avatarSchema,
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Your passwords are not identical",
        path: ["confirmPassword"],
    });