// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { defineComponent } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import ElementPlus, { ElFormItem } from 'element-plus'
import Login from './Login.vue'
import { useAuthStore } from '../stores/auth.js'

vi.mock('../services/api.js', () => ({ default: {}, authSession: {} }))

const Screen = defineComponent({ template: '<div />' })
const mounted = []

beforeEach(() => setActivePinia(createPinia()))

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

async function mountLogin() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Screen },
      { path: '/login', component: Login },
    ],
  })
  await router.push('/login')
  const login = vi.spyOn(useAuthStore(), 'login').mockResolvedValue()
  const wrapper = mount(Login, { attachTo: document.body, global: { plugins: [router, ElementPlus] } })
  mounted.push(wrapper)
  await flushPromises()
  return { wrapper, login, router }
}

const loginButton = (wrapper) => wrapper.findAll('button').find((b) => b.text() === 'Login')
const inputs = (wrapper) => ({
  username: wrapper.find('input[placeholder="admin"]'),
  password: wrapper.find('input[type="password"]'),
})

test('Login stays disabled until both fields are filled', async () => {
  const { wrapper, login } = await mountLogin()
  const { username, password } = inputs(wrapper)

  assert.equal(loginButton(wrapper).attributes('disabled'), '')
  await username.setValue('admin')
  assert.equal(loginButton(wrapper).attributes('disabled'), '')
  await password.setValue('secret')
  assert.equal(loginButton(wrapper).attributes('disabled'), undefined)

  await username.setValue('')
  await password.trigger('keyup', { key: 'Enter' })
  await flushPromises()
  assert.equal(login.mock.calls.length, 0)
})

// the messages of the invalid fields (read from the form items: happy-dom does not render them)
const errors = (wrapper) =>
  wrapper
    .findAllComponents(ElFormItem)
    .filter((item) => item.vm.validateState === 'error')
    .map((item) => item.vm.validateMessage)

test('Login: leaving the untouched fields shows no required errors', async () => {
  const { wrapper } = await mountLogin()
  const { username, password } = inputs(wrapper)

  for (const input of [username, password, username, password]) {
    input.element.focus()
    input.element.blur()
  }
  await flushPromises()

  assert.deepEqual(errors(wrapper), [])
})

test('Login: a field typed in and cleared shows its required error until it has text again', async () => {
  const { wrapper } = await mountLogin()
  const { username, password } = inputs(wrapper)

  await username.setValue('admin')
  await username.setValue('')
  username.element.blur()
  await flushPromises()
  assert.deepEqual(errors(wrapper), ['Username is required'])

  await password.setValue('secret')
  await password.setValue('')
  await flushPromises()
  assert.deepEqual(errors(wrapper), ['Username is required', 'Password is required'])

  await username.setValue('admin')
  await flushPromises()
  assert.deepEqual(errors(wrapper), ['Password is required'])
})

test('Enter in the password field submits and goes to the dashboard', async () => {
  const { wrapper, login, router } = await mountLogin()
  const { username, password } = inputs(wrapper)

  await username.setValue('admin')
  await password.setValue('secret')
  await password.trigger('keyup', { key: 'Enter' })
  await flushPromises()

  assert.deepEqual(login.mock.calls, [['admin', 'secret']])
  assert.equal(router.currentRoute.value.path, '/')
})

test('Login sits on the plain page, without the .page frame', async () => {
  const { wrapper } = await mountLogin()
  assert.equal(wrapper.find('.page').exists(), false)
  assert.ok(wrapper.find('.login-page .login-card').exists())
})

test('Username has focus and its focus ring on first load', async () => {
  const { wrapper } = await mountLogin()
  const { username } = inputs(wrapper)

  assert.equal(document.activeElement, username.element)
  assert.ok(username.element.closest('.el-input__wrapper').classList.contains('is-focus'))
})
