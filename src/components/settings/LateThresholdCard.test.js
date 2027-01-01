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
  // el-form-item shows its error 100 ms after it changes; fake timers skip the wait
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  success = vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
  error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  api.get.mockResolvedValue({ data: { late_after: '08:30' } })
  api.put.mockImplementation(async (url, body) => ({ data: body }))
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

const mountCard = async () => {
  const wrapper = mount(LateThresholdCard, { attachTo: document.body, global: { plugins: [ElementPlus] } })
  await flushPromises()
  return wrapper
}

const field = (wrapper) => wrapper.find('input[aria-label="Late after"]')
const saveButton = (wrapper) => wrapper.find('button.el-button--primary')
const fieldError = (wrapper) => wrapper.find('.el-form-item__error').text()

async function settle() {
  await flushPromises()
  vi.advanceTimersByTime(150)
  await flushPromises()
}

// types a time and leaves the field, as a user does
async function typeTime(wrapper, value) {
  await field(wrapper).trigger('focus')
  await field(wrapper).setValue(value)
  await field(wrapper).trigger('blur')
  await settle()
}

test('loads the saved time; Save waits for a change and shows the time as the server stored it', async () => {
  const wrapper = await mountCard()
  assert.equal(api.get.mock.calls[0][0], '/settings/attendance')
  assert.equal(field(wrapper).element.value, '08:30')
  assert.equal(field(wrapper).attributes('placeholder'), 'HH:MM')
  assert.equal(field(wrapper).attributes('maxlength'), '5')
  assert.equal(saveButton(wrapper).attributes('disabled'), '', 'nothing to save yet')

  api.put.mockResolvedValue({ data: { late_after: '07:35' } })
  await typeTime(wrapper, '7:35')
  assert.equal(saveButton(wrapper).attributes('disabled'), undefined)
  await saveButton(wrapper).trigger('click')
  await flushPromises()

  assert.deepEqual(api.put.mock.calls[0], ['/settings/attendance', { late_after: '07:35' }])
  assert.deepEqual(success.mock.calls, [['Late arrival time saved']])
  assert.equal(field(wrapper).element.value, '07:35')
  assert.equal(saveButton(wrapper).attributes('disabled'), '', 'saved: nothing changed any more')
})

test('a time out of range is refused at the field, as typed, and nothing is sent', async () => {
  const wrapper = await mountCard()

  await field(wrapper).setValue('25:9')
  await settle()
  assert.equal(wrapper.find('.el-form-item__error').exists(), false, 'no error while typing')

  for (const bad of ['25:99', '24:00', '12:60', '9:5x', 'abc']) {
    await typeTime(wrapper, bad)
    assert.equal(field(wrapper).element.value, bad, 'never turned into another time')
    assert.equal(fieldError(wrapper), 'Enter a time between 00:00 and 23:59')
    assert.equal(field(wrapper).attributes('aria-invalid'), 'true')
    assert.equal(saveButton(wrapper).attributes('disabled'), '')
  }

  await typeTime(wrapper, '')
  assert.equal(fieldError(wrapper), 'Late after is required')
  assert.equal(saveButton(wrapper).attributes('disabled'), '')

  await saveButton(wrapper).trigger('click')
  await flushPromises()
  assert.equal(api.put.mock.calls.length, 0)
})

test('Enter shows the error at once and tidies a valid time', async () => {
  const wrapper = await mountCard()

  await field(wrapper).setValue('25:99')
  await field(wrapper).trigger('keyup', { key: 'Enter' })
  await settle()
  assert.equal(fieldError(wrapper), 'Enter a time between 00:00 and 23:59')

  await field(wrapper).setValue(' 0:00')
  await field(wrapper).trigger('keyup', { key: 'Enter' })
  await settle()
  assert.equal(field(wrapper).element.value, '00:00')
  assert.equal(wrapper.find('.el-form-item__error').exists(), false)
})

