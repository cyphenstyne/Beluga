import { apiFetch } from '@/lib/api-client'
import type { AccountStatus, CareerRole, UserRole } from '@/types/common'
import type {
  AdminProviderSnapshot,
  AdminStudentDetail,
  KickedProviderRecord,
  KickedStudentRecord,
  PendingProvider,
} from '@/types/admin'
import type {
  EnlistedStudentRecord,
  ProviderCourse,
  ProviderProfile,
  Trainer,
} from '@/types/provider'
import type {
  StudentCertificate,
  StudentCoupon,
  StudentEnrollment,
  StudentProfile,
  StudentProject,
  StudentResume,
} from '@/types/student'
import {
  saveAdminProviders,
  saveAdminStudents,
  saveKickedProviders,
  saveKickedStudents,
  savePendingProviders,
  savePendingReviewDecisions,
} from '@/features/admin/admin-data'
import {
  saveProviderCourses,
  saveProviderProfile,
  saveProviderTrainers,
} from '@/features/provider/provider-store'
import {
  saveStudentCertificates,
  saveStudentCoupons,
  saveStudentEnrollments,
  saveStudentGoalRoleIds,
  saveStudentProfile,
  saveStudentProjects,
  saveStudentResumes,
} from '@/features/student/student-store'
import type { DashboardRoleKey } from '@/routes/route-registry'
import { ROUTES } from '@/routes/route-registry'

export interface AuthUserDto {
  id: string
  email: string
  username: string | null
  role: UserRole
  status: AccountStatus
  displayName: string
}

export interface AuthResponse {
  user: AuthUserDto
  accessToken: string | null
  message: string
}

export interface RegisterPayload {
  email: string
  username: string
  password: string
  role: Extract<UserRole, 'STUDENT' | 'COURSE_PROVIDER'>
  fullName: string
  primaryPhone?: string
  secondaryPhone?: string
  dateOfBirth?: string
  lastQualification?: string
  employmentStatus?: string
  employer?: string
  currentJobRole?: string
  ownerName?: string
  providerType?: 'PRIVATE' | 'GOVERNMENT'
  websiteUrl?: string
  address?: {
    addressLine: string
    city: string
    district: string
    state: string
    pincode: string
  }
}

interface BackendPendingProviderDto {
  profile: ProviderProfile
  submittedAt: string
}

interface BackendAdminProviderSnapshotDto {
  profile: ProviderProfile
  runningCoursesCount: number
  discontinuedCoursesCount: number
  avgRating: number
  enlistedStudentsCount: number
  joinedAt: string
}

interface BackendAdminStudentDetailDto {
  profile: StudentProfile
  createdAt: string
  updatedAt: string
  enrollments: StudentEnrollment[]
}

const AUTH_USER_STORAGE_KEY = 'beluga-auth-user-v1'
const AUTH_CHANGE_EVENT = 'beluga:auth-changed'

const ROLE_STORAGE_KEYS = [
  'beluga-student-profile-v1',
  'beluga-student-enrollments-v1',
  'beluga-student-coupons-v1',
  'beluga-student-projects-v1',
  'beluga-student-resumes-v1',
  'beluga-student-upcoming-v1',
  'beluga-student-certificates',
  'beluga-student-roles',
  'beluga-provider-profile-v1',
  'beluga-provider-courses-v1',
  'beluga-provider-trainers-v1',
  'beluga-admin-pending-providers-v1',
  'beluga-admin-verified-providers-v1',
  'beluga-admin-pending-decisions-v1',
  'beluga-admin-kicked-providers-v1',
  'beluga-admin-students-v1',
  'beluga-admin-kicked-students-v1',
]

