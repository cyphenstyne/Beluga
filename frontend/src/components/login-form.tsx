import { useState } from 'react'
import { motion } from 'framer-motion'
import { cn } from 'cn'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { InputOTPForm } from '@/components/input-otp-form'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ApiError } from '@/lib/api-client'
import {
  loginWithBackend,
  mapBackendRoleToPortal,
} from '@/lib/backend-sync'
import { resolveAccountAccess } from '@/features/auth/auth-access'
import { FAST_TRANSITION } from '@/lib/motion'
import { ROUTES } from '@/routes/route-registry'

type LoginStep = 'credentials' | 'otp'

interface LoginFormProps extends React.ComponentProps<'form'> {
  onStepChange?: (step: LoginStep) => void
}

export function LoginForm({
  className,
  onStepChange,
  ...props
}: LoginFormProps) {
  const navigate = useNavigate()
  const [step, setStep] = useState<LoginStep>('credentials')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resolvedRoute, setResolvedRoute] = useState<{
    route: string
    portalName: string
  } | null>(null)

  const goToStep = (nextStep: LoginStep) => {
    setStep(nextStep)
    onStepChange?.(nextStep)
  }

  const handleCredentialsSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    const trimmedIdentifier = email.trim()
    if (!trimmedIdentifier) {
      setError('Enter your email or username.')
      return
    }
    if (password.length === 0) {
      setError('Enter your password.')
      return
    }

    setError(null)
    setIsSubmitting(true)
    try {
      const auth = await loginWithBackend(trimmedIdentifier, password)
      const portal = mapBackendRoleToPortal(auth.user.role)
      setResolvedRoute({ route: portal.route, portalName: portal.portalName })
      goToStep('otp')
      toast.success('Credentials verified. Enter any 6-digit code to continue.')
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Unable to reach backend server. Ensure Spring Boot is running on port 8080.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (step === 'otp') {
    const activeEmail = email.trim() || 'student@beluga.local'
    return (
      <motion.div
        key="login-otp-step"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={FAST_TRANSITION}
      >
        <InputOTPForm
          email={activeEmail}
          onBack={() => goToStep('credentials')}
          onVerified={() => {
            const access = resolvedRoute ?? resolveAccountAccess(activeEmail)
            toast.success(`Signed in. Redirecting to ${access.portalName}.`)
            navigate(access.route)
          }}
        />
      </motion.div>
    )
  }

  return (
    <motion.div
      key="login-credentials-step"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={FAST_TRANSITION}
    >
      <form
        onSubmit={handleCredentialsSubmit}
        className={cn('mx-auto flex w-full max-w-sm flex-col gap-6', className)}
        noValidate
        {...props}
      >
        <FieldGroup>
          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="text-2xl font-bold">Login to your account</h1>
            <p className="text-sm text-balance text-muted-foreground">
              Enter your email below to login to your account
            </p>
          </div>
          <Field>
            <FieldLabel htmlFor="email">Email or Username</FieldLabel>
            <Input
              id="email"
              type="text"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (error) setError(null)
              }}
              placeholder="admin or student@beluga.local"
              required
            />
          </Field>
          <Field>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Button
                type="button"
                variant="link"
                onClick={() => {
                  const trimmedEmail = email.trim()
                  if (trimmedEmail && trimmedEmail.includes('@')) {
                    setError(null)
                    goToStep('otp')
                    toast.info(`Sent a recovery code to ${trimmedEmail}.`)
                    return
                  }
                  toast.info(
                    'Enter your email address above, then select Forgot your password to receive a login code.',
                  )
                }}
                className="ml-auto h-auto p-0 text-sm font-normal text-muted-foreground hover:text-foreground"
              >
                Forgot your password?
              </Button>
            </div>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (error) setError(null)
              }}
              required
            />
          </Field>
          {error ? <FieldError>{error}</FieldError> : null}
          <Field>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Login'}
            </Button>
            <FieldDescription className="text-center">
              Don&apos;t have an account?{' '}
              <Link
                to={ROUTES.public.register}
                className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
              >
                Sign up
              </Link>
            </FieldDescription>
          </Field>
        </FieldGroup>
      </form>
    </motion.div>
  )
}
