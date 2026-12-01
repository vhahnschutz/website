import workshopPhoto from '../assets/photos/atelier-lame.webp'
import Icon from '../components/Icon'
import { useReveal } from '../hooks/useReveal'
import { repairedMachines, revisionTasks } from '../lib/business'
import { createGoTo } from '../lib/navigation'

function WorkshopPreview({ onNavigate }) {
  const [workshopRef, workshopReveal] = useReveal()
  const [machinesRef, machinesReveal] = useReveal()

  const goTo = createGoTo(onNavigate)

  return (
    <>
      <section ref={workshopRef} className={`home-workshop ${workshopReveal}`}>
        <img
          src={workshopPhoto}
          width="1280"
          height="853"
          alt="Affûtage d’une lame de tondeuse sur l’établi"
          loading="lazy"
        />
        <div>
          <h2>Révision complète à&nbsp;l’atelier</h2>
          <p className="lead">
            Une révision régulière évite les pannes, garde une coupe propre et
            prépare la machine avant la saison ou l’hivernage.
          </p>
          <ul className="rule-list">
            {revisionTasks.map((task) => (
              <li key={task}>
                <Icon name="check" />
                {task}
              </li>
            ))}
          </ul>
          <a
            className="btn btn-outline"
            href="/entretien-reparation"
            onClick={goTo('/entretien-reparation')}
          >
            Voir les prestations
          </a>
        </div>
      </section>

      <section
        ref={machinesRef}
        className={`section home-machines on-night ${machinesReveal}`}
      >
        <div>
          <h2>Machines réparées</h2>
          <p>
            En cas de panne, la machine est contrôlée pour trouver l’origine du
            problème et remplacer la pièce quand c’est possible.
          </p>
          <a className="btn btn-outline" href="/#contact" onClick={goTo('/#contact')}>
            Demander un devis
          </a>
        </div>
        <ul>
          {repairedMachines.map((machine) => (
            <li key={machine}>
              <span>{machine}</span>
              <Icon name="next" />
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

export default WorkshopPreview
