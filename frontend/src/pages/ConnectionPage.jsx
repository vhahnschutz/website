import { useEffect, useState } from 'react'
import partsPhoto from '../assets/photos/pieces-etabli.webp'
import { loginAdmin } from '../lib/api'
import { supabase } from '../lib/supabase'

const initialFormData = {
  email: '',
  password: '',
}

function ConnectionPage({ onLoginSuccess }) {
  const [formData, setFormData] = useState(initialFormData)
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        onLoginSuccess()
      }
    }).finally(() => setIsCheckingSession(false))
  }, [onLoginSuccess])

  const updateField = (event) => {
    const { name, value } = event.target
    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }))
  }

  const submitLogin = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await loginAdmin(formData)
      setFormData(initialFormData)
      onLoginSuccess()
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="login on-night">
      <img src={partsPhoto} width="1536" height="1024" alt="" />

      <div className="login-panel" aria-live="polite">
        <h1>Accès à l’atelier</h1>

        {isCheckingSession ? (
          <p className="lead">Vérification de la session.</p>
        ) : (
          <>
            <p className="lead">
              Pièces, rendez-vous et galerie se gèrent depuis cet espace.
            </p>

            <form className="form" onSubmit={submitLogin}>
              <label className="field">
                <span>E-mail</span>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={updateField}
                  autoComplete="username"
                  required
                />
              </label>

              <label className="field">
                <span>Mot de passe</span>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={updateField}
                  autoComplete="current-password"
                  required
                />
              </label>

              {error && (
                <p className="alert" role="alert">
                  {error}
                </p>
              )}

              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? 'Connexion en cours' : 'Se connecter'}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  )
}

export default ConnectionPage
