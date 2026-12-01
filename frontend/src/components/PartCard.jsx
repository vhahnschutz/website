import Icon from './Icon'

const priceFormat = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
})

function PartCard({ part, children, headingLevel: Heading = 'h3', showDescription = false }) {
  return (
    <article className="part-card">
      <div className="part-image">
        {part.photo_url ? (
          <img src={part.photo_url} alt="" loading="lazy" decoding="async" />
        ) : (
          <Icon name="package" />
        )}
      </div>
      <div className="part-text">
        <Heading>{part.title}</Heading>
        {showDescription && <p>{part.description}</p>}
        <div className="part-meta">
          <span className="price">{priceFormat.format(Number(part.price))}</span>
          <span className={part.is_sold ? 'badge badge-off' : 'badge badge-ok'}>
            {part.is_sold ? 'Vendu' : 'Disponible'}
          </span>
        </div>
      </div>
      {children}
    </article>
  )
}

export default PartCard
