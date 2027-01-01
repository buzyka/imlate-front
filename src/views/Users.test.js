// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import { createMemoryHistory, createRouter } from 'vue-router'
import Users from './Users.vue'
import api from '../services/api.js'
import { confirmDelete } from '../features/confirm.js'
import { formatIsoDay } from '../features/format.js'

vi.mock('../services/api.js', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }))
vi.mock('../services/form-groups.js', () => ({ loadFormGroups: vi.fn().mockResolvedValue([]) }))
vi.mock('../features/confirm.js', () => ({ confirmDelete: vi.fn() }))

const visitors = [
  { id: 1, name: 'Ada', surname: 'Lovelace', is_student: true, grade: 9, form_group: '9 B', keys: ['A1'], image: '' },
  { id: 2, name: 'Grace', surname: 'Hopper', is_student: false, grade: 0, form_group: '', keys: [], image: '' },
  {
    id: 3,
    name: 'Alan',
    surname: 'Turing',
    is_student: true,
    grade: 10,
    form_group: '10 A',
    keys: [],
    image: '',
    imported_from_isams: true,
  },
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

// the warning after a failed iSAMS sync links to the sync log
async function usersRouter() {
  const router = createRouter({
    history: createMemoryHistory('/admin/'),
    routes: [
      { path: '/users', component: Users },
      { path: '/reports/isams-sync-log', component: { template: '<div />' } },
    ],
  })
  await router.push('/users')
  await router.isReady()
  return router
}

async function mountUsers() {
  const router = await usersRouter()
  const wrapper = mount(Users, { attachTo: document.body, global: { plugins: [ElementPlus, router] } })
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

test('Visitors: the Edit button opens the row in the edit panel and focuses its first field', async () => {
  const wrapper = await mountUsers()

  await wrapper.find('[aria-label="Edit Grace Hopper"]').trigger('click')
  await flushPromises()

  assert.match(wrapper.text(), /Edit Visitor/)
  assert.deepEqual(formInputs(wrapper).slice(0, 2), ['Grace', 'Hopper'])
  // the row is marked current, as after a row click
  assert.ok(wrapper.findAll('.el-table__body tr')[1].classes().includes('current-row'))
  assert.equal(document.activeElement, wrapper.find('.el-form .el-input__inner').element)
})

test('Visitors: Edit on an imported visitor focuses RFID Add, and the Enter that pressed Edit adds nothing', async () => {
  const wrapper = await mountUsers()
  // a key typed for Ada and never added
  await wrapper.find('[aria-label="Edit Ada Lovelace"]').trigger('click')
  await flushPromises()
  await wrapper
    .findAll('.el-form-item')
    .find((item) => item.text().includes('RFID Add'))
    .find('input')
    .setValue('K-42')

  await wrapper.find('[aria-label="Edit Alan Turing"]').trigger('click')
  await flushPromises()

  const active = document.activeElement
  assert.equal(active.closest('.el-form-item').querySelector('.el-form-item__label').textContent, 'RFID Add')
  assert.equal(active.value, '', 'the key typed for Ada is not carried over')
  // the keyup of the same Enter arrives in the newly focused field
  active.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }))
  await flushPromises()
  assert.equal(api.post.mock.calls.length, 0)
  assert.equal(api.put.mock.calls.length, 0)
})

