<template>
  <!-- KPI ROW: the whole report, not the page -->
  <div class="kpi-row">
    <template v-if="isFirstLoad">
      <el-skeleton v-for="i in 3" :key="i" animated class="kpi-skeleton" aria-hidden="true">
        <template #template>
          <el-skeleton-item variant="text" class="skeleton-kpi-label" />
          <el-skeleton-item variant="h1" class="skeleton-kpi-value" />
          <el-skeleton-item variant="text" class="skeleton-kpi-hint" />
        </template>
      </el-skeleton>
    </template>
    <template v-else>
      <KpiStat
        label="Avg hours / day"
        :value="formatHours(summary.avg_hours_per_day)"
        type="primary"
        :hint="`${elapsedDays} of ${countOf(workingDays, 'working day')} elapsed`"
      />
      <KpiStat label="Late arrivals" :value="summary.late_arrivals" type="warning" :hint="`After ${lateAfter}`" />
      <KpiStat label="Absences" :value="summary.absences" type="info" hint="Working days with no check-in" />
    </template>
  </div>

  <!-- the range the matrix covers: a range over 45 days stops at day 45 -->
  <SectionTitle>Attendance {{ formatRange(range) }}</SectionTitle>

  <!-- MATRIX CARD: toolbar, legend row, then the grid 4px inside the card border -->
  <el-card class="card table-card" shadow="never">
    <TableToolbar
      v-model="query"
      :count="countText"
      :csv-loading="csvExporting"
      :pdf-loading="pdfExporting"
      @export-csv="onExportCsv"
      @export-pdf="onExportPdf"
    />
    <div v-if="!isFirstLoad" class="legend-row">
      <GridLegend :items="legendItems" />
      <span class="legend-spacer" />
      <span v-if="elapsedDays < workingDays" class="legend-note">
        Totals cover {{ elapsedDays }} of {{ countOf(workingDays, 'working day') }}. The rest have not occurred yet.
      </span>
      <span v-if="range.capped" class="legend-note legend-note--warning">Showing the first 45 days of the range</span>
    </div>
    <div class="table-wrap">
      <el-skeleton v-if="isFirstLoad" animated class="table-skeleton" aria-hidden="true">
        <template #template>
          <div v-for="i in 6" :key="i" class="skeleton-row">
            <el-skeleton-item
              v-for="(width, col) in gridSkeletonColumns"
              :key="col"
              variant="text"
              :style="{ width: `${width}px` }"
            />
          </div>
        </template>
      </el-skeleton>
      <PivotGrid
        v-else
        v-loading="loading"
        aria-label="Attendance matrix"
        :rows="shownRows"
        row-key="visitor_id"
        :fixed="FIXED_COLUMNS"
        :columns="columns"
        total-label="Total hrs"
        footer-label="Present / day"
        :cell-attrs="cellAttrs"
        :sort="gridSort"
        element-loading-text="Loading..."
        @sort-change="onSortChange"
      >
        <template #fixed-index="{ row }">{{ rowNumber(row) }}</template>
        <template #fixed-name="{ row }">
          <b class="person-surname">{{ row.surname }}</b> <span>{{ row.name }}</span>
        </template>
        <template #cell="{ row, column }">
          <span v-if="cellOf(row, column).text === 'In'" class="cell-in">
            <span class="cell-in-dot" aria-hidden="true" />In
          </span>
          <template v-else>{{ cellOf(row, column).text }}</template>
        </template>
        <template #total="{ row }">{{ formatHours(row.total_hours) }}</template>
        <template #footer-cell="{ column }">
          <span :class="{ 'cell-muted': !column.elapsed }">{{ presentOnDay(shownRows, column, footerPerDay) }}</span>
        </template>
        <template #footer-total>{{ totalHours(shownRows) }}</template>
        <template #empty>
          <div class="table-empty">
            <el-icon class="table-empty-icon"><Filter /></el-icon>
            <span>No data found</span>
            <span class="table-empty-hint">{{ emptyHint }}</span>
          </div>
        </template>
      </PivotGrid>
    </div>
  </el-card>

  <div class="reports-pagination">
    <span v-if="!isFirstLoad" class="pagination-info"
      >{{ countOf(total, 'visitor') }} × {{ countOf(columns.length, 'day') }}</span
    >
    <el-pagination
      background
      layout="prev, pager, next"
      :page-size="limit"
      :total="total"
      :current-page="page"
      @current-change="onPageChange"
    />
  </div>

  <!-- PDF: every row of the matrix, printed in landscape on its own (global .print-report rules) -->
  <Teleport to="body">
    <section v-if="printReport" class="print-report print-report--landscape">
      <h1 class="print-title">Attendance {{ printReport.range }}</h1>
      <p class="print-meta">{{ printReport.meta }}</p>
      <table class="print-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Surname &amp; First Name</th>
            <th v-for="column in printReport.columns" :key="column.key">{{ column.top }} {{ column.label }}</th>
            <th>Total hrs</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, index) in printReport.rows" :key="row.visitor_id ?? index">
            <td>{{ index + 1 }}</td>
            <td>{{ row.surname }} {{ row.name }}</td>
            <td v-for="(text, i) in row.cells" :key="i">{{ text }}</td>
            <td>{{ formatHours(row.total_hours) }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  </Teleport>
</template>

<script setup>
// The Attendance Report tab of Reports: KPIs, the visitor × day matrix and its toolbar
// (Design System/guidelines/reports-workspace.md → Attendance is a matrix). Reports owns the filters;
// this panel requests the matrix for the applied ones and reloads when they change.
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Filter } from '@element-plus/icons-vue'
import {
  MAX_ATTENDANCE_PAGE_SIZE,
  buildAttendanceRequestBody,
  capRange,
  formatRange,
} from '../../features/attendance-query.js'
import {
  buildDayColumns,
  daysByDate,
  formatHours,
  getAttendanceCell,
  presentOnDay,
  totalHours,
} from '../../features/attendance-grid.js'
import { rowCount, searchRows, toExportBody } from '../../features/reports-export.js'
import { countOf } from '../../features/plural.js'
import { useReportExport } from '../../composables/useReportExport.js'
import api from '../../services/api.js'
import { DEFAULT_LATE_AFTER, fetchLateAfter } from '../../services/attendance-settings.js'
import KpiStat from '../ui/KpiStat.vue'
import GridLegend from '../ui/GridLegend.vue'
import PivotGrid from '../ui/PivotGrid.vue'
import SectionTitle from '../ui/SectionTitle.vue'
import TableToolbar from '../ui/TableToolbar.vue'

