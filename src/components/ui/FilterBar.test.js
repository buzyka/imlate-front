// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { h } from 'vue'
import { mount } from '@vue/test-utils'
import FilterBar from './FilterBar.vue'
import FilterItem from './FilterItem.vue'

test('renders filter items inside the bar', () => {
  const wrapper = mount(FilterBar, {
    slots: { default: () => [1, 2].map((n) => h(FilterItem, null, () => `Filter ${n}`)) },
  })

  assert.ok(wrapper.classes().includes('filter-bar'))
  const items = wrapper.findAll('.filter-bar-item')
  assert.deepEqual(
    items.map((item) => item.text()),
    ['Filter 1', 'Filter 2'],
  )
})

test('a filter item takes a width override', () => {
  const plain = mount(FilterItem)
  const wide = mount(FilterItem, { props: { width: 'var(--il-side-panel-width)' } })

  assert.equal(plain.attributes('style'), undefined)
  assert.equal(wide.element.style.width, 'var(--il-side-panel-width)')
})
