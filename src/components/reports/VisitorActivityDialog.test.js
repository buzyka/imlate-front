// @vitest-environment happy-dom
import { afterEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus, { ElMessage } from 'element-plus'
import VisitorActivityDialog from './VisitorActivityDialog.vue'
import { getVisitorTracks } from '../../services/visitor-activity.js'
import { formatIsoDay } from '../../features/format.js'

vi.mock('../../services/visitor-activity.js', () => ({ getVisitorTracks: vi.fn() }))

const visitor = (id = 7) => ({
  visitor_id: id,
  name: 'Ada',
  surname: 'Lovelace',
  form_group: '6 A',
  is_student: true,
  sign_status: 'signed_out',
  image: '',
})
const at = (hours, minutes) => new Date(2026, 11, 28, hours, minutes).toISOString()
const tracks = [
  { id: 1, created_at: at(8, 2), source: { type: 'terminal', name: 'Main gate' } },
  { id: 2, created_at: at(12, 30), source: { type: 'manual', name: 'Admin User', reason: 'Forgot the card' } },
  { id: 3, created_at: at(17, 5), source: { type: 'terminal', name: null } },
  { id: 4, created_at: at(17, 30), source: { type: 'manual', name: null, reason: null } },
]
const TODAY = formatIsoDay(new Date())
const mounted = []

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.clearAllMocks()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

async function mountDialog(props = {}) {
  const wrapper = mount(VisitorActivityDialog, {
    attachTo: document.body,
    props: { modelValue: true, visitor: visitor(), date: TODAY, ...props },
    global: { plugins: [ElementPlus] },
  })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

const tableRows = (wrapper) =>
  wrapper.findAll('.activity-table .el-table__body tr').map((row) => row.findAll('td').map((td) => td.text()))

test('Visitor Activity: shows the visitor and asks for their tracks of the Fire list day', async () => {
  getVisitorTracks.mockResolvedValue(tracks)
  const wrapper = await mountDialog()

  assert.deepEqual(getVisitorTracks.mock.calls, [[7, TODAY]])
  assert.equal(wrapper.find('.el-dialog__title').text(), 'Visitor Activity')
  assert.equal(wrapper.find('.dialog-name').text(), 'Ada Lovelace')
  assert.equal(wrapper.find('.activity-meta').text(), '6 A · Student: Yes')
  assert.equal(wrapper.find('.dialog-hero .el-tag').text(), 'Signed out')
  assert.equal(wrapper.find('.dialog-section-label').text(), `Today · ${TODAY}`)
})

test('Visitor Activity: terminal tracks show the terminal, manual ones are marked with who and why', async () => {
  getVisitorTracks.mockResolvedValue(tracks)
  const wrapper = await mountDialog()

  assert.deepEqual(tableRows(wrapper), [
    ['2026-12-28 08:02', 'Main gate'],
    ['2026-12-28 12:30', 'Manualby Admin UserForgot the card'],
    ['2026-12-28 17:05', 'Unknown terminal'],
    ['2026-12-28 17:30', 'ManualNo reason given'],
  ])
  // only the manual tracks are tagged, with its author and the reason on their own lines
  assert.equal(wrapper.findAll('.activity-table .el-tag').length, 2)
  assert.equal(wrapper.find('.activity-source .el-tag').text(), 'Manual')
  // a manual track without an author shows no `by` line
  assert.equal(wrapper.findAll('.activity-author').length, 1)
  assert.equal(wrapper.find('.activity-author').text(), 'by Admin User')
  assert.equal(wrapper.find('.activity-reason').text(), 'Forgot the card')
})

test('Visitor Activity: never shows the direction of a track', async () => {
  getVisitorTracks.mockResolvedValue(tracks)
  const wrapper = await mountDialog()

  assert.doesNotMatch(wrapper.find('.activity-table').text(), /sign(ed)? ?(in|out)/i)
})

test('Visitor Activity: a day without tracks says so', async () => {
  getVisitorTracks.mockResolvedValue([])
  const wrapper = await mountDialog()

  assert.equal(wrapper.find('.activity-empty').text(), 'No activity today')
})

test('Visitor Activity: another day, from the iSAMS sync log: no "today", and no status tag without a status', async () => {
  getVisitorTracks.mockResolvedValue([])
  const wrapper = await mountDialog({ date: '2026-12-01', visitor: { ...visitor(), sign_status: undefined } })

  assert.deepEqual(getVisitorTracks.mock.calls, [[7, '2026-12-01']])
  assert.equal(wrapper.find('.dialog-section-label').text(), '2026-12-01')
  assert.equal(wrapper.find('.activity-empty').text(), 'No activity on this day')
  assert.ok(!wrapper.find('.dialog-hero .el-tag').exists())
})

test('Visitor Activity: a failed request shows the error and keeps the visitor', async () => {
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  getVisitorTracks.mockRejectedValue(new Error('boom'))
  const wrapper = await mountDialog()

  assert.deepEqual(error.mock.calls, [['Failed to load visitor activity']])
  assert.equal(wrapper.find('.dialog-name').text(), 'Ada Lovelace')
  assert.equal(wrapper.find('.activity-empty').text(), 'Activity could not be loaded')
})

test('Visitor Activity: shows a skeleton while loading', async () => {
  let resolve
  getVisitorTracks.mockReturnValue(new Promise((r) => (resolve = r)))
  const wrapper = await mountDialog()

  assert.ok(wrapper.find('.activity-skeleton').exists())
  assert.equal(wrapper.find('.activity-table').exists(), false)

  resolve(tracks)
  await flushPromises()
  assert.equal(wrapper.find('.activity-skeleton').exists(), false)
  assert.equal(tableRows(wrapper).length, 4)
})

test('Visitor Activity: only the latest visitor lands when the previous request answers late', async () => {
  let resolveFirst
  getVisitorTracks.mockReturnValueOnce(new Promise((r) => (resolveFirst = r))).mockResolvedValueOnce([tracks[0]])
  const wrapper = await mountDialog()

  await wrapper.setProps({ visitor: visitor(8) })
  await flushPromises()
  resolveFirst(tracks)
  await flushPromises()

  assert.deepEqual(
    getVisitorTracks.mock.calls.map(([id]) => id),
    [7, 8],
  )
  assert.deepEqual(tableRows(wrapper), [['2026-12-28 08:02', 'Main gate']])
})

test('Visitor Activity: a late failure of the previous visitor does not show over the latest one', async () => {
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  let rejectFirst
  getVisitorTracks
    .mockReturnValueOnce(new Promise((_, reject) => (rejectFirst = reject)))
    .mockResolvedValueOnce([tracks[0]])
  const wrapper = await mountDialog()

  await wrapper.setProps({ visitor: visitor(8) })
  await flushPromises()
  rejectFirst(new Error('late'))
  await flushPromises()

  assert.equal(error.mock.calls.length, 0)
  assert.deepEqual(tableRows(wrapper), [['2026-12-28 08:02', 'Main gate']])
})

test('Visitor Activity: a request that fails after the dialog was closed shows no error', async () => {
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  let reject
  getVisitorTracks.mockReturnValue(new Promise((_, r) => (reject = r)))
  const wrapper = await mountDialog()

  await wrapper.setProps({ modelValue: false })
  reject(new Error('late'))
  await flushPromises()

  assert.equal(error.mock.calls.length, 0)
})

test('Visitor Activity: loads again on every opening, and not while closed', async () => {
  getVisitorTracks.mockResolvedValue(tracks)
  const wrapper = await mountDialog({ modelValue: false })
  assert.equal(getVisitorTracks.mock.calls.length, 0)

  await wrapper.setProps({ modelValue: true })
  await flushPromises()
  await wrapper.setProps({ modelValue: false })
  await wrapper.setProps({ modelValue: true })
  await flushPromises()

  assert.equal(getVisitorTracks.mock.calls.length, 2)
})

test('Visitor Activity: Close asks the parent to close the dialog', async () => {
  getVisitorTracks.mockResolvedValue(tracks)
  const wrapper = await mountDialog()

  await wrapper
    .findAll('.el-dialog__footer button')
    .find((b) => b.text() === 'Close')
    .trigger('click')

  assert.deepEqual(wrapper.emitted('update:modelValue'), [[false]])
})
