<template>
  <div class="page reports-page sync-log-page">
    <!-- FILTER CARD: the same header and tabs as the other reports. Every change applies at once and
         is kept in the URL, so a link or a reload opens the same entries. -->
    <el-card class="card" shadow="never">
      <template #header>
        <PageHeader
          title="Reports"
          subtitle="Switch report type, then filter and export visitor activity."
          size="page"
        />
      </template>

      <ReportTabs model-value="isams" @update:model-value="onTab" />

      <div class="range-row">
        <span class="filter-label">Period</span>
        <el-radio-group :model-value="state.period" aria-label="Period preset" @change="onPreset">
          <el-radio-button v-for="preset in PERIOD_PRESETS" :key="preset.value" :value="preset.value">
            {{ preset.label }}
          </el-radio-button>
        </el-radio-group>
        <!-- the group names the range; each input keeps its own name from the placeholder (From, To) -->
        <div role="group" aria-label="Period range">
          <el-date-picker
            :model-value="[state.from, state.to]"
            type="daterange"
            class="range-picker"
            value-format="YYYY-MM-DD"
            range-separator="to"
            start-placeholder="From"
            end-placeholder="To"
            :clearable="false"
            :disabled-date="isDisabledDay"
            :default-value="pickerMonths"
            unlink-panels
            @calendar-change="onCalendarChange"
            @visible-change="pickedStart = null"
            @update:model-value="onRange"
          />
        </div>
      </div>

      <FilterBar class="sync-filters">
        <FilterItem>
          <label class="filter-field">
            <span class="filter-label">Visitor</span>
            <el-autocomplete
              ref="visitorInput"
              v-model="visitorText"
              :fetch-suggestions="suggestVisitors"
              :trigger-on-focus="false"
              value-key="label"
              select-when-unmatched
              placeholder="Surname"
              aria-label="Visitor"
              clearable
              @input="onVisitorInput"
              @select="onVisitorSelect"
              @clear="onVisitorClear"
            >
              <template #default="{ item }">
                <div class="visitor-option">
                  <span>{{ item.label }}</span>
                  <span class="visitor-option-detail">{{ item.detail }}</span>
                </div>
              </template>
            </el-autocomplete>
          </label>
        </FilterItem>

        <FilterItem>
          <label class="filter-field">
            <span class="filter-label">Error type</span>
            <el-select
              :model-value="state.errorTypes"
              multiple
              collapse-tags
              collapse-tags-tooltip
              clearable
              placeholder="All error types"
              aria-label="Error type"
              @update:model-value="(errorTypes) => update({ errorTypes })"
            >
              <el-option v-for="type in ERROR_TYPE_KEYS" :key="type" :value="type" :label="errorTypeLabel(type)">
                <span class="type-option">
                  <span>{{ errorTypeLabel(type) }}</span>
                  <span class="type-option-count">{{ counts[type] ?? 0 }}</span>
                </span>
              </el-option>
            </el-select>
          </label>
        </FilterItem>

        <FilterItem>
          <label class="filter-field">
            <span class="filter-label">Source</span>
            <el-select
              :model-value="state.sources"
              multiple
              clearable
              placeholder="All sources"
              aria-label="Source"
              @update:model-value="(sources) => update({ sources })"
            >
              <el-option v-for="source in SOURCES" :key="source.value" :value="source.value" :label="source.label" />
            </el-select>
          </label>
        </FilterItem>

        <div class="filter-reset">
          <el-button :disabled="isDefaultState" @click="onReset">Reset filters</el-button>
        </div>
      </FilterBar>
    </el-card>

    <!-- COUNTERS: entries per error type for the period, visitor and source; a click keeps only that type,
         a second click goes back to the default types -->
    <div v-if="counters.length" class="sync-counters" role="group" aria-label="Errors by type">
      <button
        v-for="counter in counters"
        :key="counter.type"
        type="button"
        class="sync-counter"
        :class="`is-${counter.tag}`"
        :aria-pressed="isOnlyType(counter.type)"
        :disabled="!ERROR_TYPE_KEYS.includes(counter.type)"
        @click="onCounter(counter.type)"
      >
        <span>{{ counter.label }}</span>
        <strong>{{ counter.count }}</strong>
      </button>
    </div>

    <div class="sync-grid" :class="{ 'has-details': selected }">
      <!-- TABLE CARD and its pager, which stays with the table when the panel stacks under it -->
      <div class="sync-main">
        <el-card class="card table-card" shadow="never">
          <div class="sync-toolbar">
            <span class="sync-title">iSAMS sync log</span>
            <span class="sync-count">{{ countText }}</span>
          </div>
          <div class="table-wrap">
            <el-skeleton v-if="isFirstLoad" animated class="table-skeleton" aria-hidden="true">
              <template #template>
                <div v-for="i in 6" :key="i" class="skeleton-row">
                  <el-skeleton-item
                    v-for="(width, col) in tableSkeletonColumns"
                    :key="col"
                    variant="text"
                    :style="{ width: `${width}px` }"
                  />
                </div>
              </template>
            </el-skeleton>
            <el-table
              v-else
              v-loading="loading"
              :data="rows"
              :default-sort="defaultSort"
              row-key="id"
              :current-row-key="state.logId ?? undefined"
              border
              highlight-current-row
              class="modern-table"
              element-loading-text="Loading..."
              @sort-change="onSortChange"
              @row-click="(row) => select(row)"
            >
              <el-table-column prop="created_at" label="Time" width="172" sortable="custom" class-name="nowrap-cell">
                <template #default="{ row }">{{ formatLogTime(row.created_at) }}</template>
              </el-table-column>
              <el-table-column prop="surname" label="Visitor" min-width="130" sortable="custom">
                <template #default="{ row }">
                  <!-- the name opens the visitor's tracks of that day; a click on the rest of the row opens the details -->
                  <button
                    v-if="row.visitor"
                    type="button"
                    class="activity-link"
                    aria-haspopup="dialog"
                    :aria-label="`Show activity for ${visitorName(row)}`"
                    @click.stop="openActivity(row)"
                  >
                    {{ visitorName(row) }}
                  </button>
                  <span v-else class="deleted-visitor">{{ visitorName(row) }}</span>
                  <div v-if="visitorGroup(row.visitor)" class="cell-meta">{{ visitorGroup(row.visitor) }}</div>
                </template>
              </el-table-column>
              <el-table-column label="Scan" width="128" class-name="nowrap-cell">
                <template #default="{ row }">{{ formatScan(row) }}</template>
              </el-table-column>
              <!-- The details panel shows Source and the whole Message, so both give way when the table is short
                 of room: while the panel sits beside it, and below 1200px (see showSideColumns) -->
              <el-table-column
                v-if="showSideColumns"
                label="Source"
                width="150"
                class-name="nowrap-cell"
                show-overflow-tooltip
              >
                <template #default="{ row }">{{ formatSource(row) }}</template>
              </el-table-column>
              <el-table-column prop="error_type" label="Error" width="190" sortable="custom">
                <template #default="{ row }">
                  <el-tag :type="getErrorTypeMeta(row.error_type).tag" size="small" disable-transitions>
                    {{ getErrorTypeMeta(row.error_type).label }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column
                v-if="showSideColumns"
                prop="message"
                label="Message"
                min-width="120"
                :show-overflow-tooltip="{ popperClass: 'sync-message-tooltip' }"
              />
              <el-table-column width="56" align="center" fixed="right">
                <template #default="{ row }">
                  <el-button
                    :icon="Document"
                    circle
                    size="small"
                    :aria-label="`Show details of the entry at ${formatLogTime(row.created_at)}`"
                    :data-log-id="row.id"
                    @click.stop="select(row, $event)"
                  />
                </template>
              </el-table-column>

              <template #empty>
                <div v-if="loadError" class="table-empty" role="alert">
                  <el-icon class="table-empty-icon is-error"><WarningFilled /></el-icon>
                  <span>{{ loadError }}</span>
                  <el-button size="small" @click="load">Retry</el-button>
                </div>
                <div v-else class="table-empty">
                  <!-- an empty log for today with the default filters is good news -->
                  <el-icon v-if="isDefaultState" class="table-empty-icon is-ok"><CircleCheckFilled /></el-icon>
                  <el-icon v-else class="table-empty-icon"><Filter /></el-icon>
                  <span>No iSAMS sync errors for the selected period.</span>
                  <span v-if="!isDefaultState" class="table-empty-hint">Try widening the filters.</span>
                </div>
              </template>
            </el-table>
          </div>
        </el-card>

        <div v-if="total" class="reports-pagination">
          <el-pagination
            background
            layout="total, sizes, prev, pager, next"
            :page-sizes="PAGE_SIZES"
            :page-size="state.limit"
            :total="total"
            :current-page="state.page"
            @current-change="(page) => update({ page })"
            @size-change="(limit) => update({ limit, page: 1 })"
          />
        </div>
      </div>

      <!-- DETAILS PANEL: every field of the entry and what iSAMS answered -->
      <el-card
        v-if="selected"
        ref="detailsRef"
        class="card details-card"
        shadow="never"
        role="region"
        aria-labelledby="sync-details-title"
      >
        <template #header>
          <div class="card-header details-header">
            <b id="sync-details-title">Entry details</b>
            <el-button :icon="Close" text circle aria-label="Close details" @click="closeDetails" />
          </div>
        </template>
        <dl class="details-list">
          <template v-for="field in detailFields" :key="field.label">
            <dt>{{ field.label }}</dt>
            <dd>
              <el-tag v-if="field.tag" :type="field.tag" size="small" disable-transitions>{{ field.value }}</el-tag>
              <template v-else>{{ field.value }}</template>
            </dd>
          </template>
        </dl>
        <div class="details-response">
          <div class="details-response-head">
            <span class="details-label">iSAMS response</span>
            <el-button size="small" :icon="CopyDocument" :disabled="!selected.erp_response" @click="copyResponse">
              Copy
            </el-button>
          </div>
          <pre v-if="selected.erp_response" class="details-pre">{{ selected.erp_response }}</pre>
          <p v-else class="details-none">No response from iSAMS.</p>
        </div>
      </el-card>
    </div>

    <VisitorActivityDialog v-model="activityOpen" :visitor="activityVisitor" :date="activityDate" />
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { CircleCheckFilled, Close, CopyDocument, Document, Filter, WarningFilled } from '@element-plus/icons-vue'
import {
  DEFAULT_ORDER,
  ERROR_TYPE_KEYS,
  PAGE_SIZES,
  PERIOD_PRESETS,
  SOURCES,
  SURNAME_MIN_LENGTH,
  buildLogRequestBody,
  defaultLogState,
  entryDay,
  errorTypeCounters,
  formatLogTime,
  formatScan,
  formatSource,
  getErrorTypeMeta,
  getPeriodRange,
  hasDefaultFilters,
  lastRangeDay,
  parseLogQuery,
  toLogQuery,
  visitorGroup,
  visitorName,
} from '../features/erp-sync-log.js'
import { formatIsoDay } from '../features/format.js'
import { countOf } from '../features/plural.js'
import { matchVisitors, toVisitorSuggestion } from '../features/visitor-match.js'
import api from '../services/api.js'
import { loadVisitorDirectory } from '../services/visitor-directory.js'
import '../assets/styles/reports.css'
import FilterBar from '../components/ui/FilterBar.vue'
import FilterItem from '../components/ui/FilterItem.vue'
import PageHeader from '../components/ui/PageHeader.vue'
import ReportTabs from '../components/reports/ReportTabs.vue'
import VisitorActivityDialog from '../components/reports/VisitorActivityDialog.vue'

const route = useRoute()
const router = useRouter()

// ===== STATE: the URL query is the only source; every change goes through update() =====
const state = computed(() => parseLogQuery(route.query))

// Every change but the selection starts again from page 1 (unless it is a page) and closes the details.
// The history entry is replaced: Back leaves the log rather than stepping through filter changes.
function update(patch, { keepSelection = false } = {}) {
  const selectionOnly = Object.keys(patch).every((key) => key === 'logId')
  const next = { ...state.value, ...(selectionOnly ? {} : { page: 1 }), ...patch }
  if (!keepSelection && !('logId' in patch)) next.logId = null
  return router.replace({ query: toLogQuery(next) })
}

// An edited or old link: the URL is rewritten to what is actually applied (an unreadable value dropped,
// a range cut to 92 days), so it never shows a filter that is not there.
const sameQuery = (a, b) =>
  Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((key) => String(b[key]) === a[key])
watch(
  () => route.query,
  (query) => {
    // leaving for another route: that query is not ours
    if (route.name !== 'isams-sync-log') return
    const applied = toLogQuery(state.value)
    if (!sameQuery(applied, query)) router.replace({ query: applied })
  },
  { immediate: true },
)

// What the server filters on: the query without the selected entry, so selecting one does not reload.
const requestKey = computed(() => {
  const query = toLogQuery({ ...state.value, logId: null })
  return JSON.stringify({ ...query, from: state.value.from, to: state.value.to })
})

const isDefaultState = computed(() => hasDefaultFilters(state.value) && state.value.period === 'today')

function onTab(tab) {
  if (tab === 'isams') return
  router.push({ path: '/reports', query: tab === 'attendance' ? { report: 'attendance' } : {} })
}

// ===== PERIOD =====
// No future days; once the first day is picked, nothing more than 92 days away from it (the backend limit).
const pickedStart = ref(null)
const isDisabledDay = (date) => {
  const day = formatIsoDay(date)
  if (day > formatIsoDay(new Date())) return true
  if (!pickedStart.value) return false
  return day > lastRangeDay(pickedStart.value) || lastRangeDay(day) < pickedStart.value
}
const onCalendarChange = ([start, end] = []) => {
  pickedStart.value = start && !end ? formatIsoDay(start) : null
}
// the two months the picker opens on: last month and this one (next month would be all disabled)
const pickerMonths = computed(() => {
  const now = new Date()
  return [new Date(now.getFullYear(), now.getMonth() - 1, 1), now]
})

function onPreset(period) {
  if (period === 'custom') update({ period })
  else update({ period, ...getPeriodRange(period) })
}

function onRange(range) {
  const [from, to] = range ?? []
  if (from && to) update({ period: 'custom', from, to })
}

// ===== VISITOR: a typed surname searches as you type; a suggestion picks one visitor =====
const SEARCH_DELAY = 300
const visitorText = ref('')
let searchTimer = null

const cancelSearch = () => {
  clearTimeout(searchTimer)
  searchTimer = null
}

function onVisitorInput(text) {
  cancelSearch()
  // editing a picked visitor ("Surname, Name") goes back to searching the surname part
  const surname = state.value.visitorId ? text.split(',')[0] : text
  searchTimer = setTimeout(() => {
    searchTimer = null
    update({ visitorId: null, surname })
  }, SEARCH_DELAY)
}

// Enter without a highlighted suggestion (select-when-unmatched) selects the typed text: search it at once.
function onVisitorSelect(item) {
  cancelSearch()
  if (item.id) update({ visitorId: item.id, surname: '' })
  else update({ visitorId: null, surname: String(item.value ?? '').trim() })
}

function onVisitorClear() {
  cancelSearch()
  update({ visitorId: null, surname: '' })
}

async function suggestVisitors(text, callback) {
  if (text.trim().length < SURNAME_MIN_LENGTH) {
    callback([])
    return
  }
  const visitors = await loadVisitorDirectory()
  callback(matchVisitors(visitors, text).map(toVisitorSuggestion))
}

// The field follows the URL (a link, Back, Reset). A picked visitor is named from the entries, or from
// the directory when they have none in this period.
async function syncVisitorText() {
  const { visitorId, surname } = state.value
  if (searchTimer) return
  if (!visitorId) {
    // the field keeps what is typed while it searches the same (a trailing space, a single letter)
    const typed = visitorText.value.trim()
    if ((typed.length >= SURNAME_MIN_LENGTH ? typed : '') !== surname) visitorText.value = surname
    return
  }
  const fromRows = rows.value.find((row) => row.visitor?.id === visitorId)?.visitor
  const visitor = fromRows ?? (await loadVisitorDirectory()).find((item) => item.id === visitorId)
  if (state.value.visitorId !== visitorId) return
  visitorText.value = visitor ? `${visitor.surname}, ${visitor.name}` : `Visitor #${visitorId}`
}

// ===== ERROR TYPES AND COUNTERS =====
const counts = ref({})
const counters = computed(() => errorTypeCounters(counts.value))
const errorTypeLabel = (type) => getErrorTypeMeta(type).label
const isOnlyType = (type) => state.value.errorTypes.length === 1 && state.value.errorTypes[0] === type

function onCounter(type) {
  update({ errorTypes: isOnlyType(type) ? defaultLogState().errorTypes : [type] })
}

// Reset disables itself: the focus goes to the first filter rather than to the page.
const visitorInput = ref(null)
async function onReset() {
  cancelSearch()
  await router.replace({ query: toLogQuery(defaultLogState()) })
  visitorInput.value?.focus()
}

// ===== DATA =====
const rows = ref([])
const total = ref(0)
const loading = ref(false)
const isFirstLoad = ref(true)
const loadError = ref('')

// Messages for the inline error; 401 goes through the token refresh and the login screen.
function errorText(err) {
  const status = err?.response?.status
  if (status === 400 && err.response.data?.error) return err.response.data.error
  if (status === 403) return 'You do not have access to the iSAMS sync log.'
  return 'Failed to load the iSAMS sync log.'
}

// Filters, sort and pages request at once; only the latest response may land.
let latestRequest = 0

async function load() {
  const request = ++latestRequest
  loading.value = true
  loadError.value = ''
  try {
    const { data } = await api.post('/reports/erp-sync-errors', buildLogRequestBody(state.value))
    if (request !== latestRequest) return
    rows.value = Array.isArray(data?.data) ? data.data : []
    total.value = data?.total ?? 0
    counts.value = data?.error_type_counts ?? {}
    // a page past the end (an old link, a log that got shorter): go to the last page that has entries
    const lastPage = Math.ceil(total.value / state.value.limit)
    if (!rows.value.length && state.value.page > lastPage && lastPage > 0) {
      update({ page: lastPage }, { keepSelection: true })
      return
    }
  } catch (err) {
    if (request !== latestRequest) return
    rows.value = []
    total.value = 0
    counts.value = {}
    loadError.value = errorText(err)
  } finally {
    if (request === latestRequest) {
      loading.value = false
      isFirstLoad.value = false
    }
  }
  syncVisitorText()
}

watch(
  requestKey,
  () => {
    if (route.name === 'isams-sync-log') load()
  },
  { immediate: true },
)
watch(
  () => [state.value.visitorId, state.value.surname],
  () => syncVisitorText(),
  { immediate: true },
)

// no count before the first answer, nor after a failed one
const countText = computed(() => (isFirstLoad.value || loadError.value ? '' : countOf(total.value, 'error')))

// ===== SORTING (server-side) =====
const SORT_DIRECTIONS = { ascending: 'asc', descending: 'desc' }
const SORT_ORDERS = { asc: 'ascending', desc: 'descending' }
const defaultSort = computed(() => ({ prop: state.value.order.field, order: SORT_ORDERS[state.value.order.direction] }))

function onSortChange({ prop, order }) {
  update({ order: order ? { field: prop, direction: SORT_DIRECTIONS[order] } : { ...DEFAULT_ORDER } })
}

// ===== DETAILS =====
const selected = computed(() => rows.value.find((row) => row.id === state.value.logId) ?? null)
const detailsRef = ref(null)
// Opened with the Details button (the keyboard way): the focus moves into the panel, and back to that
// row's button when the panel closes. The table renders its rows again when the columns change, so the
// button is found again by its entry id.
let openedById = null

// The widths that decide the layout. Wider than the 900px of the CRUD screens, because this table has
// more columns: the panel sits beside the table only above 1400px (keep in step with the @media rule in
// the styles), and Source and Message need 1200px. Below 1024px the table scrolls inside its card.
const PANEL_BESIDE = window.matchMedia('(min-width: 1401px)')
const SIDE_COLUMNS = window.matchMedia('(min-width: 1200px)')
const isNarrow = () => !PANEL_BESIDE.matches

const roomForPanel = ref(PANEL_BESIDE.matches)
const roomForSideColumns = ref(SIDE_COLUMNS.matches)
const onPanelQuery = (event) => (roomForPanel.value = event.matches)
const onColumnsQuery = (event) => (roomForSideColumns.value = event.matches)
PANEL_BESIDE.addEventListener?.('change', onPanelQuery)
SIDE_COLUMNS.addEventListener?.('change', onColumnsQuery)
onBeforeUnmount(() => {
  PANEL_BESIDE.removeEventListener?.('change', onPanelQuery)
  SIDE_COLUMNS.removeEventListener?.('change', onColumnsQuery)
})

const panelBeside = computed(() => !!selected.value && roomForPanel.value)
const showSideColumns = computed(() => !panelBeside.value && roomForSideColumns.value)

async function select(row, event) {
  // selecting text in a row (to copy a message) is not a request to open it
  if (!event && window.getSelection()?.toString()) return
  openedById = event ? row.id : null
  await update({ logId: row.id }, { keepSelection: true })
  await nextTick()
  const panel = detailsRef.value?.$el
  if (openedById) panel?.querySelector('[aria-label="Close details"]')?.focus({ preventScroll: isNarrow() })
  if (isNarrow()) panel?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

async function closeDetails() {
  const id = openedById
  openedById = null
  await update({ logId: null }, { keepSelection: true })
  await nextTick()
  if (id) document.querySelector(`.sync-log-page [data-log-id="${id}"]`)?.focus()
}

const show = (value) => (value === null || value === undefined || value === '' ? '-' : String(value))

const detailFields = computed(() => {
  const row = selected.value
  if (!row) return []
  const meta = getErrorTypeMeta(row.error_type)
  return [
    { label: 'Time', value: formatLogTime(row.created_at) },
    { label: 'Visitor', value: `${visitorName(row)} (ID ${row.visitor_id})` },
    { label: 'Group', value: show(visitorGroup(row.visitor)) },
    { label: 'iSAMS school ID', value: show(row.erp_school_id) },
    { label: 'Scan', value: show(formatScan(row)) },
    { label: 'Track ID', value: show(row.track_id) },
    { label: 'Source', value: show(formatSource(row)) },
    { label: 'Error', value: meta.label, tag: meta.tag },
    { label: 'Period ID', value: show(row.period_id) },
    { label: 'iSAMS status', value: show(row.erp_status_code) },
    { label: 'Message', value: show(row.message) },
  ]
})

async function copyResponse() {
  try {
    await navigator.clipboard.writeText(selected.value.erp_response)
    ElMessage.success('Response copied')
  } catch {
    ElMessage.error('Failed to copy the response')
  }
}

// Esc closes the panel, unless it belongs to something else: a field, an open list, a dialog.
function closeOnEscape(event) {
  if (event.key !== 'Escape' || !selected.value || event.defaultPrevented || activityOpen.value) return
  if (event.target.closest?.('input, textarea, .el-select, .el-popper, .el-overlay')) return
  closeDetails()
}
document.addEventListener('keydown', closeOnEscape)
onBeforeUnmount(() => {
  document.removeEventListener('keydown', closeOnEscape)
  cancelSearch()
})

// ===== VISITOR ACTIVITY: the visitor's tracks of the entry's day =====
const activityOpen = ref(false)
const activityVisitor = ref(null)
const activityDate = ref(formatIsoDay(new Date()))

function openActivity(row) {
  activityVisitor.value = { ...row.visitor, visitor_id: row.visitor.id }
  activityDate.value = entryDay(row) || formatIsoDay(new Date())
  activityOpen.value = true
}

// skeleton cell widths, one per table column (Time, Visitor, Scan, Source, Error, Message, details)
const tableSkeletonColumns = [150, 160, 100, 120, 150, 220, 28]
</script>

<style scoped>
.sync-filters {
  margin-top: var(--il-space-4);
  align-items: flex-end;
}

.filter-field {
  display: grid;
  gap: var(--il-space-1);
}

.filter-label {
  font-size: var(--il-fs-meta);
  font-weight: var(--il-fw-semibold);
  color: var(--il-text-label);
}

.filter-reset {
  margin-left: auto;
}

.visitor-option,
.type-option {
  display: flex;
  justify-content: space-between;
  gap: var(--il-space-3);
}

.visitor-option-detail,
.type-option-count {
  color: var(--el-text-color-secondary);
}

/* room for the check Element Plus draws on the right of a selected option */
.type-option-count {
  margin-right: var(--il-space-4);
}

.sync-main {
  display: grid;
  gap: var(--il-grid-gap);
  min-width: 0;
}

/* date and time, a scan, a source: one line each */
.modern-table :deep(.nowrap-cell .cell) {
  white-space: nowrap;
}

/* Counters: one per error type, coloured like its tag */
.sync-counters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--il-space-2);
}

