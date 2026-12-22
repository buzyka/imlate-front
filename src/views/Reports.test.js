// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus, { ElMessage } from 'element-plus'
import Reports from './Reports.vue'
import api from '../services/api.js'

vi.mock('../services/api.js', () => ({ default: { post: vi.fn() } }))
vi.mock('../services/form-groups.js', () => ({ loadFormGroups: vi.fn().mockResolvedValue([]) }))

const visit = (id, status) => ({
  visitor_id: id,
  name: `Name ${id}`,
  surname: `Surname ${id}`,
  form_group: '',
  is_student: true,
  visit_date: '2026-12-22 08:00:00',
  sign_status: status,
})
const visits = [
  visit(1, 'signed_in'),
  visit(2, 'signed_out'),
  visit(3, 'signed_in'),
  visit(4, 'not_signed'),
  visit(5, 'signed_in'),
]
const mounted = []

beforeEach(() => {
  api.post.mockResolvedValue({ data: { data: visits, total: visits.length } })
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

test('Reports: the KPI numbers equal the rows per status in the table', async () => {
  const wrapper = await mountReports()

  const kpis = wrapper
    .findAll('.kpi-stat')
    .map((kpi) => [kpi.find('.kpi-stat-label').text(), Number(kpi.find('.kpi-stat-value').text())])
  const statuses = wrapper.findAll('.el-table__body tr').map((row) => row.findAll('td').at(-1).text())
  const count = (label) => statuses.filter((status) => status === label).length

  assert.deepEqual(kpis, [
    ['Signed in', count('Signed in')],
    ['Signed out', count('Signed out')],
    ['Not signed', count('Not signed')],
  ])
  assert.deepEqual(
    kpis.map(([, value]) => value),
    [3, 1, 1],
  )
})

test('Reports: rows carry the status wash and a status tag', async () => {
  const wrapper = await mountReports()
  const rows = wrapper.findAll('.el-table__body tr')

  assert.deepEqual(
    rows.map((row) => ['signed-in-row', 'signed-out-row', 'not-signed-row'].find((c) => row.classes().includes(c))),
    ['signed-in-row', 'signed-in-row', 'signed-in-row', 'signed-out-row', 'not-signed-row'],
  )
  const tag = rows[0].find('.el-tag')
  assert.ok(tag.classes().includes('el-tag--success'))
  assert.equal(tag.text(), 'Signed in')
})

test('Reports: an empty report shows No data found and zero counters', async () => {
  api.post.mockResolvedValue({ data: { data: [], total: 0 } })
  const wrapper = await mountReports()

  assert.equal(wrapper.find('.table-empty').text(), 'No data found')
  assert.deepEqual(
    wrapper.findAll('.kpi-stat-value').map((value) => value.text()),
    ['0', '0', '0'],
  )
})

test('Reports: skeletons on first load, then the table stays under an overlay while a filter refetches', async () => {
  const pending = []
  api.post.mockImplementation(() => new Promise((resolve) => pending.push(resolve)))
  const respond = async () => {
    pending.shift()({ data: { data: visits, total: visits.length } })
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
  assert.ok(wrapper.find('.el-table').exists())

  wrapper.vm.page = 2
  wrapper.vm.statusFilter = 'signed_in'
  await new Promise((resolve) => setTimeout(resolve, 350)) // 300ms filter debounce
  await flushPromises()

  assert.equal(api.post.mock.calls.length, 2)
  assert.equal(api.post.mock.calls[1][1].page, 1)
  assert.deepEqual(api.post.mock.calls[1][1].filters.sign_status, ['signed_in'])
  assert.ok(wrapper.find('.el-table').exists())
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
