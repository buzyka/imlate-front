// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus, { ElMessage } from 'element-plus'
import { createMemoryHistory, createRouter } from 'vue-router'
import IsamsSyncLog from './IsamsSyncLog.vue'
import api from '../services/api.js'
import { loadVisitorDirectory } from '../services/visitor-directory.js'
import { DEFAULT_ERROR_TYPES } from '../features/erp-sync-log.js'
import { formatIsoDay } from '../features/format.js'

vi.mock('../services/api.js', () => ({ default: { post: vi.fn(), get: vi.fn() } }))
vi.mock('../services/visitor-directory.js', async (importOriginal) => ({
  ...(await importOriginal()),
  loadVisitorDirectory: vi.fn(),
}))
vi.mock('../services/visitor-activity.js', () => ({ getVisitorTracks: vi.fn().mockResolvedValue([]) }))

const TODAY = formatIsoDay(new Date())

const entry = (id, patch = {}) => ({
  id,
  created_at: '2026-12-30T08:17:03+01:00',
  track_id: 40 + id,
  track_time: '2026-12-30T08:17:02+01:00',
  signed_in: true,
  source: 'manual',
  admin: { id: 'a1', username: 'admin' },
  visitor_id: 4180,
  visitor: { id: 4180, name: 'Ada', surname: 'Lovelace', year_group: 7, form_group: '7 A', is_student: true },
  erp_school_id: 'S-1',
  error_type: 'connection',
  period_id: null,
  message: 'connection to iSAMS failed',
  erp_status_code: null,
  erp_response: null,
  ...patch,
})
const entries = [
  entry(1),
  entry(2, {
    error_type: 'rejected',
    source: 'kiosk',
    admin: { id: 't1', username: 'terminal-1' },
    signed_in: false,
    track_time: '2026-12-30T15:02:00+01:00',
    erp_status_code: 422,
    erp_response: '{"error":"invalid code"}',
    period_id: 12,
  }),
  entry(3, { visitor: null, visitor_id: 99, error_type: 'quota' }),
]
const response = (data = entries, counts = { connection: 1, rejected: 1, quota: 1, no_registration_period: 4 }) => ({
  data: { data, total: data.length, page: 1, limit: 50, error_type_counts: counts },
})

const mounted = []

// the columns that fit depend on the window width; most tests use the 1440 layout
const setWidth = (width) => window.happyDOM.setViewport({ width, height: 900 })

beforeEach(() => {
  setWidth(1440)
  api.post.mockResolvedValue(response())
  loadVisitorDirectory.mockResolvedValue([
    { id: 4180, name: 'Ada', surname: 'Lovelace', form_group: '7 A' },
    { id: 5, name: 'Grace', surname: 'Hopper', form_group: '' },
  ])
})

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.clearAllMocks()
  vi.useRealTimers()
  document.body.innerHTML = ''
})

async function mountLog(path = '/reports/isams-sync-log') {
  const router = createRouter({
    history: createMemoryHistory('/admin/'),
    routes: [
      { path: '/reports', component: { template: '<div />' } },
      { path: '/reports/isams-sync-log', name: 'isams-sync-log', component: IsamsSyncLog },
    ],
  })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(IsamsSyncLog, { attachTo: document.body, global: { plugins: [ElementPlus, router] } })
  mounted.push(wrapper)
  await flushPromises()
  return { wrapper, router }
}

const lastBody = () => api.post.mock.calls.at(-1)[1]
const tableRows = (wrapper) =>
  wrapper.findAll('.el-table__body-wrapper tr').map((row) => row.findAll('td').map((td) => td.text()))
const button = (wrapper, text) => wrapper.findAll('button').find((el) => el.text() === text)

test('iSAMS sync log: asks for today, default error types, newest first, 50 rows', async () => {
  await mountLog()

  assert.equal(api.post.mock.calls[0][0], '/reports/erp-sync-errors')
  assert.deepEqual(lastBody(), {
    from: TODAY,
    to: TODAY,
    filters: { error_type: DEFAULT_ERROR_TYPES },
    order: { field: 'created_at', direction: 'desc' },
    page: 1,
    limit: 50,
  })
})

