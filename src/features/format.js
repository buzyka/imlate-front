// Dates and decimals look the same on every screen, whatever the browser language.

// The backend sends Go's zero time (0001-01-01T00:00:00Z) for a date that was never set.
const ZERO_DATE = '0001-'

// 25/09/2026, 14:19:56, as in the UI kit tables. Empty for a missing, zero or unreadable date.
export function formatDateTime(value) {
  if (!value || (typeof value === 'string' && value.startsWith(ZERO_DATE))) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-GB')
}

const pad = (value) => String(value).padStart(2, '0')

// 2026-12-28 in the browser's timezone: report days and the date part of scan times.
export function formatIsoDay(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// "2026-08-31" as a local date (new Date("2026-08-31") would be UTC midnight).
export function parseIsoDay(value) {
  const [year, month, day] = String(value).split('-').map(Number)
  return new Date(year, month - 1, day)
}

// A real calendar day written as YYYY-MM-DD: 2026-02-31 is not one (Date would roll it over to March).
export function isIsoDay(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && formatIsoDay(parseIsoDay(value)) === value
}

// The same time of day, `days` later (or earlier), across month ends and DST changes.
export const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

// 2026-12-28 16:39 in the browser's timezone, for scan times (Fire list Last activity, Visitor Activity).
// Empty for a missing or unreadable value.
export function formatScanTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${formatIsoDay(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

// el-input-number renders <input type="number">, which Chrome shows in the browser language
// (1,8 in German). A formatter switches it to type="text": the value it gets is already rounded
// to the precision with a dot, so it passes it through. The parser reads a typed comma as a dot and
// drops anything else that is not a digit, as the number input did, so letters cannot empty the field.
export const decimalInputProps = Object.freeze({
  formatter: (value) => String(value ?? ''),
  parser: (value) =>
    String(value ?? '')
      .replaceAll(',', '.')
      .replace(/[^\d.]/g, ''),
  inputmode: 'decimal',
})

// A time of day typed as H:MM or HH:MM, as "07:35"; null when it is not one. Hours 0 to 23 and minutes
// 0 to 59 only: 25:99 is refused, not rolled over past midnight as a date parser would.
export function parseTimeOfDay(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? '').trim())
  if (!match) return null
  const [hours, minutes] = [Number(match[1]), Number(match[2])]
  if (hours > 23 || minutes > 59) return null
  return `${pad(hours)}:${pad(minutes)}`
}
