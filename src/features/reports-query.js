import { formatIsoDay, formatScanTime } from './format.js'

const VALID_SIGN_STATUSES = new Set(['signed_in', 'signed_out', 'not_signed'])

// The Fire list covers today only. The backend's `to` is inclusive, so from and to are the same day:
// one row per visitor, and status_counts cover exactly today.
export function getReportsDateRange(now = new Date()) {
  const today = formatIsoDay(now)
  return { from: today, to: today }
}

// People in the building first, then signed out, then not signed (backend priority sort).
export const DEFAULT_REPORTS_ORDER = { field: 'sign_status', direction: 'asc' }

// Last activity: the last scan time, or the day only when the visitor has no scans.
export function formatLastActivity(row) {
  return formatScanTime(row.last_scan_at) || row.visit_date || ''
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

// The backend rejects a longer surname filter.
export const SURNAME_MAX_LENGTH = 64

// The surname search from the URL (?search=): a plain string the backend accepts, or ''.
export function parseSearch(value) {
  return typeof value === 'string' ? value.trim().slice(0, SURNAME_MAX_LENGTH) : ''
}

// The Reports URL query: the tab and the surname search, so a reload keeps both.
export function reportsUrlQuery(report, surname) {
  const query = {}
  if (report === 'attendance') query.report = 'attendance'
  const search = parseSearch(surname)
  if (search) query.search = search
  return query
}