const props = defineProps({
  // applied filters from useReportFilters (type, grades, formGroups, surname, range)
  applied: { type: Object, required: true },
  // applied filter chips, for the empty hint and the printed header
  chips: { type: Array, required: true },
})
// search within results, shared with the Fire list (Reports clears it on Reset)
const query = defineModel('query', { type: String, default: '' })
// after each load: Reports keeps the chips on the filters the matrix on screen was loaded with
const emit = defineEmits(['loaded', 'failed'])

const FIXED_COLUMNS = [
  { key: 'index', label: '#', width: 52, align: 'center' },
  { key: 'name', label: 'Surname & First Name', width: 210, sortable: true },
]
// skeleton cell widths, shaped like the grid, as in the UI kit
const gridSkeletonColumns = [50, 210, 62, 62, 62, 62, 62, 62, 62]

// ===== LATE THRESHOLD (Settings → Attendance) =====
const lateAfter = ref(DEFAULT_LATE_AFTER)

const loadLateAfter = async () => {
  try {
    lateAfter.value = await fetchLateAfter()
  } catch {
    // the hint keeps the default; the report itself does not depend on it
  }
}

const legendItems = computed(() => [
  {
    label: 'Signed in',
    swatch: 'var(--el-color-success-light-9)',
    border: 'var(--el-color-success-light-5)',
    hint: 'still in the building',
  },
  { label: 'Completed', swatch: 'var(--el-fill-color-light)', hint: 'hours present' },
  {
    label: 'Late arrival',
    swatch: 'var(--el-color-warning-light-9)',
    border: 'var(--el-color-warning-light-5)',
    hint: `after ${lateAfter.value}`,
  },
  { label: 'Absent', hint: 'dash' },
  { label: 'Weekend / not yet', swatch: 'var(--el-fill-color-lighter)' },
])

