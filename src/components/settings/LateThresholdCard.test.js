// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus, { ElMessage } from 'element-plus'
import LateThresholdCard from './LateThresholdCard.vue'
import api from '../../services/api.js'

vi.mock('../../services/api.js', () => ({ default: { get: vi.fn(), put: vi.fn() } }))

let success
let error

beforeEach(() => {
  success = vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
  error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  api.get.mockResolvedValue({ data: { late_after: '08:30' } })
  api.put.mockImplementation(async (url, body) => ({ data: body }))
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

const mountCard = async () => {
  const wrapper = mount(LateThresholdCard, { global: { plugins: [ElementPlus] } })
  await flushPromises()
  return wrapper
}

test('loads the saved time and saves a new one', async () => {
  const wrapper = await mountCard()
  assert.equal(api.get.mock.calls[0][0], '/settings/attendance')
  assert.equal(wrapper.find('input').element.value, '08:30')

  wrapper.vm.lateAfter = '09:15'
  await wrapper.find('button.el-button--primary').trigger('click')
  await flushPromises()

  assert.deepEqual(api.put.mock.calls[0], ['/settings/attendance', { late_after: '09:15' }])
  assert.deepEqual(success.mock.calls, [['Late arrival time saved']])
})

test('a failed load keeps the default; a failed save shows the backend message', async () => {
  api.get.mockRejectedValue(new Error('offline'))
  api.put.mockRejectedValue({ response: { data: { error: 'late_after must be HH:MM' } } })
  const wrapper = await mountCard()

  assert.equal(wrapper.find('input').element.value, '09:00')
  assert.deepEqual(error.mock.calls, [['Failed to load the late arrival time']])

  await wrapper.find('button.el-button--primary').trigger('click')
  await flushPromises()
  assert.deepEqual(error.mock.calls.at(-1), ['late_after must be HH:MM'])
})
