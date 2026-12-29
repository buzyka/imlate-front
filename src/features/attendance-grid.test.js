import { test } from 'vitest'
import assert from 'node:assert/strict'
import { buildDayColumns, formatHours, getAttendanceCell, presentOnDay, totalHours } from './attendance-grid.js'

const NOW = new Date(2026, 8, 2, 12) // Wednesday 2 September 2026

test('day columns: weekday over day number, the month on the first column and on the 1st', () => {
  const columns = buildDayColumns({ from: '2026-08-30', to: '2026-09-02' }, NOW)

  assert.deepEqual(
    columns.map((c) => [c.key, c.top, c.label]),
    [
      ['2026-08-30', 'Sun', '30 Aug'],
      ['2026-08-31', 'Mon', '31'],
      ['2026-09-01', 'Tue', '01 Sep'],
      ['2026-09-02', 'Wed', '02'],
    ],
  )
})

test('day columns: weekends are recessed, weekdays after today have not occurred yet', () => {
  const columns = buildDayColumns({ from: '2026-09-02', to: '2026-09-07' }, NOW)

  assert.deepEqual(
    columns.map((c) => [c.top, c.weekend, c.future, c.elapsed]),
    [
      ['Wed', false, false, true],
      ['Thu', false, true, false],
      ['Fri', false, true, false],
      ['Sat', true, false, false],
      ['Sun', true, false, false],
      ['Mon', false, true, false],
    ],
  )
})

test('day columns: the backend school days decide which weekdays have occurred', () => {
  const columns = buildDayColumns({ from: '2026-09-01', to: '2026-09-03' }, NOW, ['2026-09-01'])
  assert.deepEqual(
    columns.map((c) => [c.key, c.elapsed, c.future, c.today]),
    [
      ['2026-09-01', true, false, false],
      ['2026-09-02', false, true, true],
      ['2026-09-03', false, true, false],
    ],
  )
})

test('day columns: 45 days give 45 columns', () => {
  assert.equal(buildDayColumns({ from: '2026-01-01', to: '2026-02-14' }, NOW).length, 45)
})

const [weekday] = buildDayColumns({ from: '2026-09-01', to: '2026-09-01' }, NOW)
const [saturday] = buildDayColumns({ from: '2026-09-05', to: '2026-09-05' }, NOW)
const [future] = buildDayColumns({ from: '2026-09-03', to: '2026-09-03' }, NOW)

test('cells: hours to one decimal, with the times and clear hours in the title', () => {
  const day = {
    date: '2026-09-01',
    state: 'completed',
    check_in: '08:41',
    check_out: '16:07',
    hours: 7.43,
    clear_hours: 5.4,
  }
  assert.deepEqual(getAttendanceCell(day, weekday, 'Lovelace'), {
    state: 'completed',
    text: '7.4',
    title: 'Lovelace, 08:41 to 16:07, 5.4 h without breaks',
  })
})

test('cells: a late arrival says so in the title', () => {
  const day = {
    date: '2026-09-01',
    state: 'late',
    check_in: '09:12',
    check_out: '15:20',
    hours: 6.1,
    clear_hours: null,
  }
  assert.deepEqual(getAttendanceCell(day, weekday, 'Hopper'), {
    state: 'late',
    text: '6.1',
    title: 'Hopper, 09:12 to 15:20 (late arrival)',
  })
})

const [today] = buildDayColumns({ from: '2026-09-02', to: '2026-09-02' }, NOW)

test('cells: still in the building today shows In, on time or late', () => {
  const inside = { date: '2026-09-02', state: 'signed_in', check_in: '08:30', check_out: null, hours: null }
  assert.deepEqual(getAttendanceCell(inside, today, 'Ada'), {
    state: 'signed_in',
    text: 'In',
    title: 'Ada, signed in 08:30, still in the building',
  })
  const lateInside = { ...inside, state: 'late', check_in: '09:40' }
  assert.equal(getAttendanceCell(lateInside, today, 'Ada').text, 'In')
  assert.equal(getAttendanceCell(lateInside, today, 'Ada').state, 'late')
})

test('cells: a late single scan on a past day is not In', () => {
  const day = { date: '2026-09-01', state: 'late', check_in: '09:30', check_out: null, hours: null, clear_hours: 0 }
  assert.deepEqual(getAttendanceCell(day, weekday, 'Hopper'), {
    state: 'late',
    text: '09:30',
    title: 'Hopper, signed in 09:30 (late arrival), no sign-out recorded',
  })
})

test('cells: hours without a sign-out never read "to null"', () => {
  const day = { date: '2026-09-01', state: 'late', check_in: '09:30', check_out: null, hours: 3.5, clear_hours: 2 }
  assert.equal(
    getAttendanceCell(day, weekday, 'Hopper').title,
    'Hopper, signed in 09:30 (late arrival), no sign-out recorded, 2.0 h without breaks',
  )
  const noTimes = { date: '2026-09-01', state: 'completed', check_in: null, check_out: null, hours: null }
  assert.equal(getAttendanceCell(noTimes, weekday, 'Ada').title, 'Ada, signed in, no sign-out recorded')
})

test('cells: a single scan on a past day shows the check-in time', () => {
  const single = { date: '2026-09-01', state: 'completed', check_in: '08:30', check_out: null, hours: null }
  assert.deepEqual(getAttendanceCell(single, weekday, 'Ada'), {
    state: 'completed',
    text: '08:30',
    title: 'Ada, signed in 08:30, no sign-out recorded',
  })
})

test('cells: absent is a dash; weekends, future days and days before the visitor existed are empty', () => {
  assert.deepEqual(getAttendanceCell({ date: '2026-09-01', state: 'absent' }, weekday, 'Ada'), {
    state: 'absent',
    text: '—',
    title: 'Ada, no check-in recorded',
  })
  assert.equal(getAttendanceCell(undefined, saturday, 'Ada').state, 'weekend')
  assert.equal(
    getAttendanceCell({ date: '2026-09-03', state: 'absent' }, future, 'Ada').state,
    'future',
    'never 0 for a future date',
  )
  assert.deepEqual(getAttendanceCell(undefined, weekday, 'Ada'), { state: 'none', text: '', title: '' })
})

test('totals: present per day among the rows, a dash for days that have not occurred, hours summed', () => {
  const rows = [
    { total_hours: 7.4, days: [{ date: '2026-09-01', state: 'completed' }] },
    { total_hours: 0, days: [{ date: '2026-09-01', state: 'absent' }] },
    { total_hours: 1.25, days: [{ date: '2026-09-01', state: 'signed_in' }] },
  ]

  assert.equal(presentOnDay(rows, weekday), 2)
  assert.equal(presentOnDay(rows, weekday, new Map([['2026-09-01', 57]])), 57, 'the whole report wins')
  assert.equal(presentOnDay(rows, weekday, new Map()), 0)
  assert.equal(presentOnDay(rows, saturday), '—')
  assert.equal(presentOnDay(rows, future), '—')
  assert.equal(totalHours(rows), '8.7')
  assert.equal(formatHours(null), '0.0')
})
