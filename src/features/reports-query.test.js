import { test } from 'vitest'
import assert from 'node:assert/strict'

import {
  buildReportsRequestBody,
  formatLastActivity,
  getReportsDateRange,
  parseSearch,
  reportsUrlQuery,
} from './reports-query.js'

test('the range is today only: from and to are the same local day', () => {
  assert.deepEqual(getReportsDateRange(new Date(2026, 3, 15, 10, 30, 0)), { from: '2026-04-15', to: '2026-04-15' })
  assert.deepEqual(getReportsDateRange(new Date(2026, 11, 31, 23, 59, 59)), { from: '2026-12-31', to: '2026-12-31' })
})

test('carries the date range and pagination into the request body', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 2,
    limit: 20,
    statusFilter: null,
    isStudentFilter: null,
    gradeFilter: [],
    formGroupFilter: [],
  })

  assert.equal(body.from, '2026-04-08')
  assert.equal(body.to, '2026-04-09')
  assert.equal(body.page, 2)
  assert.equal(body.limit, 20)
  assert.deepEqual(body.filters, {})
})

test('omits sign_status when statusFilter is undefined', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 1,
    limit: 20,
    statusFilter: undefined,
    isStudentFilter: null,
    gradeFilter: [],
    formGroupFilter: [],
  })

  assert.equal('sign_status' in body.filters, false)
})

test('omits sign_status when statusFilter is null', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 1,
    limit: 20,
    statusFilter: null,
    isStudentFilter: null,
    gradeFilter: [],
    formGroupFilter: [],
  })

  assert.equal('sign_status' in body.filters, false)
})

test('includes sign_status when statusFilter is selected', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 1,
    limit: 20,
    statusFilter: 'signed_in',
    isStudentFilter: null,
    gradeFilter: [],
    formGroupFilter: [],
  })

  assert.deepEqual(body.filters.sign_status, ['signed_in'])
})

test('omits is_student when isStudentFilter is undefined', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 1,
    limit: 20,
    statusFilter: null,
    isStudentFilter: undefined,
    gradeFilter: [],
    formGroupFilter: [],
  })

  assert.equal('is_student' in body.filters, false)
})

test('omits is_student when isStudentFilter is null', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 1,
    limit: 20,
    statusFilter: null,
    isStudentFilter: null,
    gradeFilter: [],
    formGroupFilter: [],
  })

  assert.equal('is_student' in body.filters, false)
})

test('includes is_student when isStudentFilter is false', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 1,
    limit: 20,
    statusFilter: null,
    isStudentFilter: false,
    gradeFilter: [],
    formGroupFilter: [],
  })

  assert.equal(body.filters.is_student, false)
})

test('sends year_group as numbers when only grades are selected', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 1,
    limit: 20,
    statusFilter: null,
    isStudentFilter: true,
    gradeFilter: [3, 5],
    formGroupFilter: [],
  })

  assert.deepEqual(body.filters.year_group, [3, 5])
  assert.equal('form_group' in body.filters, false)
})

test('sends form_group when only form groups are selected', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 1,
    limit: 20,
    statusFilter: null,
    isStudentFilter: true,
    gradeFilter: [],
    formGroupFilter: ['6 A', '6 B'],
  })

  assert.deepEqual(body.filters.form_group, ['6 A', '6 B'])
  assert.equal('year_group' in body.filters, false)
})

test('form group wins when a restored state carries both filters', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 1,
    limit: 20,
    statusFilter: null,
    isStudentFilter: true,
    gradeFilter: [5],
    formGroupFilter: ['6 A'],
  })

  assert.deepEqual(body.filters.form_group, ['6 A'])
  assert.equal('year_group' in body.filters, false)
})

test('drops blank form groups and falls back to grades when none survive', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 1,
    limit: 20,
    statusFilter: null,
    isStudentFilter: true,
    gradeFilter: [5],
    formGroupFilter: ['   ', ''],
  })

  assert.equal('form_group' in body.filters, false)
  assert.deepEqual(body.filters.year_group, [5])
})

test('tolerates missing filter lists', () => {
  const body = buildReportsRequestBody({
    from: '2026-04-08',
    to: '2026-04-09',
    page: 1,
    limit: 20,
    statusFilter: null,
    isStudentFilter: null,
  })

  assert.deepEqual(body.filters, {})
})

test('sends the trimmed surname and leaves out a blank one', () => {
  const base = { from: '2026-04-08', to: '2026-04-08', page: 1, limit: 20, gradeFilter: [], formGroupFilter: [] }

  assert.equal(buildReportsRequestBody({ ...base, surnameFilter: '  love ' }).filters.surname, 'love')
  assert.equal('surname' in buildReportsRequestBody({ ...base, surnameFilter: '   ' }).filters, false)
  assert.equal('surname' in buildReportsRequestBody(base).filters, false)
})

test('orders by status priority unless another order is given', () => {
  const base = { from: '2026-04-08', to: '2026-04-08', page: 1, limit: 20, gradeFilter: [], formGroupFilter: [] }

  assert.deepEqual(buildReportsRequestBody(base).order, { field: 'sign_status', direction: 'asc' })
  assert.deepEqual(buildReportsRequestBody({ ...base, order: { field: 'surname', direction: 'desc' } }).order, {
    field: 'surname',
    direction: 'desc',
  })
})

test('last activity is the last scan time, or the day when there were no scans', () => {
  const lastScan = new Date(2026, 11, 26, 12, 45).toISOString()

  assert.equal(formatLastActivity({ visit_date: '2026-12-26', last_scan_at: lastScan }), '2026-12-26 12:45')
  assert.equal(formatLastActivity({ visit_date: '2026-12-26', last_scan_at: null }), '2026-12-26')
  assert.equal(formatLastActivity({ visit_date: '2026-12-26', last_scan_at: 'not a date' }), '2026-12-26')
})

test('the search from the URL is a trimmed string of at most 64 characters', () => {
  assert.equal(parseSearch('  Baggins '), 'Baggins')
  assert.equal(parseSearch('x'.repeat(70)), 'x'.repeat(64))
  assert.equal(parseSearch(['a', 'b']), '', 'a repeated parameter is ignored')
  assert.equal(parseSearch(undefined), '')
  assert.equal(parseSearch(null), '')
})

test('the Reports URL keeps the attendance tab and a search, nothing else', () => {
  assert.deepEqual(reportsUrlQuery('fire', ''), {})
  assert.deepEqual(reportsUrlQuery('fire', ' bag '), { search: 'bag' })
  assert.deepEqual(reportsUrlQuery('attendance', '   '), { report: 'attendance' })
  assert.deepEqual(reportsUrlQuery('attendance', 'lov'), { report: 'attendance', search: 'lov' })
})
