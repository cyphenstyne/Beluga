import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import {
  getStoredAuthUser,
  hydrateSessionFromBackend,
  mapBackendRoleToPortal,
  subscribeAuthChange,
  type AuthUserDto,
} from '@/lib/backend-sync'
import { ROUTES } from '@/routes/route-registry'
import type { UserRole } from '@/types/common'

function useAuthSession(): {
  user: AuthUserDto | null
  isChecking: boolean
} {
  const [user, setUser] = useState<AuthUserDto | null>(() => getStoredAuthUser())
  const [isChecking, setIsChecking] = useState<boolean>(true)

  useEffect(() => {
    let active = true
    const unsub = subscribeAuthChange(() => {
      if (active) {
        setUser(getStoredAuthUser())
      }
    })

    void hydrateSessionFromBackend().finally(() => {
      if (active) {
        setUser(getStoredAuthUser())
        setIsChecking(false)
      }
    })

    return () => {
      active = false
      unsub()
    }
  }, [])

  return { user, isChecking }
}

export function RequireAuth({
  allowedRoles,
}: {
  allowedRoles: ReadonlyArray<UserRole>
}) {
  const location = useLocation()
  const { user, isChecking } = useAuthSession()

  if (isChecking && !user) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background text-sm text-muted-foreground">
        Verifying session...
      </div>
    )
  }

  if (!user || user.status !== 'ACTIVE') {
    return (
      <Navigate
        to={ROUTES.public.login}
        state={{ from: location }}
        replace
      />
    )
  }

  if (!allowedRoles.includes(user.role)) {
    const portal = mapBackendRoleToPortal(user.role)
    return <Navigate to={portal.route} replace />
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const { user, isChecking } = useAuthSession()

  if (isChecking) {
    return <Outlet />
  }

  if (user && user.status === 'ACTIVE') {
    const portal = mapBackendRoleToPortal(user.role)
    return <Navigate to={portal.route} replace />
  }

  return <Outlet />
}