// ===== DATA =====
const rows = ref([])
const total = ref(0)
const summary = ref({ avg_hours_per_day: 0, late_arrivals: 0, absences: 0 })
// people present per day over the whole report (backend per_day), like the KPIs
const perDay = ref(new Map())
const page = ref(1)
const limit = ref(20)
// null: the backend's default, surname A to Z
const order = ref(null)
const loading = ref(false)
const isFirstLoad = ref(true)

// the backend rejects more than 45 days, so the request and the columns stop there
const range = computed(() => capRange(props.applied.range))
// school days come with each response; before the first one, the browser's date stands in
const schoolDays = ref(null)
const columns = computed(() => buildDayColumns(range.value, new Date(), schoolDays.value))
const workingDays = computed(() => columns.value.filter((column) => !column.weekend).length)
const elapsedDays = computed(() => columns.value.filter((column) => column.elapsed).length)

const buildBody = () =>
  buildAttendanceRequestBody({
    range: props.applied.range,
    page: page.value,
    limit: limit.value,
    filters: props.applied,
    order: order.value,
  })

// only the latest response may land
let latestRequest = 0
// the page the matrix on screen belongs to
let loadedPage = 1

const loadMatrix = async () => {
  const request = ++latestRequest
  try {
    loading.value = true
    const response = await api.post('/reports/attendance', buildBody())
    if (request !== latestRequest) return

    rows.value = response.data.data || []
    total.value = response.data.total
    schoolDays.value = response.data.school_days || null
    perDay.value = new Map((response.data.per_day || []).map((day) => [day.date, day.present]))
    summary.value = { avg_hours_per_day: 0, late_arrivals: 0, absences: 0, ...response.data.summary }
    loadedPage = page.value
    emit('loaded')
  } catch {
    if (request !== latestRequest) return
    // the matrix on screen stays, so the pager and the chips go back to match it
    page.value = loadedPage
    emit('failed')
    ElMessage.error('Failed to load the report')
  } finally {
    if (request === latestRequest) {
      loading.value = false
      isFirstLoad.value = false
    }
  }
}

const reloadFromFirstPage = () => {
  page.value = 1
  loadMatrix()
}

// Apply, Reset and a removed chip all replace the applied filters
watch(() => props.applied, reloadFromFirstPage)

const onPageChange = (newPage) => {
  page.value = newPage
  loadMatrix()
}

// ===== SORTING (server-side): the name column sorts by surname =====
// The default order is already surname A to Z, so the header shows it: the first click gives Z to A.
const gridSort = computed(() => ({ key: 'name', direction: order.value?.direction || 'asc' }))

const onSortChange = ({ direction }) => {
  order.value = direction ? { field: 'surname', direction } : null
  reloadFromFirstPage()
}

// ===== CELLS =====
const shownRows = computed(() => searchRows(rows.value, query.value))

// every cell of the shown rows, worked out once per render
const cells = computed(
  () =>
    new Map(
      shownRows.value.map((row) => {
        const days = daysByDate(row)
        const byColumn = new Map(
          columns.value.map((column) => [column.key, getAttendanceCell(days.get(column.key), column, row.surname)]),
        )
        return [row.visitor_id, byColumn]
      }),
    ),
)

const cellOf = (row, column) => cells.value.get(row.visitor_id)?.get(column.key) || { state: 'none', text: '' }
const cellAttrs = (row, column) => {
  const cell = cellOf(row, column)
  return { class: `pivot-cell--${cell.state}`, title: cell.title }
}

const rowNumber = (row) => (page.value - 1) * limit.value + rows.value.indexOf(row) + 1

// ===== TOOLBAR =====
const isSearching = computed(() => query.value.trim() !== '')

