import { useCallback, useEffect, useState } from 'react'
import Icon from '../components/Icon'
import Modal from '../components/Modal'
import {
  createGalleryImage,
  deleteGalleryImage,
  fetchGalleryImages,
} from '../lib/api'
import { useAdminStatus } from '../hooks/useAdminStatus'
import { useReveal } from '../hooks/useReveal'

const initialFormData = {
  title: '',
  photo: null,
}

const visibleGalleryCount = 6

function GalleryPage({ isAuthenticated = false, onReady }) {
  const [ref, revealClass] = useReveal()
  const [galleryImages, setGalleryImages] = useState([])
  const [activeIndex, setActiveIndex] = useState(null)
  const isAdmin = useAdminStatus(isAuthenticated)
  const [formData, setFormData] = useState(initialFormData)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const activeImage = activeIndex === null ? null : galleryImages[activeIndex]
  const visibleGalleryImages = galleryImages.slice(0, visibleGalleryCount)

  useEffect(() => {
    let isMounted = true

    fetchGalleryImages()
      .then((images) => {
        if (isMounted) {
          setGalleryImages(images)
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

  const reloadGallery = async () => {
    setGalleryImages(await fetchGalleryImages())
    setError('')
  }

  useEffect(() => {
    if (!isLoading && onReady) {
      onReady()
    }
  }, [isLoading, onReady])

  const showPreviousImage = useCallback(() => {
    setActiveIndex((currentIndex) =>
      currentIndex === 0 ? galleryImages.length - 1 : currentIndex - 1,
    )
  }, [galleryImages.length])

  const showNextImage = useCallback(() => {
    setActiveIndex((currentIndex) =>
      currentIndex === galleryImages.length - 1 ? 0 : currentIndex + 1,
    )
  }, [galleryImages.length])

  useEffect(() => {
    if (activeIndex === null) {
      return undefined
    }

    const onKeyDown = (event) => {
      if (galleryImages.length < 2) {
        return
      }

      if (event.key === 'ArrowLeft') {
        showPreviousImage()
      }

      if (event.key === 'ArrowRight') {
        showNextImage()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIndex, galleryImages.length, showNextImage, showPreviousImage])

  const updateField = (event) => {
    const { name, value, files } = event.target
    setError('')
    setFormData((currentData) => ({
      ...currentData,
      [name]: files ? files[0] ?? null : value,
    }))
  }

  const submitImage = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    setIsSaving(true)
    setError('')

    try {
      await createGalleryImage(formData)
      setFormData(initialFormData)
      form.reset()
      setIsEditorOpen(false)
      await reloadGallery()
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setIsSaving(false)
    }
  }

  const removeImage = async (image) => {
    if (!window.confirm(`Supprimer la photo "${image.title}" ?`)) {
      return
    }

    setError('')
    setIsSaving(true)
    try {
      await deleteGalleryImage(image.id)
      setActiveIndex(null)
      await reloadGallery()
    } catch (deleteError) {
      setError(deleteError.message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section ref={ref} id="images" className={`section ${revealClass}`}>
      <div className="section-head">
        <h2>Interventions en images</h2>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            aria-expanded={isEditorOpen}
            onClick={() => setIsEditorOpen((isOpen) => !isOpen)}
          >
            {isEditorOpen ? 'Fermer' : 'Ajouter une photo'}
          </button>
        )}
      </div>

      {isAdmin && isEditorOpen && (
        <form className="form gallery-admin" onSubmit={submitImage}>
          <label className="field">
            <span>Titre</span>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={updateField}
              maxLength="160"
              required
            />
            <span className="field-hint">
              {formData.title.length}/160 caractères
            </span>
          </label>

          <label className="field">
            <span>Photo</span>
            <input
              type="file"
              name="photo"
              accept="image/jpeg,image/png,image/webp"
              onChange={updateField}
              required
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? 'Ajout en cours' : 'Publier la photo'}
          </button>
        </form>
      )}

      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      {isLoading && (
        <div className="gallery-grid" aria-hidden="true">
          {[1, 2].map((item) => (
            <div className="gallery-item" key={item}>
              <div className="skeleton" style={{ height: 'clamp(220px, 26vw, 380px)' }} />
            </div>
          ))}
        </div>
      )}

      {!isLoading && !error && galleryImages.length === 0 && (
        <p className="empty">Les photos des interventions arrivent ici.</p>
      )}

      {visibleGalleryImages.length > 0 && (
        <>
          <div className="gallery-grid">
            {visibleGalleryImages.map((image, index) => (
              <article className="gallery-item" key={image.id}>
                <button
                  type="button"
                  className="gallery-card"
                  aria-label={`Agrandir : ${image.title}`}
                  onClick={() => setActiveIndex(index)}
                >
                  <img src={image.photo_url} alt="" loading="lazy" decoding="async" />
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    onClick={() => removeImage(image)}
                    disabled={isSaving}
                  >
                    Supprimer
                  </button>
                )}
              </article>
            ))}
          </div>

          {galleryImages.length > visibleGalleryCount && (
            <div className="gallery-more">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setActiveIndex(visibleGalleryCount)}
              >
                Voir les {galleryImages.length} photos
              </button>
            </div>
          )}
        </>
      )}

      {activeImage && (
        <Modal
          className="modal lightbox on-night"
          aria-label={activeImage.title}
          closeLabel="Fermer la galerie"
          onClose={() => setActiveIndex(null)}
        >
          {galleryImages.length > 1 && (
            <button
              type="button"
              className="icon-btn"
              aria-label="Image précédente"
              onClick={showPreviousImage}
            >
              <Icon name="previous" size={32} />
            </button>
          )}

          <figure>
            <img src={activeImage.photo_url} alt={activeImage.title} decoding="async" />
            <figcaption>
              <span>{activeImage.title}</span>
              <span>
                {activeIndex + 1} / {galleryImages.length}
              </span>
            </figcaption>
          </figure>

          {galleryImages.length > 1 && (
            <button
              type="button"
              className="icon-btn lightbox-next"
              aria-label="Image suivante"
              onClick={showNextImage}
            >
              <Icon name="next" size={32} />
            </button>
          )}

          {isAdmin && (
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-small btn-danger-solid"
                onClick={() => removeImage(activeImage)}
                disabled={isSaving}
              >
                Supprimer la photo
              </button>
            </div>
          )}
        </Modal>
      )}
    </section>
  )
}

export default GalleryPage
