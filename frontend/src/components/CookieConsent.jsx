import { useState } from 'react'
import Modal from './Modal'

const storageKey = 'rt-cookie-notice-seen'

function CookieConsent({ isPanelOpen, onClosePanel, onOpenPanel }) {
  const [isBannerVisible, setIsBannerVisible] = useState(
    () => localStorage.getItem(storageKey) !== 'true',
  )

  const acknowledge = () => {
    localStorage.setItem(storageKey, 'true')
    setIsBannerVisible(false)
  }

  return (
    <>
      {isBannerVisible && (
        <section className="cookie-banner" aria-label="Information cookies">
          <h2>Cookies</h2>
          <p>
            Ce site n’utilise pas de cookies non essentiels. La gestion des
            cookies reste accessible en bas de page.
          </p>
          <div className="cookie-actions">
            <button
              type="button"
              className="btn btn-small btn-primary"
              onClick={acknowledge}
            >
              J’ai compris
            </button>
            <button
              type="button"
              className="btn btn-small btn-outline"
              onClick={onOpenPanel}
            >
              Gérer
            </button>
          </div>
        </section>
      )}

      {isPanelOpen && (
        <Modal
          className="modal modal-narrow"
          aria-labelledby="cookie-panel-title"
          closeLabel="Fermer la gestion des cookies"
          onClose={onClosePanel}
        >
          <h2 id="cookie-panel-title">Aucun cookie non essentiel n’est utilisé</h2>
          <p>
            Le site ne dépose pas de cookie publicitaire, de cookie de mesure
            d’audience ni de traceur de réseau social. Seuls les éléments
            strictement nécessaires au fonctionnement du site peuvent être
            utilisés.
          </p>
          <div className="cookie-setting">
            <div>
              <h3>Cookies nécessaires</h3>
              <p>Indispensables au fonctionnement du site.</p>
            </div>
            <span className="badge badge-ok">Actifs</span>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-primary" onClick={onClosePanel}>
              Fermer
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

export default CookieConsent
