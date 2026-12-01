import { useEffect, useState } from 'react'
import Icon from './Icon'
import { business } from '../lib/business'
import { createGoTo } from '../lib/navigation'

const links = [
  ['Pièces', '/pieces-accessoires', 'rental'],
  ['Atelier', '/entretien-reparation', 'repair'],
  ['Galerie', '/#images'],
  ['Contact', '/#contact'],
]

// Vrai tant que le héros sombre de l'accueil passe sous l'en-tête.
function useOverHero(currentRoute) {
  const [isOver, setIsOver] = useState(true)

  useEffect(() => {
    const hero = document.querySelector('.hero')
    if (!hero) {
      return undefined
    }

    const observer = new IntersectionObserver(
      ([entry]) => setIsOver(entry.isIntersecting),
      { rootMargin: '0px 0px -85% 0px' },
    )
    observer.observe(hero)
    return () => observer.disconnect()
  }, [currentRoute])

  return currentRoute === 'home' && isOver
}

// Vrai en haut de page : l'en-tête laisse alors voir la vidéo.
function useAtTop() {
  const [isAtTop, setIsAtTop] = useState(() => window.scrollY < 24)

  useEffect(() => {
    const onScroll = () => setIsAtTop(window.scrollY < 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return isAtTop
}

function Header({ currentRoute, isAuthenticated, onLogout, onNavigate }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const isOverHero = useOverHero(currentRoute)
  const isAtTop = useAtTop()
  const isNight = isMenuOpen || isOverHero || currentRoute === 'connection'
  const isClear = currentRoute === 'home' && isAtTop && !isMenuOpen
  const headerClass = ['site-header', isNight && 'on-night', isClear && 'is-clear']
    .filter(Boolean)
    .join(' ')

  useEffect(() => {
    if (!isMenuOpen) {
      return undefined
    }

    const close = () => setIsMenuOpen(false)
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        close()
      }
    }
    const wide = window.matchMedia('(min-width: 961px)')

    document.body.classList.add('has-modal')
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('popstate', close)
    wide.addEventListener('change', close)

    return () => {
      document.body.classList.remove('has-modal')
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('popstate', close)
      wide.removeEventListener('change', close)
    }
  }, [isMenuOpen])

  const goTo = createGoTo((href) => {
    setIsMenuOpen(false)
    onNavigate(href)
  })

  const logout = () => {
    setIsMenuOpen(false)
    onLogout()
  }

  const accountLink = (className) =>
    isAuthenticated ? (
      <button type="button" className={className} onClick={logout}>
        {className === 'mobile-menu-link' && <Icon name="user" />}
        Se déconnecter
      </button>
    ) : (
      <a className={className} href="/connexion" onClick={goTo('/connexion')}>
        {className === 'mobile-menu-link' && <Icon name="user" />}
        Se connecter
      </a>
    )

  return (
    <>
      <header className={headerClass}>
        <a
          className="brand"
          href="/"
          aria-label="RC Services, accueil"
          onClick={goTo('/')}
        >
          <img src="/logo.png" width="951" height="262" alt="" />
        </a>

        <nav className="main-nav" aria-label="Navigation principale">
          {links.map(([label, href, route]) => (
            <a
              key={href}
              href={href}
              aria-current={route && route === currentRoute ? 'page' : undefined}
              onClick={goTo(href)}
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="header-actions">
          <a className="header-link header-phone" href={business.phoneHref}>
            {business.phone}
          </a>
          {accountLink('header-link')}
          <a
            className="btn btn-small btn-primary"
            href="/rendez-vous"
            onClick={goTo('/rendez-vous')}
          >
            <span className="label-wide">Prendre rendez-vous</span>
            <span className="label-narrow">Rendez-vous</span>
          </a>
          <button
            type="button"
            className="icon-btn menu-toggle"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <Icon name={isMenuOpen ? 'close' : 'menu'} />
          </button>
        </div>
      </header>

      {isMenuOpen && (
        <div className="mobile-menu on-night" id="mobile-menu">
          <nav aria-label="Menu mobile">
            <a href="/" onClick={goTo('/')}>
              Accueil
            </a>
            {links.map(([label, href]) => (
              <a key={href} href={href} onClick={goTo(href)}>
                {label}
              </a>
            ))}
            <a href="/rendez-vous" onClick={goTo('/rendez-vous')}>
              Rendez-vous
            </a>
          </nav>
          {accountLink('mobile-menu-link')}
          <a className="mobile-menu-link" href={business.phoneHref}>
            <Icon name="phone" />
            {business.phone}
          </a>
        </div>
      )}
    </>
  )
}

export default Header
