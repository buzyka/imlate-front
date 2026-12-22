import { test } from 'vitest'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

// Copy rules from Design System/readme.md → Content fundamentals, checked on every source file.
const root = new URL('./', import.meta.url)
const files = readdirSync(root, { recursive: true })
  .filter((path) => /\.(vue|js)$/.test(path) && !path.endsWith('.test.js'))
  .map((path) => ({ path, source: readFileSync(new URL(path, root), 'utf8') }))

// String literals and template text only, so comments and code are not checked.
const STRING = /'[^'\n]*'|"[^"\n]*"|`[^`]*`|>[^<>]+</g
const stringsOf = (source) =>
  source.replace(/\/\*[\s\S]*?\*\/|(^|[^:])\/\/.*$|<!--[\s\S]*?-->/gm, '$1').match(STRING) ?? []

const findAll = (pattern, allowed = []) =>
  files.flatMap(({ path, source }) =>
    stringsOf(source)
      .filter((text) => pattern.test(text) && !allowed.some((ok) => text.includes(ok)))
      .map((text) => `${path}: ${text.trim()}`),
  )

test('no "please" in product copy, except the one long-form auth error', () => {
  assert.deepEqual(findAll(/\bplease\b/i, ['Incorrect username or password. Please try again.']), [])
})

test('no em dashes in product copy (D4)', () => {
  // a lone '—' is the empty-cell marker (EMPTY_VALUE in features/form-groups.js), not prose
  assert.deepEqual(
    findAll(/—/).filter((hit) => !hit.endsWith(": '—'")),
    [],
  )
})

test('no ellipsis character in product copy, three dots instead', () => {
  assert.deepEqual(findAll(/…/), [])
})

test('no exclamation marks in product copy', () => {
  assert.deepEqual(findAll(/[^\s=!(]!(?=[\s'"`<]|$)/), [])
})
