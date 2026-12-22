<template>
  <div class="page">
    <!-- FILTER CARD -->
    <el-card class="card" shadow="never">
      <template #header>
        <PageHeader title="Reports" subtitle="Filter and analyze visitor activity." size="page" />
      </template>

      <!-- FILTERS: skeleton shaped like the filter row on first load -->
      <div v-if="isFirstLoad" class="filter-skeleton" aria-hidden="true">
        <el-skeleton animated>
          <template #template>
            <div class="skeleton-row">
              <el-skeleton-item v-for="i in 4" :key="i" variant="rect" class="skeleton-filter" />
            </div>
          </template>
        </el-skeleton>
      </div>
      <FilterBar v-else>
        <FilterItem>
          <el-select v-model="isStudentFilter" placeholder="Visitor type" aria-label="Visitor type" clearable>
            <el-option label="All visitors" :value="null" />
            <el-option label="Students" :value="true" />
            <el-option label="Teachers" :value="false" />
          </el-select>
        </FilterItem>

        <FilterItem>
          <el-select v-model="statusFilter" placeholder="Status" aria-label="Status" clearable>
            <el-option label="Signed in" value="signed_in" />
            <el-option label="Signed out" value="signed_out" />
            <el-option label="Not signed" value="not_signed" />
          </el-select>
        </FilterItem>

        <FilterItem>
          <el-select
            v-model="gradeFilter"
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
            v-model="formGroupFilter"
            multiple
            clearable
            :disabled="isFormGroupDisabled"
            placeholder="All form groups"
            aria-label="Form groups"
          >
            <el-option v-for="fg in formGroupOptions" :key="fg" :label="fg" :value="fg" />
          </el-select>
        </FilterItem>

        <el-tag v-if="gradeFilter.length === 1" type="success">Single grade mode</el-tag>
        <el-tag v-else-if="gradeFilter.length > 1" type="warning">Multi grade mode</el-tag>

        <span v-if="filterHint" class="filter-hint">{{ filterHint }}</span>
      </FilterBar>
    </el-card>

    <!-- KPI ROW -->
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
        <KpiStat label="Signed in" :value="signedIn" type="success" hint="Currently in the building" />
        <KpiStat label="Signed out" :value="signedOut" type="warning" hint="Left today" />
        <KpiStat label="Not signed" :value="notSigned" type="info" hint="No event recorded" />
      </template>
    </div>

    <SectionTitle>Fire report</SectionTitle>

    <!-- TABLE CARD -->
    <el-card class="card table-card" shadow="never">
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
      <el-table
        v-else
        v-loading="loading"
        :data="sortedVisits"
        :row-class-name="rowClassName"
        border
        highlight-current-row
        class="modern-table"
        element-loading-text="Loading..."
      >
        <el-table-column label="#" width="70" align="center" fixed>
          <template #default="scope">
            {{ (page - 1) * limit + scope.$index + 1 }}
          </template>
        </el-table-column>
        <el-table-column prop="name" label="Name" sortable />
        <el-table-column prop="surname" label="Surname" sortable />
        <el-table-column prop="form_group" label="Form group" width="130" sortable>
          <template #default="scope">
            {{ formatFormGroup(scope.row.form_group) }}
          </template>
        </el-table-column>
        <el-table-column prop="visit_date" label="Last activity" width="180" sortable />
        <el-table-column prop="is_student" label="Student" width="120" sortable />

        <el-table-column label="Status" width="140">
          <template #default="scope">
            <StatusTag :status="scope.row.sign_status" soft />
          </template>
        </el-table-column>

        <template #empty>
          <p class="table-empty">No data found</p>
        </template>
      </el-table>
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
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { buildReportsRequestBody, getReportsDateRange } from '../features/reports-query.js'
import { formatFormGroup, getFormGroupFilterOptions } from '../features/form-groups.js'
import { getStatusKey, getStatusOrder, getStatusRowClass } from '../features/visit-status.js'
import api from '../services/api.js'
import { loadFormGroups } from '../services/form-groups.js'
import FilterBar from '../components/ui/FilterBar.vue'
import FilterItem from '../components/ui/FilterItem.vue'
import KpiStat from '../components/ui/KpiStat.vue'
import PageHeader from '../components/ui/PageHeader.vue'
import SectionTitle from '../components/ui/SectionTitle.vue'
import StatusTag from '../components/ui/StatusTag.vue'

// ===== STATE =====
const visits = ref([])
const isStudentFilter = ref(null) // true | false | null
const statusFilter = ref(null) // 'signed_in' | 'signed_out' | 'not_signed' | null

const gradeFilter = ref([]) // multiple select
const grades = Array.from({ length: 12 }, (_, i) =>
  //list of Grades
  ({
    label: `Grade ${i + 1}`,
    value: i + 1,
  }),
)

