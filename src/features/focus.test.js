// @vitest-environment happy-dom
import { afterEach, test } from 'vitest'
import assert from 'node:assert/strict'
import { focusFirstField } from './focus.js'

afterEach(() => {
  document.body.innerHTML = ''
})

const panel = (html) => {
  document.body.innerHTML = `<form>${html}</form>`
  return document.querySelector('form')
}

test('focuses the first enabled field, skipping disabled, hidden and file inputs', () => {
  const root = panel(`
    <input type="file" />
    <input type="hidden" />
    <input id="disabled" disabled />
    <button type="button">Upload</button>
    <input id="name" />
    <textarea id="notes"></textarea>`)

  assert.equal(focusFirstField(root)?.id, 'name')
  assert.equal(document.activeElement.id, 'name')
})

test('falls back to the first enabled button when every field is read-only', () => {
  const root = panel(`<input disabled /><button disabled>Save</button><button id="reset">Reset</button>`)

  assert.equal(focusFirstField(root)?.id, 'reset')
})

test('does nothing without a panel or anything focusable', () => {
  assert.equal(focusFirstField(null), null)
  assert.equal(focusFirstField(panel('<p>Empty</p>')), null)
})