test('iSAMS sync log: rows show time, visitor, scan, source, error and message', async () => {
  const { wrapper } = await mountLog()

  const [first, second, third] = tableRows(wrapper)
  assert.deepEqual(first.slice(0, 6), [
    '2026-12-30 08:17:03',
    'Ada LovelaceGrade 7 · 7 A',
    'Sign in 08:17',
    'Manual (admin)',
    'iSAMS unavailable',
    'connection to iSAMS failed',
  ])
  assert.deepEqual(second.slice(2, 5), ['Sign out 15:02', 'Kiosk (terminal-1)', 'Rejected by iSAMS'])
  assert.equal(third[1], 'Deleted visitor #99')
  assert.equal(third[4], 'quota', 'an unknown type is shown as it comes')
  assert.equal(wrapper.find('.sync-count').text(), '3 errors')
})

test('iSAMS sync log: the URL filters reach the request, and a reload keeps them', async () => {
  await mountLog(
    '/reports/isams-sync-log?period=custom&from=2026-12-01&to=2026-12-20&visitor=4180&type=rejected&source=kiosk&sort=surname:asc&page=2&limit=100',
  )

  assert.deepEqual(lastBody(), {
    from: '2026-12-01',
    to: '2026-12-20',
    filters: { visitor_id: [4180], error_type: ['rejected'], source: ['kiosk'] },
    order: { field: 'surname', direction: 'asc' },
    page: 2,
    limit: 100,
  })
})

test('iSAMS sync log: a picked visitor from the URL is named in the field', async () => {
  const { wrapper } = await mountLog('/reports/isams-sync-log?visitor=4180')
  assert.equal(wrapper.find('.el-autocomplete input').element.value, 'Lovelace, Ada')
})

test('iSAMS sync log: a picked visitor without entries is named from the directory', async () => {
  api.post.mockResolvedValue(response([]))
  const { wrapper } = await mountLog('/reports/isams-sync-log?visitor=5')
  assert.equal(wrapper.find('.el-autocomplete input').element.value, 'Hopper, Grace')
})

test('iSAMS sync log: a preset sets the period and goes back to page 1', async () => {
  const { wrapper, router } = await mountLog('/reports/isams-sync-log?page=3')

  wrapper.vm.onPreset('last7')
  await flushPromises()

  assert.deepEqual(router.currentRoute.value.query, { period: 'last7' })
  assert.equal(lastBody().page, 1)
  assert.equal(lastBody().to, TODAY)

  wrapper.vm.onRange(['2026-12-01', '2026-12-05'])
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { period: 'custom', from: '2026-12-01', to: '2026-12-05' })
})

test('iSAMS sync log: the surname is searched on the server 300 ms after typing stops', async () => {
  vi.useFakeTimers()
  const { wrapper, router } = await mountLog()
  const calls = api.post.mock.calls.length

  wrapper.vm.onVisitorInput('lov')
  vi.advanceTimersByTime(200)
  wrapper.vm.onVisitorInput('love')
  vi.advanceTimersByTime(299)
  await flushPromises()
  assert.equal(api.post.mock.calls.length, calls, 'nothing while typing')

  vi.advanceTimersByTime(1)
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { surname: 'love' })
  assert.equal(lastBody().filters.surname, 'love')
  assert.equal(api.post.mock.calls.length, calls + 1)
})

test('iSAMS sync log: a suggestion picks one visitor; clearing removes the filter', async () => {
  const { wrapper, router } = await mountLog()

  const suggestions = await new Promise((resolve) => wrapper.vm.suggestVisitors('lov', resolve))
  assert.deepEqual(suggestions, [{ id: 4180, label: 'Lovelace, Ada', detail: '7 A · ID 4180' }])
  const none = await new Promise((resolve) => wrapper.vm.suggestVisitors('l', resolve))
  assert.deepEqual(none, [], 'no suggestions below two letters')

  wrapper.vm.onVisitorSelect(suggestions[0])
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { visitor: '4180' })
  assert.deepEqual(lastBody().filters.visitor_id, [4180])

  wrapper.vm.onVisitorClear()
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, {})
})

