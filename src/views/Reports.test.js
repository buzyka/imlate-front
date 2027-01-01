// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus, { ElMessage } from 'element-plus'
import { createMemoryHistory, createRouter } from 'vue-router'
import Reports from './Reports.vue'
import api from '../services/api.js'

vi.mock('../services/api.js', () => ({ default: { post: vi.fn(), get: vi.fn() } }))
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
  api.get.mockResolvedValue({ data: { late_after: '09:00' } })
})

afterEach(() => {
  vi.useRealTimers()
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

// Reports keeps its tab in the URL and links to the iSAMS sync log route
async function reportsRouter(path = '/reports') {
  const router = createRouter({
    history: createMemoryHistory('/admin/'),
    routes: [
      { path: '/reports', component: Reports },
      { path: '/reports/isams-sync-log', name: 'isams-sync-log', component: { template: '<div />' } },
      { path: '/users', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  await router.isReady()
  return router
}

async function mountReports(path) {
  const router = await reportsRouter(path)
  const wrapper = mount(Reports, { attachTo: document.body, global: { plugins: [ElementPlus, router] } })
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
  await flushPromises()

  assert.equal(api.post.mock.calls.length, 1, 'no request until Apply')
  assert.match(wrapper.find('.applied-row').text(), /Unapplied changes/)

  await button(wrapper, 'Apply filters').trigger('click')
  await flushPromises()

  assert.equal(api.post.mock.calls.length, 2)
  assert.deepEqual(lastBody().filters, { sign_status: ['signed_in'] })
  assert.equal(lastBody().page, 1)
  assert.deepEqual(
    wrapper.findAll('.filter-chip').map((chip) => chip.text()),
    ['Status:Signed in'],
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
  const router = await reportsRouter()
  const wrapper = mount(Reports, { attachTo: document.body, global: { plugins: [ElementPlus, router] } })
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

test('Reports: grade and form group disable each other, with the hint and mode tag under their own select', async () => {
  const wrapper = await mountReports()
  const disabled = (label) => wrapper.find(`.el-select [aria-label="${label}"]`).attributes('disabled') !== undefined
  wrapper.vm.draft.type = true
  await flushPromises()

  wrapper.vm.draft.grades = [9]
  await flushPromises()
  assert.equal(disabled('Form groups'), true)
  const stackOf = (label) => wrapper.find(`.el-select [aria-label="${label}"]`).element.closest('.filter-stack')
  assert.match(
    stackOf('Form groups').querySelector('.filter-hint').textContent,
    /Clear the grade filter to filter by form group/,
  )
  assert.equal(stackOf('Grades').querySelector('.grade-mode').textContent.trim(), 'Single grade mode')
  assert.equal(wrapper.findAll('.filter-hint').length, 1)
  wrapper.vm.draft.grades = [9, 11]
  await flushPromises()
  assert.equal(stackOf('Grades').querySelector('.grade-mode').textContent.trim(), 'Multi grade mode')

  wrapper.vm.draft.formGroups = ['9 A']
  wrapper.vm.draft.grades = []
  await flushPromises()
  assert.equal(disabled('Grades'), true)
  assert.match(
    stackOf('Grades').querySelector('.filter-hint').textContent,
    /Clear the form group filter to filter by grade/,
  )
  assert.equal(stackOf('Grades').querySelector('.grade-mode'), null)
  assert.equal(wrapper.findAll('.filter-hint').length, 1)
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

const attendanceResponse = {
  data: { data: [], total: 0, summary: { avg_hours_per_day: 0, late_arrivals: 0, absences: 0 } },
}
const openAttendance = async (wrapper) => {
  api.post.mockImplementation(async (url) => (url === '/reports/attendance' ? attendanceResponse : response()))
  await wrapper.findAll('.el-tabs__item').at(1).trigger('click')
  await flushPromises()
}
const lastCall = (url) => api.post.mock.calls.filter(([called]) => called === url).at(-1)
const filterLabels = (wrapper) => wrapper.findAll('.filter-bar [aria-label]').map((el) => el.attributes('aria-label'))

test('Reports: the Attendance tab requests this week, without the status filter', async () => {
  const wrapper = await mountReports()
  assert.deepEqual(
    wrapper.findAll('.el-tabs__item').map((tab) => tab.text()),
    ['Fire List', 'Attendance Report', 'iSAMS Sync Log'],
  )
  wrapper.vm.draft.status = 'signed_in'
  wrapper.vm.draft.surname = 'love'
  await flushPromises()
  await button(wrapper, 'Apply filters').trigger('click')
  await flushPromises()

  await openAttendance(wrapper)

  const [, body] = lastCall('/reports/attendance')
  assert.deepEqual(body.filters, { surname: 'love' }, 'the search applies to both reports; Status does not')
  assert.equal(body.from, wrapper.vm.applied.range.from)
  assert.ok(wrapper.find('.range-row').exists())
  assert.equal(filterLabels(wrapper).includes('Status'), false)
  assert.equal(wrapper.find('.table-toolbar input').element.value, 'love', 'the same search on this tab')
  assert.deepEqual(
    wrapper.findAll('.filter-chip').map((chip) => chip.find('.filter-chip-label').text()),
    ['Surname:', 'Range:'],
  )
  assert.deepEqual(wrapper.vm.$route.query, { report: 'attendance', search: 'love' }, 'tab and search in the URL')
})

test('Reports: ?report=attendance opens the Attendance tab, the Fire list tab clears it', async () => {
  const wrapper = await mountReports('/reports?report=attendance')
  assert.ok(wrapper.find('.range-row').exists())
  assert.ok(lastCall('/reports/attendance'))

  wrapper.vm.report = 'fire'
  await flushPromises()
  assert.deepEqual(wrapper.vm.$route.query, {})
  assert.ok(!wrapper.find('.range-row').exists())

  // the sidebar link or Back changes the query of the same view: the tab follows
  await wrapper.vm.$router.push('/reports?report=attendance')
  await flushPromises()
  assert.equal(wrapper.vm.report, 'attendance')
  await wrapper.vm.$router.push('/reports')
  await flushPromises()
  assert.equal(wrapper.vm.report, 'fire')
})

// Applies a surname, opens the iSAMS Sync Log tab and leaves Reports, as the router view does.
// The app shell stays mounted in the real app: without it the router goes back to its start route.
async function leaveForSyncLog() {
  const wrapper = await mountReports()
  wrapper.vm.draft.surname = 'love'
  await flushPromises()
  await button(wrapper, 'Apply filters').trigger('click')
  await flushPromises()

  const router = wrapper.vm.$router
  mounted.push(mount({ template: '<div />' }, { global: { plugins: [router] } }))
  wrapper.vm.report = 'isams'
  await flushPromises()
  wrapper.unmount()
  mounted.splice(mounted.indexOf(wrapper), 1)
  return router
}

async function mountOn(router) {
  const wrapper = mount(Reports, { attachTo: document.body, global: { plugins: [ElementPlus, router] } })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

test('Reports: filters applied here come back after a visit to the iSAMS Sync Log tab', async () => {
  const router = await leaveForSyncLog()
  await router.push('/reports')
  const back = await mountOn(router)
  assert.equal(back.vm.applied.surname, 'love')
  assert.equal(lastCall('/reports/visits')[1].filters.surname, 'love')
})

test('Reports: after the iSAMS Sync Log and another page, Reports starts fresh', async () => {
  const router = await leaveForSyncLog()
  await router.push('/users')
  await router.push('/reports')
  const later = await mountOn(router)
  assert.equal(later.vm.applied.surname, '')
})

test('Reports: a blocked or failed move to the iSAMS Sync Log keeps the tab and keeps nothing', async () => {
  const wrapper = await mountReports()
  wrapper.vm.draft.surname = 'love'
  await flushPromises()
  await button(wrapper, 'Apply filters').trigger('click')
  await flushPromises()
  const router = wrapper.vm.$router
  let guard = () => false
  router.beforeEach((to) => (to.name === 'isams-sync-log' ? guard() : true))

  wrapper.vm.report = 'isams'
  await flushPromises()
  assert.equal(wrapper.vm.$route.path, '/reports', 'blocked')
  assert.equal(wrapper.vm.report, 'fire', 'the tab bar shows the report still on screen')

  guard = () => {
    throw new Error('chunk failed')
  }
  wrapper.vm.report = 'isams'
  await flushPromises()
  assert.equal(wrapper.vm.report, 'fire', 'failed')

  // nothing was kept: a later Reports starts fresh
  wrapper.unmount()
  mounted.splice(mounted.indexOf(wrapper), 1)
  const again = await mountReports()
  assert.equal(again.vm.applied.surname, '')
})

test('Reports: while Reports is left, its tab and search do not touch the next page or reload', async () => {
  const wrapper = await mountReports('/reports?report=attendance&search=bag')
  const calls = api.post.mock.calls.length

  // the view is still mounted while the route already points at the next page
  await wrapper.vm.$router.push('/reports/isams-sync-log?period=week')
  await flushPromises()

  assert.equal(wrapper.vm.$route.fullPath, '/reports/isams-sync-log?period=week')
  assert.equal(wrapper.vm.report, 'attendance')
  assert.equal(wrapper.vm.applied.surname, 'bag')
  assert.equal(api.post.mock.calls.length, calls)
})

test('Reports: the iSAMS Sync Log tab goes to its own route', async () => {
  const wrapper = await mountReports()
  wrapper.vm.report = 'isams'
  await flushPromises()
  assert.equal(wrapper.vm.$route.path, '/reports/isams-sync-log')
})

test('Reports: a range preset fills the picker; editing the picker switches to Custom', async () => {
  const wrapper = await mountReports()
  await openAttendance(wrapper)

  assert.equal(wrapper.vm.rangePreset, 'week')
  wrapper.vm.rangePreset = 'month'
  await flushPromises()
  const month = wrapper.vm.draft.range
  assert.equal(month.from.slice(8), '01')
  assert.equal(wrapper.vm.isDirty, true)

  wrapper.vm.draftRange = ['2026-11-03', '2026-11-12']
  await flushPromises()
  assert.equal(wrapper.vm.rangePreset, 'custom')

  await button(wrapper, 'Apply filters').trigger('click')
  await flushPromises()
  const [, body] = lastCall('/reports/attendance')
  assert.deepEqual([body.from, body.to, body.page], ['2026-11-03', '2026-11-12', 1])

  await button(wrapper, 'Reset').trigger('click')
  await flushPromises()
  assert.equal(wrapper.vm.rangePreset, 'week')
})

test('Reports: the two range inputs have their own names inside the Range group', async () => {
  const wrapper = await mountReports()
  await openAttendance(wrapper)

  const group = wrapper.get('.range-row [role="group"]')
  assert.equal(group.attributes('aria-label'), 'Range')
  const inputs = group.findAll('input')
  assert.deepEqual(
    inputs.map((input) => input.attributes('placeholder')),
    ['From', 'To'],
  )
  assert.ok(
    inputs.every((input) => input.attributes('aria-label') === undefined),
    'no shared aria-label hides the placeholders',
  )
})

test('Reports: back on the Fire list, the header sort is gone and so is its order', async () => {
  const wrapper = await mountReports()
  wrapper.findComponent({ name: 'ElTable' }).vm.$emit('sort-change', { prop: 'surname', order: 'descending' })
  await flushPromises()

  await openAttendance(wrapper)
  await wrapper.findAll('.el-tabs__item').at(0).trigger('click')
  await flushPromises()

  assert.deepEqual(lastCall('/reports/visits')[1].order, { field: 'sign_status', direction: 'asc' })
})

test('Reports: a failed attendance load keeps the chips on what the matrix shows', async () => {
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  const wrapper = await mountReports()
  await openAttendance(wrapper)
  api.post.mockRejectedValue(new Error('offline'))

  wrapper.vm.draft.type = true
  await flushPromises()
  await button(wrapper, 'Apply filters').trigger('click')
  await flushPromises()

  assert.deepEqual(
    wrapper.findAll('.filter-chip').map((chip) => chip.find('.filter-chip-label').text()),
    ['Range:'],
  )
  assert.match(wrapper.find('.applied-row').text(), /Unapplied changes/)
  error.mockRestore()
})

test('Reports: back on the Fire list, the report reloads from page 1 with the applied filters', async () => {
  const wrapper = await mountReports()
  await openAttendance(wrapper)
  wrapper.vm.draft.type = true
  await flushPromises()
  await button(wrapper, 'Apply filters').trigger('click')
  await flushPromises()

  await wrapper.findAll('.el-tabs__item').at(0).trigger('click')
  await flushPromises()

  const [, body] = lastCall('/reports/visits')
  assert.deepEqual(body.filters, { is_student: true })
  assert.equal(body.page, 1)
  assert.ok(wrapper.find('.el-table').exists())
})

const toolbarButton = (wrapper, text) => wrapper.findAll('.table-toolbar button').find((b) => b.text() === text)
const searchInput = (wrapper) => wrapper.find('.table-toolbar input')

// the search applies 300 ms after typing stops; fake timers skip the wait
async function typeSearch(wrapper, text) {
  await searchInput(wrapper).setValue(text)
  await flushPromises()
}

test('Reports: the search asks the server after typing stops, from page 1, and counts what it returns', async () => {
  const wrapper = await mountReports()
  assert.equal(wrapper.find('.table-toolbar-count').text(), '2057 rows')
  assert.equal(searchInput(wrapper).attributes('placeholder'), 'Search by surname')
  assert.equal(searchInput(wrapper).attributes('maxlength'), '64')
  wrapper.vm.handlePageChange(3)
  await flushPromises()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const calls = api.post.mock.calls.length

  api.post.mockResolvedValue({ data: { data: [visits[2]], total: 3, status_counts: { signed_out: 3 } } })
  await typeSearch(wrapper, 'b')
  await typeSearch(wrapper, ' bag ')
  vi.advanceTimersByTime(299)
  assert.equal(api.post.mock.calls.length, calls, 'nothing while typing')
  vi.advanceTimersByTime(1)
  await flushPromises()

  assert.equal(api.post.mock.calls.length, calls + 1, 'one request for the last text')
  assert.deepEqual(lastBody().filters, { surname: 'bag' })
  assert.equal(lastBody().page, 1)
  assert.equal(wrapper.find('.table-toolbar-count').text(), '3 rows')
  assert.deepEqual(kpiValues(wrapper), [0, 3, 0])
  assert.deepEqual(
    wrapper.findAll('.filter-chip').map((chip) => chip.text()),
    ['Surname:bag'],
  )
  assert.deepEqual(wrapper.vm.$route.query, { search: 'bag' })
  assert.equal(wrapper.find('.applied-row').text().includes('Unapplied changes'), false)

  // Enter applies at once; the same search again asks nothing
  await searchInput(wrapper).setValue('lov')
  await searchInput(wrapper).trigger('keyup', { key: 'Enter' })
  await flushPromises()
  assert.deepEqual(lastBody().filters, { surname: 'lov' })
  const afterEnter = api.post.mock.calls.length
  vi.advanceTimersByTime(300)
  await flushPromises()
  assert.equal(api.post.mock.calls.length, afterEnter)
})

test('Reports: clearing the search asks again at once without it; Reset clears the field and the URL', async () => {
  const wrapper = await mountReports('/reports?search=bag')
  assert.deepEqual(lastBody().filters, { surname: 'bag' }, 'a reload keeps the search')
  assert.equal(searchInput(wrapper).element.value, 'bag')

  api.post.mockResolvedValue({ data: { data: [], total: 0, status_counts: {} } })
  await typeSearch(wrapper, 'nobody')
  await searchInput(wrapper).trigger('keyup', { key: 'Enter' })
  await flushPromises()
  assert.match(wrapper.find('.table-empty').text(), /Try clearing the search\./)

  api.post.mockResolvedValue(response())
  await wrapper.find('.table-toolbar .el-input__clear').trigger('click')
  await flushPromises()
  assert.deepEqual(lastBody().filters, {})
  assert.equal(wrapper.find('.table-toolbar-count').text(), '2057 rows')
  assert.deepEqual(wrapper.vm.$route.query, {})

  await typeSearch(wrapper, 'bag')
  await searchInput(wrapper).trigger('keyup', { key: 'Enter' })
  await flushPromises()
  await button(wrapper, 'Reset').trigger('click')
  await flushPromises()
  assert.equal(searchInput(wrapper).element.value, '')
  assert.deepEqual(lastBody().filters, {})
  assert.deepEqual(wrapper.vm.$route.query, {})
})

test('Reports: a failed search puts the last search back, with nothing left as unapplied', async () => {
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  const wrapper = await mountReports('/reports?search=bag')
  api.post.mockRejectedValue(new Error('offline'))

  await typeSearch(wrapper, 'baggins')
  await searchInput(wrapper).trigger('keyup', { key: 'Enter' })
  await flushPromises()

  assert.deepEqual(error.mock.calls, [['Failed to load the report']])
  assert.equal(searchInput(wrapper).element.value, 'bag', 'the field matches the rows on screen')
  assert.equal(wrapper.find('.applied-row').text().includes('Unapplied changes'), false)
  assert.deepEqual(wrapper.vm.$route.query, { search: 'bag' })
  error.mockRestore()
})

test('Reports: a reload with a search keeps it when the first load fails', async () => {
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  api.post.mockRejectedValue(new Error('offline'))
  const wrapper = await mountReports('/reports?search=bag')

  assert.equal(searchInput(wrapper).element.value, 'bag')
  assert.deepEqual(wrapper.vm.$route.query, { search: 'bag' })
  error.mockRestore()
})

test('Reports: Reset drops a search still being typed; Apply takes it along in one request', async () => {
  const wrapper = await mountReports()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

  await typeSearch(wrapper, 'bag')
  await button(wrapper, 'Reset').trigger('click')
  vi.advanceTimersByTime(300)
  await flushPromises()
  assert.equal(searchInput(wrapper).element.value, '')
  assert.deepEqual(lastBody().filters, {})
  assert.equal(wrapper.findAll('.filter-chip').length, 0)

  wrapper.vm.draft.status = 'signed_in'
  await typeSearch(wrapper, 'bag')
  const calls = api.post.mock.calls.length
  await button(wrapper, 'Apply filters').trigger('click')
  vi.advanceTimersByTime(300)
  await flushPromises()
  assert.equal(api.post.mock.calls.length, calls + 1)
  assert.deepEqual(lastBody().filters, { sign_status: ['signed_in'], surname: 'bag' })
})

test('Reports: the sidebar link from the Attendance tab with a search opens a plain Fire list in one request', async () => {
  const wrapper = await mountReports('/reports?report=attendance&search=bag')
  const replace = vi.spyOn(wrapper.vm.$router, 'replace')
  const calls = api.post.mock.calls.length

  await wrapper.vm.$router.push('/reports')
  await flushPromises()

  assert.equal(wrapper.vm.report, 'fire')
  assert.equal(searchInput(wrapper).element.value, '')
  assert.deepEqual(wrapper.vm.$route.query, {})
  assert.deepEqual(
    api.post.mock.calls.slice(calls).map(([url, body]) => [url, body.filters]),
    [['/reports/visits', {}]],
  )
  assert.equal(replace.mock.calls.length, 0, 'the URL is already right')
})

test('Reports: a link followed while the search is still being written to the URL wins', async () => {
  const wrapper = await mountReports()
  const router = wrapper.vm.$router

  await searchInput(wrapper).setValue('bag')
  await searchInput(wrapper).trigger('keyup', { key: 'Enter' }) // starts writing ?search=bag
  await router.push('/reports?search=lov')
  await flushPromises()

  assert.deepEqual(wrapper.vm.$route.query, { search: 'lov' })
  assert.equal(searchInput(wrapper).element.value, 'lov')
  assert.deepEqual(lastBody().filters, { surname: 'lov' })
})

test('Reports: Back or the sidebar link changes the search in the URL; the results follow', async () => {
  const wrapper = await mountReports('/reports?search=%20%20bag%20')
  assert.deepEqual(wrapper.vm.$route.query, { search: 'bag' }, 'the URL is tidied')

  await wrapper.vm.$router.push('/reports?search=lov')
  await flushPromises()
  assert.equal(searchInput(wrapper).element.value, 'lov')
  assert.deepEqual(lastBody().filters, { surname: 'lov' })

  await wrapper.vm.$router.push('/reports')
  await flushPromises()
  assert.equal(searchInput(wrapper).element.value, '')
  assert.deepEqual(lastBody().filters, {})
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
  await searchInput(wrapper).setValue('ada')
  await searchInput(wrapper).trigger('keyup', { key: 'Enter' })
  await flushPromises()
  api.post.mockResolvedValue({
    data: blob,
    headers: { 'content-disposition': 'attachment; filename="fire-report-x.csv"' },
  })
  await toolbarButton(wrapper, 'CSV').trigger('click')
  await flushPromises()

  const [url, body, config] = api.post.mock.calls.at(-1)
  assert.equal(url, '/reports/visits/export')
  assert.deepEqual(body.filters, { sign_status: ['signed_in'], surname: 'ada' }, 'the search is exported too')
  assert.deepEqual(body.order, { field: 'sign_status', direction: 'asc' })
  assert.equal('page' in body || 'limit' in body, false)
  assert.equal(config.responseType, 'blob')
  assert.equal(createObjectURL.mock.calls[0][0], blob)
  assert.equal(click.mock.instances[0].download, 'fire-report-x.csv')
  assert.deepEqual(success.mock.calls.at(-1), ['Export started: CSV'])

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

test('Reports: PDF loads every page of the search, prints them all, then removes the print table', async () => {
  const success = vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
  const wrapper = await mountReports('/reports?search=bag')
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

  const pages = api.post.mock.calls.slice(1).map(([url, body]) => [url, body.page, body.limit, body.filters])
  assert.deepEqual(pages, [
    ['/reports/visits', 1, 1000, { surname: 'bag' }],
    ['/reports/visits', 2, 1000, { surname: 'bag' }],
  ])
  assert.equal(printed.rows, 1500)
  assert.match(printed.meta, /Surname: bag · 1500 rows$/)
  assert.deepEqual(success.mock.calls.at(-1), ['Export started: PDF'])
  assert.ok(document.querySelector('.print-report'), 'the print table stays until the dialog closes')

  afterprint()
  await flushPromises()
  assert.equal(document.querySelector('.print-report'), null)

  delete window.print
  success.mockRestore()
})

test('Reports: a row click opens the visitor activity for the day of the row', async () => {
  api.get.mockImplementation((url) =>
    Promise.resolve({ data: url.endsWith('/tracks') ? { tracks: [] } : { late_after: '09:00' } }),
  )
  const wrapper = await mountReports()

  await wrapper.findAll('.el-table__body tr')[2].find('td:nth-child(3)').trigger('click')
  await flushPromises()

  const dialog = wrapper.findComponent({ name: 'VisitorActivityDialog' })
  assert.equal(dialog.props('modelValue'), true)
  assert.equal(dialog.props('visitor').visitor_id, 3)
  assert.equal(dialog.props('date'), '2026-12-22')
  assert.deepEqual(api.get.mock.calls.at(-1), ['/visitors/3/tracks', { params: { date: '2026-12-22' } }])
  assert.equal(wrapper.find('.dialog-name').text(), 'Name 3 Surname 3')
})

test('Reports: the name is a button, so the activity opens from the keyboard too', async () => {
  api.get.mockResolvedValue({ data: { tracks: [] } })
  const wrapper = await mountReports()

  const name = wrapper.findAll('.activity-link')[0]
  assert.equal(name.element.tagName, 'BUTTON')
  assert.equal(name.text(), 'Name 1')
  // the full name, so a screen reader tells rows with the same first name apart
  assert.equal(name.attributes('aria-label'), 'Show activity for Name 1 Surname 1')
  await name.trigger('click')
  await flushPromises()

  const dialog = wrapper.findComponent({ name: 'VisitorActivityDialog' })
  assert.equal(dialog.props('visitor').visitor_id, 1)
  // one request: the name's click is the row click, not a second one
  assert.equal(api.get.mock.calls.filter(([url]) => url.endsWith('/tracks')).length, 1)
})

test('Reports: the row highlight follows the visitor opened by name', async () => {
  api.get.mockResolvedValue({ data: { tracks: [] } })
  const wrapper = await mountReports()
  const rows = () => wrapper.findAll('.el-table__body tr')

  await rows()[0].find('td:nth-child(3)').trigger('click')
  await rows()[2].find('.activity-link').trigger('click')
  await flushPromises()

  assert.equal(rows()[0].classes().includes('current-row'), false)
  assert.equal(rows()[2].classes().includes('current-row'), true)
})

test('Reports: selecting text in a row does not open the visitor activity', async () => {
  api.get.mockResolvedValue({ data: { tracks: [] } })
  const selection = vi.spyOn(window, 'getSelection').mockReturnValue({ toString: () => 'Surname 2' })
  const wrapper = await mountReports()

  await wrapper.findAll('.el-table__body tr')[1].find('td:nth-child(3)').trigger('click')
  await flushPromises()
  selection.mockRestore()

  assert.equal(wrapper.findComponent({ name: 'VisitorActivityDialog' }).props('modelValue'), false)
  assert.equal(api.get.mock.calls.filter(([url]) => url.endsWith('/tracks')).length, 0)
})
