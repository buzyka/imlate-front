// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { mount } from '@vue/test-utils'
import PageHeader from './PageHeader.vue'

test('renders the title and subtitle', () => {
  const wrapper = mount(PageHeader, {
    props: { title: 'Reports', subtitle: 'Filter and analyze visitor activity.' },
  })

  assert.equal(wrapper.get('h2.page-header-title').text(), 'Reports')
  assert.equal(wrapper.get('.page-header-subtitle').text(), 'Filter and analyze visitor activity.')
})

test('leaves out the subtitle and actions when not given', () => {
  const wrapper = mount(PageHeader, { props: { title: 'Settings' } })

  assert.equal(wrapper.find('.page-header-subtitle').exists(), false)
  assert.equal(wrapper.find('.page-header-actions').exists(), false)
})

test('renders the actions slot on the right', () => {
  const wrapper = mount(PageHeader, {
    props: { title: 'Settings' },
    slots: { actions: '<button type="button">Refresh</button>' },
  })

  assert.equal(wrapper.get('.page-header-actions button').text(), 'Refresh')
})

test('size="page" renders the larger page title', () => {
  const card = mount(PageHeader, { props: { title: 'Visitors' } })
  const page = mount(PageHeader, { props: { title: 'Settings', size: 'page' } })

  assert.ok(card.classes().includes('page-header--card'))
  assert.ok(page.classes().includes('page-header--page'))
})
