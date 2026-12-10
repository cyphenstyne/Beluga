import { useState } from 'react'
import { RiBookMarkedLine } from '@remixicon/react'
import { Link } from 'react-router-dom'

import { LoginForm } from '@/components/login-form'
import {
  FALLBACK_AUTH_COVER,
  getRandomAuthCover,
} from '@/features/auth/auth-covers'
import { ROUTES } from '@/routes/route-registry'

export default function LoginPage() {
  const [imgSrc, setImgSrc] = useState<string>(() => getRandomAuthCover())

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-muted p-6 md:p-10">
      <img
        src={imgSrc}
        alt="Beluga login background"
        onError={() => setImgSrc(FALLBACK_AUTH_COVER)}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover brightness-[0.45] dark:brightness-[0.35]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/40 via-background/20 to-background/60" />

      <div className="relative z-10 flex w-full max-w-sm flex-col gap-6">
        <Link
          to={ROUTES.public.home}
          className="flex items-center gap-2 self-center font-medium text-white drop-shadow-sm"
        >
          <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <RiBookMarkedLine className="size-4" />
          </div>
          Beluga
        </Link>
        <LoginForm />
      </div>
    </div>
  )
}
