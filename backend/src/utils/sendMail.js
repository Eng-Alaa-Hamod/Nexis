import nodemailer from 'nodemailer';
import "dotenv/config"

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: Number(process.env.EMAIL_PORT) === 465,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});


const sendVerificationEmail = async (to, code) => {
    try {
        const mailOptions = {
            from: {
                name: "Nexis",
                address: process.env.EMAIL_USER,
            },
            to,
            subject: 'Account Verification Code',
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2>Welcome!</h2>
                    <p>Your account verification code is:</p>
                    <h1 style="color: #4F46E5; letter-spacing: 3px; background: #F3F4F6; padding: 10px; display: inline-block; border-radius: 5px;">${code}</h1>
                    <p>This code is valid for a limited time. Please do not share it with anyone.</p>
                </div>
            `,
        };

        await transporter.sendMail(mailOptions);
        return { success: true };
    } catch (error) {
        console.error('Verification email sending failed:', error);
        return { success: false, error };
    }
};

const sendPasswordResetEmail = async (to, code) => {
    try {
        const mailOptions = {
            from: {
                name: "Nexis",
                address: process.env.EMAIL_USER,
            },
            to,
            subject: 'Password Reset Code',
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2>Reset your password</h2>
                    <p>Your password reset code is:</p>
                    <h1 style="color: #4F46E5; letter-spacing: 3px; background: #F3F4F6; padding: 10px; display: inline-block; border-radius: 5px;">${code}</h1>
                    <p>This code is valid for 10 minutes. If you did not request a password reset, you can ignore this email.</p>
                </div>
            `,
        };

        await transporter.sendMail(mailOptions);
        return { success: true };
    } catch (error) {
        console.error('Password reset email sending failed:', error);
        return { success: false, error };
    }
};

export {
    sendVerificationEmail,
    sendPasswordResetEmail
};