test('a 400 shows the server message at the field until the time is edited; other failures are a message', async () => {
  const wrapper = await mountCard()
  api.put.mockRejectedValueOnce({ response: { status: 400, data: { error: 'late_after must be HH:MM' } } })

  await typeTime(wrapper, '23:59')
  await saveButton(wrapper).trigger('click')
  await settle()
  assert.equal(fieldError(wrapper), 'late_after must be HH:MM')
  assert.equal(error.mock.calls.length, 0)
  assert.equal(saveButton(wrapper).attributes('disabled'), '', 'the refused time is not sent again')

  await typeTime(wrapper, '23:58')
  assert.equal(wrapper.find('.el-form-item__error').exists(), false)

  api.put.mockRejectedValueOnce(new Error('offline'))
  await saveButton(wrapper).trigger('click')
  await flushPromises()
  assert.deepEqual(error.mock.calls, [['Failed to save the late arrival time']])
  assert.equal(field(wrapper).element.value, '23:58', 'the typed time stays for another try')
})

test('the clock button opens the time panel on the current time; only OK changes the field', async () => {
  const wrapper = await mountCard()
  await typeTime(wrapper, '25:99')

  // a fresh picker for every opening, starting from the saved time while the typed one is invalid
  const before = wrapper.findComponent({ name: 'ElTimePicker' })
  await wrapper.find('button[aria-label="Choose time"]').trigger('click')
  await settle()
  const picker = wrapper.findComponent({ name: 'ElTimePicker' })
  assert.notEqual(picker.vm, before.vm)
  assert.equal(picker.props('modelValue'), '08:30')
  assert.equal(picker.props('editable'), false)
  assert.ok(document.querySelector('.late-picker-panel .el-time-panel'), 'the panel is open')

  // scrolling the columns or Cancel: no change event, the typed text stays
  picker.vm.$emit('update:modelValue', '10:00')
  await flushPromises()
  assert.equal(field(wrapper).element.value, '25:99')

  picker.vm.$emit('change', '10:15')
  await settle()
  assert.equal(field(wrapper).element.value, '10:15')
  assert.equal(wrapper.find('.el-form-item__error').exists(), false)
  assert.equal(saveButton(wrapper).attributes('disabled'), undefined)
})

test('OK on the time the panel opened with replaces an invalid typed time; Cancel does not', async () => {
  const wrapper = await mountCard()
  const openPanel = async () => {
    await wrapper.find('button[aria-label="Choose time"]').trigger('click')
    await settle()
    // the panel of the picker just made (an old one may still be fading out)
    return [...document.querySelectorAll('.late-picker-panel')].at(-1)
  }
  await typeTime(wrapper, '25:99')

  ;(await openPanel()).querySelector('.el-time-panel__btn.cancel').click()
  await settle()
  assert.equal(field(wrapper).element.value, '25:99')

  ;(await openPanel()).querySelector('.el-time-panel__btn.confirm').click()
  await settle()
  assert.equal(field(wrapper).element.value, '08:30')
  assert.equal(wrapper.find('.el-form-item__error').exists(), false)
})

test('closing the panel stops watching its OK and gives the focus back to the clock button', async () => {
  const wrapper = await mountCard()
  const removed = vi.spyOn(document, 'removeEventListener')
  await wrapper.find('button[aria-label="Choose time"]').trigger('click')
  await settle()
  document.activeElement?.blur()

  wrapper.findComponent({ name: 'ElTimePicker' }).vm.$emit('visible-change', false)
  await flushPromises()

  assert.ok(removed.mock.calls.some(([type, , capture]) => type === 'click' && capture === true))
  assert.equal(document.activeElement, wrapper.find('button[aria-label="Choose time"]').element)
})

test('a failed load keeps the default, says so and lets it be saved', async () => {
  api.get.mockRejectedValue(new Error('offline'))
  const wrapper = await mountCard()

  assert.equal(field(wrapper).element.value, '09:00')
  assert.deepEqual(error.mock.calls, [['Failed to load the late arrival time']])
  assert.equal(saveButton(wrapper).attributes('disabled'), undefined, 'the default can be saved on purpose')
})
