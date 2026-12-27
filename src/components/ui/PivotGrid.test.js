// @vitest-environment happy-dom
import { test } from 'vitest'
import assert from 'node:assert/strict'
import { mount } from '@vue/test-utils'
import PivotGrid from './PivotGrid.vue'

const FIXED = [
  { key: 'index', label: '#', width: 52, align: 'center' },
  { key: 'name', label: 'Surname & First Name', width: 210, sortable: true },
]
const COLUMNS = [
  { key: '2026-09-04', top: 'Fri', label: '04 Sep', weekend: false },
  { key: '2026-09-05', top: 'Sat', label: '05', weekend: true },
]
const ROWS = [
  { id: 1, name: 'Lovelace', hours: { '2026-09-04': '7.4' } },
  { id: 2, name: 'Hopper', hours: {} },
]

const mountGrid = (props = {}) =>
  mount(PivotGrid, {
    props: {
      rows: ROWS,
      rowKey: 'id',
      fixed: FIXED,
      columns: COLUMNS,
      totalLabel: 'Total hrs',
      footerLabel: 'Present / day',
      cellAttrs: (row, column) => ({ class: `state-${row.id}`, title: `${row.name} ${column.key}` }),
      ...props,
    },
    slots: {
      'fixed-index': '<template #fixed-index="{ index }">{{ index + 1 }}</template>',
      cell: '<template #cell="{ row, column }">{{ row.hours[column.key] }}</template>',
      total: '<template #total="{ row }">T{{ row.id }}</template>',
      'footer-cell': '<template #footer-cell="{ column }">P{{ column.label }}</template>',
      'footer-total': 'ALL',
    },
  })

const texts = (els) => els.map((el) => el.text())

test('sticky columns, a two-line header per day and a sticky total', () => {
  const wrapper = mountGrid({ ariaLabel: 'Attendance matrix' })
  assert.equal(wrapper.find('table').attributes('aria-label'), 'Attendance matrix')
  assert.ok(wrapper.findAll('thead th').every((th) => th.attributes('scope') === 'col'))
  const heads = wrapper.findAll('thead th')

  assert.deepEqual(texts(heads), ['#', 'Surname & First Name ▲', 'Fri04 Sep', 'Sat05', 'Total hrs'])
  assert.equal(heads[1].attributes('style').includes('left: 52px'), true, 'offset by the first column')
  assert.ok(heads[1].classes().includes('pivot-edge-left'), 'the last sticky column carries the seam')
  assert.ok(heads[3].classes().includes('is-muted'), 'weekends are recessed')
  assert.ok(heads[4].classes().includes('pivot-edge-right'))
  assert.match(wrapper.find('table').attributes('style'), /min-width: 474px/, '52 + 210 + 2 × 62 + 88')
})

test('rows: fixed slots, day cells with their class and title, the row total', () => {
  const wrapper = mountGrid()
  const first = wrapper.findAll('tbody tr')[0].findAll('td')

  assert.deepEqual(texts(first), ['1', 'Lovelace', '7.4', '', 'T1'])
  assert.ok(first[2].classes().includes('state-1'))
  assert.equal(first[2].attributes('title'), 'Lovelace 2026-09-04')
  assert.ok(first[3].classes().includes('is-muted'))
})

test('footer: the label in the last sticky column, a value per day and the grand total', () => {
  const wrapper = mountGrid()

  assert.deepEqual(texts(wrapper.findAll('tfoot td')), ['', 'Present / day', 'P04 Sep', 'P05', 'ALL'])
})

test('sorting is controlled: the header cycles ascending, descending, default', async () => {
  const wrapper = mountGrid({ sort: { key: 'name', direction: 'asc' } })
  const head = wrapper.findAll('thead th')[1]
  assert.equal(head.attributes('aria-sort'), 'ascending')

  await head.find('button').trigger('click')
  assert.deepEqual(wrapper.emitted('sort-change').at(-1), [{ key: 'name', direction: 'desc' }])

  await wrapper.setProps({ sort: { key: 'name', direction: 'desc' } })
  assert.equal(head.attributes('aria-sort'), 'descending')
  assert.match(head.text(), /▼/)
  await head.find('button').trigger('click')
  assert.deepEqual(wrapper.emitted('sort-change').at(-1), [{ key: 'name', direction: null }])

  await wrapper.setProps({ sort: null })
  await head.find('button').trigger('click')
  assert.deepEqual(wrapper.emitted('sort-change').at(-1), [{ key: 'name', direction: 'asc' }])
  assert.equal(wrapper.findAll('thead th')[0].attributes('aria-sort'), undefined, 'not sortable')
})

test('no rows: the empty slot across every column and no footer', () => {
  const wrapper = mount(PivotGrid, {
    props: { rows: [], fixed: FIXED, columns: COLUMNS, footerLabel: 'Present / day' },
    slots: { empty: 'Nothing here' },
  })

  const empty = wrapper.find('.pivot-empty')
  assert.equal(empty.text(), 'Nothing here')
  assert.equal(empty.attributes('colspan'), '5')
  assert.equal(wrapper.find('tfoot').exists(), false)
})
