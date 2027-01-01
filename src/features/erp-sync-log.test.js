import { test } from 'vitest'
import assert from 'node:assert/strict'

import {
  DEFAULT_ERROR_TYPES,
  buildLogRequestBody,
  defaultLogState,
  entryDay,
  errorTypeCounters,
  formatLogTime,
  formatScan,
  formatSource,
  getErrorTypeMeta,
  getPeriodRange,
  hasDefaultFilters,
  syncLogLocation,
  lastRangeDay,
  parseLogQuery,
  toLogQuery,
  visitorGroup,
  visitorName,
} from './erp-sync-log.js'

const NOW = new Date(2026, 11, 31, 10, 30)

test('error types: labels and colours, an unknown type shown as it is in grey', () => {
  assert.deepEqual(getErrorTypeMeta('connection'), { label: 'iSAMS unavailable', tag: 'danger' })
  assert.deepEqual(getErrorTypeMeta('rejected'), { label: 'Rejected by iSAMS', tag: 'warning' })
  assert.deepEqual(getErrorTypeMeta('no_registration_period'), { label: 'No registration period', tag: 'info' })
  assert.deepEqual(getErrorTypeMeta('quota'), { label: 'quota', tag: 'info' })
})

test('the default error types leave out no_registration_period only', () => {
  assert.equal(DEFAULT_ERROR_TYPES.length, 8)
  assert.ok(!DEFAULT_ERROR_TYPES.includes('no_registration_period'))
})

test('period presets in local days, inclusive', () => {
  assert.deepEqual(getPeriodRange('today', NOW), { from: '2026-12-31', to: '2026-12-31' })
  assert.deepEqual(getPeriodRange('yesterday', NOW), { from: '2026-12-30', to: '2026-12-30' })
  assert.deepEqual(getPeriodRange('last7', NOW), { from: '2026-12-25', to: '2026-12-31' })
  assert.deepEqual(getPeriodRange('month', NOW), { from: '2026-12-01', to: '2026-12-31' })
  // across a month and a year boundary
  assert.deepEqual(getPeriodRange('yesterday', new Date(2027, 0, 1)), { from: '2026-12-31', to: '2026-12-31' })
  assert.deepEqual(getPeriodRange('last7', new Date(2027, 0, 3)), { from: '2026-12-28', to: '2027-01-03' })
})

test('an empty query is the default state: today, default types, newest first, 50 rows', () => {
  const state = parseLogQuery({}, NOW)
  assert.deepEqual(state, defaultLogState(NOW))
  assert.equal(state.period, 'today')
  assert.equal(state.from, '2026-12-31')
  assert.deepEqual(state.order, { field: 'created_at', direction: 'desc' })
  assert.equal(state.limit, 50)
  assert.deepEqual(toLogQuery(state), {})
})

test('the query round-trips through the state', () => {
  const query = {
    period: 'custom',
    from: '2026-12-01',
    to: '2026-12-20',
    visitor: '4180',
    type: 'connection,rejected',
    source: 'manual',
    sort: 'surname:asc',
    page: '3',
    limit: '100',
    log: '123',
  }
  const state = parseLogQuery(query, NOW)
  assert.equal(state.period, 'custom')
  assert.equal(state.visitorId, 4180)
  assert.deepEqual(state.errorTypes, ['connection', 'rejected'])
  assert.deepEqual(state.sources, ['manual'])
  assert.deepEqual(state.order, { field: 'surname', direction: 'asc' })
  assert.equal(state.page, 3)
  assert.equal(state.limit, 100)
  assert.equal(state.logId, 123)
  assert.deepEqual(toLogQuery(state), query)
})

test('a preset in the URL is computed again for the day it is opened', () => {
  const state = parseLogQuery({ period: 'last7' }, NOW)
  assert.deepEqual([state.from, state.to], ['2026-12-25', '2026-12-31'])
  assert.deepEqual(toLogQuery(state), { period: 'last7' })
})