test('iSAMS sync log: counters per type, a click keeps only that type', async () => {
  const { wrapper, router } = await mountLog()

  const counters = wrapper.findAll('.sync-counter')
  assert.deepEqual(
    counters.map((counter) => counter.text()),
    ['iSAMS unavailable1', 'Rejected by iSAMS1', 'No registration period4', 'quota1'],
  )
  await counters[2].trigger('click')
  await flushPromises()

  assert.deepEqual(router.currentRoute.value.query, { type: 'no_registration_period' })
  assert.deepEqual(lastBody().filters.error_type, ['no_registration_period'])
  assert.equal(wrapper.findAll('.sync-counter')[2].attributes('aria-pressed'), 'true')
  assert.equal(wrapper.findAll('.sync-counter')[3].attributes('disabled'), '', 'an unknown type cannot be filtered on')
})

test('iSAMS sync log: sorting runs on the server', async () => {
  const { wrapper } = await mountLog()

  wrapper.vm.onSortChange({ prop: 'error_type', order: 'ascending' })
  await flushPromises()
  assert.deepEqual(lastBody().order, { field: 'error_type', direction: 'asc' })

  wrapper.vm.onSortChange({ prop: 'error_type', order: null })
  await flushPromises()
  assert.deepEqual(lastBody().order, { field: 'created_at', direction: 'desc' })
})

test('iSAMS sync log: Reset filters goes back to today with the default filters', async () => {
  const { wrapper, router } = await mountLog('/reports/isams-sync-log?period=month&source=kiosk&type=all')
  assert.equal(button(wrapper, 'Reset filters').attributes('disabled'), undefined)

  await button(wrapper, 'Reset filters').trigger('click')
  await flushPromises()

  assert.deepEqual(router.currentRoute.value.query, {})
  assert.equal(button(wrapper, 'Reset filters').attributes('disabled'), '')
})

test('iSAMS sync log: a row opens its details with the iSAMS response, without a new request', async () => {
  const writeText = vi.fn().mockResolvedValue()
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  const success = vi.spyOn(ElMessage, 'success')
  const { wrapper, router } = await mountLog()
  const calls = api.post.mock.calls.length

  await wrapper.findAll('.el-table__body-wrapper tr')[1].trigger('click')
  await flushPromises()

  assert.deepEqual(router.currentRoute.value.query, { log: '2' })
  assert.equal(api.post.mock.calls.length, calls, 'selecting does not reload')
  const details = wrapper.find('.details-card')
  assert.ok(details.exists())
  const list = details
    .findAll('.details-list dt')
    .map((dt) => `${dt.text()}: ${dt.element.nextElementSibling.textContent.trim()}`)
  assert.ok(list.includes('iSAMS status: 422'))
  assert.ok(list.includes('Period ID: 12'))
  assert.ok(list.includes('Track ID: 42'))
  assert.ok(list.includes('iSAMS school ID: S-1'))
  assert.equal(details.find('.details-pre').text(), '{"error":"invalid code"}')
  assert.ok(!wrapper.findAll('th').some((th) => th.text() === 'Message'), 'the panel shows the message instead')

  await button(details, 'Copy').trigger('click')
  await flushPromises()
  assert.deepEqual(writeText.mock.calls, [['{"error":"invalid code"}']])
  assert.deepEqual(success.mock.calls, [['Response copied']])
})

test('iSAMS sync log: the entry from a link opens selected; Esc and × close it', async () => {
  const { wrapper, router } = await mountLog('/reports/isams-sync-log?visitor=4180&log=1')
  assert.ok(wrapper.find('.details-card').exists())
  assert.equal(wrapper.find('.details-pre').exists(), false)
  assert.equal(wrapper.find('.details-none').text(), 'No response from iSAMS.')

  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { visitor: '4180' })
  assert.ok(!wrapper.find('.details-card').exists())

  await router.replace({ query: { log: '2' } })
  await flushPromises()
  await wrapper.find('[aria-label="Close details"]').trigger('click')
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, {})
})

