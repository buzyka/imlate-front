// Helpers for the Reports results toolbar: search within the returned rows, CSV download and
// loading every page for the printed (PDF) report.
import { countOf } from './plural.js'

// Search narrows the rows already on screen; it is not a filter and never reaches the server.
export function searchRows(rows, query) {
  const words = (query || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return rows
  return rows.filter((row) => {
    const text = `${row.name || ''} ${row.surname || ''}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

// "1 row", "2057 rows"
export const rowCount = (count) => countOf(count, 'row')

// The export takes the report body without paging (the backend returns every row).
export function toExportBody(body) {
  const rest = { ...body }
  delete rest.page
  delete rest.limit
  return rest
}

// File name from `Content-Disposition: attachment; filename="fire-report-2026-12-27.csv"`.
export function fileNameFromDisposition(header, fallback) {
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header || '')
  if (encoded) {
    try {
      return decodeURIComponent(encoded[1].trim())
    } catch {
      // a malformed name falls through to the plain one
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header || '')
  return plain ? plain[1].trim() : fallback
}

export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  // some browsers cancel the download when the URL goes in the same tick as the click
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

// Posts the export body and saves the CSV the backend returns, named by its Content-Disposition.
export async function downloadReportCsv(http, url, body, fallbackName) {
  const response = await http.post(url, body, { responseType: 'blob' })
  downloadBlob(response.data, fileNameFromDisposition(response.headers?.['content-disposition'], fallbackName))
}

// The largest page the backend serves (MaxReportsVisitsPageSize).
export const MAX_REPORT_PAGE_SIZE = 1000

// Loads every page through `fetchPage(page, limit)` → `{ data, total }` and returns all rows in order.
// It stops at the last page the first total promises, so a response that ignores `page` cannot loop.
export async function fetchAllRows(fetchPage, limit = MAX_REPORT_PAGE_SIZE) {
  const rows = []
  let lastPage = 1
  for (let page = 1; page <= lastPage; page += 1) {
    const { data, total } = await fetchPage(page, limit)
    if (page === 1) lastPage = Number.isFinite(total) ? Math.ceil(total / limit) : 1
    rows.push(...data)
    if (!data.length || rows.length >= total) break
  }
  return rows
}
