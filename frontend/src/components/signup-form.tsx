import { useEffect, useState, type ComponentType } from 'react'
import {
  RiArrowLeftLine,
  RiArrowRightLine,
  RiBuildingLine,
  RiCheckLine,
  RiGraduationCapLine,
  RiSkipForwardLine,
} from '@remixicon/react'
import { motion } from 'framer-motion'
import { cn } from 'cn'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { InputOTPForm } from '@/components/input-otp-form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { registerAccountAccess } from '@/features/auth/auth-access'
import { ApiError } from '@/lib/api-client'
import {
  checkUsernameAvailability,
  registerWithBackend,
  type RegisterPayload,
} from '@/lib/backend-sync'
import { FAST_TRANSITION } from '@/lib/motion'
import { ROUTES } from '@/routes/route-registry'

type SignupRole = 'student' | 'provider'
type SignupStep = 'role' | 'basic' | 'extra' | 'otp'

interface SignupRoleConfig {
  value: SignupRole
  shortLabel: string
  label: string
  summary: string
  route: string
  icon: ComponentType<{ className?: string }>
}

const SIGNUP_ROLE_CONFIGS: SignupRoleConfig[] = [
  {
    value: 'student',
    shortLabel: 'Student',
    label: 'Student Account',
    summary:
      'Enroll in courses, track career role skills, and access AI study guidance.',
    route: ROUTES.student.dashboard,
    icon: RiGraduationCapLine,
  },
  {
    value: 'provider',
    shortLabel: 'Course Provider',
    label: 'Course Provider Account',
    summary:
      'Publish courses, manage trainers, monitor enrolled students, and view reviews.',
    route: ROUTES.provider.dashboard,
    icon: RiBuildingLine,
  },
]

const SIGNUP_ROLE_BY_KEY: Record<SignupRole, SignupRoleConfig> = {
  student: SIGNUP_ROLE_CONFIGS[0],
  provider: SIGNUP_ROLE_CONFIGS[1],
}

function parseInitialSignupRole(raw: string | null): SignupRole | null {
  if (raw === 'student' || raw === 'provider') {
    return raw
  }
  return null
}

interface SignupFormProps extends React.ComponentProps<'form'> {
  onStepChange?: (step: SignupStep) => void
}

