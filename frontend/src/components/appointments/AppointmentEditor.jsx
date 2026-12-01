import { useState } from 'react'
import AppointmentFields from './AppointmentFields'
import Modal from '../Modal'
import { useFormValues } from '../../hooks/useFormValues'
import {
  cancelAppointment,
  updateAppointment,
  validateAppointment,
} from '../../lib/api'
import {
  formatDuration,
  formatLongDate,
  getStatusLabel,
  toDateTimeLocalValue,
  toLocalISOString,
} from '../../lib/planning'

function toFormValues(appointment) {
  return {
    title: appointment.title,
    customer_name: appointment.customer_name ?? '',
    customer_email: appointment.customer_email ?? '',
    customer_phone: appointment.customer_phone ?? '',
    scheduled_at: toDateTimeLocalValue(new Date(appointment.scheduled_at)),
    duration_minutes: appointment.duration_minutes ?? 60,
    notes: appointment.notes ?? '',
  }
}

function toPayload(values) {
  const date = new Date(values.scheduled_at)
  if (Number.isNaN(date.getTime())) {
    throw new Error('Indiquez une date et une heure.')
  }

  return {
    ...values,
    scheduled_at: toLocalISOString(date),
    duration_minutes: Number(values.duration_minutes),
  }
}

function AppointmentEditor({ appointment, onClose, onSaved }) {
  const [values, updateField] = useFormValues(() => toFormValues(appointment))
  const [error, setError] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false)

  const run = async (action) => {
    setError('')
    setIsUpdating(true)

    try {
      await onSaved(await action())
    } catch (actionError) {
      setError(actionError.message)
      setIsUpdating(false)
    }
  }

  const save = (event) => {
    event.preventDefault()
    run(async () => {
      await updateAppointment(appointment.id, toPayload(values))
      return ''
    })
  }

  const validate = () => run(async () => {
    const saved = await validateAppointment(appointment.id, toPayload(values))
    return saved.email_sent === false
      ? 'Rendez-vous validé, mais l’e-mail de confirmation n’est pas parti. Prévenez le client.'
      : ''
  })

  const cancel = () => {
    setIsConfirmingCancel(false)
    run(async () => {
      await cancelAppointment(appointment.id)
      return ''
    })
  }

  return (
    <>
      <Modal
        aria-labelledby="appointment-modal-title"
        onClose={() => !isUpdating && onClose()}
      >
        <h2 id="appointment-modal-title">Modifier le rendez-vous</h2>
        <p className="appointment-date">
          {formatLongDate(values.scheduled_at)}{' '}
          ({formatDuration(values.duration_minutes)}),{' '}
          {getStatusLabel(appointment.status).toLowerCase()}
        </p>

        <form className="form" onSubmit={save}>
          <AppointmentFields values={values} onChange={updateField}>
            <label className="field">
              <span>Créneau</span>
              <input
                type="datetime-local"
                name="scheduled_at"
                value={values.scheduled_at}
                onChange={updateField}
                required
              />
            </label>

            <label className="field">
              <span>Durée (minutes)</span>
              <input
                type="number"
                name="duration_minutes"
                value={values.duration_minutes}
                onChange={updateField}
                min="60"
                step="60"
                required
              />
            </label>
          </AppointmentFields>

          {error && (
            <p className="alert form-wide" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary form-wide"
            disabled={isUpdating}
          >
            Enregistrer les modifications
          </button>
        </form>

        <div className="modal-actions">
          {appointment.status !== 'confirmed' && (
            <button
              type="button"
              className="btn btn-outline"
              disabled={isUpdating}
              onClick={validate}
            >
              Valider le rendez-vous
            </button>
          )}
          <button
            type="button"
            className="btn btn-danger"
            disabled={isUpdating || appointment.status === 'cancelled'}
            onClick={() => {
              setError('')
              setIsConfirmingCancel(true)
            }}
          >
            Annuler le rendez-vous
          </button>
        </div>
      </Modal>

      {isConfirmingCancel && (
        <Modal
          className="modal modal-narrow"
          role="alertdialog"
          aria-labelledby="cancel-confirmation-title"
          aria-describedby="cancel-confirmation-description"
          onClose={() => setIsConfirmingCancel(false)}
        >
          <h2 id="cancel-confirmation-title">Annuler ce rendez-vous ?</h2>
          <p id="cancel-confirmation-description">
            Le rendez-vous du {formatLongDate(appointment.scheduled_at)} sera
            supprimé définitivement et ses créneaux seront rouverts.
          </p>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setIsConfirmingCancel(false)}
            >
              Garder le rendez-vous
            </button>
            <button type="button" className="btn btn-danger-solid" onClick={cancel}>
              Confirmer l’annulation
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

export default AppointmentEditor
