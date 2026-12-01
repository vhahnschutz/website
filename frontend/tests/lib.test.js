import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hoursSummary } from '../src/lib/business.js'
import { toFunctionError } from '../src/lib/functionError.js'
import { createGoTo } from '../src/lib/navigation.js'
import { fitWithin } from '../src/lib/photo.js'
import { isAdminUser } from '../src/lib/roles.js'
import { storagePath } from '../src/lib/storagePath.js'

test('user_metadata ne donne jamais le rôle admin', () => {
  assert.equal(isAdminUser({ user_metadata: { is_admin: true } }), false)
  assert.equal(isAdminUser({ app_metadata: { is_admin: 'true' } }), false)
  assert.equal(isAdminUser({ app_metadata: { is_admin: true } }), true)
  assert.equal(isAdminUser(null), false)
})

test('le chemin d’une photo est relatif à son bucket', () => {
  const base = 'https://x.supabase.co/storage/v1/object/public'
  assert.equal(storagePath(`${base}/sales/abc.jpg`, 'sales'), 'abc.jpg')
  assert.equal(storagePath(`${base}/gallery/a%20b.jpg?v=1`, 'gallery'), 'a b.jpg')
  assert.equal(storagePath(`${base}/gallery/abc.jpg`, 'sales'), null)
  assert.equal(storagePath(null, 'sales'), null)
})

test('le message de la fonction remplace celui de supabase-js', async (t) => {
  t.mock.method(console, 'error', () => {})
  const refusal = { context: { json: async () => ({ error: 'Créneau pris.' }) } }
  assert.equal((await toFunctionError(refusal, 'Repli')).message, 'Créneau pris.')

  const unreadable = { context: { json: async () => { throw new Error('html') } } }
  assert.equal((await toFunctionError(unreadable, 'Repli')).message, 'Repli')
  assert.equal((await toFunctionError(new Error('réseau'), 'Repli')).message, 'Repli')
})

test('createGoTo bloque le rechargement puis navigue', () => {
  const calls = []
  createGoTo((href) => calls.push(href))('/rendez-vous')({
    preventDefault: () => calls.push('prevented'),
  })
  assert.deepEqual(calls, ['prevented', '/rendez-vous'])
})

test('le résumé des horaires vient de la liste des horaires', () => {
  assert.equal(hoursSummary, 'Lundi à vendredi, 8h à 19h. Samedi sur rendez-vous.')
})

test('une grande photo est réduite sans être déformée ni agrandie', () => {
  assert.deepEqual(fitWithin(6000, 4000, 2000), { width: 2000, height: 1333 })
  assert.deepEqual(fitWithin(3024, 4032, 2000), { width: 1500, height: 2000 })
  assert.deepEqual(fitWithin(800, 600, 2000), { width: 800, height: 600 })
  assert.deepEqual(fitWithin(10000, 2, 2000), { width: 2000, height: 1 })
})
