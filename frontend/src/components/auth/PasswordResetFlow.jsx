import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { toast } from "react-toastify";
import InlineAlert from "../ui/inline-alert.jsx";
import { Button } from "../ui/button.tsx";
import { Input } from "../ui/input.tsx";
import { Label } from "../ui/label.tsx";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../ui/input-otp.tsx";
import Spinner from "../spinner/spinner.jsx";
import {
    forgotPasswordSchema,
    resetPasswordSchema,
} from "../../schema/user.schema.jsx";
import {
    clearUserError,
    forgotPassword,
    resetPassword,
    verifyResetOtp,
} from "../../store/user/userSlice.jsx";

const PasswordResetFlow = ({ initialEmail = "", onSuccess, onCancel }) => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { isLoading, error } = useSelector((state) => state.user);
    const [step, setStep] = useState("email");
    const [email, setEmail] = useState(initialEmail);
    const [code, setCode] = useState("");
    const [resetToken, setResetToken] = useState("");
    const [cooldown, setCooldown] = useState(0);
    const [submitError, setSubmitError] = useState("");
    const {
        register: registerEmail,
        handleSubmit: handleEmailSubmit,
        reset: resetEmailForm,
        setValue: setEmailValue,
        formState: { errors: emailErrors },
    } = useForm({
        resolver: zodResolver(forgotPasswordSchema),
        mode: "onChange",
        defaultValues: { email: initialEmail },
    });
    const {
        register: registerPassword,
        handleSubmit: handlePasswordSubmit,
        reset: resetPasswordForm,
        formState: { errors: passwordErrors },
    } = useForm({
        resolver: zodResolver(resetPasswordSchema),
        mode: "onChange",
        defaultValues: { newPassword: "", confirmPassword: "" },
    });

    useEffect(() => {
        dispatch(clearUserError());
    }, [dispatch]);

    useEffect(() => {
        if (initialEmail) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setEmail(initialEmail);
            setEmailValue("email", initialEmail);
        }
    }, [initialEmail, setEmailValue]);

    useEffect(() => {
        if (cooldown <= 0) return undefined;
        const timer = setTimeout(
            () => setCooldown((seconds) => seconds - 1),
            1000,
        );
        return () => clearTimeout(timer);
    }, [cooldown]);

    const resetFlow = () => {
        setStep("email");
        setEmail(initialEmail);
        setCode("");
        setResetToken("");
        setCooldown(0);
        setSubmitError("");
        resetEmailForm({ email: initialEmail });
        resetPasswordForm({ newPassword: "", confirmPassword: "" });
        dispatch(clearUserError());
    };

    const submitEmail = async (data) => {
        if (isLoading) return;
        const trimmedEmail = data.email.trim();
        setSubmitError("");
        dispatch(clearUserError());

        const result = await dispatch(forgotPassword(trimmedEmail));
        if (forgotPassword.fulfilled.match(result)) {
            localStorage.setItem("nexis:lastEmail", trimmedEmail);
            setEmail(trimmedEmail);
            setCode("");
            setResetToken("");
            setStep("otp");
            setCooldown(60);
            toast.success(
                result.payload ||
                    "If an account exists for this email, a reset code has been sent.",
            );
        }
    };

    const handleResend = async () => {
        if (isLoading || !email || cooldown > 0) return;
        setSubmitError("");
        dispatch(clearUserError());

        const result = await dispatch(forgotPassword(email));
        if (forgotPassword.fulfilled.match(result)) {
            setCode("");
            setCooldown(60);
            toast.success(result.payload || "A new reset code was sent.");
        }
    };

    const handleVerifyOtp = async (event) => {
        event.preventDefault();
        if (isLoading || !email || code.length !== 6) return;
        setSubmitError("");
        dispatch(clearUserError());

        const result = await dispatch(verifyResetOtp({ email, otp: code }));
        if (verifyResetOtp.fulfilled.match(result)) {
            setResetToken(result.payload);
            setCode("");
            setStep("password");
        }
    };

    const submitPassword = async (data) => {
        if (isLoading || !resetToken) return;
        setSubmitError("");
        dispatch(clearUserError());

        const result = await dispatch(
            resetPassword({ resetToken, newPassword: data.newPassword }),
        );
        if (resetPassword.fulfilled.match(result)) {
            toast.success(result.payload || "Password reset successfully.");
            if (onSuccess) {
                resetFlow();
                onSuccess();
            } else {
                navigate("/login", { replace: true });
            }
        }
    };

    const handleChangeEmail = () => {
        setSubmitError("");
        dispatch(clearUserError());
        setCode("");
        setResetToken("");
        setStep("email");
        resetEmailForm({ email });
    };

    const handleCancel = () => {
        resetFlow();
        if (onCancel) onCancel();
    };

    const alertMessage = submitError || error;

    return (
        <>
            <div className="mb-6 text-center">
                {step === "email" && (
                    <>
                        <h2 className="text-2xl font-semibold text-slate-900">
                            Reset your password
                        </h2>
                        <p className="mt-2 text-sm text-slate-700">
                            Enter your email and we&apos;ll send you a 6-digit
                            reset code.
                        </p>
                    </>
                )}
                {step === "otp" && (
                    <>
                        <h2 className="text-2xl font-semibold text-slate-900">
                            Check your email
                        </h2>
                        <p className="mt-2 text-sm text-slate-700">
                            Enter the 6-digit code sent to {email}.
                        </p>
                    </>
                )}
                {step === "password" && (
                    <>
                        <h2 className="text-2xl font-semibold text-slate-900">
                            Set a new password
                        </h2>
                        <p className="mt-2 text-sm text-slate-700">
                            Choose a new password for your account.
                        </p>
                    </>
                )}
            </div>

            {step === "email" && (
                <form
                    className="space-y-5"
                    aria-busy={isLoading}
                    onSubmit={handleEmailSubmit(submitEmail)}
                >
                    <div className="space-y-2">
                        <Label htmlFor="resetEmail" className="text-slate-800">
                            Email
                        </Label>
                        <Input
                            {...registerEmail("email")}
                            id="resetEmail"
                            type="email"
                            autoComplete="email"
                            placeholder="you@example.com"
                            className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
                            aria-invalid={Boolean(emailErrors.email)}
                        />
                        {emailErrors.email && (
                            <p className="text-sm text-red-600">
                                {emailErrors.email.message}
                            </p>
                        )}
                    </div>

                    {alertMessage && <InlineAlert message={alertMessage} />}

                    <Button
                        type="submit"
                        disabled={isLoading}
                        className="h-11 w-full rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-950/20 transition hover:bg-indigo-700"
                    >
                        {isLoading ? (
                            <span className="inline-flex items-center gap-2">
                                <Spinner className="size-4" />
                                Sending...
                            </span>
                        ) : (
                            "Send reset code"
                        )}
                    </Button>

                    {onCancel && (
                        <Button
                            type="button"
                            onClick={handleCancel}
                            disabled={isLoading}
                            variant="outline"
                            className="h-11 w-full rounded-xl border-white/60 bg-white/40 text-slate-800 hover:bg-white/60"
                        >
                            Back to login
                        </Button>
                    )}
                </form>
            )}

            {step === "otp" && (
                <form
                    className="space-y-5"
                    aria-busy={isLoading}
                    onSubmit={handleVerifyOtp}
                >
                    <div className="space-y-2">
                        <Label htmlFor="reset-code" className="text-slate-800">
                            Reset code
                        </Label>
                        <InputOTP
                            id="reset-code"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            pattern={REGEXP_ONLY_DIGITS}
                            containerClassName="w-full justify-center"
                            aria-label="Reset code"
                            value={code}
                            onChange={setCode}
                        >
                            <InputOTPGroup>
                                {Array.from({ length: 6 }, (_, index) => (
                                    <InputOTPSlot
                                        key={index}
                                        index={index}
                                        className="size-12 border-white/60 bg-white/70 text-lg font-semibold text-slate-900 first:rounded-l-xl last:rounded-r-xl"
                                    />
                                ))}
                            </InputOTPGroup>
                        </InputOTP>
                    </div>

                    {alertMessage && <InlineAlert message={alertMessage} />}

                    <Button
                        type="submit"
                        disabled={isLoading || code.length !== 6}
                        className="h-11 w-full rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-950/20 transition hover:bg-indigo-700"
                    >
                        {isLoading ? (
                            <span className="inline-flex items-center gap-2">
                                <Spinner className="size-4" />
                                Verifying...
                            </span>
                        ) : (
                            "Verify code"
                        )}
                    </Button>

                    <Button
                        type="button"
                        onClick={handleResend}
                        disabled={isLoading || cooldown > 0}
                        variant="outline"
                        className="h-11 w-full rounded-xl border-white/60 bg-white/40 text-slate-800 hover:bg-white/60"
                    >
                        {cooldown > 0
                            ? `Resend code (${cooldown}s)`
                            : "Resend code"}
                    </Button>

                    <button
                        type="button"
                        onClick={handleChangeEmail}
                        disabled={isLoading}
                        className="w-full text-center text-sm font-semibold text-indigo-700 hover:text-violet-700 disabled:opacity-60"
                    >
                        Use a different email
                    </button>
                </form>
            )}

            {step === "password" && (
                <form
                    className="space-y-5"
                    aria-busy={isLoading}
                    onSubmit={handlePasswordSubmit(submitPassword)}
                >
                    <div className="space-y-2">
                        <Label
                            htmlFor="resetNewPassword"
                            className="text-slate-800"
                        >
                            New password
                        </Label>
                        <Input
                            {...registerPassword("newPassword")}
                            id="resetNewPassword"
                            type="password"
                            autoComplete="new-password"
                            placeholder="Enter a new password"
                            className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
                            aria-invalid={Boolean(passwordErrors.newPassword)}
                        />
                        {passwordErrors.newPassword && (
                            <p className="text-sm text-red-600">
                                {passwordErrors.newPassword.message}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label
                            htmlFor="resetConfirmPassword"
                            className="text-slate-800"
                        >
                            Confirm password
                        </Label>
                        <Input
                            {...registerPassword("confirmPassword")}
                            id="resetConfirmPassword"
                            type="password"
                            autoComplete="new-password"
                            placeholder="Confirm your new password"
                            className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
                            aria-invalid={Boolean(
                                passwordErrors.confirmPassword,
                            )}
                        />
                        {passwordErrors.confirmPassword && (
                            <p className="text-sm text-red-600">
                                {passwordErrors.confirmPassword.message}
                            </p>
                        )}
                    </div>

                    {alertMessage && <InlineAlert message={alertMessage} />}

                    <Button
                        type="submit"
                        disabled={isLoading}
                        className="h-11 w-full rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-950/20 transition hover:bg-indigo-700"
                    >
                        {isLoading ? (
                            <span className="inline-flex items-center gap-2">
                                <Spinner className="size-4" />
                                Resetting...
                            </span>
                        ) : (
                            "Reset password"
                        )}
                    </Button>
                </form>
            )}
        </>
    );
};

export default PasswordResetFlow;
