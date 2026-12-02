import type { ProviderProfile } from './provider'
import type { StudentEnrollment, StudentProfile } from './student'

export interface PendingProvider extends ProviderProfile {
  submittedAt: string
}

export interface KickedProviderRecord {
  providerId: string
  name: string
  ownerName: string
  removedAt: string
  reason: string
}

export interface KickedStudentRecord {
  studentId: string
  name: string
  removedAt: string
  reason: string
}

export interface AdminStudentDetail extends StudentProfile {
  createdAt: string
  updatedAt: string
  enrollments: StudentEnrollment[]
}
