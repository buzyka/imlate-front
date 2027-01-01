// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus, { ElMessage } from 'element-plus'
import AttendanceReport from './AttendanceReport.vue'
import api from '../../services/api.js'

vi.mock('../../services/api.js', () => ({ default: { post: vi.fn(), get: vi.fn() } }))

// Monday 31 August to Sunday 6 September 2026: in the past, so every weekday has occurred
const WEEK = { from: '2026-08-31', to: '2026-09-06' }
const filters = (patch = {}) => ({
  type: null,
  status: null,
  grades: [],
  formGroups: [],
  surname: '',
  range: WEEK,
  ...patch,
})

const row = (id, surname, days, totalHours) => ({
  visitor_id: id,
  name: `Name${id}`,
  surname,
  total_hours: totalHours,
  days,
})
const ROWS = [
  row(
    1,
    'Lovelace',
    [
      { date: '2026-08-31', state: 'completed', check_in: '08:41', check_out: '16:07', hours: 7.4, clear_hours: 6 },
      { date: '2026-09-01', state: 'late', check_in: '09:12', check_out: '15:20', hours: 6.1, clear_hours: 5 },
      { date: '2026-09-02', state: 'absent' },
    ],
    13.5,
  ),
  row(2, 'Hopper', [{ date: '2026-08-31', state: 'absent' }], 0),
]
const matrix = (data = ROWS, total = 42) => ({
  data: {
    data,
    total,
    school_days: ['2026-08-31', '2026-09-01', '2026-09-02', '2026-09-03', '2026-09-04'],
    per_day: [
      { date: '2026-08-31', present: 30 },
      { date: '2026-09-01', present: 28 },
    ],
    summary: { avg_hours_per_day: 6.75, late_arrivals: 4, absences: 9 },
  },
})
const mounted = []

beforeEach(() => {
  api.post.mockResolvedValue(matrix())
  api.get.mockResolvedValue({ data: { late_after: '08:45' } })
})

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

