import { test } from 'vitest'
import assert from 'node:assert/strict'
import { matchVisitors, toVisitorSuggestion } from './visitor-match.js'

const visitors = [
  { id: 1, name: 'Ada', surname: 'Lovelace', form_group: '7 A' },
  { id: 2, name: 'Grace', surname: 'Hopper', form_group: null },
  { id: 3, name: 'Lovis', surname: 'Brown', form_group: '' },
  { id: 4, name: 'Nameless', surname: null },
]

test('matches surname or first name, surnames starting with the text first', () => {
  assert.deepEqual(
    matchVisitors(visitors, ' LOV ').map((visitor) => visitor.id),
    [1, 3],
  )
  assert.deepEqual(matchVisitors(visitors, '   '), [])
  assert.equal(matchVisitors(visitors, 'e', 2).length, 2)
  // a missing surname sorts as empty, not as "null"
  assert.equal(matchVisitors(visitors, 'name')[0].id, 4)
})

test('a suggestion names the visitor and tells namesakes apart', () => {
  assert.deepEqual(toVisitorSuggestion(visitors[0]), { id: 1, label: 'Lovelace, Ada', detail: '7 A · ID 1' })
  assert.deepEqual(toVisitorSuggestion(visitors[1]), { id: 2, label: 'Hopper, Grace', detail: 'ID 2' })
})
