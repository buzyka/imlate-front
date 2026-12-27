<template>
  <div class="page">
    <!-- FILTER CARD -->
    <el-card class="card" shadow="never">
      <template #header>
        <PageHeader
          title="Reports"
          subtitle="Switch report type, then filter and export visitor activity."
          size="page"
        />
      </template>

      <el-tabs v-model="report" class="report-tabs">
        <el-tab-pane label="Fire List" name="fire" />
        <el-tab-pane v-if="SHOW_ATTENDANCE" label="Attendance Report" name="attendance" />
      </el-tabs>

      <!-- FILTERS: they edit the draft; nothing is requested until Apply filters -->
      <div v-if="isFirstLoad" class="filter-skeleton" aria-hidden="true">
        <el-skeleton animated>
          <template #template>
            <div class="skeleton-row">
              <el-skeleton-item v-for="i in 5" :key="i" variant="rect" class="skeleton-filter" />
            </div>
          </template>
        </el-skeleton>
      </div>
      <FilterBar v-else>
        <FilterItem>
          <el-select v-model="draft.type" placeholder="All visitors" aria-label="Visitor type" clearable>
            <el-option label="All visitors" :value="null" />
            <el-option label="Students" :value="true" />
            <el-option label="Teachers" :value="false" />
          </el-select>
        </FilterItem>

        <FilterItem>
          <el-select v-model="draft.status" placeholder="Status" aria-label="Status" clearable>
            <el-option label="Signed in" value="signed_in" />
            <el-option label="Signed out" value="signed_out" />
            <el-option label="Not signed" value="not_signed" />
          </el-select>
        </FilterItem>

        <FilterItem>
          <el-select
            v-model="draft.grades"
            multiple
            :disabled="isGradeDisabled"
            placeholder="Select grade(s)"
            aria-label="Grades"
          >
            <el-option v-for="g in grades" :key="g.value" :label="g.label" :value="g.value" />
          </el-select>
        </FilterItem>

        <FilterItem>
          <el-select
            v-model="draft.formGroups"
            multiple
            clearable
            :disabled="isFormGroupDisabled"
            placeholder="All form groups"
            aria-label="Form groups"
          >
            <el-option v-for="fg in formGroupOptions" :key="fg" :label="fg" :value="fg" />
          </el-select>
        </FilterItem>

        <FilterItem v-if="report === 'fire'">
          <el-input
            v-model="draft.surname"
            placeholder="Last name"
            aria-label="Last name"
            :prefix-icon="Search"
            :maxlength="SURNAME_MAX_LENGTH"
            clearable
            @keyup.enter="onApply"
          />
        </FilterItem>

        <el-tag v-if="draft.grades.length === 1" type="success">Single grade mode</el-tag>
        <el-tag v-else-if="draft.grades.length > 1" type="warning">Multi grade mode</el-tag>

        <span v-if="filterHint" class="filter-hint">{{ filterHint }}</span>
      </FilterBar>

      <!-- APPLIED ROW: chips describe what the server filters on, never the draft -->
      <div class="applied-row">
        <span class="applied-label">Applied</span>
        <span v-if="!chips.length" class="applied-empty">No filters applied. Showing all visitors.</span>
        <FilterChip
          v-for="chip in chips"
          :key="chip.key"
          :label="chip.label"
          :value="chip.value"
          @remove="onRemove(chip.key)"
        />
        <span class="applied-spacer" />
        <span v-if="isDirty" class="applied-dirty">Unapplied changes</span>
        <el-button size="small" @click="onReset">Reset</el-button>
        <el-button size="small" type="primary" :disabled="!isDirty" @click="onApply">Apply filters</el-button>
      </div>
    </el-card>

    <!-- KPI ROW: totals for the whole report, not the page -->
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
        <KpiStat label="Signed in" :value="statusCounts.signed_in" type="success" hint="Currently in the building" />
        <KpiStat label="Signed out" :value="statusCounts.signed_out" type="warning" hint="Left today" />
        <KpiStat label="Not signed" :value="statusCounts.not_signed" type="info" hint="No event recorded" />
      </template>
    </div>

    <SectionTitle>Fire list</SectionTitle>

    <!-- TABLE CARD: toolbar on top, the table 4px inside the card border -->
    <el-card class="card table-card" shadow="never">
      <TableToolbar
        v-model="query"
        :count="countText"
        :csv-loading="csvExporting"
        :pdf-loading="pdfExporting"
        @export-csv="onExportCsv"
        @export-pdf="onExportPdf"
      />
      <div class="table-wrap">
        <!-- skeleton shaped like the table on first load; refetches keep the table under a loading overlay -->
        <el-skeleton v-if="isFirstLoad" animated class="table-skeleton" aria-hidden="true">
          <template #template>
            <div v-for="i in 8" :key="i" class="skeleton-row">
              <el-skeleton-item
                v-for="(width, col) in tableSkeletonColumns"
                :key="col"
                variant="text"
                :style="{ width: `${width}px` }"
              />
            </div>
          </template>
        </el-skeleton>
        <!-- rows come sorted by the server: people in the building first unless a header sort is chosen -->
        <el-table
          v-else
          v-loading="loading"
          :data="shownVisits"
          :row-class-name="rowClassName"
          border
          highlight-current-row
          class="modern-table"
          element-loading-text="Loading..."
          @sort-change="onSortChange"
        >
          <el-table-column label="#" width="70" align="center" fixed>
            <template #default="scope">
              {{ rowNumber(scope.row) }}
            </template>
          </el-table-column>
          <el-table-column prop="name" label="Name" sortable="custom" />
          <el-table-column prop="surname" label="Surname" sortable="custom" />
          <el-table-column prop="form_group" label="Form group" width="130" sortable="custom">
            <template #default="scope">
              {{ formatFormGroup(scope.row.form_group) }}
            </template>
          </el-table-column>
          <!-- not sortable: the backend has no sort by last scan time or student flag yet -->
          <el-table-column label="Last activity" width="170">
            <template #default="scope">
              {{ formatLastActivity(scope.row) }}
            </template>
          </el-table-column>
          <el-table-column label="Student" width="96">
            <template #default="scope">
              {{ scope.row.is_student ? 'Yes' : 'No' }}
            </template>
          </el-table-column>

          <el-table-column label="Status" width="140">
            <template #default="scope">
              <StatusTag :status="scope.row.sign_status" soft />
            </template>
          </el-table-column>

          <template #empty>
            <div class="table-empty">
              <el-icon class="table-empty-icon"><Filter /></el-icon>
              <span>No data found</span>
              <span class="table-empty-hint">{{ emptyHint }}</span>
            </div>
          </template>
        </el-table>
      </div>
    </el-card>

    <div class="reports-pagination">
      <el-pagination
        background
        layout="prev, pager, next"
        :page-size="limit"
        :total="total"
        :current-page="page"
        @current-change="handlePageChange"
      />
    </div>

    <!-- PDF: every row of the report, printed on its own (global .print-report rules hide the app) -->
    <Teleport to="body">
      <section v-if="printReport" class="print-report">
        <h1 class="print-title">Fire list</h1>
        <p class="print-meta">{{ printReport.meta }}</p>
        <table class="print-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Name</th>
              <th>Surname</th>
              <th>Form group</th>
              <th>Last activity</th>
              <th>Student</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in printReport.rows" :key="row.visitor_id ?? index">
              <td>{{ index + 1 }}</td>
              <td>{{ row.name }}</td>
              <td>{{ row.surname }}</td>
              <td>{{ formatFormGroup(row.form_group) }}</td>
              <td>{{ formatLastActivity(row) }}</td>
              <td>{{ row.is_student ? 'Yes' : 'No' }}</td>
              <td>{{ getStatusText(row.sign_status) }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Filter, Search } from '@element-plus/icons-vue'
