// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ElementPlus from 'element-plus'
import { DataAnalysis, Document, Setting } from '@element-plus/icons-vue'
import Dashboard from './Dashboard.vue'
import { useAuthStore } from '../stores/auth.js'

vi.mock('../services/api.js', () => ({ default: {}, authSession: {} }))

const mounted = []

beforeEach(() => setActivePinia(createPinia()))

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
})

function mountDashboard() {
  useAuthStore().user = { name: 'Ada', surname: 'Lovelace' }
  const wrapper = mount(Dashboard, { global: { plugins: [ElementPlus] } })
  mounted.push(wrapper)
  return wrapper
}

test('Dashboard greets the signed-in user', () => {
  const wrapper = mountDashboard()

  assert.match(wrapper.find('.hero-text').text(), /^Welcome back, Ada Lovelace\./)
})

test('Dashboard hero links open the docs in a new tab', () => {
  const links = mountDashboard().findAll('.hero-action')

  assert.deepEqual(
    links.map((link) => [link.text(), link.attributes('href'), link.attributes('target'), link.attributes('rel')]),
    [
      ['Getting Started', 'https://imlate.buzyka.com/getting-started.html', '_blank', 'noopener'],
      ['Documentation', 'https://imlate.buzyka.com/', '_blank', 'noopener'],
    ],
  )
})

test('Dashboard feature tiles use Element Plus icons, not emoji', () => {
  const cards = mountDashboard().findAll('.feature-card')

  assert.deepEqual(
    cards.map((card) => [card.find('.feature-title').text(), card.attributes('href'), card.attributes('target')]),
    [
      ['Getting Started', 'https://imlate.buzyka.com/getting-started.html', '_blank'],
      ['Admin Panel', 'https://imlate.buzyka.com/admin/index.html', '_blank'],
      ['Tracking point', 'https://imlate.buzyka.com/public-frontend/index.html', '_blank'],
    ],
  )
  const icons = [Document, Setting, DataAnalysis]
  cards.forEach((card, index) => {
    assert.ok(card.findComponent(icons[index]).exists())
    assert.match(card.find('.feature-icon').attributes('style'), /font-size: 32px/)
    assert.doesNotMatch(card.text(), /\p{Extended_Pictographic}/u)
  })
})

test('Dashboard has no .page frame (D1)', () => {
  assert.equal(mountDashboard().find('.page').exists(), false)
})
