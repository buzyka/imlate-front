// @vitest-environment happy-dom
import { afterEach, test } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import ReportTabs from './ReportTabs.vue'

const mounted = []
afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  document.body.innerHTML = ''
})

const mountTabs = (modelValue) => {
  const wrapper = mount(ReportTabs, {
    attachTo: document.body,
    props: { modelValue },
    global: { plugins: [ElementPlus] },
  })
  mounted.push(wrapper)
  return wrapper
}

test('ReportTabs: the three reports, the active one marked, a click asks for the other', async () => {
  const wrapper = mountTabs('fire')
  const tabs = wrapper.findAll('.el-tabs__item')
  assert.deepEqual(
    tabs.map((tab) => tab.text()),
    ['Fire List', 'Attendance Report', 'iSAMS Sync Log'],
  )
  assert.ok(tabs[0].classes().includes('is-active'))

  await tabs[2].trigger('click')
  assert.deepEqual(wrapper.emitted('update:modelValue'), [['isams']])
})

test('ReportTabs: a switch made from a tab hands the focus to the tab bar of the next route', async () => {
  const leaving = mountTabs('attendance')
  leaving.findAll('.el-tabs__item')[1].element.focus()
  await leaving.findAll('.el-tabs__item')[2].trigger('click')
  leaving.unmount()
  mounted.splice(mounted.indexOf(leaving), 1)

  const next = mountTabs('isams')
  await flushPromises()
  assert.ok(document.activeElement === next.findAll('.el-tabs__item')[2].element)
})

test('ReportTabs: a switch made elsewhere (the focus not on a tab) moves no focus', async () => {
  const leaving = mountTabs('attendance')
  await leaving.findAll('.el-tabs__item')[2].trigger('click')
  leaving.unmount()
  mounted.splice(mounted.indexOf(leaving), 1)

  mountTabs('isams')
  await flushPromises()
  assert.ok(document.activeElement === document.body)
})