.sync-counter {
  --counter-color: var(--el-color-info);
  --counter-bg: var(--el-color-info-light-9);
  --counter-border: var(--el-color-info-light-7);

  display: inline-flex;
  align-items: center;
  gap: var(--il-space-2);
  padding: var(--il-space-1) var(--il-space-3);
  border: 1px solid var(--counter-border);
  border-radius: var(--el-border-radius-round);
  background: var(--counter-bg);
  color: var(--counter-color);
  font: inherit;
  font-size: var(--il-fs-meta);
  cursor: pointer;
  transition: border-color var(--il-dur-fast) var(--il-ease);
}

.sync-counter:focus-visible {
  outline: var(--il-outline-focus);
  outline-offset: 1px;
}

/* a type this app does not know yet cannot be filtered on (the backend rejects it) */
.sync-counter:disabled {
  cursor: default;
}

.sync-counter:not(:disabled):hover,
.sync-counter[aria-pressed='true'] {
  border-color: var(--counter-color);
}

.sync-counter.is-danger {
  --counter-color: var(--el-color-danger);
  --counter-bg: var(--el-color-danger-light-9);
  --counter-border: var(--el-color-danger-light-7);
}

.sync-counter.is-warning {
  --counter-color: var(--el-color-warning-dark-2);
  --counter-bg: var(--el-color-warning-light-9);
  --counter-border: var(--el-color-warning-light-7);
}

