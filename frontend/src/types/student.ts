import type { Address, QualificationLevel } from './common'

export type StudentEnrollmentStatus = 'COMPLETED' | 'IN_PROGRESS' | 'KICKED'

export interface StudentProfile {
  id: string
  name: string
  dateOfBirth: string
  lastQualification: QualificationLevel
  primaryPhone: string
  secondaryPhone: string | null
  employmentStatus: string
  employer: string | null
  currentRole: string
  address: Address
}

export interface StudentEnrollment {
  id: string
  courseId: string
  courseName: string
  status: StudentEnrollmentStatus
  lastWatchedVideoId: string | null
  certificateUrl: string | null
  kickReason: string | null
  providerUntrusted: boolean
  trustAlertMessage: string | null
  remedyEligible: boolean
}

export interface StudentProject {
  id: string
  title: string
  description: string
  repoUrl: string
}

export interface StudentResume {
  id: string
  fileName: string
  uploadedAt: string
}

export interface StudentCoupon {
  id: string
  code: string
  discountPercent: number
  status: 'ACTIVE' | 'USED' | 'EXPIRED'
  expiresAt: string
}
