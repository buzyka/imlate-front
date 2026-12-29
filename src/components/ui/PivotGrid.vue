<template>
  <div class="pivot-grid">
    <table class="pivot-table" :style="{ minWidth: `${tableWidth}px` }" :aria-label="ariaLabel || undefined">
      <thead>
        <tr>
          <th
            v-for="(col, i) in fixed"
            :key="col.key"
            scope="col"
            class="pivot-sticky pivot-fixed-head"
            :class="{ 'pivot-edge-left': i === fixed.length - 1 }"
            :style="fixedStyle(col, i)"
            :aria-sort="ariaSort(col)"
          >
            <button
              v-if="col.sortable"
              type="button"
              class="pivot-sort"
              :class="{ 'is-active': sort?.key === col.key }"
              @click="toggleSort(col)"
            >
              {{ col.label }}
              <span class="pivot-sort-icon" aria-hidden="true">{{ sortIcon(col) }}</span>
            </button>
            <template v-else>{{ col.label }}</template>
          </th>
          <th
            v-for="column in columns"
            :key="column.key"
            scope="col"
            class="pivot-day-head"
            :class="{ 'is-muted': column.weekend }"
            :style="dayStyle"
          >
            <span class="pivot-day-top">{{ column.top }}</span>
            <span class="pivot-day-label">{{ column.label }}</span>
          </th>
          <th scope="col" class="pivot-sticky pivot-total pivot-total-head pivot-edge-right" :style="totalStyle">
            {{ totalLabel }}
          </th>
        </tr>
      </thead>

      <tbody>
        <tr v-if="!rows.length">
          <td class="pivot-empty" :colspan="fixed.length + columns.length + 1">
            <slot name="empty">No data found</slot>
          </td>
        </tr>
        <tr v-for="(row, index) in rows" :key="keyOf(row, index)" class="pivot-row">
          <td
            v-for="(col, i) in fixed"
            :key="col.key"
            class="pivot-sticky pivot-fixed"
            :class="{ 'pivot-edge-left': i === fixed.length - 1 }"
            :style="fixedStyle(col, i)"
          >
            <slot :name="`fixed-${col.key}`" :row="row" :index="index">{{ row[col.key] }}</slot>
          </td>
          <td
            v-for="(column, c) in columns"
            :key="column.key"
            class="pivot-cell"
            :class="[{ 'is-muted': column.weekend }, attrs[index][c].class]"
            :title="attrs[index][c].title || undefined"
            :style="dayStyle"
          >
            <slot name="cell" :row="row" :column="column" />
          </td>
          <td class="pivot-sticky pivot-total pivot-edge-right" :style="totalStyle">
            <slot name="total" :row="row" />
          </td>
        </tr>
      </tbody>

      <tfoot v-if="rows.length && footerLabel">
        <tr>
          <td
            v-for="(col, i) in fixed"
            :key="col.key"
            class="pivot-sticky pivot-foot"
            :class="{ 'pivot-edge-left': i === fixed.length - 1 }"
            :style="fixedStyle(col, i)"
          >
            {{ i === fixed.length - 1 ? footerLabel : '' }}
          </td>
          <td v-for="column in columns" :key="column.key" class="pivot-foot pivot-foot-day" :style="dayStyle">
            <slot name="footer-cell" :column="column" />
          </td>
          <td class="pivot-sticky pivot-foot pivot-total pivot-foot-total pivot-edge-right" :style="totalStyle">
            <slot name="footer-total" />
          </td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>

<script setup>
// Visitor × day matrix: sticky columns on the left, generated day columns that scroll inside the grid,
// a sticky total on the right and a totals footer. A plain <table>: el-table handles sticky edges and
// generated columns poorly. Port of Design System/components/data/PivotGrid.
// Sorting is controlled (the parent asks the server); the grid only shows and emits it.
import { computed } from 'vue'

const props = defineProps({
  rows: { type: Array, required: true },
  // property name or (row, index) => key
  rowKey: { type: [String, Function], default: null },
  // sticky left columns: { key, label, width, align, sortable }
  fixed: { type: Array, required: true },
  // day columns: { key, top, label, weekend }
  columns: { type: Array, required: true },
  columnWidth: { type: Number, default: 62 },
  totalLabel: { type: String, default: 'Total' },
  totalWidth: { type: Number, default: 88 },
  footerLabel: { type: String, default: '' },
  // (row, column) => { class, title } for a day cell
  cellAttrs: { type: Function, default: () => ({}) },
  // { key, direction: 'asc' | 'desc' } or null
  sort: { type: Object, default: null },
  // accessible name of the table, e.g. "Attendance matrix"
  ariaLabel: { type: String, default: '' },
})
const emit = defineEmits(['sort-change'])

const offsets = computed(() => {
  let run = 0
  return props.fixed.map((col) => {
    const left = run
    run += col.width
    return left
  })
})

const tableWidth = computed(
  () =>
    props.fixed.reduce((sum, col) => sum + col.width, 0) + props.columns.length * props.columnWidth + props.totalWidth,
)

const fixedStyle = (col, i) => ({
  left: `${offsets.value[i]}px`,
  width: `${col.width}px`,
  minWidth: `${col.width}px`,
  maxWidth: `${col.width}px`,
  textAlign: col.align || 'left',
})
const dayStyle = computed(() => ({ width: `${props.columnWidth}px`, minWidth: `${props.columnWidth}px` }))
const totalStyle = computed(() => ({ width: `${props.totalWidth}px`, minWidth: `${props.totalWidth}px` }))

