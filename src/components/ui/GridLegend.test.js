// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { mount } from '@vue/test-utils'
import GridLegend from './GridLegend.vue'

test('shows a swatch, a label and the hint for each item', () => {
  const wrapper = mount(GridLegend, {
    props: {
      items: [
        {
          label: 'Late arrival',
          swatch: 'var(--el-color-warning-light-9)',
          border: 'var(--el-color-warning-light-5)',
          hint: 'after 09:00',
        },
        { label: 'Absent', hint: 'blank cell' },
        { label: 'Weekend / not yet', swatch: 'var(--el-fill-color-lighter)' },
      ],
    },
  })

  const items = wrapper.findAll('.legend-item')
  assert.deepEqual(
    items.map((item) => item.find('.legend-label').text()),
    ['Late arrival', 'Absent', 'Weekend / not yet'],
  )
  assert.equal(items[0].find('.legend-hint').text(), 'after 09:00')
  assert.equal(items[2].find('.legend-hint').exists(), false)
  assert.match(items[0].find('.legend-swatch').attributes('style'), /--el-color-warning-light-9/)
  assert.match(items[0].find('.legend-swatch').attributes('style'), /border-color: var\(--el-color-warning-light-5\)/)
  assert.equal(items[1].find('.legend-swatch').attributes('aria-hidden'), 'true')
})
