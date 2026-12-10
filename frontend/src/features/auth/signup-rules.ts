import type { RegisterPayload } from '@/lib/backend-sync'

export type SignupRole = 'student' | 'provider'
export type UsernameAvailabilityStatus = 'idle' | 'checking' | 'available' | 'taken'

export const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,30}$/

export interface SignupFormState {
  role: SignupRole
  fullName: string
  ownerName: string
  username: string
  usernameStatus: UsernameAvailabilityStatus
  email: string
  password: string
  confirmPassword: string
  skippedExtra: boolean
  primaryPhone: string
  secondaryPhone: string
  dateOfBirth: string
  lastQualification: string
  employmentStatus: string
  employer: string
  currentJobRole: string
  providerType: 'PRIVATE' | 'GOVERNMENT'
  websiteUrl: string
  addressLine: string
  city: string
  district: string
  stateName: string
  pincode: string
}

export function validateBasicStep(state: SignupFormState): string | null {
  if (!state.fullName.trim()) {
    return state.role === 'provider'
      ? 'Enter your organization name.'
      : 'Enter your full name.'
  }
  const trimmedUsername = state.username.trim()
  if (!USERNAME_REGEX.test(trimmedUsername)) {
    return 'Username must be 3–30 characters using letters, numbers, ".", "_", or "-".'
  }
  if (state.usernameStatus === 'taken') {
    return 'This username is already taken. Choose another one.'
  }
  const trimmedEmail = state.email.trim()
  if (!trimmedEmail || !trimmedEmail.includes('@')) {
    return 'Enter a valid email address.'
  }
  if (state.password.length < 8) {
    return 'Password must be at least 8 characters long.'
  }
  if (state.password !== state.confirmPassword) {
    return 'Passwords do not match.'
  }
  return null
}

export function validateExtraStep(state: SignupFormState): string | null {
  const website = state.websiteUrl.trim()
  if (
    state.role === 'provider' &&
    website &&
    !website.startsWith('http://') &&
    !website.startsWith('https://')
  ) {
    return 'Website URL must start with http:// or https://'
  }
  const addressFields = [
    state.addressLine.trim(),
    state.city.trim(),
    state.district.trim(),
    state.stateName.trim(),
    state.pincode.trim(),
  ]
  const hasAnyAddress = addressFields.some(Boolean)
  const hasAllAddress = addressFields.every(Boolean)
  if (hasAnyAddress && !hasAllAddress) {
    return 'Complete all address fields or click "Skip for now".'
  }
  return null
}

export function buildRegisterPayload(state: SignupFormState): RegisterPayload {
  const base: RegisterPayload = {
    email: state.email.trim(),
    username: state.username.trim().toLowerCase(),
    password: state.password,
    role: state.role === 'provider' ? 'COURSE_PROVIDER' : 'STUDENT',
    fullName: state.fullName.trim(),
  }

  if (state.role === 'provider' && state.ownerName.trim()) {
    base.ownerName = state.ownerName.trim()
  }

  if (state.skippedExtra) {
    return base
  }

  if (state.primaryPhone.trim()) base.primaryPhone = state.primaryPhone.trim()
  if (state.secondaryPhone.trim()) {
    base.secondaryPhone = state.secondaryPhone.trim()
  }

  if (
    state.addressLine.trim() &&
    state.city.trim() &&
    state.district.trim() &&
    state.stateName.trim() &&
    state.pincode.trim()
  ) {
    base.address = {
      addressLine: state.addressLine.trim(),
      city: state.city.trim(),
      district: state.district.trim(),
      state: state.stateName.trim(),
      pincode: state.pincode.trim(),
    }
  }

  if (state.role === 'student') {
    if (state.dateOfBirth) base.dateOfBirth = state.dateOfBirth
    base.lastQualification = state.lastQualification
    base.employmentStatus = state.employmentStatus
    if (state.employmentStatus === 'EMPLOYED') {
      if (state.employer.trim()) base.employer = state.employer.trim()
      if (state.currentJobRole.trim()) {
        base.currentJobRole = state.currentJobRole.trim()
      }
    }
  } else {
    base.providerType = state.providerType
    if (state.websiteUrl.trim()) base.websiteUrl = state.websiteUrl.trim()
  }

  return base
}