export function mapBackendRoleToPortal(role: UserRole): {
  roleKey: DashboardRoleKey
  route: string
  portalName: string
} {
  switch (role) {
    case 'ADMIN':
      return {
        roleKey: 'admin',
        route: ROUTES.admin.dashboard,
        portalName: 'Admin Dashboard',
      }
    case 'COURSE_PROVIDER':
      return {
        roleKey: 'provider',
        route: ROUTES.provider.dashboard,
        portalName: 'Provider Dashboard',
      }
    case 'STUDENT':
    default:
      return {
        roleKey: 'student',
        route: ROUTES.student.dashboard,
        portalName: 'Student Dashboard',
      }
  }
}

export function getStoredAuthUser(): AuthUserDto | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as AuthUserDto) : null
  } catch {
    return null
  }
}

function storeAuthUser(user: AuthUserDto | null): void {
  try {
    if (user) {
      localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user))
    } else {
      localStorage.removeItem(AUTH_USER_STORAGE_KEY)
    }
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
  } catch {
    // Ignore storage errors
  }
}

function clearRoleStorageCaches(): void {
  try {
    for (const key of ROLE_STORAGE_KEYS) {
      localStorage.removeItem(key)
    }
  } catch {
    // Ignore storage errors
  }
}

export function subscribeAuthChange(listener: () => void): () => void {
  window.addEventListener(AUTH_CHANGE_EVENT, listener)
  return () => window.removeEventListener(AUTH_CHANGE_EVENT, listener)
}

export async function loginWithBackend(
  email: string,
  password: string,
): Promise<AuthResponse> {
  const res = await apiFetch<AuthResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    skipAuthRefresh: true,
  })
  clearRoleStorageCaches()
  storeAuthUser(res.user)
  await hydrateRoleDataFromBackend(res.user).catch(() => {})
  return res
}

export async function registerWithBackend(
  payload: RegisterPayload,
): Promise<AuthResponse> {
  const res = await apiFetch<AuthResponse>('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuthRefresh: true,
  })
  if (res.user.status === 'ACTIVE') {
    clearRoleStorageCaches()
    storeAuthUser(res.user)
    await hydrateRoleDataFromBackend(res.user).catch(() => {})
  }
  return res
}

export async function checkUsernameAvailability(
  username: string,
): Promise<boolean> {
  const res = await apiFetch<{ available: boolean }>(
    `/api/v1/auth/check-username?username=${encodeURIComponent(username.trim())}`,
    { skipAuthRefresh: true },
  )
  return res.available
}

export async function logoutFromBackend(): Promise<void> {
  try {
    await apiFetch<void>('/api/v1/auth/logout', { method: 'POST' })
  } catch {
    // Ignore errors if already logged out
  } finally {
    clearRoleStorageCaches()
    storeAuthUser(null)
  }
}

export async function hydrateSessionFromBackend(): Promise<AuthUserDto | null> {
  try {
    const user = await apiFetch<AuthUserDto>('/api/v1/auth/me')
    storeAuthUser(user)
    await hydrateRoleDataFromBackend(user)
    return user
  } catch {
    storeAuthUser(null)
    return null
  }
}

