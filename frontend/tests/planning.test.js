import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  buildWeekSlots,
  describeSlot,
  findAppointmentForSlot,
  formatDuration,
  formatLongDate,
  formatSlot,
  getMonday,
  getStatusLabel,
  getWeekDayIndex,
  isSameDay,
  openingHours,
  toDateTimeLocalValue,
  toLocalISOString,
} from '../src/lib/planning.js'

// Les tests tournent avec TZ=Europe/Paris (voir package.json).

test('la semaine commence le lundi, y compris depuis un dimanche', () => {
  const monday = getMonday(new Date(2026, 11, 6, 15, 30))
  assert.equal(toDateTimeLocalValue(monday), '2026-11-30T00:00')
  assert.equal(getWeekDayIndex(new Date(2026, 11, 6)), 6)
})

test('le planning couvre 7 jours, de 8h à 18h, malgré le changement d’heure', () => {
  const week = buildWeekSlots(new Date(2026, 2, 23))
  assert.equal(week.length, 7)
  for (const day of week) {
    assert.deepEqual(day.slots.map((slot) => slot.getHours()), openingHours)
  }
})

test('toLocalISOString garde le décalage d’hiver et d’été', () => {
  assert.equal(toLocalISOString(new Date(2026, 11, 2, 9)), '2026-12-02T09:00:00+01:00')
  assert.equal(toLocalISOString(new Date(2026, 6, 2, 9)), '2026-07-02T09:00:00+02:00')
})

test('formatLongDate ne plante pas sur une date incomplète', () => {
  assert.equal(formatLongDate(''), '')
  assert.equal(formatLongDate('abc'), '')
  assert.match(formatLongDate('2026-12-02T09:00'), /2026/)
})

test('libellés de date, de durée et de statut', () => {
  assert.equal(formatSlot(new Date(2026, 11, 2, 9)), 'Mercredi 2 décembre à 9h00')
  assert.equal(formatDuration(60), '1 heure')
  assert.equal(formatDuration('120'), '2 heures')
  assert.equal(formatDuration(90), '1.5 heures')
  assert.equal(getStatusLabel('confirmed'), 'Confirmé')
  assert.equal(getStatusLabel('cancelled'), 'Annulé')
  assert.equal(getStatusLabel('pending'), 'En attente')
  assert.equal(isSameDay(new Date(2026, 11, 2, 8), new Date(2026, 11, 2, 18)), true)
})

test('un rendez-vous de 2h occupe deux cases, pas la suivante', () => {
  const appointment = { scheduled_at: '2026-12-02T08:00:00+00:00', duration_minutes: 120 }
  const at = (hour) => findAppointmentForSlot([appointment], new Date(2026, 11, 2, hour))
  assert.equal(at(8), undefined)
  assert.equal(at(9), appointment)
  assert.equal(at(10), appointment)
  assert.equal(at(11), undefined)
})

test('le visiteur ne peut cliquer qu’un créneau ouvert et à venir', () => {
  const visitor = { isAdmin: false, isPast: false }
  assert.equal(describeSlot({ ...visitor, isOpen: true }).isDisabled, false)
  assert.equal(describeSlot({ ...visitor, isOpen: false }).isDisabled, true)
  assert.equal(describeSlot({ ...visitor, isOpen: true, isPast: true }).label, 'Passé')
  assert.deepEqual(
    describeSlot({ ...visitor, isOpen: true, appointment: { status: 'pending' } }),
    { label: 'Réservé', stateClass: 'is-pending', isDisabled: true },
  )
})

test('l’atelier peut ouvrir, fermer et traiter les cases à venir', () => {
  const admin = { isAdmin: true, isPast: false }
  assert.equal(describeSlot({ ...admin, isOpen: false }).label, 'Ouvrir')
  assert.equal(describeSlot({ ...admin, isOpen: true }).label, 'Fermer')
  assert.equal(
    describeSlot({ ...admin, appointment: { status: 'confirmed' } }).isDisabled,
    false,
  )
  assert.equal(describeSlot({ ...admin, isPast: true, isOpen: false }).isDisabled, true)
})
