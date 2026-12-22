// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import Users from './Users.vue'
import api from '../services/api.js'
import { confirmDelete } from '../features/confirm.js'

vi.mock('../services/api.js', () => ({ default: { get: vi.fn(), delete: vi.fn() } }))
vi.mock('../services/form-groups.js', () => ({ loadFormGroups: vi.fn().mockResolvedValue([]) }))
vi.mock('../features/confirm.js', () => ({ confirmDelete: vi.fn() }))

const visitors = [
  { id: 1, name: 'Ada', surname: 'Lovelace', is_student: true, grade: 9, form_group: '9 B', keys: ['A1'], image: '' },
  { id: 2, name: 'Grace', surname: 'Hopper', is_student: false, grade: 0, form_group: '', keys: [], image: '' },
]
const mounted = []

beforeEach(() => {
  api.get.mockResolvedValue({ data: visitors })
  api.delete.mockResolvedValue({})
})

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

async function mountUsers() {
  const wrapper = mount(Users, { attachTo: document.body, global: { plugins: [ElementPlus] } })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

const formInputs = (wrapper) => wrapper.findAll('.el-form .el-input__inner').map((input) => input.element.value)

test('Visitors: clicking a row loads it into the edit panel, Reset clears it', async () => {
  const wrapper = await mountUsers()
  assert.match(wrapper.text(), /Create Visitor/)

  await wrapper.findAll('.el-table__body tr')[0].trigger('click')
  await flushPromises()

  assert.match(wrapper.text(), /Edit Visitor/)
  assert.deepEqual(formInputs(wrapper).slice(0, 2), ['Ada', 'Lovelace'])
  assert.ok(wrapper.text().includes('A1'))

  await wrapper
    .findAll('.el-form button')
    .find((button) => button.text() === 'Reset')
    .trigger('click')
  await flushPromises()

  assert.match(wrapper.text(), /Create Visitor/)
  assert.deepEqual(formInputs(wrapper).slice(0, 2), ['', ''])
})

test('Visitors: delete asks for confirmation and deletes only when confirmed', async () => {
  const wrapper = await mountUsers()
  const deleteButton = () => wrapper.find('[aria-label="Delete Grace Hopper"]')

  confirmDelete.mockResolvedValueOnce(false)
  await deleteButton().trigger('click')
  await flushPromises()

  assert.deepEqual(confirmDelete.mock.calls[0], ['Delete visitor "Grace Hopper"?', { title: 'Confirm Delete' }])
  assert.equal(api.delete.mock.calls.length, 0)

  confirmDelete.mockResolvedValueOnce(true)
  await deleteButton().trigger('click')
  await flushPromises()

  assert.deepEqual(api.delete.mock.calls[0], ['/visitors/2'])
})

test('Visitors: the track button opens the dialog without selecting the row', async () => {
  const wrapper = await mountUsers()

  await wrapper.find('[aria-label="Manual track Grace Hopper"]').trigger('click')
  await flushPromises()

  const dialog = document.querySelector('.manual-track-dialog')
  assert.ok(dialog)
  assert.match(dialog.textContent, /Track Visit/)
  assert.match(dialog.textContent, /Grace Hopper/)
  assert.equal(
    dialog.querySelector('.track-action-card[aria-pressed="true"]').textContent.trim().startsWith('Sign In'),
    true,
  )
  assert.match(wrapper.text(), /Create Visitor/)
})

test('Visitors: below 900px a row click scrolls the edit panel into view', async () => {
  const matchMedia = vi.spyOn(window, 'matchMedia')
  const scrollIntoView = vi.fn()
  window.HTMLElement.prototype.scrollIntoView = scrollIntoView
  const wrapper = await mountUsers()

  matchMedia.mockReturnValue({ matches: false })
  await wrapper.findAll('.el-table__body tr')[0].trigger('click')
  assert.equal(scrollIntoView.mock.calls.length, 0)

  matchMedia.mockReturnValue({ matches: true })
  await wrapper.findAll('.el-table__body tr')[1].trigger('click')
  assert.equal(scrollIntoView.mock.calls.length, 1)
  assert.match(scrollIntoView.mock.contexts[0].textContent, /Edit Visitor/)

  matchMedia.mockRestore()
  delete window.HTMLElement.prototype.scrollIntoView
})

test('Visitors: an empty list says No data found', async () => {
  api.get.mockResolvedValue({ data: [] })
  const wrapper = await mountUsers()
  assert.match(wrapper.find('.el-table__empty-text').text(), /^No data found$/)
})
