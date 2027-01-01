import { test } from 'vitest'
import assert from 'node:assert/strict'
import { nextTick, ref } from 'vue'
import { useReportFilters } from './useReportFilters.js'

const FORM_GROUPS = { true: ['6 A', '9 B'], false: ['Staff A'], null: ['6 A', '9 B', 'Staff A'] }

const WEEK = { from: '2026-12-21', to: '2026-12-27' }

function setup(tab = 'fire') {
  const report = ref(tab)
  const filters = useReportFilters({
    report,
    formGroupsFor: (type) => FORM_GROUPS[type],
    defaultRange: () => ({ ...WEEK }),
  })
  return { report, ...filters }
}

test('starts clean: nothing applied, no chips', () => {
  const { isDirty, chips, applied } = setup()

  assert.equal(isDirty.value, false)
  assert.deepEqual(chips.value, [])
  assert.deepEqual(applied.value, { type: null, status: null, grades: [], formGroups: [], surname: '', range: WEEK })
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
    { key: 'surname', label: 'Surname', value: 'love' },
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
    chips.value.map((chip) => [chip.key, chip.value]),
    [
      ['surname', 'love'],
      ['range', '2026-12-21 to 2026-12-27'],
    ],
    'the status is Fire-list only; the range always has a chip on attendance',
  )
  draft.value.status = 'signed_out'
  assert.equal(isDirty.value, false, 'the status is not part of the attendance report')

  report.value = 'fire'
  assert.equal(applied.value.status, 'signed_in')
  assert.equal(isDirty.value, true)
  assert.equal(
    chips.value.some((chip) => chip.key === 'range'),
    false,
  )
})

test('the range: editing it is a change, removing its chip goes back to the default week', () => {
  const { draft, applied, isDirty, chips, apply, remove } = setup('attendance')
  draft.value.range = { from: '2026-12-01', to: '2026-12-31' }
  assert.equal(isDirty.value, true)

  apply()
  assert.deepEqual(chips.value, [{ key: 'range', label: 'Range', value: '2026-12-01 to 2026-12-31' }])

  remove('range')
  assert.deepEqual(applied.value.range, WEEK)
  assert.deepEqual(draft.value.range, WEEK)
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

test('apply commits only the filters of this tab; a pending edit of the other tab waits', () => {
  const { report, draft, applied, apply } = setup()
  draft.value.status = 'signed_out'

  report.value = 'attendance'
  draft.value.type = true
  draft.value.range = { from: '2026-12-01', to: '2026-12-31' }
  apply()
  assert.equal(applied.value.status, null, 'the Fire list status was not applied from Attendance')
  assert.equal(applied.value.type, true)

  report.value = 'fire'
  draft.value.surname = 'love'
  apply()
  assert.equal(applied.value.status, 'signed_out')
  assert.deepEqual(applied.value.range, { from: '2026-12-01', to: '2026-12-31' })
})

test('setSurname applies the search at once, keeps other pending edits and never leaves it unapplied', async () => {
  const { draft, applied, isDirty, chips, setSurname, remove } = setup()
  draft.value.status = 'signed_in'
  await nextTick()
  const before = applied.value

  setSurname('love')

  assert.notEqual(applied.value, before, 'a new applied object, so watchers reload')
  assert.equal(applied.value.surname, 'love')
  assert.equal(applied.value.status, null, 'the pending status stays in the draft')
  assert.equal(draft.value.surname, 'love')
  assert.equal(draft.value.status, 'signed_in')
  assert.deepEqual(chips.value, [{ key: 'surname', label: 'Surname', value: 'love' }])
  assert.equal(isDirty.value, true, 'only the status is pending')

  remove('surname')
  assert.equal(applied.value.surname, '')
  assert.equal(draft.value.surname, '')
})

test('rollback puts the surname search back in the draft too: it has no draft control to retry from', () => {
  const { draft, applied, isDirty, setSurname, settle, rollback } = setup()
  setSurname('bag')
  settle()
  setSurname('baggins')

  rollback()

  assert.equal(applied.value.surname, 'bag')
  assert.equal(draft.value.surname, 'bag')
  assert.equal(isDirty.value, false)
})
