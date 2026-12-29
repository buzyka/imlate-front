import { test } from 'vitest'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('./global.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

const rule = (selector) => {
  const start = css.indexOf(`${selector} {`)
  assert.ok(start >= 0, `${selector} is defined`)
  return css.slice(start, css.indexOf('}', start))
}

test('global.css has no literal colours: everything comes from tokens', () => {
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/)
  assert.doesNotMatch(css, /\brgba?\(/)
})

test('the document has no browser margin and uses the Element Plus font stack', () => {
  assert.match(rule('html,\nbody'), /margin: 0/)
  const body = css.match(/\}\s*body \{[^}]*/)[0] // the body-only rule, not `html, body`
  assert.match(body, /font-family: var\(--il-font-sans\)/)
  assert.match(body, /font-size: var\(--el-font-size-base\)/)
  assert.match(body, /color: var\(--el-text-color-primary\)/)
  assert.match(rule('button,\ninput,\ntextarea,\nselect'), /font-family: inherit/)
})

test('.page is the shared page wrapper on the grey wash with the enter animation', () => {
  const page = rule('.page')
  assert.match(page, /padding: var\(--il-page-padding\)/)
  // grid (not flex) so two-column views can add grid-template-columns; start so short pages don't stretch rows
  assert.match(page, /display: grid/)
  assert.match(page, /align-content: start/)
  assert.match(page, /gap: var\(--il-grid-gap\)/)
  assert.match(page, /min-height: 100%/)
  assert.match(page, /box-sizing: border-box/)
  assert.match(page, /background: var\(--il-surface-page\)/)
  assert.match(page, /animation: il-fade-up var\(--il-dur-enter\)/)
})

test('cards lift on hover only when they opt in with .card--lift', () => {
  assert.doesNotMatch(css, /\.card:hover/)
  assert.match(rule('.card--lift:hover'), /transform: var\(--il-lift-card\)/)
})

test('input radius comes from the Element Plus variable, not !important', () => {
  assert.match(css, /--el-input-border-radius: var\(--il-radius-input\)/)
  assert.doesNotMatch(css, /border-radius:[^;]*!important/)
})

test('inputs and selects keep the 1px Element Plus border at rest; only hover and focus swap in the rings', () => {
  assert.doesNotMatch(css, /\.el-input__wrapper \{[^}]*box-shadow/)
  const hover = css.match(/([^}]*):hover \{\s*box-shadow: var\(--il-ring-input-hover\) !important;/)[1]
  assert.match(hover, /\.el-input:not\(\.is-disabled\) \.el-input__wrapper/)
  assert.match(hover, /\.el-select__wrapper:not\(\.is-disabled/)
  const focus = css.match(/([^}]*) \{\s*box-shadow: var\(--il-ring-input-focus\) !important;/)[1]
  assert.match(focus, /\.el-input__wrapper\.is-focus/)
  assert.match(focus, /\.el-select__wrapper\.is-focused/)
  // validation errors keep Element Plus's red border on hover and focus too
  for (const selectors of [hover, focus]) {
    for (const s of selectors.split(',\n')) assert.match(s, /:not\([^)]*\.el-form-item\.is-error \*\)/, s.trim())
  }
})

test('keyboard focus on Element Plus buttons and the dialog close button is the app ring (SHELL-08)', () => {
  assert.match(
    rule('.el-button:focus-visible,\n.el-button.is-text:not(.is-disabled):focus-visible'),
    /outline: var\(--il-outline-focus\)/,
  )
  assert.match(rule('.el-dialog__headerbtn:focus-visible'), /outline: var\(--il-outline-focus\)/)
  assert.match(rule('.el-message-box__headerbtn:focus-visible'), /outline: var\(--il-outline-focus\)/)
})
