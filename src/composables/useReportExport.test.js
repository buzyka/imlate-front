// @vitest-environment happy-dom
import { afterEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { defineComponent, h, nextTick, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { ElMessage } from 'element-plus'
import { useReportExport } from './useReportExport.js'
import api from '../services/api.js'

vi.mock('../services/api.js', () => ({ default: { post: vi.fn() } }))

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
  delete window.print
})

function setup(options = {}) {
  let exported
  const wrapper = mount(
    defineComponent({
      setup() {
        exported = useReportExport({
          isEmpty: () => false,
          isSearching: ref(false),
          csv: () => ({ url: '/x/export', body: { from: 'a' }, fileName: 'x.csv' }),
          fetchPage: async (page) => ({ data: page === 1 ? [1, 2] : [], total: 2 }),
          toPrint: (rows) => ({ rows }),
          ...options,
        })
        return () => h('div')
      },
    }),
  )
  return { wrapper, ...exported }
}

test('CSV: posts the export and saves the file; a search adds a note; an empty report skips it', async () => {
  const success = vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
  const info = vi.spyOn(ElMessage, 'info').mockImplementation(() => {})
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  URL.createObjectURL = vi.fn(() => 'blob:x')
  URL.revokeObjectURL = vi.fn()
  api.post.mockResolvedValue({ data: new Blob(['#']), headers: {} })

  const { onExportCsv } = setup({ isSearching: ref(true) })
  await onExportCsv()
  assert.deepEqual(api.post.mock.calls[0], ['/x/export', { from: 'a' }, { responseType: 'blob' }])
  assert.deepEqual(success.mock.calls, [['Export started: CSV. The search is not part of the export.']])

  const empty = setup({ isEmpty: () => true })
  await empty.onExportCsv()
  assert.equal(api.post.mock.calls.length, 1)
  assert.deepEqual(info.mock.calls, [['No rows to export']])
})

test('PDF: every row goes to the print section until afterprint; a failure clears it', async () => {
  vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  let printed
  const { printReport, onExportPdf } = setup()
  window.print = vi.fn(() => {
    printed = printReport.value
  })

  await onExportPdf()
  assert.deepEqual(printed, { rows: [1, 2] })
  window.dispatchEvent(new Event('afterprint'))
  await nextTick()
  assert.equal(printReport.value, null)

  const failing = setup({ fetchPage: () => Promise.reject(new Error('offline')) })
  await failing.onExportPdf()
  await flushPromises()
  assert.equal(failing.printReport.value, null)
  assert.deepEqual(error.mock.calls, [['Failed to export report']])
})
