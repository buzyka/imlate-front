// @vitest-environment happy-dom
import { beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { createPinia, setActivePinia } from 'pinia'
import router from './index.js'
import { useAuthStore } from '../stores/auth.js'

vi.mock('../services/api.js', () => ({ default: {}, authSession: {} }))

beforeEach(async () => {
  setActivePinia(createPinia())
  // start every test from the login page, signed out
  await router.replace('/login')
})

test('router: a signed-out visit to a protected page goes to login with the redirect', async () => {
  await router.push('/reports?tab=attendance')

  assert.equal(router.currentRoute.value.name, 'login')
  assert.deepEqual(router.currentRoute.value.query, { redirect: '/reports?tab=attendance' })
})

test('router: a signed-in user opens protected pages and is sent from login to the dashboard', async () => {
  useAuthStore().token = 'token'

  await router.push('/settings')
  assert.equal(router.currentRoute.value.name, 'settings')

  await router.push('/login')
  assert.equal(router.currentRoute.value.path, '/')
})
