// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus, { ElMessage } from 'element-plus'
import Reports from './Reports.vue'
import api from '../services/api.js'

vi.mock('../services/api.js', () => ({ default: { post: vi.fn() } }))
vi.mock('../services/form-groups.js', () => ({ loadFormGroups: vi.fn().mockResolvedValue([]) }))

const visit = (id, status, lastScanAt = null) => ({
  visitor_id: id,
  name: `Name ${id}`,
  surname: `Surname ${id}`,
  form_group: '',
  is_student: id % 2 === 1,
  visit_date: '2026-12-22',
  last_scan_at: lastScanAt,
  sign_status: status,
})
// rows come sorted by the server
const visits = [
  visit(1, 'signed_in', new Date(2026, 11, 22, 12, 45).toISOString()),
  visit(2, 'signed_in', new Date(2026, 11, 22, 8, 41).toISOString()),
  visit(3, 'signed_out', new Date(2026, 11, 22, 15, 5).toISOString()),
  visit(4, 'not_signed'),
]
const response = (data = visits, statusCounts = { signed_in: 120, signed_out: 30, not_signed: 1907 }) => ({
  data: { data, total: 2057, status_counts: statusCounts },
})
const mounted = []

beforeEach(() => {
  api.post.mockResolvedValue(response())
})

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