test('Visitors: Enter in RFID Add adds the key', async () => {
  api.post.mockResolvedValue({})
  const wrapper = await mountUsers()
  await wrapper.find('[aria-label="Edit Ada Lovelace"]').trigger('click')
  await flushPromises()
  const input = wrapper
    .findAll('.el-form-item')
    .find((item) => item.text().includes('RFID Add'))
    .find('input')
  await input.setValue('K-42')

  await input.trigger('keydown', { key: 'Enter' })
  await flushPromises()
  assert.deepEqual(api.post.mock.calls[0], ['/visitors/1/key', { key: 'K-42' }])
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

const manyVisitors = Array.from({ length: 45 }, (_, i) => ({
  id: i + 1,
  name: `Name${i + 1}`,
  surname: `Surname${i + 1}`,
  is_student: true,
  grade: 9,
  // ids 1, 4, 7, ... are in 9 B (15 visitors), the rest in 10 A
  form_group: i % 3 === 0 ? '9 B' : '10 A',
  keys: [],
  image: '',
}))

const bodyIds = (wrapper) => wrapper.findAll('.el-table__body tr').map((tr) => Number(tr.findAll('td')[1].text()))
const pager = (wrapper) => wrapper.findComponent({ name: 'ElPagination' })
const table = (wrapper) => wrapper.findComponent({ name: 'ElTable' })

async function goToPage(wrapper, n) {
  pager(wrapper).vm.$emit('update:current-page', n)
  await flushPromises()
}

test('Visitors: the table shows 20 rows a page with a pager over the whole list', async () => {
  api.get.mockResolvedValue({ data: manyVisitors })
  const wrapper = await mountUsers()

  assert.equal(bodyIds(wrapper).length, 20)
  assert.deepEqual(bodyIds(wrapper).slice(0, 2), [1, 2])
  assert.equal(pager(wrapper).props('total'), 45)

  await goToPage(wrapper, 3)
  assert.deepEqual(bodyIds(wrapper), [41, 42, 43, 44, 45])
})

test('Visitors: no pager when everything fits on one page', async () => {
  const wrapper = await mountUsers()
  assert.equal(pager(wrapper).exists(), false)
})

test('Visitors: a search or the form group filter goes back to page 1 and counts the whole list', async () => {
  api.get.mockResolvedValue({ data: manyVisitors })
  const wrapper = await mountUsers()
  await goToPage(wrapper, 2)

  table(wrapper).vm.$emit('filter-change', { form_group: ['9 B'] })
  await flushPromises()
  // 15 visitors in 9 B across the whole list, not only on the page that was shown
  assert.equal(bodyIds(wrapper).length, 15)
  assert.equal(bodyIds(wrapper)[0], 1)
  assert.equal(pager(wrapper).exists(), false)

  table(wrapper).vm.$emit('filter-change', { form_group: [] })
  await flushPromises()
  await goToPage(wrapper, 3)
  await wrapper.find('input[placeholder="Search by name or surname"]').setValue('Name4')
  await flushPromises()
  // Name4 and Name40 to Name45: one page, starting from the top
  assert.deepEqual(bodyIds(wrapper), [4, 40, 41, 42, 43, 44, 45])
})

test('Visitors: a search or column filter that still needs several pages goes back to page 1', async () => {
  api.get.mockResolvedValue({ data: manyVisitors })
  const wrapper = await mountUsers()

  await goToPage(wrapper, 2)
  table(wrapper).vm.$emit('filter-change', { form_group: ['10 A'] })
  await flushPromises()
  // 30 visitors in 10 A: two pages, shown from the first
  assert.equal(pager(wrapper).props('currentPage'), 1)
  assert.equal(pager(wrapper).props('total'), 30)
  assert.equal(bodyIds(wrapper)[0], 2)

  table(wrapper).vm.$emit('filter-change', { form_group: [] })
  await flushPromises()
  await goToPage(wrapper, 3)
  // every visitor is in grade 9, so the list keeps its 45 rows: only the reset can bring page 1 back
  await wrapper.find('input[placeholder="Search by grade"]').setValue('9')
  await flushPromises()
  assert.equal(pager(wrapper).props('currentPage'), 1)
  assert.equal(bodyIds(wrapper)[0], 1)
})

test('Visitors: sorting the form group column orders the whole list before paging', async () => {
  api.get.mockResolvedValue({ data: manyVisitors })
  const wrapper = await mountUsers()

  await goToPage(wrapper, 3)

  table(wrapper).vm.$emit('sort-change', { prop: 'form_group', order: 'descending' })
  await flushPromises()
  // a sort goes back to page 1; '9 B' sorts after '10 A' as text, so descending puts all fifteen 9 B rows first
  assert.equal(pager(wrapper).props('currentPage'), 1)
  assert.deepEqual(bodyIds(wrapper).slice(0, 3), [1, 4, 7])
  assert.equal(bodyIds(wrapper)[14], 43)
  assert.equal(bodyIds(wrapper)[15], 2)
})

test('Visitors: the open visitor stays highlighted across pages, and a second click keeps edits', async () => {
  api.get.mockResolvedValue({ data: manyVisitors })
  const wrapper = await mountUsers()
  const currentIds = () =>
    wrapper.findAll('.el-table__body tr.current-row').map((tr) => Number(tr.findAll('td')[1].text()))

  await wrapper.findAll('.el-table__body tr')[1].trigger('click')
  await flushPromises()
  assert.deepEqual(currentIds(), [2])

  await goToPage(wrapper, 2)
  assert.deepEqual(currentIds(), [])
  assert.deepEqual(formInputs(wrapper).slice(0, 2), ['Name2', 'Surname2'], 'paging keeps the form')

  await goToPage(wrapper, 1)
  assert.deepEqual(currentIds(), [2])

  await wrapper.findAll('.el-form .el-input__inner')[0].setValue('Edited')
  await wrapper.findAll('.el-table__body tr')[1].trigger('click')
  await flushPromises()
  assert.equal(formInputs(wrapper)[0], 'Edited')
})

test('Visitors: a shorter list after a reload keeps the page on the last one that has rows', async () => {
  api.get.mockResolvedValue({ data: manyVisitors })
  const wrapper = await mountUsers()
  await goToPage(wrapper, 3)

  api.get.mockResolvedValue({ data: manyVisitors.slice(0, 40) })
  confirmDelete.mockResolvedValueOnce(true)
  await wrapper.find('[aria-label="Delete Name41 Surname41"]').trigger('click')
  await flushPromises()

  assert.equal(pager(wrapper).props('currentPage'), 2)
  assert.deepEqual(bodyIds(wrapper).slice(0, 1), [21])
})

// ===== MANUAL TRACK: one scan per send, and what iSAMS made of it =====
const trackDialog = () => document.querySelector('.manual-track-dialog')
const dialogButton = (text) => [...trackDialog().querySelectorAll('button')].find((b) => b.textContent.trim() === text)

async function openTrack(wrapper) {
  await wrapper.find('[aria-label="Manual track Ada Lovelace"]').trigger('click')
  await flushPromises()
  const textarea = trackDialog().querySelector('textarea')
  textarea.value = 'Forgot the card'
  textarea.dispatchEvent(new Event('input'))
  await flushPromises()
}

async function sendTrack() {
  dialogButton('Sign In Visitor').click()
  await flushPromises()
}

const isDialogOpen = () => trackDialog() && getComputedStyle(trackDialog().closest('.el-overlay')).display !== 'none'
const messages = (type) => [...document.querySelectorAll(`.el-message--${type}`)]

afterEach(() => {
  document.querySelectorAll('.el-message').forEach((el) => el.remove())
})

test('Visitors track: while the request runs nothing can send or close the dialog again', async () => {
  let respond
  api.post.mockImplementation(() => new Promise((resolve) => (respond = resolve)))
  const wrapper = await mountUsers()
  await openTrack(wrapper)

  await sendTrack()
  dialogButton('Sign In Visitor').click()
  await flushPromises()
  assert.equal(api.post.mock.calls.length, 1, 'a double click sends one scan')
  assert.deepEqual(api.post.mock.calls[0], [
    '/track/visit',
    { visitor_id: 1, signed_in: true, description: 'Forgot the card' },
  ])

  assert.ok(dialogButton('Cancel').disabled)
  assert.ok(trackDialog().querySelector('textarea').disabled)
  assert.ok([...trackDialog().querySelectorAll('.track-action-card')].every((tile) => tile.disabled))
  assert.equal(trackDialog().querySelector('.el-dialog__headerbtn'), null, 'no cross')
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }))
  await flushPromises()
  assert.ok(isDialogOpen(), 'Esc waits for the answer')

  respond({ data: { track_type: 'sign-in' } })
  await flushPromises()
  assert.ok(!isDialogOpen())

  // a fast answer: the click right after it lands on the closing dialog and sends nothing
  dialogButton('Sign In Visitor').click()
  await flushPromises()
  assert.equal(api.post.mock.calls.length, 1)
})

