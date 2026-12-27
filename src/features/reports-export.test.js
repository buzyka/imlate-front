import { test } from 'vitest'
import assert from 'node:assert/strict'
import { fetchAllRows, fileNameFromDisposition, rowCount, searchRows, toExportBody } from './reports-export.js'

const rows = [
  { name: 'Ada', surname: 'Lovelace' },
  { name: 'Grace', surname: 'Hopper' },
  { name: 'Alan', surname: 'Turing' },
]

test('search matches every word in name and surname, in any case and order', () => {
  assert.deepEqual(searchRows(rows, 'love ADA'), [rows[0]])
  assert.deepEqual(searchRows(rows, 'a'), rows)
  assert.deepEqual(searchRows(rows, 'zzz'), [])
})

test('a blank search keeps every row', () => {
  assert.equal(searchRows(rows, '   '), rows)
  assert.equal(searchRows(rows, undefined), rows)
})

test('row count is singular for one row', () => {
  assert.equal(rowCount(1), '1 row')
  assert.equal(rowCount(0), '0 rows')
  assert.equal(rowCount(2057), '2057 rows')
})

test('the export body is the report body without paging', () => {
  const body = { from: 'a', to: 'b', page: 3, limit: 20, filters: { surname: 'x' }, order: { field: 'name' } }
  assert.deepEqual(toExportBody(body), { from: 'a', to: 'b', filters: { surname: 'x' }, order: { field: 'name' } })
})

test('reads the file name from Content-Disposition, with a fallback', () => {
  assert.equal(
    fileNameFromDisposition('attachment; filename="fire-report-2026-12-27.csv"', 'x.csv'),
    'fire-report-2026-12-27.csv',
  )
  assert.equal(fileNameFromDisposition("attachment; filename*=UTF-8''fire%20report.csv", 'x.csv'), 'fire report.csv')
  assert.equal(fileNameFromDisposition('attachment; filename="100% list.csv"', 'x.csv'), '100% list.csv')
  assert.equal(fileNameFromDisposition("attachment; filename*=UTF-8''bad%E0.csv", 'x.csv'), 'x.csv')
  assert.equal(fileNameFromDisposition(undefined, 'fallback.csv'), 'fallback.csv')
})

test('fetchAllRows walks the pages until it has every row', async () => {
  const all = Array.from({ length: 5 }, (_, i) => i)
  const calls = []
  const result = await fetchAllRows(async (page, limit) => {
    calls.push([page, limit])
    return { data: all.slice((page - 1) * limit, page * limit), total: all.length }
  }, 2)

  assert.deepEqual(result, all)
  assert.deepEqual(calls, [
    [1, 2],
    [2, 2],
    [3, 2],
  ])
})

test('fetchAllRows stops at the last page when the backend ignores the page, or sends no total', async () => {
  let calls = 0
  const samePage = async () => {
    calls += 1
    return { data: [1, 2], total: 5 }
  }
  assert.equal((await fetchAllRows(samePage, 2)).length, 6)
  assert.equal(calls, 3)

  calls = 0
  await fetchAllRows(async () => {
    calls += 1
    return { data: [1] }
  })
  assert.equal(calls, 1)
})

test('fetchAllRows stops on an empty page even if the total says more', async () => {
  let calls = 0
  const result = await fetchAllRows(async () => {
    calls += 1
    return { data: calls === 1 ? [1] : [], total: 10 }
  }, 1)

  assert.deepEqual(result, [1])
  assert.equal(calls, 2)
})
