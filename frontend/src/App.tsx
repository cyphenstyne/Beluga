import { useEffect, useState } from 'react'
import { HeroSection } from './components/hero/HeroSection'
import { Navbar, type AppRoute } from './components/Navbar'
import { SignInPage } from './components/SignInPage'

function getInitialRoute(): AppRoute {
  return window.location.pathname === '/signin' ? '/signin' : '/'
}

/**
 * Root application view for www.beluga.app.
 */
export function App() {
  const [route, setRoute] = useState<AppRoute>(getInitialRoute)

  useEffect(() => {
    const handlePopState = () => {
      setRoute(getInitialRoute())
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const navigate = (nextRoute: AppRoute) => {
    if (nextRoute !== route) {
      window.history.pushState({}, '', nextRoute)
      setRoute(nextRoute)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }

  return (
    <>
      <Navbar currentRoute={route} onNavigate={navigate} />
      {route === '/signin' ? (
        <SignInPage onNavigate={navigate} />
      ) : (
        <HeroSection />
      )}
    </>
  )
}

export default App