import {
  DEFAULT_REPORTS_ORDER,
  buildReportsRequestBody,
  formatLastActivity,
  getReportsDateRange,
} from '../features/reports-query.js'
import { formatFormGroup, getFormGroupFilterOptions } from '../features/form-groups.js'
import { getStatusRowClass, getStatusText } from '../features/visit-status.js'
import {
  downloadBlob,
  fetchAllRows,
  fileNameFromDisposition,
  rowCount,
  searchRows,
  toExportBody,
} from '../features/reports-export.js'
import { useReportFilters } from '../composables/useReportFilters.js'
import api from '../services/api.js'
import { loadFormGroups } from '../services/form-groups.js'
import FilterBar from '../components/ui/FilterBar.vue'
import FilterChip from '../components/ui/FilterChip.vue'
import FilterItem from '../components/ui/FilterItem.vue'
import KpiStat from '../components/ui/KpiStat.vue'
import PageHeader from '../components/ui/PageHeader.vue'
import SectionTitle from '../components/ui/SectionTitle.vue'
import StatusTag from '../components/ui/StatusTag.vue'
import TableToolbar from '../components/ui/TableToolbar.vue'

// The Attendance Report tab stays hidden until its matrix (task 16) ships.
const SHOW_ATTENDANCE = false
// the backend rejects a longer surname filter
const SURNAME_MAX_LENGTH = 64

