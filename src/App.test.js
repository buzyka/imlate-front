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
    routes: ['/', '/login', '/users', '/reports'].map((p) => ({ path: p, component: Screen })),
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
  const items = wrapper.findAll('.app-aside .el-menu-item')

  assert.deepEqual(
    items.map((item) => item.text()),
    ['Visitors', 'Admin Users', 'Reports', 'Settings'],
  )
  assert.equal(wrapper.find('.app-aside .el-menu-item .el-icon').exists(), false)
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
