
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import AuthLayout from '../../components/layout/AuthLayout.jsx'
import { Button } from '../../components/ui/button.tsx'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '../../components/ui/input-otp.tsx'
import { Input } from '../../components/ui/input.tsx'
import { Label } from '../../components/ui/label.tsx'
import Spinner from '../../components/spinner/spinner.jsx'
import { REGEXP_ONLY_DIGITS } from 'input-otp'
import { toast } from 'react-toastify'
import InlineAlert from '../../components/ui/inline-alert.jsx'
import {
  clearUserError,
  resendVerification,
  verifyAccount,
} from '../../store/user/userSlice.jsx'

const VerifyAccount = () => {
  const dispatch = useDispatch()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState(
    location.state?.email || localStorage.getItem('pendingVerifyEmail') || ''
  )
  const { isLoading, error } = useSelector((state) => state.user)
  const [code, setCode] = useState('')

  useEffect(() => {
    dispatch(clearUserError())
  }, [dispatch])

  useEffect(() => {
    const trimmed = email.trim()
    if (trimmed) localStorage.setItem('pendingVerifyEmail', trimmed)
  }, [email])

  const handleVerify = async (event) => {
    event.preventDefault()
    const trimmedEmail = email.trim()
    if (isLoading || !trimmedEmail || code.length !== 6) return

    const result = await dispatch(verifyAccount({ email: trimmedEmail, code }))
    if (verifyAccount.fulfilled.match(result)) {
      localStorage.removeItem('pendingVerifyEmail')
      toast.success('Account verified successfully.')
      navigate('/feed', { replace: true })
    }
  }

  const handleResend = async () => {
    const trimmedEmail = email.trim()
    if (isLoading || !trimmedEmail) return

    const result = await dispatch(resendVerification(trimmedEmail))
    if (resendVerification.fulfilled.match(result)) {
      toast.success(result.payload || 'A new verification code was sent.')
    }
  }

  return (
    <AuthLayout>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-semibold text-slate-900">Verify your account</h2>
        <p className="mt-2 text-sm text-slate-700">
          {email ? `Enter the 6-digit code sent to ${email}.` : 'Enter the 6-digit code sent to your email.'}
        </p>
      </div>
      <form
        className="space-y-5"
        aria-busy={isLoading}
        onSubmit={handleVerify}
      >
        <div className="space-y-2">
          <Label htmlFor="verification-code" className="text-slate-800">Verification code</Label>
          <InputOTP
            id="verification-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern={REGEXP_ONLY_DIGITS}
            containerClassName="w-full justify-center"
            aria-label="Verification code"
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
        {!email && (
          <div className="space-y-2">
            <Label htmlFor="verifyEmail" className="text-slate-800">Email</Label>
            <Input
              id="verifyEmail"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
        )}
        {error && <InlineAlert message={error} />}
        <Button
          type="submit"
          disabled={isLoading || !email || code.length !== 6}
          className="h-11 w-full rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-950/20 transition hover:bg-indigo-700"
        >
          {isLoading ? (
            <span className="inline-flex items-center gap-2">
              <Spinner className="size-4" />
              Verifying...
            </span>
          ) : 'Verify account'}
        </Button>
        <Button
          type="button"
          onClick={handleResend}
          disabled={isLoading || !email}
          variant="outline"
          className="h-11 w-full rounded-xl border-white/60 bg-white/40 text-slate-800 hover:bg-white/60"
        >
          {isLoading ? (
            <span className="inline-flex items-center gap-2">
              <Spinner className="size-4" />
              Please wait...
            </span>
          ) : 'Resend code'}
        </Button>
      </form>
    </AuthLayout>
  )
}

export default VerifyAccount
