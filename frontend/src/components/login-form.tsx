import { useState } from 'react'
import { RiKey2Line } from '@remixicon/react'
import { motion } from 'framer-motion'
import { cn } from 'cn'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { InputOTPForm } from '@/components/input-otp-form'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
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
import { FAST_TRANSITION } from '@/lib/motion'
import { ROUTES } from '@/routes/route-registry'

type LoginStep = 'credentials' | 'otp'

const DEFAULT_TEST_ACCOUNTS = [
  {
    role: 'Admin',
    identifier: 'admin',
    password: 'admin',
    note: 'Full moderation & approval access',
  },
  {
    role: 'Student',
    identifier: 'amitendu.dev@beluga.local',
    password: 'Student@123',
    note: 'Username: amitendu',
  },
  {
    role: 'Provider (Approved)',
    identifier: 'ops@apexcloud.academy',
    password: 'Provider@123',
    note: 'Username: apexcloud',
  },
  {
    role: 'Provider (Pending)',
    identifier: 'hello@skillforge.org',
    password: 'Provider@123',
    note: 'Blocked until approved by Admin',
  },
] as const

interface LoginFormProps extends React.ComponentProps<'div'> {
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
  const [accountsDialogOpen, setAccountsDialogOpen] = useState(false)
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
            const access = resolvedRoute ?? mapBackendRoleToPortal('STUDENT')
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
      <div
        className={cn('mx-auto flex w-full max-w-sm flex-col gap-6', className)}
        {...props}
      >
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Welcome back</CardTitle>
          <CardDescription>
            Sign in to your Beluga account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCredentialsSubmit} noValidate>
            <FieldGroup>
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
                <div className="flex items-center">
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <button
                    type="button"
                    onClick={() => {
                      const trimmedIdentifier = email.trim()
                      if (trimmedIdentifier) {
                        setError(null)
                        goToStep('otp')
                        toast.info(`Sent a recovery code to ${trimmedIdentifier}.`)
                        return
                      }
                      toast.info(
                        'Enter your email or username above, then select Forgot your password to receive a login code.',
                      )
                    }}
                    className="ml-auto text-sm underline-offset-4 hover:underline"
                  >
                    Forgot your password?
                  </button>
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
                <div className="flex justify-center pt-1">
                  <Dialog
                    open={accountsDialogOpen}
                    onOpenChange={setAccountsDialogOpen}
                  >
                    <DialogTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-auto gap-1.5 px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
                        >
                          <RiKey2Line className="size-3.5" />
                          Default login accounts
                        </Button>
                      }
                    />
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Default Test Accounts</DialogTitle>
                        <DialogDescription>
                          Select an account to autofill credentials for local
                          testing.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-2.5 pt-1">
                        {DEFAULT_TEST_ACCOUNTS.map((account) => (
                          <div
                            key={account.identifier}
                            className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium">
                                {account.role}
                              </p>
                              <p className="truncate font-mono text-xs text-muted-foreground">
                                {account.identifier} / {account.password}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {account.note}
                              </p>
                            </div>
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              onClick={() => {
                                setEmail(account.identifier)
                                setPassword(account.password)
                                setError(null)
                                setAccountsDialogOpen(false)
                                toast.success(
                                  `Filled ${account.role} credentials.`,
                                )
                              }}
                            >
                              Use
                            </Button>
                          </div>
                        ))}
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
      <FieldDescription className="px-6 text-center">
        By clicking continue, you agree to our{' '}
        <a href="#terms" className="underline underline-offset-4">
          Terms of Service
        </a>{' '}
        and{' '}
        <a href="#privacy" className="underline underline-offset-4">
          Privacy Policy
        </a>
        .
      </FieldDescription>
      </div>
    </motion.div>
  )
}
