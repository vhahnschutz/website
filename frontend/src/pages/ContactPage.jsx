import { useRef, useState } from 'react'
import HCaptcha from '@hcaptcha/react-hcaptcha'
import { sendContactMessage } from '../lib/api'
import { business, hours } from '../lib/business'
import { useReveal } from '../hooks/useReveal'
import { createGoTo } from '../lib/navigation'

const reasons = [
  'Entretien et réparation',
  'Pièces détachées et accessoires',
  'Renseignements',
  'Problème lié au site',
  'Autre demande',
]

const initialFormData = {
  name: '',
  phone: '',
  email: '',
  service: reasons[0],
  message: '',
  privacyAccepted: false,
  website: '',
}

function ContactPage({ onNavigate }) {
  const [ref, revealClass] = useReveal()
  const [formData, setFormData] = useState(initialFormData)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const hcaptchaRef = useRef(null)

  const updateField = (event) => {
    const { checked, name, type, value } = event.target
    setFormData((currentData) => ({
      ...currentData,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const sendEmail = async (event) => {
    event.preventDefault()
    setStatus('')
    setError('')
    setIsSubmitting(true)

    try {
      await sendContactMessage({ ...formData, captchaToken })
      setStatus('Votre demande a bien été envoyée.')
      setFormData(initialFormData)
      setCaptchaToken('')
      hcaptchaRef.current?.resetCaptcha()
    } catch (sendError) {
      setError(sendError.message)
      setCaptchaToken('')
      hcaptchaRef.current?.resetCaptcha()
    } finally {
      setIsSubmitting(false)
    }
  }

  const goTo = createGoTo(onNavigate)

  return (
    <section
      ref={ref}
      id="contact"
      className={`section section-surface contact ${revealClass}`}
    >
      <div>
        <h2>Contact et horaires</h2>
        <div className="contact-links">
          <a className="text-link" href={business.phoneHref}>
            {business.phone}
          </a>
          <a className="text-link" href={`mailto:${business.email}`}>
            {business.email}
          </a>
          <a
            className="text-link"
            href={business.mapsUrl}
            target="_blank"
            rel="noreferrer"
          >
            {business.address}
          </a>
        </div>

        <dl className="hours">
          {hours.map(([day, time]) => (
            <div key={day}>
              <dt>{day}</dt>
              <dd>{time}</dd>
            </div>
          ))}
        </dl>

        <a className="btn btn-outline" href="/rendez-vous" onClick={goTo('/rendez-vous')}>
          Prendre rendez-vous
        </a>
      </div>

      <form className="form" onSubmit={sendEmail}>
        <label className="field">
          <span>Nom</span>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={updateField}
            autoComplete="name"
            required
          />
        </label>

        <label className="field">
          <span>Téléphone</span>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={updateField}
            autoComplete="tel"
            required
          />
        </label>

        <label className="field form-wide">
          <span>E-mail</span>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={updateField}
            autoComplete="email"
            required
          />
        </label>

        <label className="field form-wide">
          <span>Motif</span>
          <select name="service" value={formData.service} onChange={updateField}>
            {reasons.map((reason) => (
              <option key={reason}>{reason}</option>
            ))}
          </select>
        </label>

        <label className="honeypot" aria-hidden="true">
          <span>Site web</span>
          <input
            type="text"
            name="website"
            value={formData.website}
            onChange={updateField}
            autoComplete="off"
            tabIndex="-1"
          />
        </label>

        <label className="field form-wide">
          <span>Message</span>
          <textarea
            name="message"
            value={formData.message}
            onChange={updateField}
            rows="6"
            required
          />
        </label>

        <label className="check form-wide">
          <input
            type="checkbox"
            name="privacyAccepted"
            checked={formData.privacyAccepted}
            onChange={updateField}
            required
          />
          <span>
            J’ai lu et j’accepte la{' '}
            <a
              className="text-link"
              href="/politique-confidentialite"
              onClick={goTo('/politique-confidentialite')}
            >
              politique de confidentialité
            </a>
            .
          </span>
        </label>

        <div className="captcha form-wide">
          <HCaptcha
            ref={hcaptchaRef}
            sitekey={import.meta.env.VITE_HCAPTCHA_SITE_KEY}
            onVerify={(token) => setCaptchaToken(token)}
            onExpire={() => setCaptchaToken('')}
            onError={() => setCaptchaToken('')}
          />
        </div>

        {status && (
          <p className="notice form-wide" role="status">
            {status}
          </p>
        )}

        {error && (
          <p className="alert form-wide" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="btn btn-primary"
          disabled={isSubmitting || !captchaToken}
        >
          {isSubmitting ? 'Envoi en cours' : 'Envoyer la demande'}
        </button>
      </form>
    </section>
  )
}

export default ContactPage