const report = ref('fire')

const grades = Array.from({ length: 12 }, (_, i) => ({ label: `Grade ${i + 1}`, value: i + 1 }))

// ===== FORM GROUPS =====
// shared with the visitor form; cached for the session. Failures resolve to [], so the report still works.
const formGroups = ref([])

// ===== FILTERS: draft (controls) and applied (request, chips) =====
const { draft, applied, isDirty, chips, apply, reset, remove, settle, rollback } = useReportFilters({
  report,
  formGroupsFor: (type) => getFormGroupFilterOptions(formGroups.value, type),
})

const formGroupOptions = computed(() => getFormGroupFilterOptions(formGroups.value, draft.value.type))

// grade and form group are mutually exclusive: "6 A" already implies grade 6
const isGradeDisabledByFormGroup = computed(() => draft.value.formGroups.length > 0)
const isGradeDisabled = computed(() => draft.value.type !== true || isGradeDisabledByFormGroup.value)
// staff can have a form group too, so this one is not tied to the visitor type
const isFormGroupDisabled = computed(() => draft.value.grades.length > 0)

// only one of the two can be blocked by the other at a time
const filterHint = computed(() => {
  if (isGradeDisabledByFormGroup.value) return 'Clear the form group filter to filter by grade'
  if (isFormGroupDisabled.value) return 'Clear the grade filter to filter by form group'
  return ''
})

// ===== DATA =====
const visits = ref([])
const statusCounts = ref({ signed_in: 0, signed_out: 0, not_signed: 0 })
const page = ref(1)
const limit = ref(20)
const total = ref(0)
const order = ref(DEFAULT_REPORTS_ORDER)
const loading = ref(false)
const isFirstLoad = ref(true)

// fed from the applied filters only: the draft never reaches the server
const buildBody = () => {
  const { from, to } = getReportsDateRange()

  return buildReportsRequestBody({
    from,
    to,
    page: page.value,
    limit: limit.value,
    isStudentFilter: applied.value.type,
    statusFilter: applied.value.status,
    gradeFilter: applied.value.grades,
    formGroupFilter: applied.value.formGroups,
    surnameFilter: applied.value.surname,
    order: order.value,
  })
}

// Page, sort, Apply and chip clicks request at once; only the latest response may land.
let latestRequest = 0
// the page the rows on screen belong to
let loadedPage = 1

