import { useMemo, useState } from 'react'
import AdminPlanner from '../components/appointments/AdminPlanner'
import AppointmentEditor from '../components/appointments/AppointmentEditor'
import BookingPanel from '../components/appointments/BookingPanel'
import DayPicker from '../components/appointments/DayPicker'
import WeekBar from '../components/appointments/WeekBar'
import { useAppointments } from '../hooks/useAppointments'
import { useNow } from '../hooks/useNow'
import { createAppointmentSlot, deleteAppointmentSlot } from '../lib/api'
import {
  addDays,
  buildWeekSlots,
  findAppointmentForSlot,
  getMonday,
  toLocalISOString,
} from '../lib/planning'

const sentMessage =
  'Votre demande a bien été envoyée. Vous recevrez un e-mail après validation par l’atelier.'

function AppointmentPage({ isAuthenticated = false }) {
  const {
    appointments,
    openSlots,
    isAdmin,
    isLoading,
    loadError,
    reload,
  } = useAppointments(isAuthenticated)
  const now = useNow()
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()))
  const [selectedDayIndex, setSelectedDayIndex] = useState(null)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [confirmation, setConfirmation] = useState('')
  const [adminWarning, setAdminWarning] = useState('')
  const [actionError, setActionError] = useState('')
  const [isTogglingSlot, setIsTogglingSlot] = useState(false)
  const [isSending, setIsSending] = useState(false)

  const week = useMemo(() => buildWeekSlots(weekStart), [weekStart])

  const openSlotsByTime = useMemo(
    () => new Map(openSlots.map((slot) => [new Date(slot.starts_at).getTime(), slot])),
    [openSlots],
  )
  const openSlotFor = (date) => openSlotsByTime.get(date.getTime())
  const appointmentFor = (date) => findAppointmentForSlot(appointments, date)

  // Côté atelier : ouvre ou ferme un créneau libre.
  const toggleOpenSlot = async (date) => {
    const openSlot = openSlotFor(date)
    setActionError('')
    setIsTogglingSlot(true)

    try {
      if (openSlot) {
        await deleteAppointmentSlot(openSlot.id)
      } else {
        await createAppointmentSlot({
          starts_at: toLocalISOString(date),
          duration_minutes: 60,
        })
      }
      await reload()
    } catch (error) {
      setActionError(error.message)
    } finally {
      setIsTogglingSlot(false)
    }
  }

  const selectSlot = (date) => {
    setActionError('')
    setConfirmation('')
    setAdminWarning('')

    if (!isAdmin) {
      setSelectedSlot(date)
      return
    }

    const appointment = appointmentFor(date)
    if (appointment) {
      setSelectedAppointment(appointment)
    } else {
      toggleOpenSlot(date)
    }
  }

  const planner = {
    isAdmin,
    isBusy: isTogglingSlot || isSending,
    now,
    selectedSlot,
    appointmentFor,
    openSlotFor,
    onSelect: selectSlot,
  }

  const shiftWeek = (days) => {
    setSelectedDayIndex(null)
    setWeekStart((current) => addDays(current, days))
  }

  const finishRequest = async () => {
    setSelectedSlot(null)
    setConfirmation(sentMessage)
    await reload()
  }

  const finishEdit = async (warning) => {
    await reload()
    setSelectedAppointment(null)
    setAdminWarning(warning)
  }

  const dayPicker = (
    <DayPicker
      week={week}
      selectedDayIndex={selectedDayIndex}
      onSelectDay={setSelectedDayIndex}
      planner={planner}
      isLoading={isLoading}
    />
  )
  const error = actionError || loadError

  return (
    <section className="section">
      <div className="booking-intro">
        <h1>Rendez-vous à l’atelier</h1>
        <p className="lead">
          {isAdmin
            ? 'Ouvrez ou fermez les créneaux, et cliquez sur une demande pour la traiter.'
            : 'Choisissez un créneau ouvert par l’atelier. Chaque demande est confirmée par e-mail.'}
        </p>
      </div>

      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      {isAdmin && adminWarning && (
        <p className="alert" role="alert">
          {adminWarning}
        </p>
      )}

      <div className={isAdmin ? undefined : 'booking'}>
        <div>
          <WeekBar weekStart={weekStart} onShift={shiftWeek} />

          {isLoading && (
            <p className="empty" role="status">
              Chargement du planning.
            </p>
          )}

          {isAdmin ? (
            <>
              <AdminPlanner week={week} planner={planner} />
              <div className="planner-mobile">{dayPicker}</div>
            </>
          ) : (
            dayPicker
          )}
        </div>

        {!isAdmin && (
          <BookingPanel
            selectedSlot={selectedSlot}
            confirmation={confirmation}
            isSending={isSending}
            onSendingChange={setIsSending}
            onSent={finishRequest}
            onBack={() => setSelectedSlot(null)}
          />
        )}
      </div>

      {isAdmin && selectedAppointment && (
        <AppointmentEditor
          key={selectedAppointment.id}
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          onSaved={finishEdit}
        />
      )}
    </section>
  )
}

export default AppointmentPage
