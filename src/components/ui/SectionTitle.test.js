// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { mount } from '@vue/test-utils'
import SectionTitle from './SectionTitle.vue'

test('renders the slot as a section heading', () => {
  const wrapper = mount(SectionTitle, { slots: { default: 'Fire report' } })

  assert.equal(wrapper.element.tagName, 'H2')
  assert.ok(wrapper.classes().includes('section-heading'))
  assert.equal(wrapper.text(), 'Fire report')
})
