import { computed, ref, watch } from 'vue'
import { getStatusText } from '../features/visit-status.js'
import { formatRange, getRangePreset } from '../features/attendance-query.js'

// Draft and applied filters for the Reports workspace (Design System/guidelines/reports-workspace.md).
// The controls edit `draft`; nothing is requested until `apply()`. Chips always describe `applied`.

// Filters shared by every report survive a tab switch. A report-only filter is kept in memory
// but neither shown as a chip nor compared on the other tab. The attendance matrix has no status
// filter on the backend; the Fire list covers today only, so it has no range.
const REPORT_ONLY = { status: 'fire', range: 'attendance' }

const isShown = (key, report) => !REPORT_ONLY[key] || REPORT_ONLY[key] === report

const KEYS = ['type', 'status', 'grades', 'formGroups', 'surname', 'range']

const clone = (state) => ({
  ...state,
  grades: [...state.grades],
  formGroups: [...state.formGroups],
  range: { ...state.range },
})

// Comparable form of one filter value: order of a multi-select and padding of the name do not matter.
const comparable = (key, value) => {
  if (key === 'grades') return [...value].sort((a, b) => a - b).join(',')
  if (key === 'formGroups') return [...value].sort().join(',')
  if (key === 'surname') return value.trim()
  if (key === 'range') return formatRange(value)
  return value
}

function chipFor(key, value) {
  switch (key) {
    case 'type':
      return { label: 'Visitor type', value: value ? 'Students' : 'Teachers' }
    case 'status':
      return { label: 'Status', value: getStatusText(value) }
    case 'grades':
      return { label: value.length > 1 ? 'Grades' : 'Grade', value: [...value].sort((a, b) => a - b).join(', ') }
    case 'formGroups':
      return { label: value.length > 1 ? 'Form groups' : 'Form group', value: value.join(', ') }
    case 'range':
      return { label: 'Range', value: formatRange(value) }
    default:
      return { label: 'Surname', value: value.trim() }
  }
}

/**
 * @param {object} options
 * @param {import('vue').Ref<string>} options.report active report tab ('fire' | 'attendance')
 * @param {(type: boolean | null) => string[]} options.formGroupsFor form groups available for a visitor type
 * @param {() => { from: string, to: string }} [options.defaultRange] the attendance range after Reset (this week)
 */
export function useReportFilters({ report, formGroupsFor, defaultRange = () => getRangePreset('week') }) {
  const defaults = () => ({ type: null, status: null, grades: [], formGroups: [], surname: '', range: defaultRange() })
  // the range is always applied on the attendance report, so it always has a chip there
  const isEmpty = (key, value) => key !== 'range' && comparable(key, value) === comparable(key, defaults()[key])

  const draft = ref(defaults())
  const applied = ref(defaults())
  // the applied filters the screen last loaded successfully: a failed load goes back to them
  let loaded = applied.value

  const isDirty = computed(() =>
    KEYS.some(
      (key) => isShown(key, report.value) && comparable(key, draft.value[key]) !== comparable(key, applied.value[key]),
    ),
  )

  const chips = computed(() =>
    KEYS.filter((key) => isShown(key, report.value) && !isEmpty(key, applied.value[key])).map((key) => ({
      key,
      ...chipFor(key, applied.value[key]),
    })),
  )

  // The rules that tie filters together, for a whole state: grades only for students, and only
  // form groups of the chosen visitor type (a class of the other type would always be empty).
  const normalize = (state) => {
    const available = new Set(formGroupsFor(state.type))
    return {
      ...clone(state),
      grades: state.type === true ? [...state.grades] : [],
      formGroups: state.formGroups.filter((formGroup) => available.has(formGroup)),
    }
  }

  // Only the filters of this tab are committed: a pending edit of a filter the other tab owns
  // (not shown here, not in Unapplied changes) waits for that tab.
  const apply = () => {
    const next = clone(applied.value)
    for (const key of KEYS) {
      if (isShown(key, report.value)) next[key] = draft.value[key]
    }
    applied.value = normalize(next)
  }

  const reset = () => {
    draft.value = defaults()
    applied.value = defaults()
  }

  // Removing a chip applies at once and clears the same control; other pending edits stay in the draft.
  // Both sides go through the same rules, so removing the visitor type also drops the applied grades.
  const remove = (key) => {
    applied.value = normalize({ ...applied.value, [key]: defaults()[key] })
    draft.value = normalize({ ...draft.value, [key]: defaults()[key] })
  }

  // The surname search lives in the results toolbar and applies as it is typed, so it never waits in the
  // draft as an unapplied change. Reset and removing its chip clear it like any other filter.
  const setSurname = (value) => {
    applied.value = { ...clone(applied.value), surname: value }
    draft.value.surname = value
  }

  // ===== Draft rules =====
  // Element Plus sets a cleared single select to undefined; the request builder expects null.
  watch(
    () => draft.value.type,
    (type) => {
      if (type === undefined) {
        draft.value.type = null
        return
      }
      const { grades, formGroups } = normalize(draft.value)
      draft.value.grades = grades
      draft.value.formGroups = formGroups
    },
  )

  watch(
    () => draft.value.status,
    (status) => {
      if (status === undefined) draft.value.status = null
    },
  )

  // grade and form group are mutually exclusive: "6 A" already implies grade 6
  watch(
    () => draft.value.formGroups.length,
    (length) => {
      if (length > 0 && draft.value.grades.length) draft.value.grades = []
    },
  )

  watch(
    () => draft.value.grades.length,
    (length) => {
      if (length > 0 && draft.value.formGroups.length) draft.value.formGroups = []
    },
  )

  // After a successful load the applied filters are what the screen shows.
  const settle = () => {
    loaded = applied.value
  }

  // After a failed load the chips go back to what the rows on screen were loaded with. The draft keeps
  // the user's edit, so it shows as Unapplied changes and Apply can try again.
  // The surname has no draft control (it is the toolbar search), so it goes back too.
  const rollback = () => {
    if (applied.value === loaded) return
    applied.value = loaded
    draft.value.surname = loaded.surname
  }

  return { draft, applied, isDirty, chips, apply, reset, remove, setSurname, settle, rollback }
}
