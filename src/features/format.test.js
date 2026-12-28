import { test } from 'vitest'
import assert from 'node:assert/strict'
import { decimalInputProps, formatDateTime } from './format.js'

test('formatDateTime: day first with seconds, as in the UI kit', () => {
  assert.equal(formatDateTime(new Date(2026, 8, 25, 14, 19, 56)), '25/09/2026, 14:19:56')
  assert.equal(formatDateTime(new Date(2026, 8, 25, 14, 19, 56).toISOString()), '25/09/2026, 14:19:56')
})

test('formatDateTime: empty for a missing, zero or unreadable date', () => {
  for (const value of [undefined, null, '', '0001-01-01T00:00:00Z', 'not a date']) {
    assert.equal(formatDateTime(value), '', String(value))
  }
})

test('decimalInputProps: shows the rounded value with a dot and reads a comma as a dot', () => {
  const { formatter, parser } = decimalInputProps
  assert.equal(formatter('1.8'), '1.8')
  assert.equal(formatter(''), '')
  assert.equal(formatter(undefined), '')
  assert.equal(parser('2,5'), '2.5')
  assert.equal(parser('2.5'), '2.5')
  assert.equal(parser(''), '')
  assert.equal(parser('abc'), '')
  assert.equal(parser('2.5s'), '2.5')
})
