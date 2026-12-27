import { test } from 'vitest'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const reportsViewSource = readFileSync(new URL('./Reports.vue', import.meta.url), 'utf8')

test('reports keeps pagination inside the page container', () => {
  assert.match(
    reportsViewSource,
    // the print-only report is teleported to <body>, so it may follow the pager
    /<div class="page">[\s\S]*<div class="reports-pagination">[\s\S]*<\/div>\s*(<!--[^>]*-->\s*<Teleport[\s\S]*<\/Teleport>\s*)?<\/div>\s*<\/template>/,
  )
})

test('reports requests the report over POST, not the deprecated GET', () => {
  assert.match(reportsViewSource, /api\.post\('\/reports\/visits', buildBody\(\)\)/)
  assert.doesNotMatch(reportsViewSource, /api\.get\(`?\/reports\/visits/)
})

test('form group filter sits after the grade filter, then the last name', () => {
  const filters = reportsViewSource.match(/<FilterBar[\s\S]*?<\/FilterBar>/)[0]
  const gradeAt = filters.indexOf('v-model="draft.grades"')
  const formGroupAt = filters.indexOf('v-model="draft.formGroups"')
  const surnameAt = filters.indexOf('v-model="draft.surname"')

  assert.ok(gradeAt > -1, 'grade filter is rendered')
  assert.ok(formGroupAt > gradeAt, 'form group filter comes after the grade filter')
  assert.ok(surnameAt > formGroupAt, 'last name comes after the form group filter')
  assert.match(filters, /placeholder="All form groups"/)
})

test('the applied row sits in the filter card, and the Attendance tab stays hidden until task 16', () => {
  const filterCard = reportsViewSource.match(/<!-- FILTER CARD -->[\s\S]*?<\/el-card>/)[0]
  assert.match(filterCard, /<el-tabs v-model="report"/)
  assert.match(filterCard, /<div class="applied-row">/)
  assert.match(reportsViewSource, /const SHOW_ATTENDANCE = false/)
  assert.match(filterCard, /<el-tab-pane v-if="SHOW_ATTENDANCE" label="Attendance Report"/)
})

test('results table shows a form group column after surname, sorted by the server', () => {
  const table = reportsViewSource.match(/<el-table\s[\s\S]*?<\/el-table>/)[0]
  const surnameAt = table.indexOf('prop="surname"')
  const formGroupAt = table.indexOf('prop="form_group"')

  assert.ok(formGroupAt > surnameAt, 'form group column comes after surname')
  assert.match(table, /prop="form_group" label="Form group"[^>]*sortable="custom"/)
  assert.match(table, /formatFormGroup\(scope\.row\.form_group\)/)
  assert.match(table, /@sort-change="onSortChange"/)
})
