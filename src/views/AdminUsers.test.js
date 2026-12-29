// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import AdminUsers from './AdminUsers.vue'
import api from '../services/api.js'
import { confirmDelete } from '../features/confirm.js'

vi.mock('../services/api.js', () => ({ default: { get: vi.fn(), put: vi.fn(), delete: vi.fn() } }))
vi.mock('../features/confirm.js', () => ({ confirmDelete: vi.fn() }))

const users = [
  { id: 1, username: 'ada', name: 'Ada', surname: 'Lovelace', role: 'admin', is_active: true },
  { id: 2, username: 'j.doe', name: 'John', surname: 'Doe', role: 'terminal', is_active: false },
]
const mounted = []

beforeEach(() => {
  api.get.mockResolvedValue({ data: users })
  api.put.mockResolvedValue({ data: {} })
  api.delete.mockResolvedValue({})
})

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

async function mountAdminUsers() {
  const wrapper = mount(AdminUsers, { attachTo: document.body, global: { plugins: [ElementPlus] } })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

const button = (wrapper, label) => wrapper.findAll('button').find((b) => b.text() === label)

async function openPasswordForm(wrapper) {
  await wrapper.findAll('.el-table__body tr')[0].trigger('click')
  await flushPromises()
  await button(wrapper, 'Change Password').trigger('click')
  await flushPromises()
}

async function submitPassword(wrapper, password, confirmPassword) {
  const [newInput, confirmInput] = wrapper.findAll('input[type="password"]')
  await newInput.setValue(password)
  await confirmInput.setValue(confirmPassword)
  await button(wrapper, 'Save Password').trigger('click')
  await flushPromises()
  // Element Plus shows (and hides) a form item's error 100ms after validation (a debounced state)
  await new Promise((resolve) => setTimeout(resolve, 120))
  return wrapper.findAll('.el-form-item__error').map((error) => error.text())
}

test('Admin Users: the password validators block weak or mismatched passwords', async () => {
  const wrapper = await mountAdminUsers()
  await openPasswordForm(wrapper)
  assert.match(wrapper.text(), /Change Password for ada/)

  assert.deepEqual(await submitPassword(wrapper, 'Short1', ''), [
    'At least 8 characters',
    'Password confirmation is required',
  ])
  assert.deepEqual(await submitPassword(wrapper, 'lowercase1', 'lowercase1'), ['Must contain an uppercase letter'])
  assert.deepEqual(await submitPassword(wrapper, 'Strong123', 'Strong124'), ['Passwords do not match'])
  assert.equal(api.put.mock.calls.length, 0)

  assert.deepEqual(await submitPassword(wrapper, 'Strong123', 'Strong123'), [])
  assert.deepEqual(api.put.mock.calls[0], ['/users/1/password', { password: 'Strong123' }])
})

test('Admin Users: delete asks for confirmation and deletes only when confirmed', async () => {
  const wrapper = await mountAdminUsers()
  const deleteButton = () => wrapper.find('[aria-label="Delete j.doe"]')

  confirmDelete.mockResolvedValueOnce(false)
  await deleteButton().trigger('click')
  await flushPromises()

  assert.deepEqual(confirmDelete.mock.calls[0], [
    'Delete user "j.doe"? This cannot be undone.',
    { title: 'Confirm Delete' },
  ])
  assert.equal(api.delete.mock.calls.length, 0)

  confirmDelete.mockResolvedValueOnce(true)
  await deleteButton().trigger('click')
  await flushPromises()

  assert.deepEqual(api.delete.mock.calls[0], ['/users/2'])
  assert.equal(wrapper.find('[aria-label="Delete j.doe"]').exists(), false)
})

test('Admin Users: roles are tagged admin primary, terminal info', async () => {
  const wrapper = await mountAdminUsers()
  const tags = wrapper.findAll('.el-table__body .el-tag').map((tag) => [tag.text(), tag.classes()])

  assert.ok(tags.find(([text, classes]) => text === 'admin' && classes.includes('el-tag--primary')))
  assert.ok(tags.find(([text, classes]) => text === 'terminal' && classes.includes('el-tag--info')))
})

test('Admin Users: the Edit button opens the row in the form and focuses its first field', async () => {
  const wrapper = await mountAdminUsers()

  await wrapper.find('[aria-label="Edit j.doe"]').trigger('click')
  await flushPromises()

  assert.match(wrapper.text(), /Edit User/)
  assert.equal(wrapper.find('.el-form .el-input__inner').element.value, 'j.doe')
  assert.ok(wrapper.findAll('.el-table__body tr')[1].classes().includes('current-row'))
  // Username is read-only in Edit mode, so focus lands on Name
  const fields = wrapper.findAll('.el-form .el-input__inner')
  assert.equal(fields[0].element.disabled, true)
  assert.equal(document.activeElement, fields[1].element)
  assert.equal(fields[1].element.value, 'John')
})
