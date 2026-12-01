import { describeSlot, formatDate } from '../../lib/planning'

function SlotButton({ day, slot, planner, isCompact = false }) {
  const { isAdmin, isBusy, now, selectedSlot, appointmentFor, openSlotFor } = planner
  const hour = slot.getHours()
  const { label, stateClass, isDisabled } = describeSlot({
    appointment: appointmentFor(slot),
    isOpen: Boolean(openSlotFor(slot)),
    isAdmin,
    isPast: slot.getTime() < now,
  })
  const isSelected = selectedSlot?.getTime() === slot.getTime()

  return (
    <button
      type="button"
      className={`slot ${stateClass}${isSelected ? ' is-selected' : ''}`}
      aria-pressed={isAdmin ? undefined : isSelected}
      aria-label={`${day.dayLabel} ${formatDate(slot)}, ${hour}h à ${hour + 1}h, ${label}`}
      disabled={isBusy || isDisabled}
      onClick={() => planner.onSelect(slot)}
    >
      {isCompact ? (
        <span>{label}</span>
      ) : (
        <>
          <strong>{hour}h00</strong>
          <span>{isSelected ? 'Choisi' : label}</span>
        </>
      )}
    </button>
  )
}

export default SlotButton