test('iSAMS sync log: the Details button opens the entry; Esc in a field does not close it', async () => {
  const { wrapper, router } = await mountLog()

  await wrapper.find('[aria-label="Show details of the entry at 2026-12-30 08:17:03"]').trigger('click')
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { log: '1' })

  wrapper
    .find('.el-autocomplete input')
    .element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { log: '1' })
})

test('iSAMS sync log: a filter change closes the details', async () => {
  const { wrapper, router } = await mountLog('/reports/isams-sync-log?log=1')
  wrapper.vm.update({ sources: ['manual'] })
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { source: 'manual' })
})

test('iSAMS sync log: the visitor name opens their activity of the entry day, not the details', async () => {
  const { wrapper, router } = await mountLog()

  await wrapper.find('[aria-label="Show activity for Ada Lovelace"]').trigger('click')
  await flushPromises()

  assert.equal(wrapper.vm.activityOpen, true)
  assert.equal(wrapper.vm.activityDate, '2026-12-30')
  assert.equal(wrapper.vm.activityVisitor.visitor_id, 4180)
  assert.deepEqual(router.currentRoute.value.query, {}, 'the row click did not open the details')
})

test('iSAMS sync log: an empty today with the default filters is good news', async () => {
  api.post.mockResolvedValue(response([], {}))
  const { wrapper } = await mountLog()

  assert.equal(wrapper.find('.table-empty span').text(), 'No iSAMS sync errors for the selected period.')
  assert.ok(wrapper.find('.table-empty-icon.is-ok').exists())
  assert.ok(!wrapper.find('.sync-counters').exists())
})

test('iSAMS sync log: an empty list with other filters suggests widening them', async () => {
  api.post.mockResolvedValue(response([], {}))
  const { wrapper } = await mountLog('/reports/isams-sync-log?source=kiosk')
  assert.ok(!wrapper.find('.table-empty-icon.is-ok').exists())
  assert.equal(wrapper.find('.table-empty-hint').text(), 'Try widening the filters.')
})

test('iSAMS sync log: a failed load says so with Retry', async () => {
  api.post.mockRejectedValueOnce(new Error('Network Error'))
  const { wrapper } = await mountLog()
  assert.equal(wrapper.find('[role="alert"] span').text(), 'Failed to load the iSAMS sync log.')

  await button(wrapper, 'Retry').trigger('click')
  await flushPromises()
  assert.equal(tableRows(wrapper).length, 3)
})

test('iSAMS sync log: a 400 shows the server text', async () => {
  api.post.mockRejectedValueOnce({
    response: { status: 400, data: { error: 'the date range must not exceed 92 days' } },
  })
  const { wrapper } = await mountLog('/reports/isams-sync-log?period=custom&from=2026-01-01&to=2026-12-31')
  assert.equal(wrapper.find('[role="alert"] span').text(), 'the date range must not exceed 92 days')
})

test('iSAMS sync log: a 403 says there is no access', async () => {
  api.post.mockRejectedValueOnce({ response: { status: 403, data: {} } })
  const { wrapper } = await mountLog()
  assert.equal(wrapper.find('[role="alert"] span').text(), 'You do not have access to the iSAMS sync log.')
})

test('iSAMS sync log: only the latest response lands', async () => {
  const pending = []
  const { wrapper } = await mountLog()
  api.post.mockImplementation(() => new Promise((resolve) => pending.push(resolve)))

  wrapper.vm.update({ sources: ['kiosk'] })
  await flushPromises()
  wrapper.vm.update({ sources: ['manual'] })
  await flushPromises()

  pending[1](response([entry(9, { message: 'latest' })]))
  await flushPromises()
  pending[0](response([entry(8, { message: 'stale' })]))
  await flushPromises()

  assert.equal(tableRows(wrapper).length, 1)
  assert.equal(tableRows(wrapper)[0][5], 'latest')
})

test('iSAMS sync log: the other tabs go back to Reports', async () => {
  const { wrapper, router } = await mountLog()
  const tabs = wrapper.findAll('.el-tabs__item')
  assert.deepEqual(
    tabs.map((tab) => tab.text()),
    ['Fire List', 'Attendance Report', 'iSAMS Sync Log'],
  )
  assert.ok(tabs[2].classes().includes('is-active'))

  wrapper.vm.onTab('attendance')
  await flushPromises()
  assert.equal(router.currentRoute.value.fullPath, '/reports?report=attendance')

  wrapper.vm.onTab('fire')
  await flushPromises()
  assert.equal(router.currentRoute.value.fullPath, '/reports')
})

