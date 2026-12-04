import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { flushSync } from 'react-dom'

import {
  ThemeContext,
  type ResolvedTheme,
  type ThemePreference,
} from './theme-context'

const STORAGE_KEY = 'skilltrack-theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

interface ViewTransitionHandle {
  finished: Promise<void>
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => ViewTransitionHandle
}

function readStoredTheme(): ThemePreference {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === 'light' || value === 'dark' || value === 'system') {
      return value
    }
  } catch {
    // Ignore storage access errors
  }
  return 'system'
}

function getSystemTheme(): ResolvedTheme {
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

function setRootTheme(resolved: ResolvedTheme) {
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.style.colorScheme = resolved
}

function applyThemeWithoutFlicker(
  resolved: ResolvedTheme,
  suppressTransitions: boolean,
): (() => void) | undefined {
  const root = document.documentElement

  if (!suppressTransitions) {
    setRootTheme(resolved)
    return undefined
  }

  root.classList.add('theme-switching')
  setRootTheme(resolved)

  // Commit updated theme tokens before restoring element transitions.
  void window.getComputedStyle(root).backgroundColor
  if (document.body) {
    void window.getComputedStyle(document.body).backgroundColor
    document.body.animate([{ opacity: 0.92 }, { opacity: 1 }], {
      duration: 180,
      easing: 'ease-out',
    })
  }

  let frameTwo = 0
  const frameOne = window.requestAnimationFrame(() => {
    frameTwo = window.requestAnimationFrame(() => {
      root.classList.remove('theme-switching')
    })
  })

  return () => {
    window.cancelAnimationFrame(frameOne)
    if (frameTwo) {
      window.cancelAnimationFrame(frameTwo)
    }
    root.classList.remove('theme-switching')
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>(readStoredTheme)
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme)
  const prevResolvedRef = useRef<ResolvedTheme | null>(null)
  const skipNextLayoutSyncRef = useRef(false)

  const resolvedTheme: ResolvedTheme = theme === 'system' ? systemTheme : theme

  useLayoutEffect(() => {
    if (skipNextLayoutSyncRef.current) {
      skipNextLayoutSyncRef.current = false
      prevResolvedRef.current = resolvedTheme
      return undefined
    }

    const hasChanged =
      prevResolvedRef.current !== null &&
      prevResolvedRef.current !== resolvedTheme
    prevResolvedRef.current = resolvedTheme

    return applyThemeWithoutFlicker(resolvedTheme, hasChanged)
  }, [resolvedTheme])

  useEffect(() => {
    const mql = window.matchMedia(DARK_QUERY)
    const onChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light')
    }

    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  const setTheme = useCallback(
    (nextTheme: ThemePreference) => {
      try {
        if (nextTheme === 'system') {
          localStorage.removeItem(STORAGE_KEY)
        } else {
          localStorage.setItem(STORAGE_KEY, nextTheme)
        }
      } catch {
        // Ignore storage access errors
      }

      const nextResolved: ResolvedTheme =
        nextTheme === 'system' ? getSystemTheme() : nextTheme
      const prefersReducedMotion = window.matchMedia(
        REDUCED_MOTION_QUERY,
      ).matches
      const doc = document as DocumentWithViewTransition

      if (
        nextResolved === resolvedTheme ||
        prefersReducedMotion ||
        typeof doc.startViewTransition !== 'function'
      ) {
        setThemeState(nextTheme)
        return
      }

      const root = document.documentElement
      root.classList.add('theme-switching')

      const transition = doc.startViewTransition(() => {
        skipNextLayoutSyncRef.current = true
        flushSync(() => {
          setThemeState(nextTheme)
        })
        setRootTheme(nextResolved)
        prevResolvedRef.current = nextResolved
      })

      void transition.finished
        .catch(() => {
          // Ignore aborted transitions when rapidly toggling themes
        })
        .finally(() => {
          root.classList.remove('theme-switching')
        })
    },
    [resolvedTheme],
  )

  const contextValue = useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme],
  )

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  )
}
