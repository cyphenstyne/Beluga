import * as React from 'react'
import {
  RiBookMarkedLine,
  RiBookOpenLine,
  RiBriefcaseLine,
  RiBuildingLine,
  RiDashboardLine,
  RiFeedbackLine,
  RiForbidLine,
  RiGraduationCapLine,
  RiGroupLine,
  RiSparklingLine,
  RiTimeLine,
  RiUserLine,
} from '@remixicon/react'
import { Link, useLocation } from 'react-router-dom'

import { NavMain } from '@/components/nav-main'
import { NavUser } from '@/components/nav-user'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import {
  PROVIDER_STORE_UPDATED_EVENT,
  loadProviderProfile,
} from '@/features/provider/provider-store'
import {
  STUDENT_STORE_UPDATED_EVENT,
  loadStudentProfile,
} from '@/features/student/student-store'
import {
  getStoredAuthUser,
  subscribeAuthChange,
} from '@/lib/backend-sync'
import {
  ROLE_META,
  ROLE_NAV_ITEMS,
  getRoleFromPathname,
  type NavIconName,
} from '@/routes/route-registry'
import { ROUTES } from '@/routes/route-registry'

const STATIC_ADMIN_ACCOUNT = {
  name: 'Beluga Admin',
  username: '@admin',
  avatar: '',
}

const NAV_ICONS: Record<NavIconName, React.ReactNode> = {
  dashboard: <RiDashboardLine />,
  courses: <RiBookOpenLine />,
  helperAi: <RiSparklingLine />,
  roles: <RiBriefcaseLine />,
  profile: <RiUserLine />,
  trainers: <RiGroupLine />,
  feedback: <RiFeedbackLine />,
  pendingReview: <RiTimeLine />,
  kicked: <RiForbidLine />,
  students: <RiGraduationCapLine />,
  courseProviders: <RiBuildingLine />,
}

export function AppSidebar({
  collapsible: _ignoredCollapsible,
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const { pathname } = useLocation()
  const { mode } = useSidebar()
  const activeRole = getRoleFromPathname(pathname)
  const roleMeta = ROLE_META[activeRole]
  const [studentName, setStudentName] = React.useState(
    () => loadStudentProfile().name,
  )
  const [providerName, setProviderName] = React.useState(
    () => loadProviderProfile().name,
  )
  const [authUser, setAuthUser] = React.useState(() => getStoredAuthUser())

  React.useEffect(() => {
    const syncNames = () => {
      setStudentName(loadStudentProfile().name)
      setProviderName(loadProviderProfile().name)
      setAuthUser(getStoredAuthUser())
    }
    const unsubAuth = subscribeAuthChange(syncNames)
    window.addEventListener(STUDENT_STORE_UPDATED_EVENT, syncNames)
    window.addEventListener(PROVIDER_STORE_UPDATED_EVENT, syncNames)
    return () => {
      unsubAuth()
      window.removeEventListener(STUDENT_STORE_UPDATED_EVENT, syncNames)
      window.removeEventListener(PROVIDER_STORE_UPDATED_EVENT, syncNames)
    }
  }, [])

  const resolvedUsername = authUser?.username
    ? `@${authUser.username}`
    : activeRole === 'student'
      ? '@student'
      : activeRole === 'provider'
        ? '@provider'
        : '@admin'

  const activeAccount =
    activeRole === 'student'
      ? {
          name: studentName || authUser?.displayName || 'Student',
          username: resolvedUsername,
          avatar: '',
        }
      : activeRole === 'provider'
        ? {
            name: providerName || authUser?.displayName || 'Course Provider',
            username: resolvedUsername,
            avatar: '',
          }
        : {
            name: authUser?.displayName || STATIC_ADMIN_ACCOUNT.name,
            username: resolvedUsername,
            avatar: '',
          }

  const navItems = ROLE_NAV_ITEMS[activeRole].map((item) => ({
    title: item.title,
    url: item.url,
    icon: NAV_ICONS[item.icon],
    subItems: item.subItems,
  }))

  return (
    <Sidebar
      collapsible={mode === 'icon' ? 'icon' : 'offcanvas'}
      {...props}
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5! group-data-[collapsible=icon]:justify-center"
              tooltip="Beluga"
              render={<Link to={ROUTES.public.home} />}
            >
              <RiBookMarkedLine className="size-5! shrink-0" />
              <span className="text-base font-semibold group-data-[collapsible=icon]:hidden">
                Beluga
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain label={roleMeta.label} items={navItems} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={activeAccount} />
      </SidebarFooter>
    </Sidebar>
  )
}
