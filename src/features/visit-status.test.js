import { test } from 'vitest'
import assert from 'node:assert/strict'
import { getStatusRowClass, getStatusText, getStatusType } from './visit-status.js'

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

test('gives the row wash of the status, unknown as not signed', () => {
  const values = ['signed_in', 'signed_out', 'not_signed', undefined, 'unknown']
  assert.deepEqual(values.map(getStatusRowClass), [
    'signed-in-row',
    'signed-out-row',
    'not-signed-row',
    'not-signed-row',
    'not-signed-row',
  ])
})
