import { test } from 'vitest'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const reportsViewSource = readFileSync(new URL('./Reports.vue', import.meta.url), 'utf8')

test('reports keeps pagination inside the page container', () => {
  const template = reportsViewSource.match(
    /^<template>\n {2}<div class="page reports-page">[\s\S]*?\n {2}<\/div>\n<\/template>/,
  )
  assert.ok(template, 'the whole template sits in one .page container')
  assert.match(template[0], /<div class="reports-pagination">/)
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

test('the applied row and the range row sit in the filter card, with both report tabs', () => {
  const filterCard = reportsViewSource.match(/<!-- FILTER CARD -->[\s\S]*?<\/el-card>/)[0]
  assert.match(filterCard, /<el-tabs v-model="report"/)
  assert.match(filterCard, /<div class="applied-row">/)
  assert.match(filterCard, /<div v-if="report === 'attendance'" class="range-row">/)
  assert.match(filterCard, /<el-tab-pane label="Attendance Report" name="attendance" \/>/)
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
