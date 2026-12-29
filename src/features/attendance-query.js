// Request helpers for the attendance matrix (POST /admin-api/reports/attendance).

const pad = (value) => String(value).padStart(2, '0')

export const toIsoDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

// "2026-08-31" as a local date (new Date("2026-08-31") would be UTC midnight).
export const parseIsoDate = (value) => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

// Range presets of the segmented control. A week starts on Monday.
export const RANGE_PRESETS = ['day', 'week', 'month']

export function getRangePreset(preset, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (preset === 'day') return { from: toIsoDate(today), to: toIsoDate(today) }
  if (preset === 'month') {
    return {
      from: toIsoDate(new Date(today.getFullYear(), today.getMonth(), 1)),
      to: toIsoDate(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
    }
  }
  const monday = addDays(today, -((today.getDay() + 6) % 7))
  return { from: toIsoDate(monday), to: toIsoDate(addDays(monday, 6)) }
}

// The preset a range matches, or 'custom'.
export function matchRangePreset(range, now = new Date()) {
  return (
    RANGE_PRESETS.find((preset) => {
      const candidate = getRangePreset(preset, now)
      return candidate.from === range.from && candidate.to === range.to
    }) || 'custom'
  )
}

export const formatRange = ({ from, to }) => `${from} to ${to}`

// The backend rejects a range over 45 days; the matrix shows the first 45 instead.
export const MAX_RANGE_DAYS = 45

export function capRange({ from, to }) {
  const start = parseIsoDate(from)
  const last = addDays(start, MAX_RANGE_DAYS - 1)
  if (parseIsoDate(to) <= last) return { from, to, capped: false }
  return { from, to: toIsoDate(last), capped: true }
}

// The largest page the backend serves for the matrix.
export const MAX_ATTENDANCE_PAGE_SIZE = 200

// Same filter names as the Fire list, without sign_status (the matrix has no status filter).
export function buildAttendanceRequestBody({ range, page, limit, filters, order }) {
  const { from, to } = capRange(range)
  const body = { from, to, page, limit, filters: {} }

  if (typeof filters.type === 'boolean') body.filters.is_student = filters.type
  // form group wins over grade, as on the Fire list: "6 A" already implies grade 6
  const formGroups = filters.formGroups.map((value) => value.trim()).filter(Boolean)
  if (formGroups.length) body.filters.form_group = formGroups
  else if (filters.grades.length) body.filters.year_group = filters.grades.map(Number)
  const surname = filters.surname.trim()
  if (surname) body.filters.surname = surname
  if (order) body.order = order

  return body
}