async function mountReport(props = {}) {
  const wrapper = mount(AttendanceReport, {
    props: {
      applied: filters(),
      chips: [{ key: 'range', label: 'Range', value: '2026-08-31 to 2026-09-06' }],
      query: '',
      ...props,
    },
    attachTo: document.body,
    global: { plugins: [ElementPlus] },
  })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

const lastBody = () => api.post.mock.calls.at(-1)[1]
const texts = (els) => els.map((el) => el.text())

test('requests the applied range and filters; KPIs from the summary with the saved late threshold', async () => {
  const wrapper = await mountReport({ applied: filters({ type: true, status: 'signed_in', surname: 'love' }) })

  assert.equal(api.post.mock.calls[0][0], '/reports/attendance')
  assert.deepEqual(lastBody(), {
    from: '2026-08-31',
    to: '2026-09-06',
    page: 1,
    limit: 20,
    filters: { is_student: true, surname: 'love' },
  })
  assert.equal(api.get.mock.calls[0][0], '/settings/attendance')
  assert.deepEqual(texts(wrapper.findAll('.kpi-stat-value')), ['6.8', '4', '9'])
  assert.match(wrapper.find('.kpi-row').text(), /5 of 5 working days elapsed/)
  assert.match(wrapper.find('.kpi-row').text(), /After 08:45/)
  assert.match(wrapper.find('.legend').text(), /Late arrivalafter 08:45/)
  assert.match(wrapper.find('.legend').text(), /Absentdash/)
  assert.match(wrapper.find('.section-heading').text(), /Attendance 2026-08-31 to 2026-09-06/)
  assert.equal(wrapper.find('.table-toolbar-count').text(), '42 rows')
  assert.match(wrapper.find('.pagination-info').text(), /42 visitors × 7 days/)
})

test('the matrix: a cell per day with its state, the row total and the Present / day footer', async () => {
  const wrapper = await mountReport()
  const [first, second] = wrapper.findAll('tbody tr').map((tr) => tr.findAll('td'))

  assert.deepEqual(texts(first), ['1', 'Lovelace Name1', '7.4', '6.1', '—', '', '', '', '', '13.5'])
  assert.ok(first[2].classes().includes('pivot-cell--completed'))
  assert.ok(first[3].classes().includes('pivot-cell--late'))
  assert.equal(first[3].attributes('title'), 'Lovelace, 09:12 to 15:20 (late arrival), 5.0 h without breaks')
  assert.ok(first[4].classes().includes('pivot-cell--absent'))
  assert.ok(first[5].classes().includes('pivot-cell--none'), 'a day the backend left out stays blank')
  assert.ok(first[7].classes().includes('pivot-cell--weekend'))
  assert.equal(second[0].text(), '2')

  assert.deepEqual(
    texts(wrapper.findAll('tfoot td')),
    ['', 'Present / day', '30', '28', '0', '0', '0', '—', '—', '13.5'],
    'present per day over the whole report, like the KPIs',
  )
})

test('days that have not occurred yet are empty, and the legend row says how many have', async () => {
  const wrapper = await mountReport({ applied: filters({ range: { from: '2099-01-05', to: '2099-01-09' } }) })

  assert.match(
    wrapper.find('.legend-row').text(),
    /Totals cover 0 of 5 working days\. The rest have not occurred yet\./,
  )
  assert.ok(wrapper.find('tbody td.pivot-cell--future').exists())
  const footer = texts(wrapper.findAll('tfoot td.pivot-foot-day'))
  assert.deepEqual(footer, ['—', '—', '—', '—', '—'], 'never 0 for a day that has not occurred')
})

test('one visitor on one day: the counts read in the singular', async () => {
  api.post.mockResolvedValue(matrix([ROWS[1]], 1))
  const wrapper = await mountReport({ applied: filters({ range: { from: '2099-01-05', to: '2099-01-05' } }) })

  assert.match(wrapper.find('.pagination-info').text(), /^1 visitor × 1 day$/)
  assert.match(wrapper.find('.kpi-row').text(), /0 of 1 working day elapsed/)
  assert.match(wrapper.find('.legend-row').text(), /Totals cover 0 of 1 working day\. The rest/)
  assert.equal(wrapper.find('.table-toolbar-count').text(), '1 row')
})

test('a range over 45 days asks for the first 45 and says so', async () => {
  const wrapper = await mountReport({ applied: filters({ range: { from: '2026-01-01', to: '2026-03-31' } }) })

  assert.equal(lastBody().to, '2026-02-14')
  assert.equal(wrapper.findAll('thead .pivot-day-head').length, 45)
  assert.match(wrapper.find('.legend-row').text(), /Showing the first 45 days of the range/)
  assert.match(
    wrapper.find('.section-heading').text(),
    /Attendance 2026-01-01 to 2026-02-14/,
    'the title says what is shown',
  )
})

test('sorting by name asks the server for surname order from page 1; clearing it sends no order', async () => {
  const wrapper = await mountReport()
  const grid = wrapper.findComponent({ name: 'PivotGrid' })
  assert.equal(
    wrapper.find('thead th[aria-sort]').attributes('aria-sort'),
    'ascending',
    'the default order is A to Z, so the first click gives Z to A',
  )

  grid.vm.$emit('sort-change', { key: 'name', direction: 'desc' })
  await flushPromises()
  assert.deepEqual(lastBody().order, { field: 'surname', direction: 'desc' })
  assert.equal(lastBody().page, 1)

  grid.vm.$emit('sort-change', { key: 'name', direction: null })
  await flushPromises()
  assert.equal('order' in lastBody(), false)
})

test('new applied filters reload from page 1; pages request their page', async () => {
  const wrapper = await mountReport()
  wrapper.findComponent({ name: 'ElPagination' }).vm.$emit('current-change', 3)
  await flushPromises()
  assert.equal(lastBody().page, 3)

  await wrapper.setProps({ applied: filters({ grades: [9], type: true }) })
  await flushPromises()
  assert.equal(lastBody().page, 1)
  assert.deepEqual(lastBody().filters, { is_student: true, year_group: [9] })
})

test('the search goes to the server: the rows, the count and the footer are what it returns', async () => {
  const chips = [
    { key: 'surname', label: 'Surname', value: 'hop' },
    { key: 'range', label: 'Range', value: '2026-08-31 to 2026-09-06' },
  ]
  api.post.mockResolvedValue(matrix([ROWS[1]], 1))
  const wrapper = await mountReport({ query: 'hop', applied: filters({ surname: 'hop' }), chips })

  assert.deepEqual(lastBody().filters, { surname: 'hop' })
  assert.equal(wrapper.findAll('tbody tr').length, 1)
  assert.equal(wrapper.find('.table-toolbar-count').text(), '1 row')
  assert.equal(wrapper.find('.table-toolbar input').attributes('maxlength'), '64')
  assert.deepEqual(texts(wrapper.findAll('tfoot td.pivot-foot-day')).slice(0, 2), ['30', '28'], 'per_day as sent')

  // Enter or clear in the toolbar asks Reports to apply the search at once
  await wrapper.find('.table-toolbar input').trigger('keyup', { key: 'Enter' })
  assert.equal(wrapper.emitted('search').length, 1)

  api.post.mockResolvedValue(matrix([], 0))
  await wrapper.setProps({ applied: filters({ surname: 'nobody' }) })
  await flushPromises()
  assert.match(wrapper.find('.table-empty').text(), /Try widening the filters or clearing the search\./)

  await wrapper.setProps({ query: '', applied: filters(), chips: [chips[1]] })
  await flushPromises()
  assert.match(wrapper.find('.table-empty').text(), /No visitor activity in this period\./)
})

test('CSV downloads the attendance export without paging', async () => {
  const success = vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  URL.createObjectURL = vi.fn(() => 'blob:csv')
  URL.revokeObjectURL = vi.fn()
  const wrapper = await mountReport()
  api.post.mockResolvedValue({ data: new Blob(['#']), headers: {} })

  await wrapper
    .findAll('.table-toolbar button')
    .find((b) => b.text() === 'CSV')
    .trigger('click')
  await flushPromises()

  const [url, body, config] = api.post.mock.calls.at(-1)
  assert.equal(url, '/reports/attendance/export')
  assert.deepEqual(body, { from: '2026-08-31', to: '2026-09-06', filters: {} })
  assert.equal(config.responseType, 'blob')
  assert.equal(click.mock.instances[0].download, 'attendance-report-2026-08-31.csv')
  assert.deepEqual(success.mock.calls.at(-1), ['Export started: CSV'])
  click.mockRestore()
  success.mockRestore()
})

test('PDF loads every page of 200 and prints the matrix in landscape until afterprint', async () => {
  const success = vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
  const wrapper = await mountReport()
  const all = Array.from({ length: 250 }, (_, i) => row(i + 1, `S${i + 1}`, [], 1))
  api.post.mockImplementation(async (url, body) => ({
    data: { data: all.slice((body.page - 1) * body.limit, body.page * body.limit), total: all.length },
  }))
  let printed = null
  window.print = vi.fn(() => {
    const section = document.querySelector('.print-report')
    printed = {
      landscape: section.classList.contains('print-report--landscape'),
      rows: section.querySelectorAll('tbody tr').length,
      heads: section.querySelectorAll('thead th').length,
      title: section.querySelector('.print-title').textContent,
    }
  })

  await wrapper
    .findAll('.table-toolbar button')
    .find((b) => b.text() === 'PDF')
    .trigger('click')
  await flushPromises()

  assert.deepEqual(
    api.post.mock.calls.slice(1).map(([, body]) => [body.page, body.limit]),
    [
      [1, 200],
      [2, 200],
    ],
  )
  assert.deepEqual(printed, { landscape: true, rows: 250, heads: 10, title: 'Attendance 2026-08-31 to 2026-09-06' })
  window.dispatchEvent(new Event('afterprint'))
  await flushPromises()
  assert.equal(document.querySelector('.print-report'), null)
  delete window.print
  success.mockRestore()
})

test('a failed load shows an error message, says so to Reports and keeps the pager on the page shown', async () => {
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  const wrapper = await mountReport()
  assert.equal(wrapper.emitted('loaded').length, 1)
  api.post.mockRejectedValue(new Error('offline'))

  wrapper.findComponent({ name: 'ElPagination' }).vm.$emit('current-change', 3)
  await flushPromises()

  assert.deepEqual(error.mock.calls, [['Failed to load the report']])
  assert.equal(wrapper.emitted('failed').length, 1)
  assert.equal(wrapper.findComponent({ name: 'ElPagination' }).props('currentPage'), 1)
  error.mockRestore()
})

test('CSV of an empty matrix says so instead of downloading a header', async () => {
  const info = vi.spyOn(ElMessage, 'info').mockImplementation(() => {})
  api.post.mockResolvedValue(matrix([], 0))
  const wrapper = await mountReport()
  const calls = api.post.mock.calls.length

  await wrapper
    .findAll('.table-toolbar button')
    .find((b) => b.text() === 'CSV')
    .trigger('click')
  await flushPromises()

  assert.equal(api.post.mock.calls.length, calls)
  assert.deepEqual(info.mock.calls, [['No rows to export']])
  info.mockRestore()
})