test('Visitors track: a 200 without erp_sync (older backend) is a normal success, and the list reloads', async () => {
  api.post.mockResolvedValue({ data: { track_type: 'sign-in' } })
  const wrapper = await mountUsers()
  const loads = api.get.mock.calls.length
  await openTrack(wrapper)
  await sendTrack()

  assert.ok(!isDialogOpen())
  assert.match(messages('success')[0].textContent, /Visitor was signed in successfully/)
  assert.equal(api.get.mock.calls.length, loads + 1)
})

test('Visitors track: a failed iSAMS sync closes the dialog with a warning that links to the log entry', async () => {
  api.post.mockResolvedValue({
    data: {
      erp_sync: {
        status: 'failed',
        error_type: 'connection',
        message: 'Track saved, but it may not have been recorded in iSAMS: connection to iSAMS failed.',
        log_id: 123,
      },
    },
  })
  const wrapper = await mountUsers()
  const loads = api.get.mock.calls.length
  await openTrack(wrapper)
  await sendTrack()

  assert.ok(!isDialogOpen())
  assert.equal(messages('success').length, 0)
  const [warning] = messages('warning')
  assert.match(warning.textContent, /connection to iSAMS failed\./)
  assert.ok(warning.querySelector('.el-message__closeBtn'))
  assert.equal(api.get.mock.calls.length, loads + 1, 'the scan is saved: the list reloads')

  const link = warning.querySelector('a')
  assert.equal(link.textContent.trim(), 'View in iSAMS sync log')
  const today = formatIsoDay(new Date())
  const query = `period=custom&from=${today}&to=${today}&visitor=1&log=123`
  assert.equal(link.getAttribute('href'), `/admin/reports/isams-sync-log?${query}`, 'the day of the track, not Today')
  link.click()
  await flushPromises()
  assert.equal(wrapper.vm.$router.currentRoute.value.fullPath, `/reports/isams-sync-log?${query}`)
})

