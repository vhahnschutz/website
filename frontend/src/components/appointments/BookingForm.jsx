import { useRef, useState } from 'react'
import HCaptcha from '@hcaptcha/react-hcaptcha'
import AppointmentFields from './AppointmentFields'

// Le jeton vit avec le widget : les deux apparaissent et disparaissent
// ensemble, quel que soit le créneau choisi entre-temps.
function BookingForm({ values, onChange, isSending, onSubmit, onBack }) {
  const [captchaToken, setCaptchaToken] = useState('')
  const [error, setError] = useState('')
  const hcaptchaRef = useRef(null)

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    try {
      await onSubmit(captchaToken)
    } catch (submitError) {
      setError(submitError.message)
      // Un jeton ne sert qu'une fois.
      setCaptchaToken('')
      hcaptchaRef.current?.resetCaptcha()
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <AppointmentFields values={values} onChange={onChange} />

      <label className="honeypot" aria-hidden="true">
        <span>Site web</span>
        <input
          type="text"
          name="website"
          value={values.website}
          onChange={onChange}
          autoComplete="off"
          tabIndex="-1"
        />
      </label>

      <label className="check">
        <input
          type="checkbox"
          name="privacyAccepted"
          checked={values.privacyAccepted}
          onChange={onChange}
          required
        />
        <span>
          J’accepte la{' '}
          {/* Nouvel onglet : la saisie en cours est conservée. */}
          <a
            className="text-link"
            href="/politique-confidentialite"
            target="_blank"
            rel="noreferrer"
          >
            politique de confidentialité
          </a>
          .
        </span>
      </label>

      <div className="captcha">
        <HCaptcha
          ref={hcaptchaRef}
          sitekey={import.meta.env.VITE_HCAPTCHA_SITE_KEY}
          onVerify={(token) => setCaptchaToken(token)}
          onExpire={() => setCaptchaToken('')}
          onError={() => setCaptchaToken('')}
        />
      </div>

      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="btn btn-primary"
        disabled={isSending || !captchaToken}
      >
        {isSending ? 'Envoi en cours' : 'Demander ce créneau'}
      </button>
      <button
        type="button"
        className="btn btn-outline"
        disabled={isSending}
        onClick={onBack}
      >
        Choisir un autre créneau
      </button>
    </form>
  )
}

export default BookingForm
