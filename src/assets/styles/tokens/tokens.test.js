import { test } from 'vitest'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const TOKEN_FILES = ['colors', 'typography', 'spacing', 'elevation', 'motion']

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const tokens = Object.fromEntries(TOKEN_FILES.map((name) => [name, read(`./${name}.css`)]))
const allTokens = Object.values(tokens).join('\n')

test('index.css imports every token file', () => {
  const index = read('./index.css')
  for (const name of TOKEN_FILES) {
    assert.match(index, new RegExp(`@import '\\./${name}\\.css';`))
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
  assert.doesNotMatch(allTokens, /^\s*--el-[\w-]+\s*:/m)
})

test('key ImLate tokens keep their design-system values', () => {
  const expected = {
    '--il-surface-page': '#f6f8fc',
    '--il-navy': '#1b2a4a',
    '--il-orange': '#f5a623',
    '--il-radius-card': '12px',
    '--il-shadow-card': '0 6px 18px rgba(15, 23, 42, 0.06)',
    '--il-aside-width': '180px',
    '--il-dur-slow': '0.25s',
  }
  for (const [name, value] of Object.entries(expected)) {
    assert.match(allTokens, new RegExp(`${name}:\\s*${value.replace(/[().]/g, '\\$&')};`), name)
  }
})
