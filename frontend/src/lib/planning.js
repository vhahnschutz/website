// Calculs du planning : fonctions pures, sans React ni réseau.

export const openingHours = Array.from({ length: 11 }, (_, index) => index + 8)

const weekDays = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']

export function addDays(date, count) {
  const result = new Date(date)
  result.setDate(result.getDate() + count)
  return result
}

export function getMonday(date) {
  const start = new Date(date)
  const day = start.getDay() || 7
  start.setDate(start.getDate() - day + 1)
  start.setHours(0, 0, 0, 0)
  return start
}

export function getWeekDayIndex(date) {
  return (date.getDay() || 7) - 1
}

export function isSameDay(firstDate, secondDate) {
  return firstDate.toDateString() === secondDate.toDateString()
}

export function buildWeekSlots(weekStart) {
  return weekDays.map((dayLabel, dayIndex) => {
    const day = addDays(weekStart, dayIndex)

    return {
      dayLabel,
      date: day,
      slots: openingHours.map((hour) => {
        const slotDate = new Date(day)
        slotDate.setHours(hour, 0, 0, 0)
        return slotDate
      }),
    }
  })
}

// Heure locale avec son décalage, par exemple 2026-12-02T09:00:00+01:00.
export function toLocalISOString(date) {
  const offset = -date.getTimezoneOffset()
  const sign = offset >= 0 ? '+' : '-'
  const pad = (value) => String(Math.floor(Math.abs(value))).padStart(2, '0')

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    + `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
    + `${sign}${pad(offset / 60)}:${pad(offset % 60)}`
}

// Valeur attendue par un champ datetime-local.
export function toDateTimeLocalValue(date) {
  return toLocalISOString(date).slice(0, 16)
}

export function formatDate(value) {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
  }).format(new Date(value))
}

// Chaîne vide pour une date incomplète : Intl lèverait une exception.
export function formatLongDate(value) {
  const date = new Date(value)
  if (!value || Number.isNaN(date.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function formatSlot(date) {
  const day = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date)

  return `${day.charAt(0).toUpperCase()}${day.slice(1)} à ${date.getHours()}h00`
}

export function formatDuration(minutes = 60) {
  const hours = Number(minutes) / 60
  if (hours === 1) {
    return '1 heure'
  }

  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} heures`
}

export function getStatusLabel(status) {
  if (status === 'confirmed') {
    return 'Confirmé'
  }

  if (status === 'cancelled') {
    return 'Annulé'
  }

  return 'En attente'
}

export function findAppointmentForSlot(appointments, slotDate) {
  return appointments.find((appointment) => {
    const startsAt = new Date(appointment.scheduled_at)
    const endsAt = new Date(
      startsAt.getTime() + (appointment.duration_minutes ?? 60) * 60000,
    )
    return slotDate >= startsAt && slotDate < endsAt
  })
}

// Libellé, apparence et disponibilité d'une case du planning.
export function describeSlot({ appointment, isOpen, isAdmin, isPast }) {
  if (appointment) {
    return {
      label: isAdmin ? getStatusLabel(appointment.status) : 'Réservé',
      stateClass: `is-${appointment.status}`,
      isDisabled: isPast || !isAdmin,
    }
  }

  if (isOpen) {
    return {
      label: isAdmin ? 'Fermer' : isPast ? 'Passé' : 'Disponible',
      stateClass: 'is-open',
      isDisabled: isPast,
    }
  }

  return {
    label: isAdmin ? 'Ouvrir' : 'Indisponible',
    stateClass: 'is-closed',
    isDisabled: isPast || !isAdmin,
  }
}