export async function hydrateRoleDataFromBackend(
  user: AuthUserDto,
): Promise<void> {
  if (user.role === 'STUDENT') {
    const [
      profile,
      enrollments,
      certificates,
      projects,
      resumes,
      coupons,
      roles,
    ] = await Promise.all([
      apiFetch<StudentProfile>('/api/v1/me/profile'),
      apiFetch<StudentEnrollment[]>('/api/v1/me/enrollments'),
      apiFetch<StudentCertificate[]>('/api/v1/me/certificates'),
      apiFetch<StudentProject[]>('/api/v1/me/projects'),
      apiFetch<StudentResume[]>('/api/v1/me/resumes'),
      apiFetch<StudentCoupon[]>('/api/v1/me/coupons'),
      apiFetch<CareerRole[]>('/api/v1/me/roles'),
    ])
    saveStudentProfile(profile)
    saveStudentEnrollments(enrollments)
    saveStudentCertificates(certificates)
    saveStudentProjects(projects)
    saveStudentResumes(resumes)
    saveStudentCoupons(coupons)
    saveStudentGoalRoleIds(roles.map((r) => r.id))
  } else if (user.role === 'COURSE_PROVIDER') {
    const [profile, rawCourses, trainers] = await Promise.all([
      apiFetch<ProviderProfile>('/api/v1/me/profile'),
      apiFetch<Omit<ProviderCourse, 'students'>[]>('/api/v1/me/courses'),
      apiFetch<Trainer[]>('/api/v1/me/trainers'),
    ])
    const coursesWithStudents: ProviderCourse[] = await Promise.all(
      rawCourses.map(async (course) => {
        const students = await apiFetch<EnlistedStudentRecord[]>(
          `/api/v1/courses/${course.id}/students`,
        ).catch(() => [])
        return { ...course, students }
      }),
    )
    saveProviderProfile(profile)
    saveProviderCourses(coursesWithStudents)
    saveProviderTrainers(trainers)
  } else if (user.role === 'ADMIN') {
    const [
      pendingDtos,
      activeProviderDtos,
      kickedProviders,
      activeStudentDtos,
      kickedStudents,
    ] = await Promise.all([
      apiFetch<BackendPendingProviderDto[]>(
        '/api/v1/admin/providers?status=PENDING_REVIEW',
      ),
      apiFetch<BackendAdminProviderSnapshotDto[]>(
        '/api/v1/admin/providers?status=ACTIVE',
      ),
      apiFetch<KickedProviderRecord[]>(
        '/api/v1/admin/providers?status=KICKED',
      ),
      apiFetch<BackendAdminStudentDetailDto[]>(
        '/api/v1/admin/students?status=ACTIVE',
      ),
      apiFetch<KickedStudentRecord[]>(
        '/api/v1/admin/students?status=KICKED',
      ),
    ])

    const pendingProviders: PendingProvider[] = pendingDtos.map((item) => ({
      ...item.profile,
      submittedAt: item.submittedAt,
    }))
    const adminProviders: AdminProviderSnapshot[] = activeProviderDtos.map(
      (item) => ({
        ...item.profile,
        runningCoursesCount: item.runningCoursesCount,
        discontinuedCoursesCount: item.discontinuedCoursesCount,
        avgRating: item.avgRating,
        enlistedStudentsCount: item.enlistedStudentsCount,
        joinedAt: item.joinedAt,
      }),
    )
    const adminStudents: AdminStudentDetail[] = activeStudentDtos.map(
      (item) => ({
        ...item.profile,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        enrollments: item.enrollments,
      }),
    )

    savePendingProviders(pendingProviders)
    saveAdminProviders(adminProviders)
    saveKickedProviders(kickedProviders)
    saveAdminStudents(adminStudents)
    saveKickedStudents(kickedStudents)
    savePendingReviewDecisions([])
  }
}

export async function syncAdminApproveProvider(providerId: string): Promise<void> {
  await apiFetch(`/api/v1/admin/providers/${providerId}/approve`, {
    method: 'POST',
  })
}

export async function syncAdminRejectProvider(
  providerId: string,
  reason: string,
): Promise<void> {
  await apiFetch(`/api/v1/admin/providers/${providerId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })
}

export async function syncStudentProfileToBackend(
  profile: StudentProfile,
): Promise<StudentProfile> {
  return apiFetch<StudentProfile>('/api/v1/me/profile', {
    method: 'PATCH',
    body: JSON.stringify({
      name: profile.name,
      dateOfBirth: profile.dateOfBirth,
      lastQualification: profile.lastQualification,
      primaryPhone: profile.primaryPhone,
      secondaryPhone: profile.secondaryPhone,
      employmentStatus: profile.employmentStatus,
      employer: profile.employer,
      currentRole: profile.currentRole,
      presentAddress: profile.presentAddress,
      permanentAddress: profile.permanentAddress,
      sameAsPresentAddress: profile.sameAsPresentAddress,
    }),
  })
}
