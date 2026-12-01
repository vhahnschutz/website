import SlotButton from './SlotButton'
import { formatDate, getWeekDayIndex, isSameDay } from '../../lib/planning'

// Un jour à la fois : vue visiteur, et vue admin sur petit écran.
function DayPicker({ week, selectedDayIndex, onSelectDay, planner, isLoading }) {
  const { isAdmin, now, appointmentFor, openSlotFor } = planner

  const hasOpenSlot = (day) => day.slots.some((slot) => (
    slot.getTime() >= now && openSlotFor(slot) && !appointmentFor(slot)
  ))

  // Sans choix du visiteur : le premier jour ouvert, sinon aujourd'hui.
  const firstOpenDayIndex = week.findIndex(hasOpenSlot)
  const shownDayIndex = selectedDayIndex
    ?? (!isAdmin && firstOpenDayIndex >= 0
      ? firstOpenDayIndex
      : getWeekDayIndex(new Date(now)))
  const shownDay = week[shownDayIndex]
  const shownSlots = isAdmin ? shownDay.slots : shownDay.slots.filter(openSlotFor)

  return (
    <>
      <div className="day-tabs" role="group" aria-label="Choisir un jour">
        {week.map((day, dayIndex) => {
          const isSelected = dayIndex === shownDayIndex

          return (
            <button
              type="button"
              className={[
                'day-tab',
                isSelected ? 'is-selected' : '',
                isSameDay(day.date, new Date(now)) ? 'is-today' : '',
                hasOpenSlot(day) ? 'has-open' : '',
              ].filter(Boolean).join(' ')}
              key={day.dayLabel}
              aria-pressed={isSelected}
              aria-label={`${day.dayLabel} ${formatDate(day.date)}`}
              onClick={() => onSelectDay(dayIndex)}
            >
              <span>{day.dayLabel.slice(0, 3)}</span>
              <strong>{day.date.getDate()}</strong>
            </button>
          )
        })}
      </div>

      {shownSlots.length > 0 ? (
        <div className="slot-grid">
          {shownSlots.map((slot) => (
            <SlotButton
              key={slot.getTime()}
              day={shownDay}
              slot={slot}
              planner={planner}
            />
          ))}
        </div>
      ) : (
        !isLoading && (
          <p className="empty">
            {firstOpenDayIndex >= 0
              ? 'Aucun créneau ouvert ce jour. Les jours ouverts portent un point vert.'
              : 'Aucun créneau ouvert cette semaine. Passez à la semaine suivante ou appelez l’atelier.'}
          </p>
        )
      )}
    </>
  )
}

export default DayPicker