export function SignupForm({
  className,
  onStepChange,
  ...props
}: SignupFormProps) {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialRoleFromUrl = parseInitialSignupRole(searchParams.get('role'))

  const [step, setStep] = useState<SignupStep>(
    initialRoleFromUrl ? 'basic' : 'role',
  )
  const [role, setRole] = useState<SignupRole>(initialRoleFromUrl ?? 'student')

  // Step 2: Basic & Credentials
  const [fullName, setFullName] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [username, setUsername] = useState('')
  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken'
  >('idle')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // Step 3: Additional Details (Skippable)
  const [skippedExtra, setSkippedExtra] = useState(false)
  const [primaryPhone, setPrimaryPhone] = useState('')
  const [secondaryPhone, setSecondaryPhone] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [lastQualification, setLastQualification] = useState('undergrad')
  const [employmentStatus, setEmploymentStatus] = useState('STUDENT')
  const [employer, setEmployer] = useState('')
  const [currentJobRole, setCurrentJobRole] = useState('')
  const [providerType, setProviderType] = useState<'PRIVATE' | 'GOVERNMENT'>('PRIVATE')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [addressLine, setAddressLine] = useState('')
  const [city, setCity] = useState('')
  const [district, setDistrict] = useState('')
  const [stateName, setStateName] = useState('')
  const [pincode, setPincode] = useState('')

  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const trimmed = username.trim()
    if (!/^[a-zA-Z0-9._-]{3,30}$/.test(trimmed)) {
      setUsernameStatus('idle')
      return
    }
    setUsernameStatus('checking')
    let cancelled = false
    const timer = window.setTimeout(() => {
      void checkUsernameAvailability(trimmed)
        .then((available) => {
          if (!cancelled) {
            setUsernameStatus(available ? 'available' : 'taken')
          }
        })
        .catch(() => {
          if (!cancelled) {
            setUsernameStatus('idle')
          }
        })
    }, 350)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [username])

  const roleConfig = SIGNUP_ROLE_BY_KEY[role]
  const RoleIcon = roleConfig.icon

  const goToStep = (nextStep: SignupStep) => {
    setStep(nextStep)
    onStepChange?.(nextStep)
  }

  const handleConfirmRole = (nextRole: SignupRole = role) => {
    setRole(nextRole)
    setError(null)
    setSearchParams({ role: nextRole }, { replace: true })
    goToStep('basic')
  }

  const handleBackToRoleSelection = () => {
    setError(null)
    setSearchParams({}, { replace: true })
    goToStep('role')
  }

  const handleBasicSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!fullName.trim()) {
      setError(
        role === 'provider'
          ? 'Enter your organization name.'
          : 'Enter your full name.',
      )
      return
    }
    const trimmedUsername = username.trim()
    if (!/^[a-zA-Z0-9._-]{3,30}$/.test(trimmedUsername)) {
      setError(
        'Username must be 3–30 characters using letters, numbers, ".", "_", or "-".',
      )
      return
    }
    if (usernameStatus === 'taken') {
      setError('This username is already taken. Choose another one.')
      return
    }
    const trimmedEmail = email.trim()
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setError(null)
    goToStep('extra')
  }

  const handleExtraSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (
      role === 'provider' &&
      websiteUrl.trim() &&
      !websiteUrl.trim().startsWith('http://') &&
      !websiteUrl.trim().startsWith('https://')
    ) {
      setError('Website URL must start with http:// or https://')
      return
    }
    const hasAnyAddress =
      addressLine.trim() ||
      city.trim() ||
      district.trim() ||
      stateName.trim() ||
      pincode.trim()
    if (
      hasAnyAddress &&
      (!addressLine.trim() ||
        !city.trim() ||
        !district.trim() ||
        !stateName.trim() ||
        !pincode.trim())
    ) {
      setError('Complete all address fields or click "Skip for now".')
      return
    }

    setError(null)
    setSkippedExtra(false)
    goToStep('otp')
    toast.success(`Verification code sent to ${email.trim()}.`)
  }

  const handleSkipExtra = () => {
    setError(null)
    setSkippedExtra(true)
    goToStep('otp')
    toast.success(`Verification code sent to ${email.trim()}.`)
  }

  const buildPayload = (): RegisterPayload => {
    const base: RegisterPayload = {
      email: email.trim(),
      username: username.trim().toLowerCase(),
      password,
      role: role === 'provider' ? 'COURSE_PROVIDER' : 'STUDENT',
      fullName: fullName.trim(),
    }

    if (role === 'provider' && ownerName.trim()) {
      base.ownerName = ownerName.trim()
    }

    if (skippedExtra) {
      return base
    }

    if (primaryPhone.trim()) base.primaryPhone = primaryPhone.trim()
    if (secondaryPhone.trim()) base.secondaryPhone = secondaryPhone.trim()

    if (
      addressLine.trim() &&
      city.trim() &&
      district.trim() &&
      stateName.trim() &&
      pincode.trim()
    ) {
      base.address = {
        addressLine: addressLine.trim(),
        city: city.trim(),
        district: district.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
      }
    }

    if (role === 'student') {
      if (dateOfBirth) base.dateOfBirth = dateOfBirth
      base.lastQualification = lastQualification
      base.employmentStatus = employmentStatus
      if (employmentStatus === 'EMPLOYED') {
        if (employer.trim()) base.employer = employer.trim()
        if (currentJobRole.trim()) base.currentJobRole = currentJobRole.trim()
      }
    } else {
      base.providerType = providerType
      if (websiteUrl.trim()) base.websiteUrl = websiteUrl.trim()
    }

    return base
  }

  if (step === 'otp') {
    return (
      <motion.div
        key="signup-otp-step"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={FAST_TRANSITION}
        className="mx-auto flex w-full max-w-sm flex-col gap-4"
      >
        <InputOTPForm
          email={email.trim() || 'student@beluga.local'}
          title="Verify your email"
          description="Enter the verification code we sent to confirm your email:"
          submitLabel="Verify & Create Account"
          onBack={() => goToStep('extra')}
          onVerified={async () => {
            try {
              const res = await registerWithBackend(buildPayload())
              registerAccountAccess(email, role)
              if (res.user.status === 'PENDING_REVIEW') {
                toast.info(res.message)
                navigate(ROUTES.public.login)
                return
              }
              toast.success(`${roleConfig.label} verified and created.`)
              navigate(roleConfig.route)
            } catch (err) {
              const message =
                err instanceof ApiError
                  ? err.message
                  : 'Registration failed. Ensure Spring Boot is running on port 8080.'
              toast.error(message)
              setError(message)
              goToStep('basic')
            }
          }}
        />
      </motion.div>
    )
  }

  if (step === 'role') {
    return (
      <motion.div
        key="signup-role-step"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={FAST_TRANSITION}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            handleConfirmRole(role)
          }}
          className={cn(
            'mx-auto flex w-full max-w-sm flex-col gap-6',
            className,
          )}
          noValidate
          {...props}
        >
          <FieldGroup>
            <div className="flex flex-col items-center gap-1 text-center">
              <h1 className="text-2xl font-bold">Choose your account type</h1>
              <p className="text-sm text-balance text-muted-foreground">
                Select how you want to use Beluga before filling out the form
              </p>
            </div>

            <Field>
              <FieldLabel>Register As</FieldLabel>
              <div className="flex flex-col gap-2.5">
                {SIGNUP_ROLE_CONFIGS.map((option) => {
                  const OptionIcon = option.icon
                  const isSelected = option.value === role

                  return (
                    <Button
                      key={option.value}
                      type="button"
                      variant="outline"
                      aria-pressed={isSelected}
                      onClick={() => setRole(option.value)}
                      className={cn(
                        'h-auto w-full items-start justify-start gap-3 p-3.5 text-left font-normal whitespace-normal transition-colors',
                        isSelected &&
                          'border-primary bg-primary/5 ring-2 ring-primary/20 hover:bg-primary/10',
                      )}
                    >
                      <div
                        className={cn(
                          'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border',
                          isSelected
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground',
                        )}
                      >
                        <OptionIcon className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {option.label}
                          </span>
                          {isSelected ? (
                            <RiCheckLine className="size-4 shrink-0 text-primary" />
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {option.summary}
                        </p>
                      </div>
                    </Button>
                  )
                })}
              </div>
            </Field>

            <Field>
              <Button type="submit" className="w-full">
                Continue as {roleConfig.shortLabel}
                <RiArrowRightLine />
              </Button>
              <FieldDescription className="text-center">
                Already have an account?{' '}
                <Link
                  to={ROUTES.public.login}
                  className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
                >
                  Login
                </Link>
              </FieldDescription>
            </Field>
          </FieldGroup>
        </form>
      </motion.div>
    )
  }

  if (step === 'basic') {
    return (
      <motion.div
        key={`signup-basic-${role}`}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={FAST_TRANSITION}
      >
        <form
          onSubmit={handleBasicSubmit}
          className={cn(
            'mx-auto flex w-full max-w-sm flex-col gap-5',
            className,
          )}
          noValidate
          {...props}
        >
          <FieldGroup>
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleBackToRoleSelection}
                className="-ml-2 text-muted-foreground hover:text-foreground"
              >
                <RiArrowLeftLine />
                Change role
              </Button>
              <Badge variant="secondary" className="gap-1.5">
                <RoleIcon className="size-3.5" />
                {roleConfig.shortLabel}
              </Badge>
            </div>

            <div className="flex flex-col items-center gap-1 text-center">
              <h1 className="text-2xl font-bold">Account basics</h1>
              <p className="text-sm text-balance text-muted-foreground">
                Set up your name, username, and login credentials
              </p>
            </div>

            <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Identity
              </p>
              <Field>
                <FieldLabel htmlFor="name">
                  {role === 'provider' ? 'Organization Name' : 'Full Name'}
                </FieldLabel>
                <Input
                  id="name"
                  type="text"
                  value={fullName}
                  onChange={(event) => {
                    setFullName(event.target.value)
                    if (error) setError(null)
                  }}
                  placeholder={
                    role === 'provider' ? 'ApexCloud Academy' : 'John Doe'
                  }
                  required
                />
              </Field>
              {role === 'provider' ? (
                <Field>
                  <FieldLabel htmlFor="owner-name">Owner / Lead Name</FieldLabel>
                  <Input
                    id="owner-name"
                    type="text"
                    value={ownerName}
                    onChange={(event) => {
                      setOwnerName(event.target.value)
                      if (error) setError(null)
                    }}
                    placeholder="Rohan Sen"
                  />
                </Field>
              ) : null}
              <Field>
                <FieldLabel htmlFor="username">Username</FieldLabel>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(event) => {
                    setUsername(event.target.value)
                    if (error) setError(null)
                  }}
                  placeholder={
                    role === 'provider' ? 'apexcloud' : 'johndoe'
                  }
                  required
                />
                <FieldDescription>
                  {usernameStatus === 'checking' ? (
                    <span>Checking availability...</span>
                  ) : usernameStatus === 'available' ? (
                    <span className="text-emerald-600 dark:text-emerald-400">
                      Username is available.
                    </span>
                  ) : usernameStatus === 'taken' ? (
                    <span className="text-destructive">
                      Username is already taken.
                    </span>
                  ) : (
                    '3–30 characters: letters, numbers, dots, underscores, or hyphens.'
                  )}
                </FieldDescription>
              </Field>
            </div>

            <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Credentials
              </p>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (error) setError(null)
                  }}
                  placeholder="m@example.com"
                  required
                />
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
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
                <Field>
                  <FieldLabel htmlFor="confirm-password">Confirm</FieldLabel>
                  <Input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value)
                      if (error) setError(null)
                    }}
                    required
                  />
                </Field>
              </div>
              <FieldDescription>
                Password must be at least 8 characters long.
              </FieldDescription>
            </div>

            {error ? <FieldError>{error}</FieldError> : null}

            <Field>
              <Button type="submit" className="w-full">
                Continue to Profile Details
                <RiArrowRightLine />
              </Button>
              <FieldDescription className="text-center">
                Already have an account?{' '}
                <Link
                  to={ROUTES.public.login}
                  className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
                >
                  Login
                </Link>
              </FieldDescription>
            </Field>
          </FieldGroup>
        </form>
      </motion.div>
    )
  }

  // Step 3: Additional Profile Details (Skippable) for both roles
  return (
    <motion.div
      key={`signup-extra-${role}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={FAST_TRANSITION}
    >
      <form
        onSubmit={handleExtraSubmit}
        className={cn(
          'mx-auto flex w-full max-w-md flex-col gap-5',
          className,
        )}
        noValidate
        {...props}
      >
        <FieldGroup>
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setError(null)
                goToStep('basic')
              }}
              className="-ml-2 text-muted-foreground hover:text-foreground"
            >
              <RiArrowLeftLine />
              Back
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleSkipExtra}
              className="text-muted-foreground hover:text-foreground"
            >
              Skip for now
              <RiSkipForwardLine />
            </Button>
          </div>

          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="text-2xl font-bold">
              {role === 'student'
                ? 'Education & Contact'
                : 'Organization & Contact'}
            </h1>
            <p className="text-sm text-balance text-muted-foreground">
              Optional details — you can skip this step and update your profile
              later
            </p>
          </div>

          {role === 'student' ? (
            <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Education & Career
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Highest Qualification</FieldLabel>
                  <Select
                    value={lastQualification}
                    onValueChange={(val) => {
                      if (val) setLastQualification(val)
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Qualification" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10th">10th</SelectItem>
                      <SelectItem value="12th">12th</SelectItem>
                      <SelectItem value="undergrad">Undergraduate</SelectItem>
                      <SelectItem value="post-grad">Post-Graduate</SelectItem>
                      <SelectItem value="phd">PhD</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel>Current Status</FieldLabel>
                  <Select
                    value={employmentStatus}
                    onValueChange={(val) => {
                      if (val) setEmploymentStatus(val)
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="STUDENT">Student</SelectItem>
                      <SelectItem value="EMPLOYED">Employed</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              {employmentStatus === 'EMPLOYED' ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="employer">Employer</FieldLabel>
                    <Input
                      id="employer"
                      type="text"
                      value={employer}
                      onChange={(e) => setEmployer(e.target.value)}
                      placeholder="Acme Corp"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="job-role">Current Role</FieldLabel>
                    <Input
                      id="job-role"
                      type="text"
                      value={currentJobRole}
                      onChange={(e) => setCurrentJobRole(e.target.value)}
                      placeholder="Software Engineer"
                    />
                  </Field>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Organization Details
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Provider Type</FieldLabel>
                  <Select
                    value={providerType}
                    onValueChange={(val) => {
                      if (val === 'PRIVATE' || val === 'GOVERNMENT') {
                        setProviderType(val)
                      }
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Provider Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PRIVATE">Private</SelectItem>
                      <SelectItem value="GOVERNMENT">Government</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="website">Website URL</FieldLabel>
                  <Input
                    id="website"
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://academy.org"
                  />
                </Field>
              </div>
            </div>
          )}

          <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Contact
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="primary-phone">Primary Phone</FieldLabel>
                <Input
                  id="primary-phone"
                  type="tel"
                  value={primaryPhone}
                  onChange={(e) => setPrimaryPhone(e.target.value)}
                  placeholder="+91-9876543210"
                />
              </Field>
              {role === 'student' ? (
                <Field>
                  <FieldLabel htmlFor="dob">Date of Birth</FieldLabel>
                  <Input
                    id="dob"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </Field>
              ) : (
                <Field>
                  <FieldLabel htmlFor="secondary-phone">
                    Secondary Phone
                  </FieldLabel>
                  <Input
                    id="secondary-phone"
                    type="tel"
                    value={secondaryPhone}
                    onChange={(e) => setSecondaryPhone(e.target.value)}
                    placeholder="Optional"
                  />
                </Field>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-lg border bg-muted/20 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Address
            </p>
            <Field>
              <FieldLabel htmlFor="address-line">Address Line</FieldLabel>
              <Input
                id="address-line"
                type="text"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="12 Lake View Road"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="city">City</FieldLabel>
                <Input
                  id="city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Kolkata"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="district">District</FieldLabel>
                <Input
                  id="district"
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Kolkata"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="state">State</FieldLabel>
                <Input
                  id="state"
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="West Bengal"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="pincode">Pincode</FieldLabel>
                <Input
                  id="pincode"
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="700029"
                />
              </Field>
            </div>
          </div>

          {error ? <FieldError>{error}</FieldError> : null}

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={handleSkipExtra}
              className="sm:flex-1"
            >
              Skip for now
            </Button>
            <Button type="submit" className="sm:flex-1">
              Continue
              <RiArrowRightLine />
            </Button>
          </div>
        </FieldGroup>
      </form>
    </motion.div>
  )
}
