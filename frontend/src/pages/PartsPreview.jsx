import { useEffect, useState } from 'react'
import PartCard from '../components/PartCard'
import { useReveal } from '../hooks/useReveal'
import { fetchSales } from '../lib/api'
import { createGoTo } from '../lib/navigation'

const previewCount = 4

function PartsPreview({ onNavigate, onReady }) {
  const [parts, setParts] = useState(null)
  const [hasFailed, setHasFailed] = useState(false)
  const [ref, revealClass] = useReveal()

  useEffect(() => {
    let isMounted = true

    fetchSales()
      .catch((error) => {
        console.error('Aperçu des pièces indisponible :', error)
        if (isMounted) {
          setHasFailed(true)
        }
        return []
      })
      .then((sales) => {
        if (isMounted) {
          setParts(sales.filter((sale) => !sale.is_sold).slice(0, previewCount))
          onReady()
        }
      })

    return () => {
      isMounted = false
    }
  }, [onReady])

  const goTo = createGoTo(onNavigate)

  return (
    <section ref={ref} id="services" className={`section ${revealClass}`}>
      <div className="section-head">
        <div>
          <h2>Pièces et accessoires en&nbsp;boutique</h2>
          <p className="lead">
            Pour entretenir et équiper tondeuses, tronçonneuses et matériel
            d’espaces verts.
          </p>
        </div>
        <a className="btn btn-outline" href="/pieces-accessoires" onClick={goTo('/pieces-accessoires')}>
          Voir toutes les pièces
        </a>
      </div>

      {parts === null && (
        <div className="part-grid is-compact" aria-hidden="true">
          {Array.from({ length: previewCount }, (_, index) => (
            <div className="skeleton part-skeleton" key={index} />
          ))}
        </div>
      )}

      {parts?.length > 0 && (
        <div className="part-grid is-compact">
          {parts.map((part) => (
            <PartCard part={part} key={part.id} />
          ))}
        </div>
      )}

      {parts?.length === 0 && (
        <p className="empty" role={hasFailed ? 'alert' : undefined}>
          {hasFailed && 'Les pièces n’ont pas pu être chargées. '}
          Pour une référence précise, appelez l’atelier ou envoyez un message.
        </p>
      )}
    </section>
  )
}

export default PartsPreview
