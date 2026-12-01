import { useCallback, useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import CookieConsent from './components/CookieConsent'
import Footer from './components/Footer'
import ConnectionPage from './pages/ConnectionPage'
import Header from './components/Header'
import AppointmentPage from './pages/AppointmentPage'
import ContactPage from './pages/ContactPage'
import GalleryPage from './pages/GalleryPage'
import HomePage from './pages/HomePage'
import LegalPage from './pages/LegalPage'
import RentalPage from './pages/RentalPage'
import PartsPreview from './pages/PartsPreview'
import RepairPage from './pages/RepairPage'
import WorkshopPreview from './pages/WorkshopPreview'

const routes = {
  '/': 'home',
  '/entretien-reparation': 'repair',
  '/pieces-accessoires': 'rental',
  '/location-materiel': 'rental',
  '/mentions-legales': 'legal',
  '/politique-confidentialite': 'privacy',
  '/gestion-cookies': 'cookies',
  '/connexion': 'connection',
  '/rendez-vous': 'appointments',
}

const siteName = 'RC Services, motoculture à Widensolen'
const pageTitles = {
  home: 'Réparation et pièces de motoculture à Widensolen | RC Services',
  repair: `Entretien et réparation | ${siteName}`,
  rental: `Pièces et accessoires | ${siteName}`,
  legal: `Mentions légales | ${siteName}`,
  privacy: `Politique de confidentialité | ${siteName}`,
  cookies: `Gestion des cookies | ${siteName}`,
  connection: `Accès à l’atelier | ${siteName}`,
  appointments: `Rendez-vous à l’atelier | ${siteName}`,
}

function getCurrentRoute() {
  return routes[window.location.pathname] ?? 'home'
}

function scrollToTarget(target) {
  const headerHeight =
    document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0
  const extraSpacing = 16
  const targetTop =
    target.getBoundingClientRect().top + window.scrollY - headerHeight - extraSpacing

  window.scrollTo({
    top: Math.max(targetTop, 0),
    behavior: 'smooth',
  })
}

function App() {
  const [route, setRoute] = useState(getCurrentRoute)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isGalleryReady, setIsGalleryReady] = useState(false)
  const [arePartsReady, setArePartsReady] = useState(false)
  const [isCookiePanelOpen, setIsCookiePanelOpen] = useState(false)
  const [pendingScrollHash, setPendingScrollHash] = useState(
    () => window.location.hash || null,
  )

  const onPartsReady = useCallback(() => setArePartsReady(true), [])
  const onGalleryReady = useCallback(() => setIsGalleryReady(true), [])
  const isHomeReady = isGalleryReady && arePartsReady

  useEffect(() => {
    document.title = pageTitles[route]
  }, [route])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(Boolean(session))
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(Boolean(session))
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const onPopState = () => {
      const nextRoute = getCurrentRoute()
      setRoute(nextRoute)
      if (nextRoute !== 'home') {
        setIsGalleryReady(false)
        setArePartsReady(false)
      }
      setPendingScrollHash(window.location.hash || null)
    }

    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = (path) => {
    window.history.pushState({}, '', path)
    const nextRoute = getCurrentRoute()
    const nextHash = window.location.hash || null
    setRoute(nextRoute)
    setPendingScrollHash(nextHash)

    if (nextRoute !== route) {
      setIsGalleryReady(false)
      setArePartsReady(false)
    }

    if (!nextHash) {
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      })
    }
  }

  useEffect(() => {
    if (!pendingScrollHash) {
      return
    }

    if (
      route === 'home'
      && ['#images', '#contact'].includes(pendingScrollHash)
      && !isHomeReady
    ) {
      return
    }

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const target = document.querySelector(pendingScrollHash)

        if (target) {
          scrollToTarget(target)
          setPendingScrollHash(null)
        }
      })
    })
  }, [isHomeReady, pendingScrollHash, route])

  const handleLoginSuccess = () => {
    setIsAuthenticated(true)
    navigate('/')
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setIsAuthenticated(false)
    navigate('/')
  }

  return (
    <>
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <Header
        isAuthenticated={isAuthenticated}
        onLogout={handleLogout}
        onNavigate={navigate}
        currentRoute={route}
      />
      <main id="contenu" tabIndex="-1">
        {route === 'connection' && (
          <ConnectionPage onLoginSuccess={handleLoginSuccess} />
        )}
        {route === 'home' && (
          <div className="home">
            <HomePage onNavigate={navigate} />
            <PartsPreview onNavigate={navigate} onReady={onPartsReady} />
            <WorkshopPreview onNavigate={navigate} />
            <GalleryPage isAuthenticated={isAuthenticated} onReady={onGalleryReady} />
            <ContactPage onNavigate={navigate} />
          </div>
        )}
        {route === 'appointments' && (
          <AppointmentPage isAuthenticated={isAuthenticated} />
        )}
        {route === 'repair' && <RepairPage onNavigate={navigate} />}
        {route === 'rental' && (
          <RentalPage isAuthenticated={isAuthenticated} onNavigate={navigate} />
        )}
        {route === 'legal' && <LegalPage page="legal" />}
        {route === 'privacy' && <LegalPage page="privacy" />}
        {route === 'cookies' && (
          <LegalPage
            page="cookies"
            onOpenCookieSettings={() => setIsCookiePanelOpen(true)}
          />
        )}
      </main>
      <Footer
        onNavigate={navigate}
        onOpenCookieSettings={() => setIsCookiePanelOpen(true)}
      />
      <CookieConsent
        isPanelOpen={isCookiePanelOpen}
        onClosePanel={() => setIsCookiePanelOpen(false)}
        onOpenPanel={() => setIsCookiePanelOpen(true)}
      />
    </>
  )
}

export default App
