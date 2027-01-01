<template>
  <div class="page reports-page">
    <!-- FILTER CARD -->
    <el-card class="card" shadow="never">
      <template #header>
        <PageHeader
          title="Reports"
          subtitle="Switch report type, then filter and export visitor activity."
          size="page"
        />
      </template>

      <ReportTabs v-model="report" />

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

        <!-- the attendance matrix has no status filter -->
        <FilterItem v-if="report === 'fire'">
          <el-select v-model="draft.status" placeholder="Status" aria-label="Status" clearable>
            <el-option label="Signed in" value="signed_in" />
            <el-option label="Signed out" value="signed_out" />
            <el-option label="Not signed" value="not_signed" />
          </el-select>
        </FilterItem>

        <!-- the grade mode tag and each hint sit under the control they describe -->
        <FilterItem>
          <div class="filter-stack">
            <el-select
              v-model="draft.grades"
              multiple
              :disabled="isGradeDisabled"
              placeholder="Select grade(s)"
              aria-label="Grades"
            >
              <el-option v-for="g in grades" :key="g.value" :label="g.label" :value="g.value" />
            </el-select>
            <div v-if="draft.grades.length" class="grade-mode">
              <el-tag v-if="draft.grades.length === 1" type="success">Single grade mode</el-tag>
              <el-tag v-else type="warning">Multi grade mode</el-tag>
            </div>
            <span v-if="isGradeDisabledByFormGroup" class="filter-hint">
              Clear the form group filter to filter by grade
            </span>
          </div>
        </FilterItem>

        <FilterItem>
          <div class="filter-stack">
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
            <span v-if="isFormGroupDisabled" class="filter-hint">Clear the grade filter to filter by form group</span>
          </div>
        </FilterItem>
      </FilterBar>

      <!-- RANGE (attendance only): a preset fills the picker; editing the picker switches to Custom -->
      <div v-if="report === 'attendance'" class="range-row">
        <el-radio-group v-model="rangePreset" aria-label="Range preset">
          <el-radio-button value="day">Day</el-radio-button>
          <el-radio-button value="week">Week</el-radio-button>
          <el-radio-button value="month">Month</el-radio-button>
          <el-radio-button value="custom">Custom</el-radio-button>
        </el-radio-group>
        <!-- Element Plus puts the picker's aria-label on both inputs; the group names the range and
             each input keeps its own name from the placeholder (From, To). -->
        <div role="group" aria-label="Range">
          <el-date-picker
            v-model="draftRange"
            type="daterange"
            class="range-picker"
            value-format="YYYY-MM-DD"
            range-separator="to"
            start-placeholder="From"
            end-placeholder="To"
            :clearable="false"
            unlink-panels
          />
        </div>
      </div>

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

    <AttendanceReport
      v-if="report === 'attendance'"
      v-model:query="searchText"
      :applied="applied"
      :chips="chips"
      @loaded="settle"
      @failed="rollback"
      @search="applySearch"
    />

    <template v-else>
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
          v-model="searchText"
          :maxlength="SURNAME_MAX_LENGTH"
          placeholder="Search by surname"
          :count="countText"
          :csv-loading="csvExporting"
          :pdf-loading="pdfExporting"
          @export-csv="onExportCsv"
          @export-pdf="onExportPdf"
          @search="applySearch"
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
            :data="visits"
            :row-class-name="rowClassName"
            border
            highlight-current-row
            class="modern-table"
            element-loading-text="Loading..."
            @sort-change="onSortChange"
            @row-click="openActivity"
          >
            <el-table-column label="#" width="56" align="center" fixed>
              <template #default="scope">
                {{ rowNumber(scope.row) }}
              </template>
            </el-table-column>
            <!-- a row click opens the visitor's activity. The name is the keyboard way in: its click (Enter, Space)
                 bubbles up as a row click, so the current-row highlight follows the visitor that was opened. -->
            <!-- min-width: below 900px the table scrolls sideways; without it Name and Surname shrink to 80px
                 and the header word is cut. 86px fits the bold word (60px + padding) with the sort arrows below, and stays within the
                 86-87px both columns get at 1000px, so that width does not scroll. -->
            <el-table-column prop="name" label="Name" min-width="86" sortable="custom">
              <template #default="scope">
                <button
                  type="button"
                  class="activity-link"
                  aria-haspopup="dialog"
                  :aria-label="`Show activity for ${scope.row.name} ${scope.row.surname}`"
                >
                  {{ scope.row.name }}
                </button>
              </template>
            </el-table-column>
            <el-table-column prop="surname" label="Surname" min-width="86" sortable="custom" />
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

            <el-table-column label="Status" width="130">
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

      <VisitorActivityDialog v-model="activityOpen" :visitor="activityVisitor" :date="activityDate" />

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
    </template>
  </div>