async function mountReports() {
  const wrapper = mount(Reports, { attachTo: document.body, global: { plugins: [ElementPlus] } })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

const lastBody = () => api.post.mock.calls.at(-1)[1]
const button = (wrapper, text) => wrapper.findAll('.applied-row button').find((b) => b.text() === text)
const kpiValues = (wrapper) => wrapper.findAll('.kpi-stat-value').map((value) => Number(value.text()))

test('Reports: requests today only, people in the building first, and no filters', async () => {
  await mountReports()

  const body = lastBody()
  assert.equal(body.from, body.to)
  assert.deepEqual(body.order, { field: 'sign_status', direction: 'asc' })
  assert.deepEqual(body.filters, {})
  assert.equal(body.page, 1)
})

test('Reports: the KPI numbers are the totals for the whole report, not the page', async () => {
  const wrapper = await mountReports()

  assert.deepEqual(kpiValues(wrapper), [120, 30, 1907])
})

test('Reports: rows keep the server order, with status wash, tag, last scan time and Yes/No', async () => {
  const wrapper = await mountReports()
  const rows = wrapper.findAll('.el-table__body tr')
  const cells = (row) => row.findAll('td').map((td) => td.text())

  assert.deepEqual(
    rows.map((row) => ['signed-in-row', 'signed-out-row', 'not-signed-row'].find((c) => row.classes().includes(c))),
    ['signed-in-row', 'signed-in-row', 'signed-out-row', 'not-signed-row'],
  )
  assert.deepEqual(cells(rows[0]).slice(4), ['2026-12-22 12:45', 'Yes', 'Signed in'])
  assert.deepEqual(cells(rows[3]).slice(4), ['2026-12-22', 'No', 'Not signed'])
  assert.ok(rows[0].find('.el-tag').classes().includes('el-tag--success'))
})

test('Reports: editing a filter requests nothing; Apply requests once with the applied filters and a chip', async () => {
  const wrapper = await mountReports()
  assert.equal(api.post.mock.calls.length, 1)
  assert.match(wrapper.find('.applied-row').text(), /No filters applied\. Showing all visitors\./)
  assert.equal(button(wrapper, 'Apply filters').attributes('disabled'), '')

  wrapper.vm.page = 3
  wrapper.vm.draft.status = 'signed_in'
  await wrapper.find('input[aria-label="Last name"]').setValue('  love ')
  await new Promise((resolve) => setTimeout(resolve, 350)) // longer than the old 300ms auto-apply

  assert.equal(api.post.mock.calls.length, 1, 'no request until Apply')
  assert.match(wrapper.find('.applied-row').text(), /Unapplied changes/)

  await button(wrapper, 'Apply filters').trigger('click')
  await flushPromises()

  assert.equal(api.post.mock.calls.length, 2)
  assert.deepEqual(lastBody().filters, { sign_status: ['signed_in'], surname: 'love' })
  assert.equal(lastBody().page, 1)
  assert.deepEqual(
    wrapper.findAll('.filter-chip').map((chip) => chip.text()),
    ['Status:Signed in', 'Last name:love'],
  )
  assert.doesNotMatch(wrapper.find('.applied-row').text(), /Unapplied changes/)
})

test('Reports: removing a chip refetches without that filter; Reset clears everything', async () => {
  const wrapper = await mountReports()
  wrapper.vm.draft.status = 'signed_out'
  wrapper.vm.draft.surname = 'love'
  await flushPromises() // the Apply button re-renders as enabled
  await button(wrapper, 'Apply filters').trigger('click')
  await flushPromises()

  await wrapper.find('[aria-label="Remove Status filter"]').trigger('click')
  await flushPromises()

  assert.equal(api.post.mock.calls.length, 3)
  assert.deepEqual(lastBody().filters, { surname: 'love' })
  assert.equal(wrapper.vm.draft.status, null)

  await button(wrapper, 'Reset').trigger('click')
  await flushPromises()

  assert.equal(api.post.mock.calls.length, 4)
  assert.deepEqual(lastBody().filters, {})
  assert.equal(wrapper.findAll('.filter-chip').length, 0)
})

test('Reports: a header sort asks the server for that order; clearing it goes back to status first', async () => {
  const wrapper = await mountReports()
  const table = wrapper.findComponent({ name: 'ElTable' })
  wrapper.vm.page = 4

  table.vm.$emit('sort-change', { prop: 'surname', order: 'descending' })
  await flushPromises()
  assert.deepEqual(lastBody().order, { field: 'surname', direction: 'desc' })
  assert.equal(lastBody().page, 1)

  table.vm.$emit('sort-change', { prop: 'surname', order: null })
  await flushPromises()
  assert.deepEqual(lastBody().order, { field: 'sign_status', direction: 'asc' })
})

test('Reports: an empty report shows No data found and zero counters', async () => {
  api.post.mockResolvedValue(response([], { signed_in: 0, signed_out: 0, not_signed: 0 }))
  const wrapper = await mountReports()

  assert.match(wrapper.find('.table-empty').text(), /No data found/)
  assert.match(wrapper.find('.table-empty').text(), /No visitor activity in this period\./)
  assert.deepEqual(kpiValues(wrapper), [0, 0, 0])
})

test('Reports: skeletons on first load, then the table stays under an overlay while a page loads', async () => {
  const pending = []
  api.post.mockImplementation(() => new Promise((resolve) => pending.push(resolve)))
  const respond = async () => {
    pending.shift()(response())
    await flushPromises()
  }
  const wrapper = mount(Reports, { attachTo: document.body, global: { plugins: [ElementPlus] } })
  mounted.push(wrapper)
  await flushPromises()

  assert.ok(wrapper.find('.table-skeleton').exists())
  assert.equal(wrapper.findAll('.kpi-skeleton').length, 3)
  assert.equal(wrapper.find('.el-table').exists(), false)

  await respond()
  assert.equal(wrapper.find('.table-skeleton').exists(), false)

  wrapper.findComponent({ name: 'ElPagination' }).vm.$emit('current-change', 2)
  await flushPromises()

  assert.equal(lastBody().page, 2)
  assert.ok(wrapper.find('.el-table .el-loading-mask').exists())
  assert.equal(wrapper.find('.table-skeleton').exists(), false)
  assert.equal(wrapper.findAll('.kpi-stat').length, 3)

  await respond()
  assert.equal(wrapper.findAll('.el-table__body tr').length, visits.length)
})

test('Reports: a failed load shows an error message', async () => {
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  api.post.mockRejectedValue(new Error('offline'))
  const wrapper = await mountReports()

  assert.deepEqual(error.mock.calls, [['Failed to load the report']])
  assert.equal(wrapper.find('.table-skeleton').exists(), false)
  error.mockRestore()
})

test('Reports: grade and form group disable each other, with a hint under the filters', async () => {
  const wrapper = await mountReports()
  const disabled = (label) => wrapper.find(`.el-select [aria-label="${label}"]`).attributes('disabled') !== undefined
  wrapper.vm.draft.type = true
  await flushPromises()

  wrapper.vm.draft.grades = [9]
  await flushPromises()
  assert.equal(disabled('Form groups'), true)
  assert.match(wrapper.find('.filter-hint').text(), /Clear the grade filter to filter by form group/)

  wrapper.vm.draft.formGroups = ['9 A']
  wrapper.vm.draft.grades = []
  await flushPromises()
  assert.equal(disabled('Grades'), true)
  assert.match(wrapper.find('.filter-hint').text(), /Clear the form group filter to filter by grade/)
})

test('Reports: a failed load keeps the chips and the pager on what the rows were loaded with', async () => {
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  const wrapper = await mountReports()
  api.post.mockRejectedValue(new Error('offline'))

  wrapper.findComponent({ name: 'ElPagination' }).vm.$emit('current-change', 2)
  await flushPromises()
  assert.equal(wrapper.vm.page, 1, 'the pager goes back to the page on screen')

  wrapper.vm.draft.type = true
  await flushPromises()
  await button(wrapper, 'Apply filters').trigger('click')
  await flushPromises()
  assert.equal(wrapper.findAll('.filter-chip').length, 0, 'no chip for a filter the rows do not have')
  assert.match(wrapper.find('.applied-row').text(), /Unapplied changes/)
  assert.equal(error.mock.calls.length, 2)
  error.mockRestore()
})

test('Reports: only the latest response lands when requests overlap', async () => {
  const wrapper = await mountReports()
  const pending = []
  api.post.mockImplementation(() => new Promise((resolve) => pending.push(resolve)))
  const pagination = wrapper.findComponent({ name: 'ElPagination' })

  pagination.vm.$emit('current-change', 2)
  pagination.vm.$emit('current-change', 3)
  await flushPromises()

  pending[1](response([visit(30, 'signed_out')], { signed_in: 1, signed_out: 2, not_signed: 3 }))
  await flushPromises()
  pending[0](response([visit(20, 'signed_in')], { signed_in: 9, signed_out: 9, not_signed: 9 }))
  await flushPromises()

  assert.deepEqual(kpiValues(wrapper), [1, 2, 3])
  assert.match(wrapper.find('.el-table__body').text(), /Name 30/)
  assert.doesNotMatch(wrapper.find('.el-table__body').text(), /Name 20/)
})

test('Reports: only the Fire List tab is shown until the attendance report ships', async () => {
  const wrapper = await mountReports()

  assert.deepEqual(
    wrapper.findAll('.el-tabs__item').map((tab) => tab.text()),
    ['Fire List'],
  )
})

const toolbarButton = (wrapper, text) => wrapper.findAll('.table-toolbar button').find((b) => b.text() === text)
const searchInput = (wrapper) => wrapper.find('.table-toolbar input')

test('Reports: the toolbar counts the whole report; the search narrows this page only', async () => {
  const wrapper = await mountReports()
  assert.equal(wrapper.find('.table-toolbar-count').text(), '2057 rows')

  await searchInput(wrapper).setValue('surname 3')
  await flushPromises()

  const rows = wrapper.findAll('.el-table__body tr')
  assert.equal(rows.length, 1)
  assert.equal(rows[0].find('td').text(), '3', 'the # keeps its place in the report')
  assert.equal(wrapper.find('.table-toolbar-count').text(), '1 of 4 rows on this page')
  assert.equal(api.post.mock.calls.length, 1, 'the search never reaches the server')

  await searchInput(wrapper).setValue('nobody')
  await flushPromises()
  assert.match(wrapper.find('.table-empty').text(), /Try clearing the search\./)

  await button(wrapper, 'Reset').trigger('click')
  await flushPromises()
  assert.equal(wrapper.vm.query, '')
  assert.equal(wrapper.findAll('.el-table__body tr').length, visits.length)
})

test('Reports: CSV posts the applied filters and sort without paging and downloads the file', async () => {
  const success = vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
  const createObjectURL = vi.fn(() => 'blob:csv')
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }))
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const wrapper = await mountReports()
  wrapper.vm.draft.status = 'signed_in'
  await flushPromises()
  await button(wrapper, 'Apply filters').trigger('click')
  await flushPromises()

  const blob = new Blob(['#,Name'])
  api.post.mockResolvedValue({
    data: blob,
    headers: { 'content-disposition': 'attachment; filename="fire-report-x.csv"' },
  })
  await searchInput(wrapper).setValue('ada')
  await toolbarButton(wrapper, 'CSV').trigger('click')
  await flushPromises()

  const [url, body, config] = api.post.mock.calls.at(-1)
  assert.equal(url, '/reports/visits/export')
  assert.deepEqual(body.filters, { sign_status: ['signed_in'] })
  assert.deepEqual(body.order, { field: 'sign_status', direction: 'asc' })
  assert.equal('page' in body || 'limit' in body, false)
  assert.equal(config.responseType, 'blob')
  assert.equal(createObjectURL.mock.calls[0][0], blob)
  assert.equal(click.mock.instances[0].download, 'fire-report-x.csv')
  assert.deepEqual(success.mock.calls.at(-1), ['Export started: CSV. The search is not part of the export.'])

  click.mockRestore()
  success.mockRestore()
  vi.unstubAllGlobals()
})