const columnHeads = (wrapper) =>
  wrapper
    .findAll('.el-table__header th')
    .map((th) => th.text())
    .filter(Boolean)

// one mount per test: each mount is slow on the CI runner (about 1.2 s with coverage)
test('iSAMS sync log: at 1024 there is no room for Source and Message', async () => {
  setWidth(1024)
  const { wrapper } = await mountLog()
  assert.deepEqual(columnHeads(wrapper), ['Time', 'Visitor', 'Scan', 'Error'])
})

test('iSAMS sync log: at 1300 every column fits', async () => {
  setWidth(1300)
  const { wrapper } = await mountLog()
  assert.deepEqual(columnHeads(wrapper), ['Time', 'Visitor', 'Scan', 'Source', 'Error', 'Message'])
})

test('iSAMS sync log: the panel beside the table (1440) takes the room of Source and Message', async () => {
  const { wrapper } = await mountLog('/reports/isams-sync-log?log=1')
  assert.deepEqual(columnHeads(wrapper), ['Time', 'Visitor', 'Scan', 'Error'], 'the panel shows the rest')
})

test('iSAMS sync log: at 1300 the panel sits under the table, so Source and Message stay', async () => {
  setWidth(1300)
  const { wrapper } = await mountLog('/reports/isams-sync-log?log=1')
  assert.ok(wrapper.find('.details-card').exists())
  assert.deepEqual(columnHeads(wrapper), ['Time', 'Visitor', 'Scan', 'Source', 'Error', 'Message'])
})

test('iSAMS sync log: at 1024 Source stays hidden with the panel under the table', async () => {
  setWidth(1024)
  const { wrapper } = await mountLog('/reports/isams-sync-log?log=1')
  assert.ok(wrapper.find('.details-card').exists())
  assert.ok(!columnHeads(wrapper).includes('Source'))
})

test('iSAMS sync log: one letter does not search, and the field keeps what is typed', async () => {
  vi.useFakeTimers()
  const { wrapper, router } = await mountLog()
  const calls = api.post.mock.calls.length
  const input = wrapper.find('.el-autocomplete input')

  await input.setValue('l')
  wrapper.vm.onVisitorInput('l')
  vi.advanceTimersByTime(300)
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, {})
  assert.equal(api.post.mock.calls.length, calls, 'no second identical request')
  assert.equal(input.element.value, 'l')

  await input.setValue('van ')
  wrapper.vm.onVisitorInput('van ')
  vi.advanceTimersByTime(300)
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { surname: 'van' })
  assert.equal(input.element.value, 'van ', 'the trailing space stays, so "van der" can be typed')
})

test('iSAMS sync log: editing a picked visitor searches the surname part', async () => {
  vi.useFakeTimers()
  const { wrapper, router } = await mountLog('/reports/isams-sync-log?visitor=4180')

  wrapper.vm.onVisitorInput('Lovelace, Ad')
  vi.advanceTimersByTime(300)
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { surname: 'Lovelace' })
})

test('iSAMS sync log: the picker allows no future day and at most 92 days from the first day picked', async () => {
  const { wrapper } = await mountLog()
  const day = (iso) => new Date(`${iso}T12:00:00`)
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)

  assert.equal(wrapper.vm.isDisabledDay(tomorrow), true)
  assert.equal(wrapper.vm.isDisabledDay(day('2026-01-01')), false)

  wrapper.vm.onCalendarChange([day('2026-06-01'), null])
  assert.equal(wrapper.vm.isDisabledDay(day('2026-08-31')), false, 'the 92nd day')
  assert.equal(wrapper.vm.isDisabledDay(day('2026-09-01')), true)
  assert.equal(wrapper.vm.isDisabledDay(day('2026-03-02')), false, '92 days back')
  assert.equal(wrapper.vm.isDisabledDay(day('2026-03-01')), true)

  wrapper.vm.onCalendarChange([day('2026-06-01'), day('2026-06-05')])
  assert.equal(wrapper.vm.isDisabledDay(day('2026-09-01')), false, 'free again once the range is picked')
})

