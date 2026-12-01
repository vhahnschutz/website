import HeroVideo from '../components/HeroVideo'
import { hoursSummary } from '../lib/business'
import { createGoTo } from '../lib/navigation'

function HomePage({ onNavigate }) {
  const goTo = createGoTo(onNavigate)

  return (
    <section id="accueil" className="hero on-night">
      <HeroVideo />
      <div className="hero-content">
        <h1>
          <span>Réparation et pièces </span>
          <span>de motoculture </span>
          <span>à Widensolen</span>
        </h1>
        <p className="hero-intro">
          Atelier d’entretien, pièces détachées et accessoires pour particuliers
          et professionnels.
        </p>
        <div className="hero-actions">
          <a
            className="btn btn-primary"
            href="/pieces-accessoires"
            onClick={goTo('/pieces-accessoires')}
          >
            Voir la boutique
          </a>
          <a className="btn btn-outline" href="/#contact" onClick={goTo('/#contact')}>
            Demander un devis
          </a>
        </div>
        <p className="hero-hours">{hoursSummary}</p>
      </div>
    </section>
  )
}

export default HomePage
