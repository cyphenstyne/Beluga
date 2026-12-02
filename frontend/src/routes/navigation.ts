import { ROUTES } from '@/routes/paths'

export type DashboardRoleKey = 'student' | 'provider' | 'admin'

export type NavIconName =
  | 'dashboard'
  | 'courses'
  | 'helperAi'
  | 'roles'
  | 'profile'
  | 'trainers'
  | 'pendingReview'
  | 'kicked'
  | 'students'
  | 'courseProviders'

export interface RoleNavItem {
  title: string
  url: string
  icon: NavIconName
}

export const ROLE_META: Record<
  DashboardRoleKey,
  { label: string; defaultRoute: string }
> = {
  student: {
    label: 'Student',
    defaultRoute: ROUTES.student.dashboard,
  },
  provider: {
    label: 'Course Provider',
    defaultRoute: ROUTES.provider.courses,
  },
  admin: {
    label: 'Admin',
    defaultRoute: ROUTES.admin.pendingReview,
  },
}

export const ROLE_NAV_ITEMS: Record<DashboardRoleKey, RoleNavItem[]> = {
  student: [
    { title: 'Dashboard', url: ROUTES.student.dashboard, icon: 'dashboard' },
    { title: 'Courses', url: ROUTES.student.courses, icon: 'courses' },
    { title: 'Helper AI', url: ROUTES.student.helperAi, icon: 'helperAi' },
    { title: 'All Roles', url: ROUTES.student.allRoles, icon: 'roles' },
    { title: 'Profile', url: ROUTES.student.profile, icon: 'profile' },
  ],
  provider: [
    { title: 'Courses', url: ROUTES.provider.courses, icon: 'courses' },
    { title: 'Trainers', url: ROUTES.provider.trainers, icon: 'trainers' },
    { title: 'All Roles', url: ROUTES.provider.allRoles, icon: 'roles' },
    { title: 'Profile', url: ROUTES.provider.profile, icon: 'profile' },
  ],
  admin: [
    {
      title: 'Pending Review',
      url: ROUTES.admin.pendingReview,
      icon: 'pendingReview',
    },
    { title: 'Kicked', url: ROUTES.admin.kicked, icon: 'kicked' },
    { title: 'Students', url: ROUTES.admin.students, icon: 'students' },
    {
      title: 'Course Providers',
      url: ROUTES.admin.courseProviders,
      icon: 'courseProviders',
    },
  ],
}

export function getRoleFromPathname(pathname: string): DashboardRoleKey {
  if (pathname.startsWith('/provider')) return 'provider'
  if (pathname.startsWith('/admin')) return 'admin'
  return 'student'
}

export function getPageTitleFromPathname(pathname: string): string {
  const role = getRoleFromPathname(pathname)
  const match = ROLE_NAV_ITEMS[role].find((item) => item.url === pathname)
  return match?.title ?? ROLE_META[role].label
}
