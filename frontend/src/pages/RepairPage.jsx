import enginePhoto from '../assets/photos/moteur-ouvert.webp'
import trimmerPhoto from '../assets/photos/atelier-taille-haie.webp'
import Icon from '../components/Icon'
import { repairedMachines, revisionTasks } from '../lib/business'
import { createGoTo } from '../lib/navigation'

const services = [
  {
    title: 'Révision',
    text: 'Pour éviter les pannes, garder une coupe propre et préparer la machine avant la saison ou l’hivernage.',
    items: revisionTasks,
  },
  {
    title: 'Réparation',
    text: 'La machine est contrôlée pour identifier l’origine du problème et remplacer les pièces quand cela est possible.',
    items: repairedMachines,
  },
]

function RepairPage({ onNavigate }) {
  const goTo = createGoTo(onNavigate)

  return (
    <>
      <section className="workshop-hero">
        <div>
          <h1>Entretien et réparation de motoculture</h1>
          <p className="lead">
            Révision, diagnostic et réparation de matériels d’espaces verts,
            pour les particuliers comme les professionnels.
          </p>
          <a className="btn btn-primary" href="/rendez-vous" onClick={goTo('/rendez-vous')}>
            Choisir un créneau
          </a>
        </div>
        <img
          src={trimmerPhoto}
          width="1024"
          height="1024"
          alt="Huilage d’un taille-haie sur l’établi"
        />
      </section>

      <section className="section section-surface workshop-services">
        {services.map((service) => (
          <div key={service.title}>
            <h2>{service.title}</h2>
            <p className="lead">{service.text}</p>
            <ul className="rule-list">
              {service.items.map((item) => (
                <li key={item}>
                  <Icon name="check" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="workshop-help on-night">
        <div>
          <h2>Une machine ne démarre plus ?</h2>
          <p className="lead">
            Batterie faible, bougie usée, filtre encrassé, lame abîmée ou
            problème moteur : une vérification rapide permet souvent de savoir
            quoi faire avant de remplacer le matériel.
          </p>
          <a className="btn btn-primary" href="/#contact" onClick={goTo('/#contact')}>
            Demander un devis
          </a>
        </div>
        <img
          src={enginePhoto}
          width="1024"
          height="1024"
          alt="Moteur thermique ouvert"
          loading="lazy"
        />
      </section>
    </>
  )
}

export default RepairPage
