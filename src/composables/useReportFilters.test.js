import { test } from 'vitest'
import assert from 'node:assert/strict'
import { nextTick, ref } from 'vue'
import { useReportFilters } from './useReportFilters.js'

const FORM_GROUPS = { true: ['6 A', '9 B'], false: ['Staff A'], null: ['6 A', '9 B', 'Staff A'] }

function setup(tab = 'fire') {
  const report = ref(tab)
  const filters = useReportFilters({ report, formGroupsFor: (type) => FORM_GROUPS[type] })
  return { report, ...filters }
}

test('starts clean: nothing applied, no chips', () => {
  const { isDirty, chips, applied } = setup()

  assert.equal(isDirty.value, false)
  assert.deepEqual(chips.value, [])
  assert.deepEqual(applied.value, { type: null, status: null, grades: [], formGroups: [], surname: '' })
})

test('editing the draft makes it dirty; apply commits it and describes it with chips', async () => {
  const { draft, applied, isDirty, chips, apply } = setup()
  draft.value.type = true
  draft.value.status = 'signed_in'
  draft.value.grades = [11, 9]
  draft.value.surname = ' love '
  await nextTick()

  assert.equal(isDirty.value, true)
  assert.deepEqual(chips.value, [], 'chips describe applied, never draft')

  apply()

  assert.equal(isDirty.value, false)
  assert.deepEqual(applied.value.grades, [11, 9])
  assert.deepEqual(chips.value, [
    { key: 'type', label: 'Visitor type', value: 'Students' },
    { key: 'status', label: 'Status', value: 'Signed in' },
    { key: 'grades', label: 'Grades', value: '9, 11' },
    { key: 'surname', label: 'Last name', value: 'love' },
  ])

  draft.value.grades.push(12)
  assert.deepEqual(applied.value.grades, [11, 9], 'applied is a copy, not the draft itself')
})

test('reordering a multi-select or padding the name is not a change', async () => {
  const { draft, isDirty, apply } = setup()
  draft.value.type = true
  draft.value.grades = [9, 11]
  draft.value.surname = 'love'
  await nextTick()
  apply()

  draft.value.grades = [11, 9]
  draft.value.surname = '  love  '
  assert.equal(isDirty.value, false)
})

test('reset returns draft and applied to the defaults', async () => {
  const { draft, applied, isDirty, chips, apply, reset } = setup()
  draft.value.status = 'not_signed'
  apply()
  draft.value.surname = 'pending'

  reset()

  assert.equal(isDirty.value, false)
  assert.deepEqual(chips.value, [])
  assert.deepEqual(draft.value, applied.value)
  assert.equal(applied.value.status, null)
})

test('remove clears one applied filter and its control, and keeps other pending edits', async () => {
  const { draft, applied, chips, apply, remove } = setup()
  draft.value.status = 'signed_out'
  draft.value.surname = 'love'
  apply()
  draft.value.formGroups = ['9 B']
  await nextTick()

  remove('status')

  assert.equal(applied.value.status, null)
  assert.equal(draft.value.status, null)
  assert.deepEqual(draft.value.formGroups, ['9 B'])
  assert.deepEqual(
    chips.value.map((chip) => chip.key),
    ['surname'],
  )
})

test('switching tabs keeps shared filters; a report-only filter is hidden on the other tab', async () => {
  const { report, draft, applied, isDirty, chips, apply } = setup()
  draft.value.status = 'signed_in'
  draft.value.surname = 'love'
  apply()

  report.value = 'attendance'
  assert.deepEqual(
    chips.value.map((chip) => chip.key),
    ['status'],
  )
  draft.value.surname = 'other'
  assert.equal(isDirty.value, false, 'the last name is not part of the attendance report')

  report.value = 'fire'
  assert.equal(applied.value.surname, 'love')
  assert.equal(isDirty.value, true)
})

test('only students have grades; a visitor type drops form groups of the other type', async () => {
  const { draft } = setup()
  draft.value.type = true
  await nextTick()
  draft.value.formGroups = ['9 B']
  await nextTick()

  draft.value.type = false
  await nextTick()

  assert.deepEqual(draft.value.formGroups, [])

  draft.value.type = true
  await nextTick()
  draft.value.grades = [6]
  await nextTick()
  draft.value.type = null
  await nextTick()
  assert.deepEqual(draft.value.grades, [])
})

test('grade and form group exclude each other in the draft', async () => {
  const { draft } = setup()
  draft.value.type = true
  await nextTick()
  draft.value.grades = [6]
  await nextTick()

  draft.value.formGroups = ['6 A']
  await nextTick()
  assert.deepEqual(draft.value.grades, [])

  draft.value.grades = [9]
  await nextTick()
  assert.deepEqual(draft.value.formGroups, [])
})

test('a cleared select (undefined) becomes null', async () => {
  const { draft, isDirty } = setup()
  draft.value.type = undefined
  draft.value.status = undefined
  await nextTick()

  assert.equal(draft.value.type, null)
  assert.equal(draft.value.status, null)
  assert.equal(isDirty.value, false)
})

test('removing the visitor type chip also drops the applied grades, with nothing left unapplied', async () => {
  const { draft, applied, isDirty, chips, apply, remove } = setup()
  draft.value.type = true
  await nextTick()
  draft.value.grades = [9]
  await nextTick()
  apply()

  remove('type')
  await nextTick()

  assert.deepEqual(applied.value.grades, [])
  assert.deepEqual(draft.value.grades, [])
  assert.deepEqual(chips.value, [])
  assert.equal(isDirty.value, false)
})

test('rollback goes back to the filters last loaded; the draft keeps the edit', () => {
  const { draft, applied, isDirty, apply, settle, rollback } = setup()
  draft.value.status = 'signed_in'
  apply()
  settle()

  draft.value.status = 'signed_out'
  apply()
  rollback()

  assert.equal(applied.value.status, 'signed_in')
  assert.equal(draft.value.status, 'signed_out')
  assert.equal(isDirty.value, true)
})
