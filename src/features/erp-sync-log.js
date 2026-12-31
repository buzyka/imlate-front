// iSAMS sync log (Reports → iSAMS Sync Log): error types, period presets, the URL ↔ filter state
// mapping, the request body and the cell texts. Contract: POST /admin-api/reports/erp-sync-errors (backend B14).
import { addDays, formatIsoDay, isIsoDay, parseIsoDay } from './format.js'

// Labels and tag colours of the error types the backend sends. Red: iSAMS could not be reached or
// read. Orange: iSAMS answered but the mark was not (fully) recorded. Grey: nothing to record.
const ERROR_TYPES = {
  connection: { label: 'iSAMS unavailable', tag: 'danger' },
  client_init: { label: 'iSAMS authentication failed', tag: 'danger' },
  periods_unavailable: { label: 'Periods not loaded', tag: 'danger' },
  status_unavailable: { label: 'Status not loaded', tag: 'danger' },
  rejected: { label: 'Rejected by iSAMS', tag: 'warning' },
  partial: { label: 'Partially sent', tag: 'warning' },
  student_schedule_not_found: { label: 'Not in schedule', tag: 'warning' },
  internal: { label: 'Internal error', tag: 'warning' },
  no_registration_period: { label: 'No registration period', tag: 'info' },
}

export const ERROR_TYPE_KEYS = Object.keys(ERROR_TYPES)

// Weekends and holidays have no registration period: expected, so left out unless asked for.
export const DEFAULT_ERROR_TYPES = ERROR_TYPE_KEYS.filter((type) => type !== 'no_registration_period')

// An unknown type (a newer backend) is shown as it comes, in grey.
export function getErrorTypeMeta(type) {
  return ERROR_TYPES[type] ?? { label: String(type ?? ''), tag: 'info' }
}

export const SOURCES = [
  { value: 'kiosk', label: 'Kiosk' },
  { value: 'manual', label: 'Manual' },
]
const SOURCE_KEYS = SOURCES.map((source) => source.value)

export const PERIOD_PRESETS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'month', label: 'This month' },
  { value: 'custom', label: 'Custom' },
]

export const PAGE_SIZES = [50, 100, 200]
const DEFAULT_LIMIT = PAGE_SIZES[0]

export const DEFAULT_ORDER = Object.freeze({ field: 'created_at', direction: 'desc' })
const ORDER_FIELDS = ['created_at', 'surname', 'error_type']

// The surname search starts at two letters (one letter matches half the school).
export const SURNAME_MIN_LENGTH = 2

// The backend rejects a longer range (from and to count as days of the range).
export const MAX_RANGE_DAYS = 92

// The last day a range starting on `from` may end on.
export function lastRangeDay(from) {
  return formatIsoDay(addDays(parseIsoDay(from), MAX_RANGE_DAYS - 1))
}

// The surname that is searched: the trimmed text, or nothing below two letters.
const searchedSurname = (state) => {
  const surname = state.surname.trim()
  return surname.length >= SURNAME_MIN_LENGTH ? surname : ''
}

// from and to (inclusive, YYYY-MM-DD) of a preset, in the browser's timezone like the other reports.
export function getPeriodRange(preset, now = new Date()) {
  const today = formatIsoDay(now)
  if (preset === 'yesterday') {
    const yesterday = formatIsoDay(addDays(now, -1))
    return { from: yesterday, to: yesterday }
  }
  if (preset === 'last7') return { from: formatIsoDay(addDays(now, -6)), to: today }
  if (preset === 'month') return { from: formatIsoDay(new Date(now.getFullYear(), now.getMonth(), 1)), to: today }
  return { from: today, to: today }
}

export function defaultLogState(now = new Date()) {
  return {
    period: 'today',
    ...getPeriodRange('today', now),
    visitorId: null,
    surname: '',
    errorTypes: [...DEFAULT_ERROR_TYPES],
    sources: [],
    order: { ...DEFAULT_ORDER },
    page: 1,
    limit: DEFAULT_LIMIT,
    logId: null,
  }
}