// every day cell's class and title, asked once per render
const attrs = computed(() => props.rows.map((row) => props.columns.map((column) => props.cellAttrs(row, column) || {})))

const keyOf = (row, index) => {
  if (typeof props.rowKey === 'function') return props.rowKey(row, index)
  return props.rowKey ? row[props.rowKey] : index
}

const directionOf = (col) => (props.sort?.key === col.key ? props.sort.direction : null)
const ariaSort = (col) => {
  if (!col.sortable) return undefined
  return { asc: 'ascending', desc: 'descending' }[directionOf(col)] || 'none'
}
const sortIcon = (col) => (directionOf(col) === 'desc' ? '▼' : '▲')

// ascending, then descending, then back to the default order
const toggleSort = (col) => {
  const next = { null: 'asc', asc: 'desc', desc: null }[directionOf(col)]
  emit('sort-change', { key: col.key, direction: next })
}
</script>

<style scoped>
.pivot-grid {
  overflow: auto;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--il-radius-card);
}

.pivot-table {
  border-collapse: separate;
  border-spacing: 0;
  table-layout: fixed;
  font-size: var(--el-font-size-base);
}

th,
td {
  box-sizing: border-box;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

/* Header: 46px, sticky to the top of the grid */
thead th {
  position: sticky;
  top: 0;
  z-index: 3;
  height: 46px; /* the UI kit's grid header height */
  background: var(--il-surface-table-head);
  vertical-align: middle;
}

.pivot-sticky {
  position: sticky;
  z-index: 2;
  padding: 0 10px; /* the UI kit's cell padding */
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  background: var(--el-bg-color);
  color: var(--el-text-color-regular);
  transition: background-color var(--il-dur-base) var(--il-ease);
}

thead .pivot-sticky {
  z-index: 4;
  background: var(--il-surface-table-head);
  color: var(--il-text-table-head);
  font-weight: var(--il-fw-semibold);
}

/* The frozen edges read as edges: a border and a seam shadow */
.pivot-edge-left {
  border-right: 1px solid var(--el-border-color);
  box-shadow: var(--il-shadow-sticky-left);
}

.pivot-total {
  right: 0;
  text-align: right;
  color: var(--el-text-color-primary);
  font-weight: var(--il-fw-semibold);
}

.pivot-edge-right {
  border-left: 1px solid var(--el-border-color);
  box-shadow: var(--il-shadow-sticky-right);
}

.pivot-sort {
  display: inline-flex;
  align-items: center;
  gap: 6px; /* the UI kit's label to arrow gap */
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
}

.pivot-sort:focus-visible {
  outline: var(--il-outline-focus);
  outline-offset: 2px;
  border-radius: var(--el-border-radius-small);
}

.pivot-sort-icon {
  font-size: 10px; /* the UI kit's sort arrow */
  color: var(--el-text-color-placeholder);
}

.pivot-sort.is-active .pivot-sort-icon {
  color: var(--el-color-primary);
}

/* Day columns: weekday above the day number; weekends recessed */
.pivot-day-head {
  padding: var(--il-space-1) 2px;
  text-align: center;
  font-weight: var(--il-fw-regular);
  border-right: 1px solid var(--el-border-color-lighter);
}

.pivot-day-head.is-muted {
  background: var(--el-fill-color-lighter);
}

.pivot-day-top,
.pivot-day-label {
  display: block;
  line-height: 1.3;
}

.pivot-day-top {
  font-size: 11px; /* the UI kit's weekday line */
  color: var(--el-text-color-secondary);
}

.pivot-day-label {
  font-size: var(--il-fs-help);
  font-weight: var(--il-fw-semibold);
  color: var(--il-text-table-head);
}

.pivot-day-head.is-muted .pivot-day-label {
  color: var(--el-text-color-secondary);
}

/* Body rows: 38px; hover washes the sticky cells too, so the frozen columns stay with the row */
tbody td {
  height: 38px; /* the UI kit's grid row height */
}

.pivot-row:hover .pivot-sticky {
  background: var(--il-surface-row-hover);
}

.pivot-cell {
  padding: 0 var(--il-space-1);
  text-align: center;
  font-size: var(--el-font-size-extra-small);
  color: var(--el-text-color-regular);
  border-right: 1px solid var(--el-border-color-lighter);
}

.pivot-cell.is-muted {
  background: var(--el-fill-color-lighter);
}

.pivot-empty {
  padding: var(--il-space-8) 0;
  text-align: center;
  color: var(--el-text-color-secondary);
}

/* Totals footer */
.pivot-foot {
  height: 38px; /* the UI kit's grid row height */
  background: var(--il-surface-table-head);
  border-top: 1px solid var(--el-border-color);
  border-bottom: none;
  color: var(--el-text-color-primary);
  font-weight: var(--il-fw-semibold);
}

.pivot-foot-day {
  padding: 0 var(--il-space-1);
  text-align: center;
  font-size: var(--el-font-size-extra-small);
  border-right: 1px solid var(--el-border-color-lighter);
}

.pivot-foot-total {
  font-weight: var(--il-fw-bold);
}
</style>
