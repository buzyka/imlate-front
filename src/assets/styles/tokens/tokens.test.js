import { test } from 'vitest'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const TOKEN_FILES = ['colors', 'typography', 'spacing', 'elevation', 'motion']

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '')

// Formatting-insensitive form of a value: Prettier adds spaces and leading zeros and swaps quotes.
const normalize = (value) =>
  value
    .replace(/\s+/g, '')
    .replace(/"/g, "'")
    .replace(/(^|[^\d.])0\.(\d)/g, '$1.$2')
    .replace(/;}/g, '}')

const declarations = (css) => {
  const result = {}
  for (const [, name, value] of stripComments(css).matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) {
    result[name] = normalize(value)
  }
  return result
}

const keyframes = (css) => {
  const result = {}
  for (const [, name, body] of stripComments(css).matchAll(
    /@keyframes\s+([\w-]+)\s*(\{(?:[^{}]*\{[^{}]*\})*[^{}]*\})/g,
  )) {
    result[name] = normalize(body)
  }
  return result
}

const withoutElementPlus = (decls) =>
  Object.fromEntries(Object.entries(decls).filter(([name]) => !name.startsWith('--el-')))

const app = Object.fromEntries(TOKEN_FILES.map((name) => [name, read(`./${name}.css`)]))
const source = Object.fromEntries(
  TOKEN_FILES.map((name) => [name, read(`../../../../Design System/tokens/${name}.css`)]),
)

test('index.css imports every token file', () => {
  const index = read('./index.css')
  for (const name of TOKEN_FILES) {
    assert.ok(index.includes(`@import './${name}.css';`), `${name}.css is imported`)
  }
})

test('main.js loads tokens after Element Plus and before global.css', () => {
  const main = read('../../../main.js')
  const elementPlus = main.indexOf("import 'element-plus/dist/index.css'")
  const tokenIndex = main.indexOf("import './assets/styles/tokens/index.css'")
  const globalCss = main.indexOf("import './assets/styles/global.css'")

  assert.ok(elementPlus >= 0 && tokenIndex >= 0 && globalCss >= 0, 'all three style imports are present')
  assert.ok(elementPlus < tokenIndex, 'tokens come after Element Plus')
  assert.ok(tokenIndex < globalCss, 'tokens come before global.css')
})

test('token files do not redeclare Element Plus variables', () => {
  // Element Plus is the single source for --el-*; tokens may only reference them via var().
  for (const [name, css] of Object.entries(app)) {
    assert.doesNotMatch(stripComments(css), /(^|[;{\s])--el-[\w-]+\s*:/, `${name}.css`)
  }
})

test('tokens match Design System/tokens/ (the source of truth), minus --el-*', () => {
  for (const name of TOKEN_FILES) {
    assert.deepEqual(
      declarations(app[name]),
      withoutElementPlus(declarations(source[name])),
      `${name}.css declarations`,
    )
    assert.deepEqual(keyframes(app[name]), keyframes(source[name]), `${name}.css keyframes`)
  }
})

test('--il-surface-page is the design-system page background', () => {
  assert.equal(declarations(app.colors)['--il-surface-page'], '#f6f8fc')
})