const first = (value) => (Array.isArray(value) ? value[0] : value)
const positiveInt = (value) => {
  const number = Number(first(value))
  return Number.isInteger(number) && number > 0 ? number : null
}
const list = (value) =>
  String(first(value) ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

const sameList = (a, b) => a.length === b.length && a.every((item) => b.includes(item))

// URL query → filter state. Anything unreadable falls back to its default, so an old or edited link
// still opens the log.
export function parseLogQuery(query = {}, now = new Date()) {
  const state = defaultLogState(now)

  const period = first(query.period)
  const from = first(query.from)
  const to = first(query.to)
  if (period === 'custom' || (!period && from)) {
    if (isIsoDay(from) && isIsoDay(to ?? from)) {
      state.period = 'custom'
      state.from = from
      state.to = to ?? from
      if (state.to < state.from) [state.from, state.to] = [state.to, state.from]
      // an edited link with a longer range keeps its start and is cut to the limit
      if (state.to > lastRangeDay(state.from)) state.to = lastRangeDay(state.from)
    }
  } else if (PERIOD_PRESETS.some((preset) => preset.value === period)) {
    state.period = period
    Object.assign(state, getPeriodRange(period, now))
  }

  state.visitorId = positiveInt(query.visitor)
  if (!state.visitorId) state.surname = searchedSurname({ surname: String(first(query.surname) ?? '') })

  // no type parameter: the default types; type=all: every type, sent as no filter
  if (first(query.type) === 'all') state.errorTypes = []
  else if (query.type !== undefined) {
    // an unknown type would make the backend answer 400
    const types = list(query.type).filter((type) => ERROR_TYPE_KEYS.includes(type))
    if (types.length) state.errorTypes = types
  }

  state.sources = list(query.source).filter((source) => SOURCE_KEYS.includes(source))

  const [field, direction] = String(first(query.sort) ?? '').split(':')
  if (ORDER_FIELDS.includes(field) && ['asc', 'desc'].includes(direction)) state.order = { field, direction }

  state.page = positiveInt(query.page) ?? 1
  const limit = positiveInt(query.limit)
  if (PAGE_SIZES.includes(limit)) state.limit = limit
  state.logId = positiveInt(query.log)

  return state
}

// Filter state → URL query: only what differs from the default, so the plain tab has a clean URL.
export function toLogQuery(state) {
  const query = {}
  if (state.period === 'custom') {
    query.period = 'custom'
    query.from = state.from
    query.to = state.to
  } else if (state.period !== 'today') query.period = state.period

  if (state.visitorId) query.visitor = String(state.visitorId)
  else if (searchedSurname(state)) query.surname = searchedSurname(state)

  if (!state.errorTypes.length) query.type = 'all'
  else if (!sameList(state.errorTypes, DEFAULT_ERROR_TYPES)) query.type = state.errorTypes.join(',')

  if (state.sources.length) query.source = state.sources.join(',')
  if (state.order.field !== DEFAULT_ORDER.field || state.order.direction !== DEFAULT_ORDER.direction) {
    query.sort = `${state.order.field}:${state.order.direction}`
  }
  if (state.page > 1) query.page = String(state.page)
  if (state.limit !== DEFAULT_LIMIT) query.limit = String(state.limit)
  if (state.logId) query.log = String(state.logId)
  return query
}

// True when only the period differs from the defaults (Reset filters has nothing else to clear).
export function hasDefaultFilters(state) {
  return (
    !state.visitorId &&
    !searchedSurname(state) &&
    sameList(state.errorTypes, DEFAULT_ERROR_TYPES) &&
    !state.sources.length
  )
}

export function buildLogRequestBody(state) {
  const filters = {}
  if (state.visitorId) filters.visitor_id = [state.visitorId]
  else if (searchedSurname(state)) filters.surname = searchedSurname(state)
  if (state.errorTypes.length) filters.error_type = [...state.errorTypes]
  if (state.sources.length) filters.source = [...state.sources]
  return {
    from: state.from,
    to: state.to,
    filters,
    order: { ...state.order },
    page: state.page,
    limit: state.limit,
  }
}

// The link a failed manual track points to: the visitor's entries of the track's day, that entry selected. A type
// this app does not know is not in the default type filter (and cannot be filtered on): all types then.
export function syncLogLocation({ visitorId, logId, errorType, day } = {}) {
  const query = {}
  // the day of the track, not Today: a link clicked after midnight still finds the entry
  if (day) Object.assign(query, { period: 'custom', from: day, to: day })
  if (visitorId) query.visitor = String(visitorId)
  if (errorType && !DEFAULT_ERROR_TYPES.includes(errorType)) query.type = 'all'
  if (logId) query.log = String(logId)
  return { path: '/reports/isams-sync-log', query }
}

// ===== CELL TEXTS =====

// The backend sends RFC 3339 in the school's timezone (2026-12-31T08:17:03+01:00). The wall-clock part
// is shown as it is, so the time matches the school day whatever the browser's timezone.
const RFC3339 = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(:\d{2})?/

// 2026-12-31 08:17:03
export function formatLogTime(value) {
  const match = RFC3339.exec(value ?? '')
  return match ? `${match[1]} ${match[2]}${match[3] ?? ':00'}` : ''
}

// The school day of the entry (YYYY-MM-DD): the day of the scan, or of the error without a scan.
export function entryDay(row) {
  return RFC3339.exec(row.track_time ?? '')?.[1] ?? RFC3339.exec(row.created_at ?? '')?.[1] ?? ''
}

// Sign in 08:17
export function formatScan(row) {
  if (typeof row.signed_in !== 'boolean') return ''
  const time = RFC3339.exec(row.track_time ?? '')?.[2]
  return `${row.signed_in ? 'Sign in' : 'Sign out'}${time ? ` ${time}` : ''}`
}

// Kiosk (terminal-1), Manual (admin)
export function formatSource(row) {
  const label = SOURCES.find((source) => source.value === row.source)?.label ?? String(row.source ?? '')
  const who = row.admin?.username
  return who ? `${label} (${who})` : label
}

export function visitorName(row) {
  if (!row.visitor) return `Deleted visitor #${row.visitor_id}`
  return `${row.visitor.name ?? ''} ${row.visitor.surname ?? ''}`.trim()
}

// Grade 7 · 7 A; staff have a form group at most
export function visitorGroup(visitor) {
  if (!visitor) return ''
  const grade = visitor.is_student && visitor.year_group ? `Grade ${visitor.year_group}` : ''
  return [grade, visitor.form_group?.trim()].filter(Boolean).join(' · ')
}

// The type counters above the table: the known types first, in their order, then any new ones;
// only types with entries.
export function errorTypeCounters(counts = {}) {
  const keys = [...ERROR_TYPE_KEYS, ...Object.keys(counts).filter((key) => !ERROR_TYPE_KEYS.includes(key))]
  return keys
    .filter((type) => counts[type] > 0)
    .map((type) => ({ type, count: counts[type], ...getErrorTypeMeta(type) }))
}
