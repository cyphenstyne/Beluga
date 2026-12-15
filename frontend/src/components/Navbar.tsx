import { useEffect, useRef, useState } from 'react'

export type AppRoute = '/' | '/signin'

interface NavbarProps {
  currentRoute: AppRoute
  onNavigate: (route: AppRoute) => void
}

const MENU_ITEMS = [
  { label: 'Courses', id: 'courses' },
  { label: 'Course Providers', id: 'course-providers' },
  { label: 'Skills', id: 'skills' },
  { label: 'Roles', id: 'roles' },
] as const

/**
 * Top navigation bar blending into the #d5d6da background with a left hamburger menu
 * and a right-aligned white pill Sign In button.
 */
export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return

    const handlePointerDown = (event: PointerEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  const handleMenuItemClick = () => {
    setMenuOpen(false)
    if (currentRoute !== '/') {
      onNavigate('/')
    }
  }

  return (
    <header className="fixed top-0 right-0 left-0 z-50 bg-gradient-to-b from-[#d5d6da] via-[#d5d6da]/80 to-transparent">
      <nav
        aria-label="Primary navigation"
        className="flex w-full items-center justify-between px-6 py-5 sm:px-10"
      >
        <div ref={menuContainerRef} className="relative">
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="beluga-nav-menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-zinc-900 transition-colors duration-200 hover:bg-zinc-900/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            <span className="flex w-5 flex-col items-center justify-center gap-1.5">
              <span
                className={`block h-[1.75px] w-5 rounded-full bg-current transition-transform duration-200 ${
                  menuOpen ? 'translate-y-[7.75px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-[1.75px] w-5 rounded-full bg-current transition-opacity duration-200 ${
                  menuOpen ? 'opacity-0' : 'opacity-100'
                }`}
              />
              <span
                className={`block h-[1.75px] w-5 rounded-full bg-current transition-transform duration-200 ${
                  menuOpen ? '-translate-y-[7.75px] -rotate-45' : ''
                }`}
              />
            </span>
          </button>

          {menuOpen && (
            <div
              id="beluga-nav-menu"
              role="menu"
              className="absolute top-14 left-0 w-72 rounded-3xl border border-zinc-900/15 bg-[#d5d6da]/90 p-3 shadow-xl shadow-zinc-900/10 backdrop-blur-md"
            >
              {MENU_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  onClick={handleMenuItemClick}
                  className="flex w-full cursor-pointer items-center justify-between rounded-2xl px-5 py-3.5 text-left text-base font-medium text-zinc-900 transition-colors duration-150 hover:bg-zinc-900/10"
                >
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          aria-current={currentRoute === '/signin' ? 'page' : undefined}
          onClick={() => {
            setMenuOpen(false)
            onNavigate('/signin')
          }}
          className="cursor-pointer rounded-full border border-zinc-900/10 bg-white px-5 py-2 text-sm font-medium text-[#1e1e24] shadow-xs transition-colors duration-200 hover:bg-[#1e1e24] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e1e24]"
        >
          Sign In
        </button>
      </nav>
    </header>
  )
}
