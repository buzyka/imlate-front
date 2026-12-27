// The attendance matrix: day columns, cell states and totals
// (Design System/guidelines/reports-workspace.md → Attendance is a matrix, Cell states).
import { parseIsoDate, toIsoDate } from './attendance-query.js'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/**
 * One column per day of the (already capped) range. The month is added on the 1st and on the first
 * column. Weekends are recessed. A weekday has occurred when the backend lists it in `school_days`
 * (weekdays up to today in the app timezone); until a response arrives, the browser's date decides.
 */
export function buildDayColumns({ from, to }, now = new Date(), schoolDays = null) {
  const today = toIsoDate(now)
  const occurred = schoolDays ? new Set(schoolDays) : null
  const columns = []
  const last = parseIsoDate(to)
  for (let date = parseIsoDate(from); date <= last; date.setDate(date.getDate() + 1)) {
    const key = toIsoDate(date)
    const day = String(date.getDate()).padStart(2, '0')
    const weekend = date.getDay() === 0 || date.getDay() === 6
    const elapsed = !weekend && (occurred ? occurred.has(key) : key <= today)
    columns.push({
      key,
      top: WEEKDAYS[date.getDay()],
      label: columns.length === 0 || date.getDate() === 1 ? `${day} ${MONTHS[date.getMonth()]}` : day,
      weekend,
      future: !weekend && !elapsed,
      elapsed,
      today: key === today,
    })
  }
  return columns
}

const PRESENT = new Set(['completed', 'late', 'signed_in'])

// The backend's days of a row by date. A day it leaves out (before the visitor existed) has no cell.
export const daysByDate = (row) => new Map((row.days || []).map((day) => [day.date, day]))

/**
 * What one cell shows: `state` picks the tint (class `pivot-cell--<state>`), `text` the content and
 * `title` the native tooltip. check_out is null whenever the last scan was a sign-in, on any day.
 */
export function getAttendanceCell(day, column, surname) {
  if (column.weekend) return { state: 'weekend', text: '', title: '' }
  if (column.future) return { state: 'future', text: '', title: '' }
  if (!day) return { state: 'none', text: '', title: '' }

  if (day.state === 'absent') return { state: 'absent', text: '—', title: `${surname}, no check-in recorded` }

  const lateNote = day.state === 'late' ? ' (late arrival)' : ''
  const signedIn = day.check_in ? `signed in ${day.check_in}` : 'signed in'

  // still inside: only today can be (signed_in on time, or late without a sign-out yet)
  if (day.state === 'signed_in' || (column.today && day.state === 'late' && !day.check_out)) {
    return { state: day.state, text: 'In', title: `${surname}, ${signedIn}${lateNote}, still in the building` }
  }

  const clear = day.clear_hours == null ? '' : `, ${day.clear_hours.toFixed(1)} h without breaks`
  const times =
    day.check_in && day.check_out
      ? `${day.check_in} to ${day.check_out}${lateNote}`
      : `${signedIn}${lateNote}, no sign-out recorded`

  // a single scan on a past day: no hours, so show when they came in
  if (day.hours == null) return { state: day.state, text: day.check_in || '', title: `${surname}, ${times}` }

  return { state: day.state, text: day.hours.toFixed(1), title: `${surname}, ${times}${clear}` }
}

export const formatHours = (hours) => (Number(hours) || 0).toFixed(1)

// Footer: people present that day, "—" for weekends and days not yet occurred. `perDay` (the backend's
// count over the whole report) wins; without it, the given rows are counted.
export function presentOnDay(rows, column, perDay = null) {
  if (!column.elapsed) return '—'
  if (perDay) return perDay.get(column.key) ?? 0
  return rows.filter((row) => PRESENT.has(daysByDate(row).get(column.key)?.state)).length
}

export const totalHours = (rows) => formatHours(rows.reduce((sum, row) => sum + (Number(row.total_hours) || 0), 0))
