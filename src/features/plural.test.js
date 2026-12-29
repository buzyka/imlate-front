import { test } from 'vitest'
import assert from 'node:assert/strict'
import { countOf } from './plural.js'

test('countOf uses the singular for exactly one and the plural otherwise', () => {
  assert.equal(countOf(1, 'day'), '1 day')
  assert.equal(countOf(0, 'day'), '0 days')
  assert.equal(countOf(2, 'working day'), '2 working days')
  assert.equal(countOf(2057, 'visitor'), '2057 visitors')
})