const loadVisits = async () => {
  const request = ++latestRequest
  try {
    loading.value = true

    const response = await api.post('/reports/visits', buildBody())
    if (request !== latestRequest) return

    visits.value = response.data.data
    total.value = response.data.total
    statusCounts.value = { signed_in: 0, signed_out: 0, not_signed: 0, ...response.data.status_counts }
    loadedPage = page.value
    settle()
  } catch {
    if (request !== latestRequest) return
    // the rows on screen stay, so the pager, the numbering and the chips go back to match them
    page.value = loadedPage
    rollback()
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
  loadVisits()
}

// ===== SEARCH WITHIN RESULTS: narrows the rows on this page only, never sent to the server =====
const query = ref('')
const isSearching = computed(() => query.value.trim() !== '')
const shownVisits = computed(() => searchRows(visits.value, query.value))

// ===== FILTER ACTIONS =====
const onApply = () => {
  if (!isDirty.value) return
  apply()
  reloadFromFirstPage()
}

const onReset = () => {
  reset()
  query.value = ''
  reloadFromFirstPage()
}

// removing a chip applies at once
const onRemove = (key) => {
  remove(key)
  reloadFromFirstPage()
}

// ===== SORTING (server-side, so it covers every page) =====
const SORT_DIRECTIONS = { ascending: 'asc', descending: 'desc' }

const onSortChange = ({ prop, order: direction }) => {
  order.value = direction ? { field: prop, direction: SORT_DIRECTIONS[direction] } : DEFAULT_REPORTS_ORDER
  reloadFromFirstPage()
}

const handlePageChange = (newPage) => {
  page.value = newPage
  loadVisits()
}

onBeforeUnmount(() => window.removeEventListener('afterprint', clearPrintReport))

onMounted(async () => {
  loadVisits()
  formGroups.value = await loadFormGroups()
})

// no count until the first page arrives (the toolbar stays, so the card does not jump)
const countText = computed(() => {
  if (isFirstLoad.value) return ''
  return isSearching.value
    ? `${shownVisits.value.length} of ${rowCount(visits.value.length)} on this page`
    : rowCount(total.value)
})

// the # column keeps the row's place in the report while the search hides others
const rowNumber = (row) => (page.value - 1) * limit.value + visits.value.indexOf(row) + 1

const emptyHint = computed(() => {
  if (isSearching.value)
    return chips.value.length ? 'Try widening the filters or clearing the search.' : 'Try clearing the search.'
  return chips.value.length ? 'Try widening the filters.' : 'No visitor activity in this period.'
})

// ===== EXPORT: both cover the whole report with the applied filters and sort =====
const csvExporting = ref(false)
const pdfExporting = ref(false)

// The backend builds the CSV; the search is not part of it.
const onExportCsv = async () => {
  if (csvExporting.value) return
  // as for the PDF: an empty report is not worth a header-only file
  if (!total.value) {
    ElMessage.info('No rows to export')
    return
  }
  csvExporting.value = true
  try {
    const body = toExportBody(buildBody())
    const response = await api.post('/reports/visits/export', body, { responseType: 'blob' })
    const fileName = fileNameFromDisposition(response.headers?.['content-disposition'], `fire-report-${body.from}.csv`)
    downloadBlob(response.data, fileName)
    ElMessage.success(
      isSearching.value ? 'Export started: CSV. The search is not part of the export.' : 'Export started: CSV',
    )
  } catch {
    ElMessage.error('Failed to export report')
  } finally {
    csvExporting.value = false
  }
}

// PDF: load every page, render the print-only table, and open the browser's print dialog.
// The table goes on afterprint: print() does not block the same way in every browser.
const printReport = ref(null)
const clearPrintReport = () => {
  printReport.value = null
}

const onExportPdf = async () => {
  if (pdfExporting.value) return
  pdfExporting.value = true
  try {
    const body = buildBody()
    const rows = await fetchAllRows(async (pageNumber, pageSize) => {
      const response = await api.post('/reports/visits', { ...body, page: pageNumber, limit: pageSize })
      return response.data
    })
    if (!rows.length) {
      ElMessage.info('No rows to export')
      return
    }

    const filters = chips.value.map((chip) => `${chip.label}: ${chip.value}`).join(', ') || 'All visitors'
    printReport.value = { rows, meta: `${body.from} · ${filters} · ${rowCount(rows.length)}` }
    ElMessage.success('Export started: PDF')
    window.addEventListener('afterprint', clearPrintReport, { once: true })
    await nextTick()
    window.print()
  } catch {
    clearPrintReport()
    ElMessage.error('Failed to export report')
  } finally {
    pdfExporting.value = false
  }
}

// ===== ROW WASH (global .signed-in-row / .signed-out-row / .not-signed-row) =====
const rowClassName = ({ row }) => getStatusRowClass(row.sign_status)

// skeleton cell widths, one per table column, as in the UI kit
const tableSkeletonColumns = [50, 120, 120, 110, 160, 90, 120]
</script>

<style scoped>
.kpi-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--il-grid-gap);
}