test('Reports: CSV of an empty report says so instead of downloading a header', async () => {
  const info = vi.spyOn(ElMessage, 'info').mockImplementation(() => {})
  api.post.mockResolvedValue(response([], { signed_in: 0, signed_out: 0, not_signed: 0 }))
  const wrapper = await mountReports()
  wrapper.vm.total = 0
  const calls = api.post.mock.calls.length

  await toolbarButton(wrapper, 'CSV').trigger('click')
  await flushPromises()

  assert.equal(api.post.mock.calls.length, calls)
  assert.deepEqual(info.mock.calls, [['No rows to export']])
  info.mockRestore()
})

test('Reports: a failed export shows an error message', async () => {
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  const wrapper = await mountReports()
  api.post.mockRejectedValue(new Error('offline'))

  await toolbarButton(wrapper, 'CSV').trigger('click')
  await flushPromises()

  assert.deepEqual(error.mock.calls, [['Failed to export report']])
  error.mockRestore()
})

test('Reports: PDF loads every page, prints them all, then removes the print table', async () => {
  const success = vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
  const wrapper = await mountReports()
  const all = Array.from({ length: 1500 }, (_, i) => visit(i + 1, 'not_signed'))
  api.post.mockImplementation(async (url, body) => ({
    data: { data: all.slice((body.page - 1) * body.limit, body.page * body.limit), total: all.length },
  }))
  let printed = null
  // happy-dom has no print()
  window.print = vi.fn(() => {
    printed = {
      rows: document.querySelectorAll('.print-report tbody tr').length,
      meta: document.querySelector('.print-meta').textContent,
    }
  })
  const afterprint = () => window.dispatchEvent(new Event('afterprint'))

  await toolbarButton(wrapper, 'PDF').trigger('click')
  await flushPromises()

  const pages = api.post.mock.calls.slice(1).map(([url, body]) => [url, body.page, body.limit])
  assert.deepEqual(pages, [
    ['/reports/visits', 1, 1000],
    ['/reports/visits', 2, 1000],
  ])
  assert.equal(printed.rows, 1500)
  assert.match(printed.meta, /All visitors · 1500 rows$/)
  assert.deepEqual(success.mock.calls.at(-1), ['Export started: PDF'])
  assert.ok(document.querySelector('.print-report'), 'the print table stays until the dialog closes')

  afterprint()
  await flushPromises()
  assert.equal(document.querySelector('.print-report'), null)

  delete window.print
  success.mockRestore()
})