</template>

<script>
// the Fire list and Attendance filters while the iSAMS Sync Log tab is open (see keepFiltersForSyncLog)
let keptFilters = null

function setKeptFilters(value) {
  keptFilters = value
}

function takeKeptFilters() {
  const kept = keptFilters
  keptFilters = null
  return kept
}
</script>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed, watch, toRaw } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Filter } from '@element-plus/icons-vue'
import {
  DEFAULT_REPORTS_ORDER,
  SURNAME_MAX_LENGTH,
  buildReportsRequestBody,
  formatLastActivity,
  getReportsDateRange,
  parseSearch,
  reportsUrlQuery,
} from '../features/reports-query.js'
import { formatFormGroup, getFormGroupFilterOptions } from '../features/form-groups.js'
import { getStatusRowClass, getStatusText } from '../features/visit-status.js'
import { rowCount, toExportBody } from '../features/reports-export.js'
import { getRangePreset, matchRangePreset } from '../features/attendance-query.js'
import { useReportExport } from '../composables/useReportExport.js'
import { useReportFilters } from '../composables/useReportFilters.js'
import api from '../services/api.js'
import '../assets/styles/reports.css'
import { loadFormGroups } from '../services/form-groups.js'
import AttendanceReport from '../components/reports/AttendanceReport.vue'
import ReportTabs from '../components/reports/ReportTabs.vue'
import FilterBar from '../components/ui/FilterBar.vue'
import FilterChip from '../components/ui/FilterChip.vue'
import FilterItem from '../components/ui/FilterItem.vue'
import KpiStat from '../components/ui/KpiStat.vue'
import PageHeader from '../components/ui/PageHeader.vue'
import SectionTitle from '../components/ui/SectionTitle.vue'
import StatusTag from '../components/ui/StatusTag.vue'
import TableToolbar from '../components/ui/TableToolbar.vue'
import VisitorActivityDialog from '../components/reports/VisitorActivityDialog.vue'

// The tab (?report=attendance) and the surname search (?search=) are in the URL, so the iSAMS Sync Log
// tab, which has its own route, can come back to the Attendance Report, and a reload keeps both.
const route = useRoute()
const router = useRouter()
// this view's own path: while Reports is being left, the route already points at the next page
const reportsPath = route.path
const onReports = () => route.path === reportsPath
const tabFromQuery = () => (route.query.report === 'attendance' ? 'attendance' : 'fire')
const report = ref(tabFromQuery())
let previousTab = report.value

const grades = Array.from({ length: 12 }, (_, i) => ({ label: `Grade ${i + 1}`, value: i + 1 }))

// ===== FORM GROUPS =====
// shared with the visitor form; cached for the session. Failures resolve to [], so the report still works.
const formGroups = ref([])

// ===== FILTERS: draft (controls) and applied (request, chips) =====
const { draft, applied, isDirty, chips, apply, reset, remove, setSurname, settle, rollback } = useReportFilters({
  report,
  formGroupsFor: (type) => getFormGroupFilterOptions(formGroups.value, type),
})

// A visit to the iSAMS Sync Log tab (another route, so this view is left) keeps the filters of these two
// tabs, as a switch between them does: they come back when Reports is opened again from the log.
// Leaving the log for any other page drops them, so Reports opened later starts fresh.
const kept = takeKeptFilters()
if (kept) {
  draft.value = kept.draft
  applied.value = kept.applied
} else {
  setSurname(parseSearch(route.query.search))
}
// what was restored counts as loaded: a failed first load must not drop the search from the URL
settle()

// Returns a function that drops what was kept, for a move to the log that failed with an error
// (a guard that throws runs no afterEach hook).
function keepFiltersForSyncLog() {
  setKeptFilters({ draft: structuredClone(toRaw(draft.value)), applied: structuredClone(toRaw(applied.value)) })
  const drop = () => {
    setKeptFilters(null)
    stop()
  }
  const stop = router.afterEach((to, from, failure) => {
    const onLog = from.name === 'isams-sync-log'
    if (failure) {
      // the push to the log did not happen: nothing to keep
      if (!onLog) drop()
      return
    }
    if (!onLog || to.name === 'isams-sync-log') return
    if (to.path !== reportsPath) setKeptFilters(null)
    stop()
  })
  return drop
}

