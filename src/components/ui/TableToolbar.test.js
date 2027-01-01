// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import TableToolbar from './TableToolbar.vue'

const mountToolbar = (props = {}) =>
  mount(TableToolbar, { props: { modelValue: '', ...props }, global: { plugins: [ElementPlus] } })

test('shows the search, the count and both export buttons', () => {
  const wrapper = mountToolbar({ count: '2057 rows' })

  const input = wrapper.find('input')
  assert.equal(input.attributes('placeholder'), 'Search within results')
  assert.equal(input.attributes('aria-label'), 'Search within results')
  assert.equal(wrapper.find('.table-toolbar-count').text(), '2057 rows')
  assert.deepEqual(
    wrapper.findAll('button').map((b) => b.text()),
    ['CSV', 'PDF'],
  )
})

test('hides the count when there is none', () => {
  assert.equal(mountToolbar().find('.table-toolbar-count').exists(), false)
})

test('typing updates the model', async () => {
  const wrapper = mountToolbar()

  await wrapper.find('input').setValue('ada')
  assert.deepEqual(wrapper.emitted('update:modelValue').at(-1), ['ada'])
})

test('the buttons emit the export events', async () => {
  const wrapper = mountToolbar()
  const [csv, pdf] = wrapper.findAll('button')

  await csv.trigger('click')
  await pdf.trigger('click')
  assert.equal(wrapper.emitted('export-csv').length, 1)
  assert.equal(wrapper.emitted('export-pdf').length, 1)
})

test('each button shows its own loading state', () => {
  const loading = (props) =>
    mountToolbar(props)
      .findAll('button')
      .map((b) => b.classes().includes('is-loading'))

  assert.deepEqual(loading({ csvLoading: true }), [true, false])
  assert.deepEqual(loading({ pdfLoading: true }), [false, true])
})

test('the search keeps to its maximum length and asks to apply at once on Enter and on clear', async () => {
  const wrapper = mountToolbar({ modelValue: 'ada', maxlength: 64 })
  const input = wrapper.find('input')
  assert.equal(input.attributes('maxlength'), '64')

  await input.trigger('keyup', { key: 'Enter' })
  assert.equal(wrapper.emitted('search').length, 1)

  wrapper.findComponent({ name: 'ElInput' }).vm.$emit('clear')
  assert.equal(wrapper.emitted('search').length, 2)
})
