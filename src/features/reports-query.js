const VALID_SIGN_STATUSES = new Set(['signed_in', 'signed_out', 'not_signed'])

function formatReportsDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

// The Fire list covers today only. The backend's `to` is inclusive, so from and to are the same day:
// one row per visitor, and status_counts cover exactly today.
export function getReportsDateRange(now = new Date()) {
  const today = formatReportsDate(now)
  return { from: today, to: today }
}

// People in the building first, then signed out, then not signed (backend priority sort).
export const DEFAULT_REPORTS_ORDER = { field: 'sign_status', direction: 'asc' }

// Last activity: the last scan as YYYY-MM-DD HH:MM in the browser's timezone, or the day only when
// the visitor has no scans. last_scan_at comes in UTC.
export function formatLastActivity(row) {
  if (!row.last_scan_at) return row.visit_date || ''
  const date = new Date(row.last_scan_at)
  if (Number.isNaN(date.getTime())) return row.visit_date || ''
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  return `${formatReportsDate(date)} ${time}`
}

function toList(value) {
  return Array.isArray(value) ? value : []
}

function normalizeFormGroups(formGroupFilter) {
  return toList(formGroupFilter)
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter(Boolean)
}

export function buildReportsRequestBody({
  from,
  to,
  page,
  limit,
  isStudentFilter,
  statusFilter,
  gradeFilter,
  formGroupFilter,
  surnameFilter,
  order = DEFAULT_REPORTS_ORDER,
}) {
  const filters = {}

  if (typeof isStudentFilter === 'boolean') {
    filters.is_student = isStudentFilter
  }

  // the backend expects a list here, even for the single status the UI offers
  if (VALID_SIGN_STATUSES.has(statusFilter)) {
    filters.sign_status = [statusFilter]
  }

  // year group and form group are mutually exclusive: a form group such as "6 A"
  // already implies its year group, so sending both can only contradict itself.
  // If a restored state carries both, form group wins.
  const formGroups = normalizeFormGroups(formGroupFilter)
  const grades = toList(gradeFilter)

  if (formGroups.length) {
    filters.form_group = formGroups
  } else if (grades.length) {
    filters.year_group = grades.map(Number)
  }

  const surname = typeof surnameFilter === 'string' ? surnameFilter.trim() : ''
  if (surname) {
    filters.surname = surname
  }

  return { from, to, page, limit, filters, order }
}