// ===== RANGE (attendance) =====
// The preset follows the range: a range that matches Day, Week or Month selects it, any other is Custom.
// Choosing Custom keeps the range and only marks the picker as the thing to edit.
const pickedCustom = ref(false)
const rangePreset = computed({
  get: () => (pickedCustom.value ? 'custom' : matchRangePreset(draft.value.range)),
  set: (preset) => {
    pickedCustom.value = preset === 'custom'
    if (preset !== 'custom') draft.value.range = getRangePreset(preset)
  },
})
const draftRange = computed({
  get: () => [draft.value.range.from, draft.value.range.to],
  // editing the picker means Custom, even when the dates happen to match a preset (as in the UI kit)
  set: ([from, to]) => {
    draft.value.range = { from, to }
    pickedCustom.value = true
  },
})

const formGroupOptions = computed(() => getFormGroupFilterOptions(formGroups.value, draft.value.type))

// grade and form group are mutually exclusive: "6 A" already implies grade 6
const isGradeDisabledByFormGroup = computed(() => draft.value.formGroups.length > 0)
const isGradeDisabled = computed(() => draft.value.type !== true || isGradeDisabledByFormGroup.value)
// staff can have a form group too, so this one is not tied to the visitor type
const isFormGroupDisabled = computed(() => draft.value.grades.length > 0)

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

// ===== SEARCH BY SURNAME: a server filter (applied.surname) that applies as it is typed =====
// One field for both tabs, in the results toolbar. It applies 300 ms after typing stops, or at once on
// Enter and on clear; each change starts again from page 1. It is in the URL and has a chip, so Reset
// and removing the chip clear it.
const SEARCH_DELAY = 300
const searchText = ref(applied.value.surname)
let searchTimer = null

const cancelSearch = () => {
  clearTimeout(searchTimer)
  searchTimer = null
}

function applySearch() {
  cancelSearch()
  const surname = parseSearch(searchText.value)
  if (surname === applied.value.surname) return
  setSurname(surname)
  reloadFire()
}

watch(searchText, (text) => {
  cancelSearch()
  if (parseSearch(text) !== applied.value.surname) searchTimer = setTimeout(applySearch, SEARCH_DELAY)
})

onBeforeUnmount(cancelSearch)

// The field follows the applied search when something else changes it: Reset, the chip, a failed load
// going back, the URL. Its own padding is kept while the value is the same.
watch(
  () => applied.value.surname,
  (surname) => {
    if (parseSearch(searchText.value) !== surname) {
      cancelSearch()
      searchText.value = surname
    }
    syncUrl()
  },
)

// Writes the tab and the search into the URL when they differ from it (also a padded or overlong search).
// The write lands later: while one is on its way, a URL change is our own echo (possibly of a search
// that has failed and been put back since), not the user's Back or a link.
let urlWrites = 0
let lastWritten = null
const isUrl = (query) => query.report === route.query.report && query.search === route.query.search

function syncUrl() {
  if (report.value === 'isams' || !onReports()) return
  const query = reportsUrlQuery(report.value, applied.value.surname)
  if (isUrl(query)) return
  urlWrites += 1
  lastWritten = query
  router
    .replace({ query })
    .catch(() => {})
    .finally(() => {
      urlWrites -= 1
      if (urlWrites) return
      // our last write landed: put right what changed meanwhile (a failed search put back).
      // Anything else is the user's own move (a link, Back) that came in during the write.
      if (isUrl(lastWritten)) syncUrl()
      else followUrl()
    })
}
syncUrl()

// Back, Forward and the sidebar link change the query of this same view: the tab and the search follow.
// The search is taken first, so the tab switch does not write the old one back into the URL.
function followUrl() {
  if (urlWrites || !onReports()) return
  const surname = parseSearch(route.query.search)
  const searchChanged = surname !== applied.value.surname
  if (searchChanged) {
    cancelSearch()
    setSurname(surname)
  }
  const tab = tabFromQuery()
  // the tab switch loads the report it opens
  if (tab !== report.value) report.value = tab
  else if (searchChanged) reloadFire()
}
watch(() => [route.query.report, route.query.search], followUrl)

// ===== FILTER ACTIONS =====
// The attendance panel reloads by itself when the applied filters change; the Fire list is loaded here.
const reloadFire = () => {
  if (report.value === 'fire') reloadFromFirstPage()
}

const onApply = () => {
  if (!isDirty.value) return
  // a search still waiting for typing to stop goes with this request, not in a second one
  cancelSearch()
  const surname = parseSearch(searchText.value)
  if (surname !== applied.value.surname) setSurname(surname)
  apply()
  reloadFire()
}

