import { test } from 'vitest'
import assert from 'node:assert/strict'
import {
  decimalInputProps,
  formatDateTime,
  formatIsoDay,
  formatScanTime,
  addDays,
  isIsoDay,
  parseIsoDay,
  parseTimeOfDay,
} from './format.js'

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

test('formatIsoDay: the local day as YYYY-MM-DD', () => {
  assert.equal(formatIsoDay(new Date(2026, 0, 5, 23, 59)), '2026-01-05')
})

test('formatScanTime: YYYY-MM-DD HH:MM in local time, empty when missing or unreadable', () => {
  assert.equal(formatScanTime(new Date(2026, 11, 28, 8, 2, 59).toISOString()), '2026-12-28 08:02')
  assert.equal(formatScanTime(null), '')
  assert.equal(formatScanTime(''), '')
  assert.equal(formatScanTime('not a date'), '')
})

test('ISO days: parsed as local dates, impossible days rejected, days added across month ends', () => {
  const date = parseIsoDay('2026-08-31')
  assert.deepEqual([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()], [2026, 7, 31, 0])
  assert.ok(isIsoDay('2026-02-28'))
  assert.ok(isIsoDay('2028-02-29'))
  assert.ok(!isIsoDay('2026-02-29'))
  assert.ok(!isIsoDay('2026-02-31'))
  assert.ok(!isIsoDay('2026-13-01'))
  assert.ok(!isIsoDay('26-1-1'))
  assert.ok(!isIsoDay(undefined))
  assert.equal(formatIsoDay(addDays(new Date(2026, 11, 31), 1)), '2027-01-01')
  assert.equal(formatIsoDay(addDays(new Date(2026, 2, 1), -1)), '2026-02-28')
})

test('parseTimeOfDay: 00:00 to 23:59 only, never rolled over past midnight', () => {
  assert.equal(parseTimeOfDay('00:00'), '00:00')
  assert.equal(parseTimeOfDay('07:35'), '07:35')
  assert.equal(parseTimeOfDay(' 7:35 '), '07:35', 'one hour digit and padding are fine')
  assert.equal(parseTimeOfDay('23:59'), '23:59')
  for (const bad of ['25:99', '24:00', '12:60', '9:5x', 'abc', '', '0735', '7:5', '123:00', null, undefined]) {
    assert.equal(parseTimeOfDay(bad), null, String(bad))
  }
})