// the footer counts the whole report, or only the matching rows while a search narrows the page
const footerPerDay = computed(() => (isSearching.value ? null : perDay.value))

const countText = computed(() => {
  if (isFirstLoad.value) return ''
  return isSearching.value
    ? `${shownRows.value.length} of ${rowCount(rows.value.length)} on this page`
    : rowCount(total.value)
})

// the range always has a chip here, so it does not count as narrowing the report
const emptyHint = computed(() =>
  isSearching.value || props.chips.some((chip) => chip.key !== 'range')
    ? 'Try widening the filters or clearing the search.'
    : 'No visitor activity in this period.',
)

// ===== EXPORT: the whole matrix with the applied filters and sort =====
const { csvExporting, pdfExporting, printReport, onExportCsv, onExportPdf } = useReportExport({
  isEmpty: () => !total.value,
  isSearching,
  csv: () => {
    const body = toExportBody(buildBody())
    return { url: '/reports/attendance/export', body, fileName: `attendance-report-${body.from}.csv` }
  },
  fetchPage: async (pageNumber, pageSize) => {
    const response = await api.post('/reports/attendance', { ...buildBody(), page: pageNumber, limit: pageSize })
    return response.data
  },
  pageSize: MAX_ATTENDANCE_PAGE_SIZE,
  toPrint: (all) => {
    const filters = props.chips
      .filter((chip) => chip.key !== 'range')
      .map((chip) => `${chip.label}: ${chip.value}`)
      .join(', ')
    // cell texts worked out once per row, not per cell
    return {
      rows: all.map((row) => {
        const days = daysByDate(row)
        return {
          ...row,
          cells: columns.value.map((column) => getAttendanceCell(days.get(column.key), column, row.surname).text),
        }
      }),
      columns: columns.value,
      range: formatRange(range.value),
      meta: `${filters || 'All visitors'} · ${rowCount(all.length)}`,
    }
  },
})

onMounted(() => {
  loadMatrix()
  loadLateAfter()
})
</script>

<style scoped>
.legend-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--il-space-4);
  padding: 10px var(--il-space-3); /* the UI kit's toolbar padding */
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.legend-spacer {
  flex: 1;
}

.legend-note {
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
}

.legend-note--warning {
  color: var(--el-color-warning);
}

.pagination-info {
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
}

.person-surname {
  font-weight: var(--il-fw-semibold);
  color: var(--el-text-color-primary);
}

/* Cell states: light-9 and fill tints only; absence is never tinted */
:deep(.pivot-cell--completed) {
  background: var(--el-fill-color-light);
}

:deep(.pivot-cell--late) {
  background: var(--el-color-warning-light-9);
  color: var(--el-color-warning-dark-2);
  font-weight: var(--il-fw-semibold);
}

:deep(.pivot-cell--signed_in) {
  background: var(--el-color-success-light-9);
}

:deep(.pivot-cell--absent),
.cell-muted {
  color: var(--el-text-color-disabled);
}

:deep(.pivot-cell--weekend),
:deep(.pivot-cell--future) {
  background: var(--el-fill-color-lighter);
}

.cell-in {
  display: inline-flex;
  align-items: center;
  gap: var(--il-space-1);
  color: var(--el-color-success-dark-2);
  font-weight: var(--il-fw-semibold);
}

:deep(.pivot-cell--late) .cell-in {
  color: var(--el-color-warning-dark-2);
}

.cell-in-dot {
  width: 6px; /* the UI kit's status dot */
  height: 6px;
  border-radius: 50%;
  background: var(--el-color-success);
}

:deep(.pivot-cell--late) .cell-in-dot {
  background: var(--el-color-warning);
}

/* The matrix needs small cells to fit 45 days on a landscape page */
.print-report--landscape .print-table {
  font-size: 9px; /* below the type scale: 45 day columns on one page */
}

.print-report--landscape .print-table th,
.print-report--landscape .print-table td {
  padding: 2px; /* below the spacing scale, for the same reason */
  text-align: center;
}

.print-report--landscape .print-table td:nth-child(2) {
  text-align: left;
  white-space: nowrap;
}
</style>
