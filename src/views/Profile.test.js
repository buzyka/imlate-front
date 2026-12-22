// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ElementPlus, { ElMessage } from 'element-plus'
import Profile from './Profile.vue'
import api from '../services/api.js'
import { useAuthStore } from '../stores/auth.js'

vi.mock('../services/api.js', () => ({ default: { put: vi.fn() }, authSession: {} }))

const mounted = []

beforeEach(() => {
  setActivePinia(createPinia())
  useAuthStore().user = { id: 7, username: 'ada', name: 'Ada', surname: 'Lovelace', role: 'admin' }
  api.put.mockResolvedValue({})
  vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
})

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.clearAllMocks()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

async function mountProfile() {
  const wrapper = mount(Profile, { attachTo: document.body, global: { plugins: [ElementPlus] } })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

const button = (wrapper, label) => wrapper.findAll('button').find((b) => b.text() === label)

async function submitPassword(wrapper, password, confirmPassword) {
  const [newInput, confirmInput] = wrapper.findAll('input[type="password"]')
  await newInput.setValue(password)
  await confirmInput.setValue(confirmPassword)
  await button(wrapper, 'Save').trigger('click')
  await flushPromises()
  // Element Plus shows (and hides) a form item's error 100ms after validation (a debounced state)
  await new Promise((resolve) => setTimeout(resolve, 120))
  return wrapper.findAll('.el-form-item__error').map((error) => error.text())
}

test('Profile: shows the signed-in user read-only', async () => {
  const wrapper = await mountProfile()
  const inputs = wrapper.findAll('.el-input__inner')

  assert.deepEqual(
    inputs.map((input) => input.element.value),
    ['ada', 'Ada', 'Lovelace', 'admin'],
  )
  assert.ok(inputs.every((input) => input.element.disabled))
})

test('Profile: the confirm-password validator requires a matching confirmation', async () => {
  const wrapper = await mountProfile()
  await button(wrapper, 'Change Password').trigger('click')
  await flushPromises()

  assert.deepEqual(await submitPassword(wrapper, 'Strong123', ''), ['Password confirmation is required'])
  assert.deepEqual(await submitPassword(wrapper, 'Strong123', 'Strong124'), ['Passwords do not match'])
  assert.equal(api.put.mock.calls.length, 0)

  assert.deepEqual(await submitPassword(wrapper, 'Strong123', 'Strong123'), [])
  assert.deepEqual(api.put.mock.calls[0], ['/users/7/password', { password: 'Strong123' }])
  assert.deepEqual(ElMessage.success.mock.calls[0], ['Password updated successfully'])
  assert.ok(button(wrapper, 'Change Password'))
})

test('Profile: the strength validator rejects a weak password', async () => {
  const wrapper = await mountProfile()
  await button(wrapper, 'Change Password').trigger('click')
  await flushPromises()

  assert.deepEqual(await submitPassword(wrapper, 'short', 'short'), ['Password must be at least 8 characters'])
  assert.deepEqual(await submitPassword(wrapper, 'lowercase1', 'lowercase1'), [
    'Password must contain at least one uppercase letter',
  ])
  assert.equal(api.put.mock.calls.length, 0)
})

test('Profile: a failed save shows the server message, or the fallback', async () => {
  const error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  const wrapper = await mountProfile()
  await button(wrapper, 'Change Password').trigger('click')
  await flushPromises()

  api.put.mockRejectedValueOnce({ response: { data: { message: 'Password reuse is not allowed' } } })
  await submitPassword(wrapper, 'Strong123', 'Strong123')
  api.put.mockRejectedValueOnce(new Error('network'))
  await submitPassword(wrapper, 'Strong123', 'Strong123')

  assert.deepEqual(error.mock.calls, [['Password reuse is not allowed'], ['Failed to update password']])
})

test('Profile: Cancel closes the form and clears it', async () => {
  const wrapper = await mountProfile()
  await button(wrapper, 'Change Password').trigger('click')
  await flushPromises()
  await wrapper.findAll('input[type="password"]')[0].setValue('Typed123')

  await button(wrapper, 'Cancel').trigger('click')
  await flushPromises()
  assert.equal(wrapper.findAll('input[type="password"]').length, 0)

  await button(wrapper, 'Change Password').trigger('click')
  await flushPromises()
  assert.deepEqual(
    wrapper.findAll('input[type="password"]').map((input) => input.element.value),
    ['', ''],
  )
})
