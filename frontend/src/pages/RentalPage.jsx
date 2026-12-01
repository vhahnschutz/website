import { useEffect, useMemo, useState } from 'react'
import Modal from '../components/Modal'
import PartCard from '../components/PartCard'
import { useAdminStatus } from '../hooks/useAdminStatus'
import { createSale, deleteSale, fetchSales, updateSale } from '../lib/api'
import { createGoTo } from '../lib/navigation'

const initialSaleForm = {
  title: '',
  description: '',
  price: '',
  photo: null,
  is_sold: false,
}

function RentalPage({ isAuthenticated = false, onNavigate }) {
  const [search, setSearch] = useState('')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [sales, setSales] = useState([])
  const isAdmin = useAdminStatus(isAuthenticated)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [editingSale, setEditingSale] = useState(null)
  const [saleForm, setSaleForm] = useState(initialSaleForm)

  useEffect(() => {
    let isMounted = true

    fetchSales()
      .then((salesData) => {
        if (isMounted) {
          setSales(salesData)
        }
      })
      .catch((loadError) => {
        if (isMounted) {
          setError(loadError.message)
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    return sales.filter((item) => {
      if (onlyAvailable && item.is_sold) {
        return false
      }

      return [item.title, item.description, item.price]
        .join(' ')
        .toLowerCase()
        .includes(normalizedSearch)
    })
  }, [onlyAvailable, sales, search])

  const openCreateEditor = () => {
    setEditingSale(null)
    setSaleForm(initialSaleForm)
    setFormError('')
    setIsEditorOpen(true)
  }

  const openEditEditor = (sale) => {
    setEditingSale(sale)
    setSaleForm({
      title: sale.title,
      description: sale.description,
      price: sale.price,
      photo: null,
      is_sold: sale.is_sold,
    })
    setFormError('')
    setIsEditorOpen(true)
  }

  const closeEditor = () => {
    if (isSaving) {
      return
    }

    setIsEditorOpen(false)
    setEditingSale(null)
    setSaleForm(initialSaleForm)
    setFormError('')
  }

  const updateField = (event) => {
    const { checked, files, name, type, value } = event.target
    setSaleForm((currentForm) => ({
      ...currentForm,
      [name]:
        type === 'checkbox'
          ? checked
          : type === 'file'
            ? files?.[0] ?? null
            : value,
    }))
  }

  const saveSale = async (event) => {
    event.preventDefault()
    setFormError('')
    setIsSaving(true)

    try {
      const savedSale = editingSale
        ? await updateSale(editingSale.id, saleForm)
        : await createSale(saleForm)

      setSales((currentSales) =>
        editingSale
          ? currentSales.map((sale) =>
              sale.id === savedSale.id ? savedSale : sale,
            )
          : [savedSale, ...currentSales],
      )
      setIsEditorOpen(false)
      setEditingSale(null)
      setSaleForm(initialSaleForm)
    } catch (saveError) {
      setFormError(saveError.message)
    } finally {
      setIsSaving(false)
    }
  }

  const removeSale = async (sale) => {
    const confirmed = window.confirm(`Supprimer "${sale.title}" ?`)

    if (!confirmed) {
      return
    }

    setError('')

    try {
      await deleteSale(sale.id)
      setSales((currentSales) =>
        currentSales.filter((currentSale) => currentSale.id !== sale.id),
      )
    } catch (deleteError) {
      setError(deleteError.message)
    }
  }

  const goTo = createGoTo(onNavigate)

  const count = filteredItems.length
  const countLabel = count > 1 ? `${count} pièces affichées` : `${count} pièce affichée`

  return (
    <section className="section">
      <div className="shop-head">
        <div>
          <h1>Pièces et accessoires de motoculture</h1>
          <p className="lead">
            Disponibles à l’atelier de Widensolen. Une référence manque ?
            Demandez-la.
          </p>
        </div>

        <div className="shop-tools">
          <label className="field">
            <span>Rechercher une pièce</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Lame, bougie, chaîne"
            />
          </label>
          {isAdmin && (
            <button type="button" className="btn btn-primary" onClick={openCreateEditor}>
              Ajouter une pièce
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      {isLoading && (
        <div className="part-grid" aria-hidden="true">
          {[1, 2, 3, 4].map((item) => (
            <div className="skeleton part-skeleton" key={item} />
          ))}
        </div>
      )}

      {!isLoading && !(error && sales.length === 0) && (
        <>
          <div className="shop-bar">
            <span role="status">{countLabel}</span>
            <label className="check">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(event) => setOnlyAvailable(event.target.checked)}
              />
              Disponibles seulement
            </label>
          </div>

          <div className="part-grid">
            {filteredItems.map((item) => (
              <PartCard part={item} key={item.id} headingLevel="h2" showDescription>
                {isAdmin ? (
                  <div className="part-actions">
                    <button
                      type="button"
                      className="btn btn-small btn-outline"
                      onClick={() => openEditEditor(item)}
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      className="btn btn-small btn-danger"
                      onClick={() => removeSale(item)}
                    >
                      Supprimer
                    </button>
                  </div>
                ) : (
                  !item.is_sold && (
                    <a className="text-link" href="/#contact" onClick={goTo('/#contact')}>
                      Demander cette pièce
                    </a>
                  )
                )}
              </PartCard>
            ))}
          </div>

          {count === 0 && (
            <p className="empty">
              {sales.length === 0
                ? 'Aucune pièce en vente pour le moment. Appelez l’atelier pour une référence précise.'
                : 'Aucune pièce ne correspond à cette recherche.'}
            </p>
          )}
        </>
      )}

      {isAdmin && isEditorOpen && (
        <Modal aria-labelledby="sale-editor-title" onClose={closeEditor}>
          <h2 id="sale-editor-title">
            {editingSale ? 'Modifier une pièce' : 'Ajouter une pièce'}
          </h2>

          <form className="form" onSubmit={saveSale}>
            <label className="field">
              <span>Titre</span>
              <input
                type="text"
                name="title"
                value={saleForm.title}
                onChange={updateField}
                required
              />
            </label>

            <label className="field">
              <span>Prix (€)</span>
              <input
                type="number"
                name="price"
                value={saleForm.price}
                onChange={updateField}
                min="0"
                step="0.01"
                required
              />
            </label>

            <label className="field form-wide">
              <span>Description</span>
              <textarea
                name="description"
                value={saleForm.description}
                onChange={updateField}
                rows="5"
                required
              />
            </label>

            <label className="field form-wide">
              <span>Photo</span>
              <input
                type="file"
                name="photo"
                accept="image/jpeg,image/png,image/webp"
                onChange={updateField}
                required={!editingSale}
              />
            </label>

            <label className="check form-wide">
              <input
                type="checkbox"
                name="is_sold"
                checked={saleForm.is_sold}
                onChange={updateField}
              />
              <span>Marquer comme vendu</span>
            </label>

            {formError && (
              <p className="alert form-wide" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary form-wide"
              disabled={isSaving}
            >
              {isSaving ? 'Enregistrement en cours' : 'Enregistrer la pièce'}
            </button>
          </form>
        </Modal>
      )}
    </section>
  )
}

export default RentalPage
