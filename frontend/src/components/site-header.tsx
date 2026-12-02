import { RiComputerLine, RiMoonLine, RiSunLine } from '@remixicon/react'
import { useLocation } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { useTheme } from '@/hooks/useTheme'
import {
  ROLE_META,
  getPageTitleFromPathname,
  getRoleFromPathname,
} from '@/routes/navigation'

export function SiteHeader() {
  const { pathname } = useLocation()
  const { theme, setTheme } = useTheme()
  const activeRole = getRoleFromPathname(pathname)
  const pageTitle = getPageTitleFromPathname(pathname)

  const cycleTheme = () => {
    const next =
      theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system'
    setTheme(next)
  }

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 h-4 data-vertical:self-auto"
        />
        <h1 className="text-base font-medium">{pageTitle}</h1>
        <Badge variant="secondary" className="ml-2">
          {ROLE_META[activeRole].label}
        </Badge>
        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={cycleTheme}
            aria-label={`Theme: ${theme}`}
            title={`Theme: ${theme}`}
          >
            {theme === 'light' ? (
              <RiSunLine className="size-4" />
            ) : theme === 'dark' ? (
              <RiMoonLine className="size-4" />
            ) : (
              <RiComputerLine className="size-4" />
            )}
            <span className="capitalize">{theme}</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
