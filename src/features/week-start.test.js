// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import dayjs from 'dayjs'
import { startWeeksOnMonday } from './week-start.js'

test('weeks start on Monday in dayjs and in the date picker calendar', async () => {
  startWeeksOnMonday()

  // 2026-12-31 is a Thursday; its week starts on Monday 28 December
  assert.equal(dayjs('2026-12-31').startOf('week').format('YYYY-MM-DD'), '2026-12-28')

  const wrapper = mount(
    { template: '<el-date-picker model-value="2026-12-31" type="date" :teleported="false" />' },
    { global: { plugins: [ElementPlus] }, attachTo: document.body },
  )
  await wrapper.get('input').trigger('focus')
  await wrapper.get('input').trigger('click')
  await nextTick()
  const header = [...document.querySelectorAll('.el-date-table th')].map((th) => th.textContent.trim())
  assert.deepEqual(header, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
  wrapper.unmount()
})
