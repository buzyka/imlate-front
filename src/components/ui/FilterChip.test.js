// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import FilterChip from './FilterChip.vue'

test('shows the label and the value, and emits remove from its button', async () => {
  const wrapper = mount(FilterChip, {
    props: { label: 'Grades', value: '9, 11' },
    global: { plugins: [ElementPlus] },
  })

  assert.equal(wrapper.find('.filter-chip-label').text(), 'Grades:')
  assert.equal(wrapper.find('.filter-chip-value').text(), '9, 11')

  const remove = wrapper.find('button')
  assert.equal(remove.attributes('aria-label'), 'Remove Grades filter')
  await remove.trigger('click')
  assert.equal(wrapper.emitted('remove').length, 1)
})
