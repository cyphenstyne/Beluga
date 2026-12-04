import { useState, type ReactNode } from 'react'
import {
  RiAdminLine,
  RiArrowRightSLine,
  RiBuildingLine,
  RiComputerLine,
  RiEyeOffLine,
  RiGraduationCapLine,
  RiLayoutColumnLine,
  RiLogoutBoxLine,
  RiMoonLine,
  RiMore2Line,
  RiSideBarLine,
  RiSunLine,
} from '@remixicon/react'
import { cn } from 'cn'
import { useLocation, useNavigate } from 'react-router-dom'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
  type SidebarMode,
} from '@/components/ui/sidebar'
import type { ThemePreference } from '@/context/theme-context'
import { useTheme } from '@/hooks/useTheme'
import { getInitials } from '@/lib/utils'
import {
  ROLE_META,
  getRoleFromPathname,
  type DashboardRoleKey,
} from '@/routes/navigation'
import { ROUTES } from '@/routes/paths'

interface SegmentedOption<T extends string> {
  value: T
  label: string
  icon: ReactNode
}

const THEME_OPTIONS: ReadonlyArray<SegmentedOption<ThemePreference>> = [
  { value: 'light', label: 'Light', icon: <RiSunLine className="size-3.5" /> },
  { value: 'dark', label: 'Dark', icon: <RiMoonLine className="size-3.5" /> },
  {
    value: 'system',
    label: 'Auto',
    icon: <RiComputerLine className="size-3.5" />,
  },
]

const SIDEBAR_MODE_OPTIONS: ReadonlyArray<SegmentedOption<SidebarMode>> = [
  {
    value: 'expanded',
    label: 'Open',
    icon: <RiSideBarLine className="size-3.5" />,
  },
  {
    value: 'icon',
    label: 'Icons',
    icon: <RiLayoutColumnLine className="size-3.5" />,
  },
  {
    value: 'hidden',
    label: 'Hide',
    icon: <RiEyeOffLine className="size-3.5" />,
  },
]

const ROLE_SWITCH_OPTIONS: ReadonlyArray<SegmentedOption<DashboardRoleKey>> = [
  {
    value: 'student',
    label: 'Student',
    icon: <RiGraduationCapLine className="size-3.5" />,
  },
  {
    value: 'provider',
    label: 'Provider',
    icon: <RiBuildingLine className="size-3.5" />,
  },
  {
    value: 'admin',
    label: 'Admin',
    icon: <RiAdminLine className="size-3.5" />,
  },
]

function MenuSegmentedRow<T extends string>({
  title,
  value,
  options,
  onSelect,
}: {
  title: string
  value: T
  options: ReadonlyArray<SegmentedOption<T>>
  onSelect: (next: T) => void
}) {
  return (
    <div className="flex flex-col gap-1.5 px-1.5 py-1.5">
      <span className="text-[11px] font-medium text-muted-foreground">
        {title}
      </span>
      <div
        role="group"
        aria-label={title}
        className="grid grid-cols-3 gap-1 rounded-md bg-muted/60 p-0.5"
      >
        {options.map((option) => {
          const active = option.value === value
          return (
            <Button
              key={option.value}
              type="button"
              variant="ghost"
              size="xs"
              aria-pressed={active}
              onClick={() => onSelect(option.value)}
              className={cn(
                'h-7 min-w-0 justify-center gap-1 rounded-sm border px-1.5 text-xs font-normal transition-colors hover:bg-transparent',
                active
                  ? 'border-input bg-input/40 font-medium text-foreground shadow-xs hover:bg-input/40'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {option.icon}
              <span>{option.label}</span>
            </Button>
          )
        })}
      </div>
    </div>
  )
}

export function NavUser({
  user,
}: {
  user: {
    name: string
    username: string
    avatar: string
  }
}) {
  const { isMobile, mode, setMode, setOpenMobile } = useSidebar()
  const { theme, setTheme } = useTheme()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const role = getRoleFromPathname(pathname)
  const initials = getInitials(user.name, role.slice(0, 2).toUpperCase())
  const profileRoute =
    role === 'student'
      ? ROUTES.student.profile
      : role === 'provider'
        ? ROUTES.provider.profile
        : null

  const navigateAndClose = (route: string) => {
    setMenuOpen(false)
    if (isMobile) {
      setOpenMobile(false)
    }
    navigate(route)
  }

  const accountIdentity = (
    <div className="flex w-full min-w-0 items-center gap-2 text-left text-sm">
      <Avatar className="size-8 shrink-0">
        <AvatarImage src={user.avatar} alt={user.name} />
        <AvatarFallback className="rounded-lg">{initials}</AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
        <span className="truncate font-medium">{user.name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {user.username}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <span className="rounded-md border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          {ROLE_META[role].label}
        </span>
        {profileRoute ? (
          <RiArrowRightSLine className="size-4 text-muted-foreground" />
        ) : null}
      </div>
    </div>
  )

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />
            }
          >
            <Avatar className="size-8 rounded-lg grayscale">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback className="rounded-lg">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
              <span className="truncate font-medium">{user.name}</span>
              <span className="truncate text-xs text-foreground/70">
                {user.username}
              </span>
            </div>
            <RiMore2Line className="ml-auto size-4 group-data-[collapsible=icon]:hidden" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-72"
            side="top"
            align={isMobile ? 'center' : 'start'}
            sideOffset={6}
          >
            <DropdownMenuGroup>
              {profileRoute ? (
                <DropdownMenuItem
                  className="cursor-pointer p-1.5"
                  aria-label="Open profile"
                  onClick={() => navigateAndClose(profileRoute)}
                >
                  {accountIdentity}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuLabel className="p-1.5 font-normal">
                  {accountIdentity}
                </DropdownMenuLabel>
              )}
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <MenuSegmentedRow
              title="Theme"
              value={theme}
              options={THEME_OPTIONS}
              onSelect={setTheme}
            />

            {!isMobile ? (
              <MenuSegmentedRow
                title="Menu sidebar"
                value={mode}
                options={SIDEBAR_MODE_OPTIONS}
                onSelect={(nextMode) => {
                  setMenuOpen(false)
                  setMode(nextMode)
                }}
              />
            ) : null}

            <MenuSegmentedRow
              title="Switch view"
              value={role}
              options={ROLE_SWITCH_OPTIONS}
              onSelect={(nextRole) => {
                navigateAndClose(ROLE_META[nextRole].defaultRoute)
              }}
            />

            <DropdownMenuSeparator />

            <DropdownMenuItem
              variant="destructive"
              onClick={() => navigateAndClose(ROUTES.public.home)}
            >
              <RiLogoutBoxLine />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
