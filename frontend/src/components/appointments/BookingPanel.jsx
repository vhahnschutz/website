import { useEffect, useRef } from 'react'
import BookingForm from './BookingForm'
import { useFormValues } from '../../hooks/useFormValues'
import { requestAppointment } from '../../lib/api'
import { formatSlot, toLocalISOString } from '../../lib/planning'

const emptyRequest = {
  title: 'Demande de rendez-vous',
  customer_name: '',
  customer_email: '',
  customer_phone: '',
  notes: '',
  privacyAccepted: false,
  website: '',
}

// Le brouillon reste ici : changer de créneau n'efface pas la saisie.
function BookingPanel({
  selectedSlot,
  confirmation,
  isSending,
  onSendingChange,
  onSent,
  onBack,
}) {
  const [values, updateField, setValues] = useFormValues(emptyRequest)
  const panelRef = useRef(null)

  // Sur petit écran, le formulaire est sous les créneaux.
  useEffect(() => {
    if (selectedSlot && window.matchMedia('(max-width: 1060px)').matches) {
      panelRef.current?.scrollIntoView({ block: 'start' })
    }
  }, [selectedSlot])

  const send = async (captchaToken) => {
    onSendingChange(true)

    try {
      await requestAppointment({
        ...values,
        scheduled_at: toLocalISOString(selectedSlot),
        captchaToken,
      })
      setValues(emptyRequest)
      await onSent()
    } finally {
      onSendingChange(false)
    }
  }

  return (
    <aside className="booking-panel" ref={panelRef} aria-live="polite">
      <h2 className="booking-title">
        {selectedSlot ? formatSlot(selectedSlot) : 'Votre demande'}
      </h2>

      {confirmation && (
        <p className="notice" role="status">
          {confirmation}
        </p>
      )}

      {!selectedSlot && !confirmation && (
        <p>
          Choisissez un jour puis un créneau disponible. Le point vert
          signale les jours ouverts.
        </p>
      )}

      {selectedSlot && (
        <BookingForm
          values={values}
          onChange={updateField}
          isSending={isSending}
          onSubmit={send}
          onBack={onBack}
        />
      )}
    </aside>
  )
}

export default BookingPanel
