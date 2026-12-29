import { test } from 'vitest'
import assert from 'node:assert/strict'

import { toActivityRow, visitorMeta } from './visitor-activity.js'

const at = new Date(2026, 11, 28, 8, 2).toISOString()

test('a terminal track shows the terminal name, or Unknown terminal for scans without one', () => {
  assert.deepEqual(toActivityRow({ id: 1, created_at: at, source: { type: 'terminal', name: 'Main gate' } }), {
    id: 1,
    time: '2026-12-28 08:02',
    manual: false,
    source: 'Main gate',
    reason: '',
  })
  assert.equal(
    toActivityRow({ id: 2, created_at: at, source: { type: 'terminal', name: null } }).source,
    'Unknown terminal',
  )
  assert.equal(
    toActivityRow({ id: 3, created_at: at, source: { type: 'terminal', name: '  ' } }).source,
    'Unknown terminal',
  )
})

test('a manual track is marked manual, with who added it and the reason', () => {
  assert.deepEqual(
    toActivityRow({ id: 4, created_at: at, source: { type: 'manual', name: 'Admin User', reason: 'Forgot the card' } }),
    { id: 4, time: '2026-12-28 08:02', manual: true, source: 'by Admin User', reason: 'Forgot the card' },
  )
})

test('a manual track without a reason or an author still reads as manual', () => {
  const row = toActivityRow({ id: 5, created_at: at, source: { type: 'manual', name: null, reason: null } })

  assert.equal(row.manual, true)
  assert.equal(row.source, '')
  assert.equal(row.reason, 'No reason given')
})

test('anything that is not a terminal track counts as manual', () => {
  assert.equal(toActivityRow({ id: 6, created_at: at, source: { type: 'something new' } }).manual, true)
  assert.equal(toActivityRow({ id: 7, created_at: at }).manual, true)
})

test('the visitor line shows the form group and the visitor type', () => {
  assert.equal(visitorMeta({ form_group: '6 A', is_student: true }), '6 A · Student: Yes')
  assert.equal(visitorMeta({ form_group: null, is_student: false }), '— · Student: No')
})
