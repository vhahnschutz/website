import { business, hours } from '../lib/business'
import { createGoTo } from '../lib/navigation'

function Footer({ onNavigate, onOpenCookieSettings }) {
  const goTo = createGoTo(onNavigate)

  const link = (label, href) => (
    <li key={href}>
      <a href={href} onClick={goTo(href)}>
        {label}
      </a>
    </li>
  )

  return (
    <footer className="site-footer on-night">
      <div className="footer-columns">
        <div className="footer-brand">
          <img src="/logo.png" width="951" height="262" alt="RC Services Motoculture" />
          <p>
            Mécanicien espaces verts à Widensolen, distributeur de pièces
            détachées et accessoires en motoculture.
          </p>
        </div>

        <nav aria-label="Pages du site">
          <h2>Le site</h2>
          <ul>
            {link('Pièces et accessoires', '/pieces-accessoires')}
            {link('Entretien et réparation', '/entretien-reparation')}
            {link('Galerie', '/#images')}
            {link('Rendez-vous', '/rendez-vous')}
          </ul>
        </nav>

        <div>
          <h2>Nous joindre</h2>
          <ul>
            <li>
              <a href={business.phoneHref}>{business.phone}</a>
            </li>
            <li>
              <a href={`mailto:${business.email}`}>{business.email}</a>
            </li>
            <li>
              <a href={business.mapsUrl} target="_blank" rel="noreferrer">
                {business.address}
              </a>
            </li>
            <li>
              <a href={business.instagram} target="_blank" rel="noreferrer">
                Instagram
              </a>
            </li>
            <li>
              <a href={business.tiktok} target="_blank" rel="noreferrer">
                TikTok
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h2>Horaires</h2>
          <ul>
            {hours.map(([day, time]) => (
              <li className="footer-hours" key={day}>
                {day} : {time.toLowerCase()}
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label="Informations légales">
          <h2>Informations</h2>
          <ul>
            {link('Mentions légales', '/mentions-legales')}
            {link('Confidentialité', '/politique-confidentialite')}
            <li>
              <button
                type="button"
                onClick={() => {
                  onNavigate('/gestion-cookies')
                  onOpenCookieSettings()
                }}
              >
                Gestion des cookies
              </button>
            </li>
          </ul>
        </nav>
      </div>

      <p className="footer-bottom">
        © {new Date().getFullYear()} RC Services. Tous droits réservés.
      </p>
    </footer>
  )
}

export default Footer
