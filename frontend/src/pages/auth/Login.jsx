
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import InlineAlert from '../../components/ui/inline-alert.jsx'
import AuthLayout from '../../components/layout/AuthLayout.jsx'
import { Button } from '../../components/ui/button.tsx'
import { Input } from '../../components/ui/input.tsx'
import { Label } from '../../components/ui/label.tsx'
import Spinner from '../../components/spinner/spinner.jsx'
import PasswordResetFlow from '../../components/auth/PasswordResetFlow.jsx'
import { loginSchema } from '../../schema/user.schema.jsx'
import { clearUserError, login as loginUser } from '../../store/user/userSlice.jsx'

const Login = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState('')
  const [showReset, setShowReset] = useState(false)
  const savedEmail = localStorage.getItem('nexis:lastEmail') || ''
  const { isLoading, error } = useSelector((state) => state.user)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    mode: 'onChange',
    defaultValues: { email: savedEmail, password: '' },
  })

  useEffect(() => {
    dispatch(clearUserError())
  }, [dispatch])

  const submit = (data) => {
    if (isLoading) return
    setSubmitError('')
    dispatch(loginUser(data))
      .unwrap()
      .then(() => {
        localStorage.setItem('nexis:lastEmail', data.email.trim())
        toast.success('Logged in successfully.')
        navigate('/feed', { replace: true })
      })
      .catch((loginError) => {
        const message = loginError
          ? loginError
          : loginError?.message || 'Login failed'
        if (typeof message === 'string' && message.toLowerCase().includes('not verified')) {
          localStorage.setItem('pendingVerifyEmail', data.email)
          navigate('/verify-account', { state: { email: data.email } })
          return
        }
        setSubmitError(message)
      })
  }

  return (
    <AuthLayout>
      {showReset ? (
        <PasswordResetFlow
          initialEmail={savedEmail}
          onCancel={() => setShowReset(false)}
        />
      ) : (
        <>
      <div className="mb-6 text-center">
        <h2 className="text-2xl font-semibold text-slate-900">Welcome back</h2>
        <p className="mt-2 text-sm text-slate-700">Log in to continue to Nexis.</p>
      </div>

      <form
        className="space-y-5"
        aria-busy={isLoading}
        onSubmit={handleSubmit(submit)}
      >

        <div className="space-y-2">
          <Label htmlFor="loginEmail" className="text-slate-800">Email</Label>
          <Input
            {...register('email')}
            id="loginEmail"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
            aria-invalid={Boolean(errors.email)}
          />
          {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="loginPassword" className="text-slate-800">Password</Label>
            <button
              type="button"
              onClick={() => setShowReset(true)}
              className="text-sm font-semibold text-indigo-700 hover:text-violet-700"
            >
              Forgot password?
            </button>
          </div>
          <Input
            {...register('password')}
            id="loginPassword"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            className="h-11 rounded-xl border-white/60 bg-white/70 text-slate-900 placeholder:text-slate-500 focus-visible:border-indigo-500 focus-visible:ring-indigo-500/30"
            aria-invalid={Boolean(errors.password)}
          />
          {errors.password && <p className="text-sm text-red-600">{errors.password.message}</p>}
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
              Logging in...
            </span>
          ) : 'Log in'}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-700">
        New to Nexis?{' '}
        <Link to="/signup" className="font-semibold text-indigo-700 hover:text-violet-700">
          Create an account
        </Link>
      </p>
        </>
      )}
    </AuthLayout>
  )
}

export default Login