/* The toolbar spans the card; the table sits 4px inside the card border */
.table-card {
  --el-card-padding: 0;
}

.table-wrap {
  padding: var(--il-space-1);
}

.reports-pagination {
  display: flex;
  justify-content: flex-end;
}

.filter-hint {
  flex-basis: 100%;
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
}

.table-empty {
  display: grid;
  justify-items: center;
  gap: var(--il-space-2);
  padding: var(--il-space-6) 0;
  line-height: normal;
  color: var(--el-text-color-regular);
}

.table-empty-icon {
  font-size: 22px; /* the UI kit's empty-state icon size */
  color: var(--el-text-color-disabled);
}

.table-empty-hint {
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
}

/* The tab bar starts right under the header line, as in the UI kit */
.report-tabs {
  margin-top: calc(-1 * var(--el-card-padding));
}

.report-tabs :deep(.el-tabs__content) {
  display: none;
}

/* Applied row: the card's footer after a hairline */
.applied-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--il-space-2);
  margin-top: var(--il-space-4);
  padding-top: 14px; /* the UI kit's applied row */
  border-top: 1px solid var(--el-border-color-lighter);
}

.applied-label {
  margin-right: 2px;
  font-size: var(--il-fs-meta);
  font-weight: var(--il-fw-semibold);
  letter-spacing: var(--il-tracking-label);
  text-transform: uppercase;
  color: var(--il-text-mute);
}

.applied-empty {
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-placeholder);
}

.applied-spacer {
  flex: 1;
}

.applied-dirty {
  font-size: var(--il-fs-meta);
  color: var(--el-color-warning);
}

.applied-row .el-button + .el-button {
  margin-left: 0;
}

/* Skeletons, shaped like the content they stand for */
.skeleton-row {
  display: flex;
  gap: var(--il-space-3);
}

.skeleton-filter {
  width: var(--il-filter-item-width);
  height: var(--el-component-size);
}

.kpi-skeleton {
  display: grid;
  gap: var(--il-space-2);
  padding: var(--il-space-4) var(--il-space-6);
  background: var(--il-surface-card);
  border: 1px solid var(--il-border-card);
  border-radius: var(--il-radius-card);
  box-shadow: var(--il-shadow-card);
}

.skeleton-kpi-label {
  width: 40%;
}

.skeleton-kpi-value {
  width: 30%;
}

.skeleton-kpi-hint {
  width: 60%;
}

.table-skeleton .skeleton-row {
  padding: var(--il-space-3);
}

/* Print-only report (shown by the global @media print rules) */
.print-title {
  margin: 0 0 var(--il-space-1);
  font-size: var(--il-fs-h2);
}

.print-meta {
  margin: 0 0 var(--il-space-3);
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
}

.print-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--el-font-size-extra-small);
}

.print-table th,
.print-table td {
  padding: var(--il-space-1) var(--il-space-2);
  border: 1px solid var(--el-border-color-lighter);
  text-align: left;
}

.print-table thead {
  display: table-header-group; /* repeat the header on every printed page */
}

@media (max-width: 900px) {
  .kpi-row {
    grid-template-columns: 1fr;
  }
}
</style>