// ===== FORM GROUP =====
// shared with the visitor form; cached for the session
const formGroupFilter = ref([]) // multiple select
const formGroups = ref([])
const formGroupOptions = computed(() => getFormGroupFilterOptions(formGroups.value, isStudentFilter.value))

// grade and form group are mutually exclusive: "6 A" already implies grade 6
const isGradeDisabledByFormGroup = computed(() => formGroupFilter.value.length > 0)
const isGradeDisabled = computed(() => isStudentFilter.value !== true || isGradeDisabledByFormGroup.value)
// staff can have a form group too, so this one is not tied to the visitor type
const isFormGroupDisabled = computed(() => gradeFilter.value.length > 0)

// only one of the two can be blocked by the other at a time
const filterHint = computed(() => {
  if (isGradeDisabledByFormGroup.value) return 'Clear the form group filter to filter by grade'
  if (isFormGroupDisabled.value) return 'Clear the grade filter to filter by form group'
  return ''
})

// =====Server-side pagination
const page = ref(1)
const limit = ref(20)
const total = ref(0)
const loading = ref(false)
const isFirstLoad = ref(true)

// ===== LOAD DATA FUNCTION =====

const buildBody = () => {
  const { from, to } = getReportsDateRange()

  return buildReportsRequestBody({
    from,
    to,
    page: page.value,
    limit: limit.value,
    isStudentFilter: isStudentFilter.value,
    statusFilter: statusFilter.value,
    gradeFilter: gradeFilter.value,
    formGroupFilter: formGroupFilter.value,
  })
}

const loadVisits = async () => {
  try {
    loading.value = true

    const response = await api.post('/reports/visits', buildBody())

    visits.value = response.data.data
    total.value = response.data.total
  } catch {
    ElMessage.error('Failed to load the report')
  } finally {
    loading.value = false
    isFirstLoad.value = false
  }
}

// failures resolve to [] so the report still works without the filter
const loadFormGroupOptions = async () => {
  formGroups.value = await loadFormGroups()
}

//===== Pagination handler

const handlePageChange = (newPage) => {
  page.value = newPage
  loadVisits()
}
//====== Grade =======

watch(isStudentFilter, (val) => {
  if (val === undefined) {
    isStudentFilter.value = null
    return
  }

  if (val !== true) {
    gradeFilter.value = []
  }

  // a class of the other visitor type would only ever return an empty report
  const available = new Set(formGroupOptions.value)
  formGroupFilter.value = formGroupFilter.value.filter((formGroup) => available.has(formGroup))
})

watch(
  () => formGroupFilter.value.length,
  (length) => {
    if (length > 0 && gradeFilter.value.length) {
      gradeFilter.value = []
    }
  },
)

watch(
  () => gradeFilter.value.length,
  (length) => {
    if (length > 0 && formGroupFilter.value.length) {
      formGroupFilter.value = []
    }
  },
)

watch(statusFilter, (val) => {
  if (val === undefined) {
    statusFilter.value = null
  }
})

// ===== WATCH FILTERS =====
let timeout

watch([isStudentFilter, statusFilter, () => gradeFilter.value.slice(), () => formGroupFilter.value.slice()], () => {
  clearTimeout(timeout)
  timeout = setTimeout(() => {
    page.value = 1
    loadVisits()
  }, 300)
})

// ===== ON MOUNT =====
onMounted(() => {
  loadVisits()
  loadFormGroupOptions()
})

// ===== COMPUTED: LAST VISIT PER USER =====
const latestVisits = computed(() => {
  const latestByUser = {}
  visits.value.forEach((v) => {
    const id = v.visitor_id
    if (!latestByUser[id] || new Date(v.visit_date) > new Date(latestByUser[id].visit_date)) {
      latestByUser[id] = v
    }
  })
  return Object.values(latestByUser)
})

// ===== SORTED BY STATUS =====
const sortByStatus = (a, b) => {
  return getStatusOrder(a.sign_status) - getStatusOrder(b.sign_status)
}

const sortedVisits = computed(() => {
  return [...latestVisits.value].sort(sortByStatus)
})

// ===== COUNTERS (KPI row) =====
// counted by the status the tag shows, so an unknown value counts as not signed
const countStatus = (key) => sortedVisits.value.filter((u) => getStatusKey(u.sign_status) === key).length
const signedIn = computed(() => countStatus('signed_in'))
const signedOut = computed(() => countStatus('signed_out'))
const notSigned = computed(() => countStatus('not_signed'))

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

/* The table sits 4px inside the card border, with no card body padding */
.table-card {
  --el-card-padding: 0;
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
  margin: 0;
  color: var(--el-text-color-regular);
  padding: var(--il-space-6) 0;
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

@media (max-width: 900px) {
  .kpi-row {
    grid-template-columns: 1fr;
  }
}
</style>