test('unreadable values fall back to their defaults', () => {
  const state = parseLogQuery(
    {
      period: 'custom',
      from: '2026-13-45',
      visitor: 'abc',
      type: 'bogus',
      source: 'cron,kiosk',
      sort: 'name:up',
      page: '-1',
      limit: '33',
    },
    NOW,
  )
  assert.equal(state.period, 'today')
  assert.equal(state.visitorId, null)
  assert.deepEqual(state.errorTypes, DEFAULT_ERROR_TYPES)
  assert.deepEqual(state.sources, ['kiosk'])
  assert.deepEqual(state.order, { field: 'created_at', direction: 'desc' })
  assert.equal(state.page, 1)
  assert.equal(state.limit, 50)
})

test('an impossible date in a link falls back to today', () => {
  const state = parseLogQuery({ period: 'custom', from: '2026-02-31', to: '2026-03-05' }, NOW)
  assert.deepEqual([state.period, state.from, state.to], ['today', '2026-12-31', '2026-12-31'])
})

test('custom range: a reversed range is swapped, a single from day is one day', () => {
  const reversed = parseLogQuery({ period: 'custom', from: '2026-12-20', to: '2026-12-01' }, NOW)
  assert.deepEqual([reversed.from, reversed.to], ['2026-12-01', '2026-12-20'])
  const single = parseLogQuery({ from: '2026-12-05' }, NOW)
  assert.deepEqual([single.period, single.from, single.to], ['custom', '2026-12-05', '2026-12-05'])
})

test('type=all means every type and is sent as no filter', () => {
  const state = parseLogQuery({ type: 'all' }, NOW)
  assert.deepEqual(state.errorTypes, [])
  assert.deepEqual(toLogQuery(state), { type: 'all' })
  assert.equal(buildLogRequestBody(state).filters.error_type, undefined)
})

test('a range over 92 days is cut to 92 days from its start', () => {
  const state = parseLogQuery({ period: 'custom', from: '2026-01-01', to: '2026-12-31' }, NOW)
  assert.deepEqual([state.from, state.to], ['2026-01-01', '2026-04-02'])
  assert.equal(lastRangeDay('2026-12-01'), '2027-03-02')
  const fits = parseLogQuery({ period: 'custom', from: '2026-10-01', to: '2026-12-31' }, NOW)
  assert.equal(fits.to, '2026-12-31', '92 days exactly')
})

test('one letter is not a surname search: not in the URL, not in the body, not a filter', () => {
  const state = { ...defaultLogState(NOW), surname: ' l ' }
  assert.deepEqual(toLogQuery(state), {})
  assert.ok(hasDefaultFilters(state))
  assert.equal(buildLogRequestBody(state).filters.surname, undefined)
  assert.equal(parseLogQuery({ surname: 'l' }, NOW).surname, '')
})

test('a visitor wins over a surname in the URL', () => {
  const state = parseLogQuery({ visitor: '7', surname: 'bag' }, NOW)
  assert.equal(state.visitorId, 7)
  assert.equal(state.surname, '')
  assert.deepEqual(toLogQuery({ ...defaultLogState(NOW), surname: ' bag ' }), { surname: 'bag' })
})

test('the request body carries the filters, order and paging', () => {
  const state = { ...defaultLogState(NOW), sources: ['kiosk'], surname: ' ba ', page: 2 }
  assert.deepEqual(buildLogRequestBody(state), {
    from: '2026-12-31',
    to: '2026-12-31',
    filters: { surname: 'ba', error_type: DEFAULT_ERROR_TYPES, source: ['kiosk'] },
    order: { field: 'created_at', direction: 'desc' },
    page: 2,
    limit: 50,
  })
  // one letter is not searched yet; a visitor is sent as a list
  assert.equal(buildLogRequestBody({ ...state, surname: 'b' }).filters.surname, undefined)
  assert.deepEqual(buildLogRequestBody({ ...state, visitorId: 4 }).filters.visitor_id, [4])
})

test('default filters: only the period may differ', () => {
  assert.ok(hasDefaultFilters({ ...defaultLogState(NOW), period: 'month' }))
  assert.ok(!hasDefaultFilters({ ...defaultLogState(NOW), sources: ['manual'] }))
  assert.ok(!hasDefaultFilters({ ...defaultLogState(NOW), errorTypes: ['connection'] }))
  assert.ok(!hasDefaultFilters({ ...defaultLogState(NOW), visitorId: 3 }))
})