/* Table and details: the panel takes its column only while an entry is open */
.sync-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: var(--il-grid-gap);
}

.sync-grid.has-details {
  grid-template-columns: minmax(0, 1fr) var(--il-side-panel-width-lg);
}

.sync-toolbar {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--il-space-3);
  padding: var(--il-space-3) var(--il-space-4);
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.sync-title {
  font-weight: var(--il-fw-semibold);
  color: var(--el-text-color-primary);
}

.sync-count {
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
}

.modern-table :deep(.el-table__row) {
  cursor: pointer;
}

.cell-meta,
.deleted-visitor {
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
}

/* the name looks like the other cells; it only shows it is an action on hover and focus */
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

.table-empty {
  padding: var(--il-space-6) 0;
}

.table-empty-icon.is-ok {
  color: var(--el-color-success);
}

.table-empty-icon.is-error {
  color: var(--el-color-danger);
}

/* Details panel */
.details-card {
  position: sticky;
  top: var(--il-space-4);
}

.details-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.details-list {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: var(--il-space-2) var(--il-space-4);
  margin: 0;
  font-size: var(--il-fs-help);
}

.details-list dt {
  color: var(--el-text-color-secondary);
}

.details-list dd {
  margin: 0;
  color: var(--el-text-color-primary);
  overflow-wrap: anywhere;
}

.details-response {
  display: grid;
  gap: var(--il-space-2);
  margin-top: var(--il-space-4);
  padding-top: var(--il-space-4);
  border-top: 1px solid var(--el-border-color-lighter);
}

.details-response-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* not uppercase like the dialog section labels: that would read ISAMS */
.details-label {
  font-size: var(--il-fs-meta);
  font-weight: var(--il-fw-semibold);
  color: var(--il-text-label);
}

.details-pre {
  max-height: 280px; /* about 16 lines; a longer response scrolls inside the block */
  margin: 0;
  padding: var(--il-space-3);
  overflow: auto;
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-light);
  font-family: var(--il-font-mono);
  font-size: var(--il-fs-meta);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.details-none {
  margin: 0;
  font-size: var(--il-fs-help);
  color: var(--el-text-color-secondary);
}

@media (max-width: 1400px) {
  .sync-grid.has-details {
    grid-template-columns: minmax(0, 1fr);
  }

  .details-card {
    position: static;
  }
}
</style>
