import * as React from 'react'
import {
  RiArrowLeftRightLine,
  RiBookMarkedLine,
  RiBookOpenLine,
  RiBriefcaseLine,
  RiBuildingLine,
  RiDashboardLine,
  RiForbidLine,
  RiGraduationCapLine,
  RiGroupLine,
  RiSparklingLine,
  RiTimeLine,
  RiUserLine,
} from '@remixicon/react'
import { Link, useLocation } from 'react-router-dom'

import { NavMain } from '@/components/nav-main'
import { NavSecondary } from '@/components/nav-secondary'
import { NavUser } from '@/components/nav-user'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import {
  ROLE_META,
  ROLE_NAV_ITEMS,
  getRoleFromPathname,
  type NavIconName,
} from '@/routes/navigation'
import { ROUTES } from '@/routes/paths'

const NAV_ICONS: Record<NavIconName, React.ReactNode> = {
  dashboard: <RiDashboardLine />,
  courses: <RiBookOpenLine />,
  helperAi: <RiSparklingLine />,
  roles: <RiBriefcaseLine />,
  profile: <RiUserLine />,
  trainers: <RiGroupLine />,
  pendingReview: <RiTimeLine />,
  kicked: <RiForbidLine />,
  students: <RiGraduationCapLine />,
  courseProviders: <RiBuildingLine />,
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { pathname } = useLocation()
  const activeRole = getRoleFromPathname(pathname)
  const roleMeta = ROLE_META[activeRole]

  const navItems = ROLE_NAV_ITEMS[activeRole].map((item) => ({
    title: item.title,
    url: item.url,
    icon: NAV_ICONS[item.icon],
  }))

  const roleSwitchItems = (['student', 'provider', 'admin'] as const).map(
    (roleKey) => ({
      title: ROLE_META[roleKey].label,
      url: ROLE_META[roleKey].defaultRoute,
      icon: <RiArrowLeftRightLine />,
      isActive: activeRole === roleKey,
    }),
  )

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link to={ROUTES.public.home} />}
            >
              <RiBookMarkedLine className="size-5!" />
              <span className="text-base font-semibold">Skill-Track</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain label={roleMeta.label} items={navItems} />
        <NavSecondary
          label="Switch View"
          items={roleSwitchItems}
          className="mt-auto"
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser
          user={{
            name: roleMeta.label,
            email: `${activeRole}@skilltrack.local`,
            avatar: '',
          }}
        />
      </SidebarFooter>
    </Sidebar>
  )
}
