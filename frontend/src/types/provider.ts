import type { Address, ProviderType } from './common'

export type CourseStatus =
  | 'AVAILABLE'
  | 'DISCONTINUED'
  | 'SUSPENDED_UNTRUSTED_PROVIDER'

export interface ProviderProfile {
  id: string
  name: string
  ownerName: string
  providerType: ProviderType
  primaryPhone: string
  secondaryPhone: string | null
  websiteUrl: string
  address: Address
}

export interface CourseVideo {
  id: string
  title: string
  orderIndex: number
  videoUrl: string
  sizeBytes: number
}

export interface CourseMaterial {
  id: string
  title: string
  fileUrl: string
}

export interface ProviderCourse {
  id: string
  name: string
  description: string
  level: string
  durationDays: number
  avgRating: number
  status: CourseStatus
  skills: string[]
  certificatePdfUrl: string | null
  materials: CourseMaterial[]
  videos: CourseVideo[]
}

export interface Trainer {
  id: string
  name: string
  qualifications: string
  primaryPhone: string
  secondaryPhone: string | null
  address: Address
  courseIds: string[]
  avgRating: number
}