const onReset = () => {
  cancelSearch()
  searchText.value = ''
  reset()
  pickedCustom.value = false
  reloadFire()
}

// removing a chip applies at once
const onRemove = (key) => {
  remove(key)
  if (key === 'range') pickedCustom.value = false
  reloadFire()
}

// Back on the Fire list: filters applied on the other tab count here too, so start again from page 1.
// The table is mounted again without its header sort, so the order goes back to the default with it
// (the attendance panel starts from its default order too).
watch(report, (tab) => {
  if (tab === 'isams') {
    const drop = keepFiltersForSyncLog()
    // a blocked or failed navigation leaves the tab bar on the report that is still on screen
    router.push({ name: 'isams-sync-log' }).then(
      (failure) => {
        if (failure) report.value = previousTab
      },
      () => {
        drop()
        report.value = previousTab
      },
    )
    return
  }
  previousTab = tab
  syncUrl()
  if (tab !== 'fire') return
  order.value = DEFAULT_REPORTS_ORDER
  reloadFromFirstPage()
})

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

onMounted(async () => {
  loadVisits()
  formGroups.value = await loadFormGroups()
})

// no count until the first page arrives (the toolbar stays, so the card does not jump)
const countText = computed(() => (isFirstLoad.value ? '' : rowCount(total.value)))

// the # column keeps the row's place in the whole report
const rowNumber = (row) => (page.value - 1) * limit.value + visits.value.indexOf(row) + 1

const emptyHint = computed(() => {
  if (applied.value.surname)
    return chips.value.length > 1 ? 'Try widening the filters or clearing the search.' : 'Try clearing the search.'
  return chips.value.length ? 'Try widening the filters.' : 'No visitor activity in this period.'
})

// ===== EXPORT: the whole report with the applied filters and sort =====
const { csvExporting, pdfExporting, printReport, onExportCsv, onExportPdf } = useReportExport({
  isEmpty: () => !total.value,
  csv: () => {
    const body = toExportBody(buildBody())
    return { url: '/reports/visits/export', body, fileName: `fire-report-${body.from}.csv` }
  },
  fetchPage: async (pageNumber, pageSize) => {
    const response = await api.post('/reports/visits', { ...buildBody(), page: pageNumber, limit: pageSize })
    return response.data
  },
  toPrint: (rows) => {
    const filters = chips.value.map((chip) => `${chip.label}: ${chip.value}`).join(', ') || 'All visitors'
    return { rows, meta: `${getReportsDateRange().from} · ${filters} · ${rowCount(rows.length)}` }
  },
})

// ===== ROW WASH (global .signed-in-row / .signed-out-row / .not-signed-row) =====
const rowClassName = ({ row }) => `${getStatusRowClass(row.sign_status)} activity-row`

// ===== VISITOR ACTIVITY: the tracks of the day of one visitor =====
const activityOpen = ref(false)
const activityVisitor = ref(null)
const activityDate = ref(getReportsDateRange().from)

const openActivity = (row) => {
  // selecting text in a row (to copy a surname) is not a request to open it
  if (window.getSelection()?.toString()) return
  activityVisitor.value = row
  // the day the row belongs to, so the tracks match its status
  activityDate.value = row.visit_date || getReportsDateRange().from
  activityOpen.value = true
}

// skeleton cell widths, one per table column, as in the UI kit
const tableSkeletonColumns = [50, 120, 120, 110, 160, 90, 120]
</script>

<style scoped>
/* Fire list rows open the visitor's activity */
.modern-table :deep(.activity-row) {
  cursor: pointer;
}

/* the name looks like the other cells; it only shows it is an action on hover and focus.
   The cell clips anything outside it, so the ring sits inside a little side padding. */
.activity-link {
  margin: 0 calc(-1 * var(--il-space-1));
  padding: 0 var(--il-space-1);
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.activity-link:hover {
  color: var(--el-color-primary);
}
.activity-link:focus-visible {
  outline: var(--il-outline-focus);
  outline-offset: -2px;
}

/* el-table's empty block has no padding of its own (the matrix grid has) */
.table-empty {
  padding: var(--il-space-6) 0;
}

/* a FilterItem with a tag or a hint under its control (FilterBar aligns items to the top) */
.filter-stack {
  display: flex;
  flex-direction: column;
  gap: var(--il-space-1);
}

.filter-hint {
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
}

/* Range row (attendance): under the filters */
/* Range row (reports.css): under the filters here */
.range-row {
  margin-top: var(--il-space-3);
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

.skeleton-filter {
  width: var(--il-filter-item-width);
  height: var(--el-component-size);
}
</style>