test('Visitors track: no registration period is information, not a warning', async () => {
  api.post.mockResolvedValue({
    data: {
      erp_sync: { status: 'failed', error_type: 'no_registration_period', message: 'No period now.', log_id: 7 },
    },
  })
  const wrapper = await mountUsers()
  await openTrack(wrapper)
  await sendTrack()

  assert.ok(!isDialogOpen())
  assert.match(messages('info')[0].textContent, /No period now\./)
  assert.equal(messages('warning').length, 0)
})

test('Visitors track: a failed request keeps the dialog open and allows a retry', async () => {
  api.post.mockRejectedValueOnce({ response: { status: 500, data: { error: 'failed to save track' } } })
  const wrapper = await mountUsers()
  await openTrack(wrapper)
  await sendTrack()

  assert.ok(isDialogOpen())
  assert.match(messages('error')[0].textContent, /failed to save track/)
  assert.ok(!dialogButton('Cancel').disabled)

  api.post.mockResolvedValueOnce({ data: { erp_sync: { status: 'ok' } } })
  await sendTrack()
  assert.equal(api.post.mock.calls.length, 2)
  assert.ok(!isDialogOpen())
})

test('Visitors track: the iSAMS warning does not go away by itself', async () => {
  api.post.mockResolvedValue({ data: { erp_sync: { status: 'failed', error_type: 'connection', log_id: 1 } } })
  const wrapper = await mountUsers()
  await openTrack(wrapper)
  vi.useFakeTimers()
  try {
    await sendTrack()
    vi.advanceTimersByTime(15000)
    await flushPromises()
    const [warning] = messages('warning')
    assert.ok(warning && getComputedStyle(warning).display !== 'none')
    assert.match(warning.textContent, /Check the iSAMS sync log\./, 'the fallback text when the backend sends none')
  } finally {
    vi.useRealTimers()
  }
})
