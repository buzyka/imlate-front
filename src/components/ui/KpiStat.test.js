// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { mount } from '@vue/test-utils'
import KpiStat from './KpiStat.vue'

test('renders label, value and hint', () => {
  const wrapper = mount(KpiStat, { props: { label: 'Signed in', value: 42, hint: 'Currently in the building' } })

  assert.equal(wrapper.get('.kpi-stat-label').text(), 'Signed in')
  assert.equal(wrapper.get('.kpi-stat-value').text(), '42')
  assert.equal(wrapper.get('.kpi-stat-hint').text(), 'Currently in the building')
})

test('leaves out the hint when not given', () => {
  const wrapper = mount(KpiStat, { props: { label: 'Absences', value: 0 } })

  assert.equal(wrapper.find('.kpi-stat-hint').exists(), false)
  assert.equal(wrapper.get('.kpi-stat-value').text(), '0')
})

test('adds a class for the semantic type, default when none is given', () => {
  assert.ok(
    mount(KpiStat, { props: { label: 'A', value: 1 } })
      .classes()
      .includes('kpi-stat--default'),
  )
  for (const type of ['primary', 'success', 'warning', 'info', 'danger']) {
    const wrapper = mount(KpiStat, { props: { label: 'A', value: 1, type } })
    assert.ok(wrapper.classes().includes(`kpi-stat--${type}`), type)
  }
})

test('rejects types outside the Element Plus vocabulary', () => {
  const { validator } = KpiStat.props.type

  assert.equal(validator('success'), true)
  assert.equal(validator('neutral'), false)
})
