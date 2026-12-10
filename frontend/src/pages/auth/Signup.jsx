import { useEffect, useState } from 'react'
import { Link, useNavigate } from "react-router-dom";
import { Camera } from 'lucide-react'
import AuthLayout from '../../components/layout/AuthLayout.jsx'
import { Button } from '../../components/ui/button.tsx'
import { Input } from '../../components/ui/input.tsx'
import { Label } from '../../components/ui/label.tsx'
import Spinner from '../../components/spinner/spinner.jsx'
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { SignUpSchema } from "../../schema/user.schema.jsx";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import InlineAlert from "../../components/ui/inline-alert.jsx";
import { clearUserError, register as registerUser } from "../../store/user/userSlice.jsx";

const Signup = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [submitError, setSubmitError] = useState("");
  const { isLoading, error } = useSelector((state) => state.user);
  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(SignUpSchema),
    mode: "onChange",
    defaultValues: {
      firstName: "",
      secondName: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      avatar: undefined,
    },
  });

  useEffect(() => {
    if (!avatarPreview) return
    return () => URL.revokeObjectURL(avatarPreview)
  }, [avatarPreview])

  useEffect(() => {
    dispatch(clearUserError());
  }, [dispatch]);

  const submit = (data) => {
    if (isLoading) return
    setSubmitError("");
    dispatch(registerUser({ ...data, avatar: avatarFile ?? undefined }))
      .unwrap()
      .then(() => {
        toast.success("Account created. Please verify your email.");
        navigate("/verify-account", { replace: true, state: { email: data.email } });
      })
      .catch((submitError) => {
        setSubmitError(
          submitError ? submitError : submitError?.message || "Registration failed"
        );
      });
  };

  return (
    <AuthLayout>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-semibold text-slate-900">Create your account</h2>
        <p className="mt-2 text-sm text-slate-700">Join Nexis and start connecting.</p>
      </div>
      <form
        className="space-y-4"
        aria-busy={isLoading}
        onSubmit={handleSubmit(submit)}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="signupFirstName" className="text-slate-800">First name</Label>
            <Input
              {...register("firstName")}
              id="signupFirstName"
              type="text"
              autoComplete="given-name"
              placeholder="First name"
              className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
              aria-invalid={Boolean(errors.firstName)}
            />
            {errors.firstName && <p className="text-sm text-red-600">{errors.firstName.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="signupSecondName" className="text-slate-800">Second name</Label>
            <Input
              {...register("secondName")}
              id="signupSecondName"
              type="text"
              autoComplete="family-name"
              placeholder="Second name"
              className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
              aria-invalid={Boolean(errors.secondName)}
            />
            {errors.secondName && <p className="text-sm text-red-600">{errors.secondName.message}</p>}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="signupUsername" className="text-slate-800">Username</Label>
          <Input
            {...register("username")}
            id="signupUsername"
            type="text"
            autoComplete="username"
            placeholder="Choose a username"
            className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
            aria-invalid={Boolean(errors.username)}
          />
          {errors.username && <p className="text-sm text-red-600">{errors.username.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="signupEmail" className="text-slate-800">Email</Label>
          <Input
            {...register("email")}
            id="signupEmail"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="signupPassword" className="text-slate-800">Password</Label>
          <Input
            {...register("password")}
            id="signupPassword"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
            minLength={8}
            aria-invalid={Boolean(errors.password)}
          />
          {errors.password && <p className="text-sm text-red-600">{errors.password.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="signupConfirmPassword" className="text-slate-800">Confirm password</Label>
          <Input
            {...register("confirmPassword")}
            id="signupConfirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
            minLength={8}
            aria-invalid={Boolean(errors.confirmPassword)}
          />
          {errors.confirmPassword && <p className="text-sm text-red-600">{errors.confirmPassword.message}</p>}
        </div>

        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-indigo-300/70 bg-white/40 p-4 sm:flex-row">
          <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100">
            {avatarPreview ? (
              <img
                src={avatarPreview}
                alt="Profile photo preview"
                className="size-full object-cover"
              />
            ) : (
              <Camera className="size-6 text-indigo-600" aria-hidden="true" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">

            <div>
              <Label htmlFor="signupAvatar" className="text-slate-800">
                Profile photo <span className="font-normal text-slate-500">(optional)</span>
              </Label>
              <p className="mt-1 text-xs text-slate-600">
                JPG, PNG, GIF, or WEBP · up to 5 MB
              </p>
            </div>

            <Input
              {...register("avatar")}
              id="signupAvatar"
              type="file"
              accept=".jpg,.jpeg,.png,.gif,.webp"
              onChange={(event) => {
                const file = event.target.files?.[0]
                setAvatarFile(file ?? null)
                setValue("avatar", file, { shouldValidate: true, shouldDirty: true });
                setAvatarPreview(file ? URL.createObjectURL(file) : null)
              }}
              className="sr-only"
              aria-invalid={Boolean(errors.avatar)}
            />
            <div className="group flex items-center gap-3">
              <label
                htmlFor="signupAvatar"
                className="inline-flex cursor-pointer items-center rounded-lg border border-slate-300 bg-white/70 px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-white group-focus-within:ring-2 group-focus-within:ring-indigo-500 group-focus-within:ring-offset-2"
              >
                Choose photo
              </label>

              <span aria-live="polite" className="text-xs text-slate-600">
                {avatarPreview ? 'Photo selected' : 'No photo selected'}
              </span>

            </div>
            {errors.avatar && <p className="text-sm text-red-600">{errors.avatar.message}</p>}

          </div>

        </div>

        {(submitError || error) && (
          <InlineAlert message={submitError || error} />
        )}

        <Button
          type="submit"
          disabled={isLoading}
          className="h-11 w-full rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-950/20 transition hover:bg-indigo-700"
        >
          {isLoading ? (
            <span className="inline-flex items-center gap-2">
              <Spinner className="size-4" />
              Creating account...
            </span>
          ) : "Create account"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-700">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-indigo-700 hover:text-violet-700">
          Log in
        </Link>
      </p>

    </AuthLayout>
  )
}

export default Signup
