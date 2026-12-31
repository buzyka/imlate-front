// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { defineComponent } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ElementPlus from 'element-plus'
import App from './App.vue'
import { useAuthStore } from './stores/auth.js'
import { useFireAlarmStore } from './stores/fireAlarm.js'
import { FIRE_ALARM_BANNER_TEXT, createDefaultFireAlarmState } from './features/fire-alarm.js'

vi.mock('./services/api.js', () => ({
  default: { get: vi.fn().mockResolvedValue({ data: { version: 'test' } }) },
  authSession: {},
}))

vi.mock('./services/fire-alarm.js', () => ({
  fetchFireAlarm: vi.fn(() => Promise.resolve(createDefaultFireAlarmState())),
  saveFireAlarm: vi.fn(),
}))

const Screen = defineComponent({ template: '<div class="screen" />' })

let pinia
const mounted = []

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
})

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  useFireAlarmStore().stopPolling()
  document.body.innerHTML = ''
})

async function mountApp(path, { signedIn = true } = {}) {
  if (signedIn) useAuthStore().$patch({ token: 'token', user: { username: 'admin' } })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/', '/login', '/users', '/admin-users', '/reports', '/reports/isams-sync-log', '/settings'].map((p) => ({
      path: p,
      component: Screen,
    })),
  })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(App, { attachTo: document.body, global: { plugins: [pinia, router, ElementPlus] } })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

test('signed-in screens sit on the grey wash, the Dashboard stays white (D1)', async () => {
  const users = await mountApp('/users')
  assert.ok(users.get('.app-main').classes().includes('app-main--wash'))

  const dashboard = await mountApp('/')
  assert.equal(dashboard.get('.app-main').classes().includes('app-main--wash'), false)
})

test('signed out, Login has no shell and no wash', async () => {
  const wrapper = await mountApp('/login', { signedIn: false })

  assert.equal(wrapper.find('.app-aside').exists(), false)
  assert.equal(wrapper.find('.app-header').exists(), false)
  assert.equal(wrapper.get('.app-main').classes().includes('app-main--wash'), false)
})

test('the sidebar lists the screens in order, text only', async () => {
  const wrapper = await mountApp('/users')
  const items = wrapper.findAll('.app-aside nav[aria-label="Main"] a')

  assert.deepEqual(
    items.map((item) => item.text()),
    ['Visitors', 'Admin Users', 'Reports', 'Settings'],
  )
  assert.equal(wrapper.find('.side-nav .el-icon').exists(), false)
})

test('the sidebar items are real links that mark the current screen', async () => {
  const wrapper = await mountApp('/reports')
  const items = wrapper.findAll('.side-nav-item')

  assert.deepEqual(
    items.map((item) => item.attributes('href')),
    ['/users', '/admin-users', '/reports', '/settings'],
  )
  // links are in the tab order (el-menu items had tabindex -1)
  assert.ok(items.every((item) => item.attributes('tabindex') === undefined))
  const active = wrapper.findAll('.side-nav-item.is-active')
  assert.deepEqual(
    active.map((item) => item.text()),
    ['Reports'],
  )
  assert.equal(active[0].attributes('aria-current'), 'page')

  await items[0].trigger('click')
  await flushPromises()
  assert.equal(wrapper.vm.$router.currentRoute.value.path, '/users')
  assert.deepEqual(
    wrapper.findAll('.side-nav-item.is-active').map((item) => item.text()),
    ['Visitors'],
  )
})

test('sidebar: a report with its own route (iSAMS sync log) still marks Reports', async () => {
  const wrapper = await mountApp('/reports/isams-sync-log')
  assert.deepEqual(
    wrapper.findAll('.side-nav-item.is-active').map((item) => item.text()),
    ['Reports'],
  )
})

test('a new screen opens at the top, a query change keeps the scroll position', async () => {
  const wrapper = await mountApp('/users')
  const main = wrapper.get('.app-main').element
  const router = wrapper.vm.$router

  main.scrollTop = 400
  await router.push('/users?tab=x')
  await flushPromises()
  assert.equal(main.scrollTop, 400)

  await router.push('/reports')
  await flushPromises()
  assert.equal(main.scrollTop, 0)
})

test('the header turns red with the banner while the alarm is on', async () => {
  const wrapper = await mountApp('/users')
  const header = () => wrapper.get('.app-header')
  assert.equal(header().classes().includes('app-header--alarm'), false)
  assert.equal(wrapper.find('.alarm-banner').exists(), false)

  useFireAlarmStore().$patch({ enabled: true })
  await flushPromises()

  assert.ok(header().classes().includes('app-header--alarm'))
  assert.equal(wrapper.get('.alarm-banner').text(), FIRE_ALARM_BANNER_TEXT)
})

// happy-dom never finishes the popover's enter transition, so the test raises its show / hide events itself;
// the popover really closing on Esc is checked in the browser (SHELL-04).
test('Esc on Help closes it and keeps focus on Help; Esc elsewhere or once closed leaves Help alone', async () => {
  const wrapper = await mountApp('/users')
  const help = wrapper.get('.help-btn').element
  const logout = wrapper.findAll('.app-header .el-button').at(-1).element
  const popover = wrapper.findComponent({ name: 'ElPopover' })
  const hide = vi.spyOn(popover.vm.$.exposed, 'hide') // what the template ref calls
  const escapeOn = (el) => {
    el.focus()
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  }

  popover.vm.$emit('show')
  escapeOn(logout)
  assert.equal(hide.mock.calls.length, 0, 'Esc in another control is not for Help')

  escapeOn(help)
  assert.equal(hide.mock.calls.length, 1, 'Esc on Help closes it')
  assert.ok(document.activeElement === help, 'focus stays on Help') // no assert.equal: diffing DOM nodes hangs

  popover.vm.$emit('hide')
  escapeOn(help)
  assert.equal(hide.mock.calls.length, 1, 'Help is closed, Esc does nothing')
})