// ===== through the page, so a template binding that comes loose is caught =====
test('iSAMS sync log (DOM): a preset button, typing in Visitor, a column header and a tab', async () => {
  const { wrapper, router } = await mountLog()

  const preset = wrapper.findAll('.el-radio-button').find((el) => el.text() === 'Last 7 days')
  await preset.find('input').setValue(true)
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { period: 'last7' })

  vi.useFakeTimers()
  await wrapper.find('.el-autocomplete input').setValue('love')
  vi.advanceTimersByTime(300)
  await flushPromises()
  vi.useRealTimers()
  assert.deepEqual(router.currentRoute.value.query, { period: 'last7', surname: 'love' })

  const errorHeader = wrapper.findAll('.el-table__header th').find((th) => th.text() === 'Error')
  await errorHeader.find('.cell').trigger('click')
  await flushPromises()
  assert.equal(router.currentRoute.value.query.sort, 'error_type:asc')

  const attendance = wrapper.findAll('.el-tabs__item').find((tab) => tab.text() === 'Attendance Report')
  await attendance.trigger('click')
  await flushPromises()
  assert.equal(router.currentRoute.value.fullPath, '/reports?report=attendance')
})

test('iSAMS sync log: a second click on the pressed counter goes back to the default types', async () => {
  const { wrapper, router } = await mountLog('/reports/isams-sync-log?type=connection')
  await wrapper.findAll('.sync-counter')[0].trigger('click')
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, {})
})

test('iSAMS sync log: a page past the end goes to the last page', async () => {
  api.post.mockImplementation(async (url, body) => ({
    data: { data: body.page > 1 ? [] : entries, total: 3, page: body.page, limit: 50, error_type_counts: {} },
  }))
  const { wrapper, router } = await mountLog('/reports/isams-sync-log?page=9')
  assert.deepEqual(router.currentRoute.value.query, {})
  assert.equal(lastBody().page, 1)
  assert.equal(tableRows(wrapper).length, 3)
})

test('iSAMS sync log: the URL is rewritten to what is applied', async () => {
  const { router } = await mountLog(
    '/reports/isams-sync-log?period=custom&from=2026-01-01&to=2026-12-31&sort=foo:up&limit=7&visitor=abc&surname=l',
  )
  assert.deepEqual(router.currentRoute.value.query, { period: 'custom', from: '2026-01-01', to: '2026-04-02' })
  assert.equal(lastBody().to, '2026-04-02')
})

test('iSAMS sync log: no count and no pager after a failed load', async () => {
  api.post.mockRejectedValueOnce(new Error('Network Error'))
  const { wrapper } = await mountLog()
  assert.equal(wrapper.find('.sync-count').text(), '')
  assert.ok(!wrapper.find('.el-pagination').exists())
})

test('iSAMS sync log: Reset filters moves the focus to the first filter', async () => {
  const { wrapper } = await mountLog('/reports/isams-sync-log?source=kiosk')
  await button(wrapper, 'Reset filters').trigger('click')
  await flushPromises()
  assert.ok(document.activeElement === wrapper.find('.el-autocomplete input').element)
})

test('iSAMS sync log: a row opened on page 2 stays on page 2, and closing keeps it too', async () => {
  api.post.mockImplementation(async (url, body) => ({
    data: { data: entries, total: 120, page: body.page, limit: 50, error_type_counts: {} },
  }))
  const { wrapper, router } = await mountLog('/reports/isams-sync-log?page=2')
  const calls = api.post.mock.calls.length

  await wrapper.findAll('.el-table__body-wrapper tr')[0].trigger('click')
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { page: '2', log: '1' })
  assert.ok(wrapper.find('.details-card').exists())

  await wrapper.find('[aria-label="Close details"]').trigger('click')
  await flushPromises()
  assert.deepEqual(router.currentRoute.value.query, { page: '2' })
  assert.equal(api.post.mock.calls.length, calls, 'opening and closing do not reload')
})
