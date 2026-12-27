import { test } from 'vitest'
import assert from 'node:assert/strict'
import {
  buildAttendanceRequestBody,
  capRange,
  formatRange,
  getRangePreset,
  matchRangePreset,
} from './attendance-query.js'

// a Wednesday
const NOW = new Date(2026, 11, 23, 15, 30)

test('range presets: today, Monday to Sunday of this week, the whole month', () => {
  assert.deepEqual(getRangePreset('day', NOW), { from: '2026-12-23', to: '2026-12-23' })
  assert.deepEqual(getRangePreset('week', NOW), { from: '2026-12-21', to: '2026-12-27' })
  assert.deepEqual(getRangePreset('month', NOW), { from: '2026-12-01', to: '2026-12-31' })
  assert.deepEqual(
    getRangePreset('week', new Date(2026, 11, 27)),
    { from: '2026-12-21', to: '2026-12-27' },
    'Sunday ends the week',
  )
})

test('a range matches its preset, anything else is custom', () => {
  assert.equal(matchRangePreset({ from: '2026-12-21', to: '2026-12-27' }, NOW), 'week')
  assert.equal(matchRangePreset({ from: '2026-12-23', to: '2026-12-23' }, NOW), 'day')
  assert.equal(matchRangePreset({ from: '2026-12-22', to: '2026-12-27' }, NOW), 'custom')
})

test('formatRange uses "to", not a dash', () => {
  assert.equal(formatRange({ from: '2026-08-31', to: '2026-09-06' }), '2026-08-31 to 2026-09-06')
})

test('capRange keeps 45 days and says when it cut the range', () => {
  assert.deepEqual(capRange({ from: '2026-01-01', to: '2026-02-14' }), {
    from: '2026-01-01',
    to: '2026-02-14',
    capped: false,
  })
  assert.deepEqual(capRange({ from: '2026-01-01', to: '2026-03-31' }), {
    from: '2026-01-01',
    to: '2026-02-14',
    capped: true,
  })
})

test('the request: capped range, shared filters without status, form group over grade', () => {
  const filters = { type: true, status: 'signed_in', grades: [9], formGroups: [' 9 A '], surname: ' love ' }
  const body = buildAttendanceRequestBody({
    range: { from: '2026-01-01', to: '2026-03-31' },
    page: 2,
    limit: 20,
    filters,
    order: { field: 'surname', direction: 'desc' },
  })

  assert.deepEqual(body, {
    from: '2026-01-01',
    to: '2026-02-14',
    page: 2,
    limit: 20,
    filters: { is_student: true, form_group: ['9 A'], surname: 'love' },
    order: { field: 'surname', direction: 'desc' },
  })
})

test('the request: grades when no form group, and no order for the default sort', () => {
  const filters = { type: null, status: null, grades: ['9', 11], formGroups: [], surname: '' }
  const body = buildAttendanceRequestBody({
    range: { from: '2026-12-21', to: '2026-12-27' },
    page: 1,
    limit: 20,
    filters,
  })

  assert.deepEqual(body.filters, { year_group: [9, 11] })
  assert.equal('order' in body, false)
})