test('the link from a failed manual track selects the visitor and the entry', () => {
  assert.deepEqual(syncLogLocation({ visitorId: 4180, logId: 123 }), {
    path: '/reports/isams-sync-log',
    query: { visitor: '4180', log: '123' },
  })
  assert.deepEqual(syncLogLocation(), { path: '/reports/isams-sync-log', query: {} })
  // a type outside the default filter (unknown to this app) would hide the entry: all types
  assert.deepEqual(syncLogLocation({ visitorId: 1, logId: 2, errorType: 'connection' }).query, {
    visitor: '1',
    log: '2',
  })
  assert.deepEqual(syncLogLocation({ visitorId: 1, logId: 2, errorType: 'quota' }).query, {
    visitor: '1',
    type: 'all',
    log: '2',
  })
  // the day of the track, so the link still finds the entry after midnight; read back as that day
  const location = syncLogLocation({ visitorId: 1, logId: 2, day: '2026-12-30' })
  assert.deepEqual(location.query, { period: 'custom', from: '2026-12-30', to: '2026-12-30', visitor: '1', log: '2' })
  const state = parseLogQuery(location.query, NOW)
  assert.equal(state.from, '2026-12-30')
  assert.equal(state.to, '2026-12-30')
  assert.deepEqual(toLogQuery(state), location.query, 'the log keeps the link as it is')
})

test('times keep the school wall clock of the RFC 3339 value', () => {
  assert.equal(formatLogTime('2026-12-31T08:17:03+01:00'), '2026-12-31 08:17:03')
  assert.equal(formatLogTime('2026-12-31T23:59:59Z'), '2026-12-31 23:59:59')
  assert.equal(formatLogTime('2026-12-31T08:17+01:00'), '2026-12-31 08:17:00')
  assert.equal(formatLogTime(null), '')
  assert.equal(formatLogTime('yesterday'), '')
})

test('the entry day comes from the scan, or from the error without a scan', () => {
  assert.equal(
    entryDay({ track_time: '2026-12-30T23:50:00+01:00', created_at: '2026-12-31T00:00:01+01:00' }),
    '2026-12-30',
  )
  assert.equal(entryDay({ track_time: null, created_at: '2026-12-31T00:00:01+01:00' }), '2026-12-31')
  assert.equal(entryDay({}), '')
})

test('scan, source and visitor texts', () => {
  assert.equal(formatScan({ signed_in: true, track_time: '2026-12-31T08:17:02+01:00' }), 'Sign in 08:17')
  assert.equal(formatScan({ signed_in: false, track_time: '2026-12-31T15:02:00+01:00' }), 'Sign out 15:02')
  assert.equal(formatScan({ signed_in: false, track_time: null }), 'Sign out')
  assert.equal(formatScan({ signed_in: null }), '')

  assert.equal(formatSource({ source: 'kiosk', admin: { username: 'terminal-1' } }), 'Kiosk (terminal-1)')
  assert.equal(formatSource({ source: 'manual', admin: { username: 'admin' } }), 'Manual (admin)')
  assert.equal(formatSource({ source: 'manual', admin: null }), 'Manual')
  assert.equal(formatSource({ source: 'cron' }), 'cron')

  assert.equal(visitorName({ visitor: { name: 'Ada', surname: 'Lovelace' } }), 'Ada Lovelace')
  assert.equal(visitorName({ visitor: null, visitor_id: 4180 }), 'Deleted visitor #4180')

  assert.equal(visitorGroup({ is_student: true, year_group: 7, form_group: '7 A' }), 'Grade 7 · 7 A')
  assert.equal(visitorGroup({ is_student: false, year_group: 0, form_group: 'Staff ' }), 'Staff')
  assert.equal(visitorGroup({ is_student: true, year_group: null, form_group: '' }), '')
  assert.equal(visitorGroup(null), '')
})

test('counters: known types in their order, then new ones, only with entries', () => {
  const counters = errorTypeCounters({ rejected: 2, quota: 1, connection: 3, partial: 0 })
  assert.deepEqual(
    counters.map(({ type, count }) => [type, count]),
    [
      ['connection', 3],
      ['rejected', 2],
      ['quota', 1],
    ],
  )
  assert.equal(counters[0].label, 'iSAMS unavailable')
  assert.deepEqual(errorTypeCounters(), [])
})
