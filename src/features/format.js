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
