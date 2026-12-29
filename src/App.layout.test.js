import { test } from 'vitest'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const appSource = readFileSync(new URL('./App.vue', import.meta.url), 'utf8')
const fireAlarmSource = readFileSync(new URL('./components/FireAlarmControl.vue', import.meta.url), 'utf8')

test('app shell keeps scrolling inside main content instead of the whole layout', () => {
  assert.match(appSource, /<el-main[^>]*class="app-main"/)
  assert.match(appSource, /\.app-shell\s*\{[\s\S]*overflow:\s*hidden;/)
  assert.match(appSource, /\.app-content\s*\{[\s\S]*min-height:\s*0;/)
  assert.match(appSource, /\.app-main\s*\{[\s\S]*overflow:\s*auto;/)
})

test('header places the Fire Alarm control right before the user name', () => {
  const header = appSource.match(/<el-header[\s\S]*?<\/el-header>/)[0]
  const controlAt = header.indexOf('<FireAlarmControl />')
  const userNameAt = header.indexOf('auth.userName')
  assert.ok(controlAt > -1, 'Fire Alarm control is rendered in the header')
  assert.ok(controlAt < userNameAt, 'Fire Alarm control comes before the user name')
})

// The alarm class and banner are covered by App.test.js on the rendered DOM; here only the scoped CSS.
test('the alarm header is danger red and the topbar uses the kit padding', () => {
  assert.match(appSource, /\.app-header--alarm\s*\{[\s\S]*background:\s*var\(--el-color-danger\);/)
  assert.match(appSource, /--el-header-padding:\s*0 var\(--il-space-3\);/)
})

test('main has no padding of its own: each screen brings its frame (D1)', () => {
  assert.match(appSource, /\.app-main\s*\{[^}]*padding:\s*0;/)
  assert.match(appSource, /\.app-main--wash\s*\{[^}]*background:\s*var\(--il-surface-page\);/)
})

test('shell sizes come from tokens', () => {
  assert.match(appSource, /<el-aside[^>]*width="var\(--il-aside-width\)"/)
  assert.match(appSource, /<el-header[^>]*height="var\(--il-header-height\)"/)
})

test('shell and fire alarm styles have no literal colours', () => {
  for (const [name, source] of [
    ['App.vue', appSource],
    ['FireAlarmControl.vue', fireAlarmSource],
  ]) {
    const styles = source.slice(source.indexOf('<style'))
    assert.doesNotMatch(styles, /#[0-9a-fA-F]{3,8}\b/, name)
    assert.doesNotMatch(styles, /\brgba?\(/, name)
  }
})
