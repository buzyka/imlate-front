import { test } from 'vitest'
import assert from 'node:assert/strict'
import { STATUS_ORDER, getStatusText, getStatusType } from './visit-status.js'

test('maps each status to the fixed design-system colour and label', () => {
  assert.equal(getStatusType('signed_in'), 'success')
  assert.equal(getStatusText('signed_in'), 'Signed in')
  assert.equal(getStatusType('signed_out'), 'warning')
  assert.equal(getStatusText('signed_out'), 'Signed out')
  assert.equal(getStatusType('not_signed'), 'info')
  assert.equal(getStatusText('not_signed'), 'Not signed')
})

test('falls back to not signed for unknown or missing values', () => {
  for (const value of [undefined, null, '', 'unknown', 'toString']) {
    assert.equal(getStatusType(value), 'info')
    assert.equal(getStatusText(value), 'Not signed')
  }
})

test('orders signed in before signed out before not signed', () => {
  assert.deepEqual(STATUS_ORDER, { signed_in: 1, signed_out: 2, not_signed: 3 })
  assert.ok(Object.isFrozen(STATUS_ORDER))
})
