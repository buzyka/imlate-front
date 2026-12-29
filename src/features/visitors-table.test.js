import { test } from 'vitest'
import assert from 'node:assert/strict'
import { VISITORS_PAGE_SIZE, filterByFormGroups, lastPage, pageRows, sortRows } from './visitors-table.js'

const rows = [
  { id: 1, form_group: '9 B' },
  { id: 2, form_group: '' },
  { id: 3, form_group: '10 A' },
  { id: 4, form_group: ' 9 b ' },
  { id: 5 },
]
const ids = (list) => list.map((row) => row.id)

test('filterByFormGroups keeps rows in any picked group, ignoring case and spaces', () => {
  assert.deepEqual(ids(filterByFormGroups(rows, ['9 B'])), [1, 4])
  assert.deepEqual(ids(filterByFormGroups(rows, ['9 B', '10 A'])), [1, 3, 4])
  assert.equal(filterByFormGroups(rows, []), rows)
  assert.equal(filterByFormGroups(rows, undefined), rows)
})

test('sortRows sorts like Element Plus, stable, empty values first when ascending', () => {
  assert.deepEqual(ids(sortRows(rows, { prop: 'form_group', order: 'ascending' })), [2, 5, 4, 3, 1])
  assert.deepEqual(ids(sortRows(rows, { prop: 'form_group', order: 'descending' })), [1, 3, 4, 2, 5])
  assert.equal(sortRows(rows, { prop: 'form_group', order: null }), rows)
  assert.equal(sortRows(rows), rows)
})

test('pageRows cuts a 1-based page and lastPage never goes below 1', () => {
  const many = Array.from({ length: 45 }, (_, i) => ({ id: i + 1 }))
  assert.equal(VISITORS_PAGE_SIZE, 20)
  assert.deepEqual(ids(pageRows(many, 1)), ids(many.slice(0, 20)))
  assert.deepEqual(ids(pageRows(many, 3)), [41, 42, 43, 44, 45])
  assert.deepEqual(pageRows(many, 4), [])
  assert.equal(lastPage(45), 3)
  assert.equal(lastPage(40), 2)
  assert.equal(lastPage(0), 1)
})
