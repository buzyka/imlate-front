import { nextTick, onBeforeUnmount, ref } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../services/api.js'
import { downloadReportCsv, fetchAllRows } from '../features/reports-export.js'

// CSV and PDF export for a Reports panel. Both cover the whole report with the applied filters and
// sort; the search within results is not part of either.
// - CSV: the backend builds the file; it is saved under the name it sends.
// - PDF: every page is loaded into `printReport`, which the panel renders as a print-only section
//   (.print-report), then the browser's print dialog opens. The section goes on afterprint, since
//   print() does not block the same way in every browser.

const CSV_STARTED = 'Export started: CSV'
const SEARCH_NOT_EXPORTED = 'Export started: CSV. The search is not part of the export.'

/**
 * @param {object} options
 * @param {() => boolean} options.isEmpty the report has no rows (from the last load)
 * @param {import('vue').Ref<boolean>} options.isSearching a search within results is typed
 * @param {() => { url: string, body: object, fileName: string }} options.csv the export request
 * @param {(page: number, limit: number) => Promise<{ data: object[], total: number }>} options.fetchPage
 * @param {number} [options.pageSize] rows per request while loading every page
 * @param {(rows: object[]) => object} options.toPrint what the print section shows for these rows
 */
export function useReportExport({ isEmpty, isSearching, csv, fetchPage, pageSize, toPrint }) {
  const csvExporting = ref(false)
  const pdfExporting = ref(false)
  const printReport = ref(null)

  const clearPrintReport = () => {
    printReport.value = null
  }

  const onExportCsv = async () => {
    if (csvExporting.value) return
    // an empty report is not worth a header-only file
    if (isEmpty()) {
      ElMessage.info('No rows to export')
      return
    }
    csvExporting.value = true
    try {
      const { url, body, fileName } = csv()
      await downloadReportCsv(api, url, body, fileName)
      ElMessage.success(isSearching.value ? SEARCH_NOT_EXPORTED : CSV_STARTED)
    } catch {
      ElMessage.error('Failed to export report')
    } finally {
      csvExporting.value = false
    }
  }

  const onExportPdf = async () => {
    if (pdfExporting.value) return
    pdfExporting.value = true
    try {
      const rows = await fetchAllRows(fetchPage, pageSize)
      if (!rows.length) {
        ElMessage.info('No rows to export')
        return
      }

      printReport.value = toPrint(rows)
      ElMessage.success('Export started: PDF')
      window.addEventListener('afterprint', clearPrintReport, { once: true })
      await nextTick()
      window.print()
    } catch {
      clearPrintReport()
      ElMessage.error('Failed to export report')
    } finally {
      pdfExporting.value = false
    }
  }

  onBeforeUnmount(() => window.removeEventListener('afterprint', clearPrintReport))

  return { csvExporting, pdfExporting, printReport, onExportCsv, onExportPdf }
}
