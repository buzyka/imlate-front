<template>
  <div class="page visitors-grid">
    <!-- VISITORS TABLE -->
    <el-card class="card" shadow="never">
      <template #header>
        <div class="card-header"><b>Visitors</b></div>
      </template>

      <div class="search-row">
        <el-input v-model="q" placeholder="Search by name or surname" clearable />
        <el-input v-model="qName" placeholder="Search by name" clearable />
        <el-input v-model="qGrade" placeholder="Search by grade" clearable />
      </div>

      <!-- The selected visitor is highlighted by id, not by Element Plus's current row, so the
           highlight survives paging and a reload -->
      <el-table
        v-loading="loading"
        class="modern-table"
        :data="pagedRows"
        row-key="id"
        :row-class-name="rowClassName"
        border
        empty-text="No data found"
        @row-click="onRowClick"
        @sort-change="onSortChange"
        @filter-change="onFilterChange"
      >
        <!-- 40px avatar + the cell's 12px side paddings, or the cell shows an ellipsis -->
        <el-table-column label="" width="64">
          <template #default="scope">
            <el-image :src="visitorImageSrc(scope.row.image)" class="visitor-avatar" fit="cover" />
          </template>
        </el-table-column>

        <el-table-column prop="id" label="ID" width="62" />
        <el-table-column prop="name" label="Name" min-width="110" />
        <el-table-column prop="surname" label="Surname" min-width="130" />

        <el-table-column label="RFID Count" width="96">
          <template #default="scope">
            {{ (scope.row.keys || []).length }}
          </template>
        </el-table-column>

        <el-table-column label="Student" width="84">
          <template #default="scope">
            <el-tag v-if="scope.row.is_student" type="success" size="small">Yes</el-tag>
            <el-tag v-else type="info" size="small">No</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="Grade" width="68">
          <template #default="scope">
            {{ scope.row.is_student ? scope.row.grade : '' }}
          </template>
        </el-table-column>

        <el-table-column
          prop="form_group"
          label="Form group"
          width="130"
          column-key="form_group"
          sortable="custom"
          :filters="formGroupFilters"
        >
          <template #default="scope">
            {{ formatFormGroup(scope.row.form_group) }}
          </template>
        </el-table-column>

        <el-table-column label="Updated" width="150">
          <template #default="scope">
            {{ formatDateTime(scope.row.updated_at) }}
          </template>
        </el-table-column>

        <!-- the actions stay in view when the table scrolls sideways. Edit does what a row click does,
             for keyboard users: a table row cannot take focus. One column for the three buttons:
             three 24px circles, two 12px gaps and the cell's 12px side paddings, plus slack (120 wraps) -->
        <el-table-column label="" width="132" align="center" fixed="right">
          <template #default="scope">
            <el-button
              size="small"
              :icon="Edit"
              circle
              :aria-label="`Edit ${scope.row.name} ${scope.row.surname}`"
              @click.stop="editRow(scope.row)"
            />
            <el-button
              size="small"
              type="primary"
              :icon="Location"
              circle
              :aria-label="`Manual track ${scope.row.name} ${scope.row.surname}`"
              @click.stop="openTrackDialog(scope.row)"
            />
            <el-button
              size="small"
              type="danger"
              :icon="Delete"
              circle
              :aria-label="`Delete ${scope.row.name} ${scope.row.surname}`"
              @click.stop="deleteVisitor(scope.row)"
            />
          </template>
        </el-table-column>
      </el-table>

      <div v-if="sortedRows.length > VISITORS_PAGE_SIZE" class="visitors-pagination">
        <el-pagination
          v-model:current-page="page"
          background
          layout="prev, pager, next"
          :page-size="VISITORS_PAGE_SIZE"
          :total="sortedRows.length"
        />
      </div>
    </el-card>

    <!-- MANUAL TRACK DIALOG -->
    <el-dialog
      v-model="trackDialogVisible"
      class="manual-track-dialog"
      title="Track Visit"
      width="560px"
      :close-on-click-modal="false"
      :close-on-press-escape="!trackSaving"
      :show-close="!trackSaving"
    >
      <template v-if="trackRow">
        <div class="dialog-shell">
          <div class="dialog-hero">
            <el-image :src="visitorImageSrc(trackRow.image)" class="dialog-avatar" fit="cover" />
            <div class="dialog-hero-copy">
              <!-- wrapped, or the grid stretches the tag to the full width -->
              <div>
                <el-tag :type="trackDialogCopy.intent" effect="dark" round>
                  {{ trackDialogCopy.badge }}
                </el-tag>
              </div>
              <div class="dialog-name">{{ trackRow.name }} {{ trackRow.surname }}</div>
              <div class="track-visitor-title">{{ trackDialogCopy.title }}</div>
              <p class="track-visitor-hint">{{ trackDialogCopy.hint }}</p>
            </div>
          </div>

          <div class="dialog-section">
            <div class="dialog-section-label">Action</div>
            <div class="track-action-grid">
              <button
                v-for="option in trackActionOptions"
                :key="option.key"
                type="button"
                class="track-action-card"
                :class="[`is-${option.intent}`, { 'is-active': trackAction === option.key }]"
                :aria-pressed="trackAction === option.key"
                :disabled="trackSaving"
                @click="trackAction = option.key"
              >
                <strong>{{ option.badge }}</strong>
                <span>{{ option.title }}</span>
              </button>
            </div>
          </div>

          <div class="dialog-section">
            <div class="track-section-head">
              <div class="dialog-section-label">Reason</div>
              <span class="track-required">Required</span>
            </div>
            <p class="track-reason-help">
              Add a short note so other administrators understand why this visit was recorded manually.
            </p>
            <el-input
              v-model="trackReason"
              type="textarea"
              :rows="4"
              resize="none"
              :disabled="trackSaving"
              :placeholder="trackReasonPlaceholder"
            />
          </div>
        </div>
      </template>

      <template #footer>
        <!-- while the request runs nothing can close or send the dialog again: a second send would be a second scan -->
        <el-button :disabled="trackSaving" @click="trackDialogVisible = false">Cancel</el-button>
        <el-button
          :type="trackDialogCopy.intent"
          :loading="trackSaving"
          :disabled="!trackReason.trim()"
          @click="submitTrack"
        >
          {{ trackSubmitLabel }}
        </el-button>
      </template>
    </el-dialog>

    <!-- CREATE / EDIT FORM -->
    <el-card ref="formCardRef" v-loading="formBusy" class="card" shadow="never">
      <template #header>
        <div class="card-header">
          <b>{{ form.id ? 'Edit Visitor' : 'Create Visitor' }}</b>
        </div>
      </template>

      <el-image :src="imagePreview || visitorImageSrc(form.image)" class="form-avatar" fit="cover" />

      <div v-if="form.id && !isImported" class="upload-row">
        <input ref="fileInputRef" type="file" accept="image/*" hidden @change="onFileSelected" />
        <el-button size="small" @click="fileInputRef?.click()">Choose Image</el-button>
        <el-button v-if="selectedFile" size="small" type="primary" :loading="uploading" @click="uploadImage">
          Upload
        </el-button>
        <span v-if="selectedFile" class="upload-file-name">{{ selectedFile.name }}</span>
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-position="right"
        label-width="var(--il-form-label-width)"
      >
        <el-form-item label="Name" prop="name">
          <el-input v-model="form.name" :disabled="isImported" />
        </el-form-item>

        <el-form-item label="Surname" prop="surname">
          <el-input v-model="form.surname" :disabled="isImported" />
        </el-form-item>

        <el-form-item label="Is Student">
          <el-switch v-model="form.is_student" :disabled="isImported" />
        </el-form-item>

        <el-form-item v-if="form.is_student" label="Grade">
          <el-input-number
            v-model="form.grade"
            :min="0"
            :disabled="isImported"
            controls-position="right"
            class="full-width"
          />
        </el-form-item>

        <el-form-item label="Form group" prop="form_group" :error="formGroupError">
          <el-autocomplete
            v-model="form.form_group"
            :fetch-suggestions="fetchFormGroupSuggestions"
            :maxlength="FORM_GROUP_MAX_LENGTH"
            :disabled="isImported"
            trigger-on-focus
            clearable
            class="full-width"
            @input="formGroupError = ''"
          >
            <template #default="{ item }">
              <div class="fg-option">
                <span>{{ item.value }}</span>
                <span class="fg-hint">{{ item.hint }}</span>
              </div>
            </template>
          </el-autocomplete>
          <div v-if="formGroupNotice" class="fg-notice">{{ formGroupNotice }}</div>
        </el-form-item>

        <template v-if="form.id">
          <el-form-item label="RFID Add">
            <el-row :gutter="8" class="full-width">
              <el-col :span="16">
                <!-- keydown, not keyup: the keyup of an Enter on a row's Edit button lands here once focus moves -->
                <el-input v-model="newKey" :disabled="addingKey" @keydown.enter="onKeyEnter" />
              </el-col>
              <el-col :span="8">
                <el-button type="primary" class="full-width" :loading="addingKey" @click="addKey"> Add </el-button>
              </el-col>
            </el-row>
          </el-form-item>

          <el-table
            v-if="form.keys.length"
            v-loading="keyLoading"
            :data="form.keys"
            border
            class="modern-table rfid-table"
          >
            <el-table-column label="RFID">
              <template #default="scope"
                ><span class="rfid-key">{{ scope.row }}</span></template
              >
            </el-table-column>
            <el-table-column width="62" align="center">
              <template #default="scope">
                <el-button
                  size="small"
                  type="danger"
                  :aria-label="`Remove RFID ${scope.row}`"
                  @click="removeKey(scope.row)"
                >
                  X
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </template>

        <el-form-item class="form-actions">
          <el-button type="primary" :loading="saving" :disabled="isImported && !!form.id" @click="save">
            {{ form.id ? 'Update' : 'Create' }}
          </el-button>
          <el-button @click="reset">Reset</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch, h } from 'vue'
import { useRouter } from 'vue-router'
import { ElLink, ElMessage } from 'element-plus'
import { Delete, Edit, Location } from '@element-plus/icons-vue'
import api from '../services/api.js'
import { confirmDelete } from '../features/confirm.js'
import { focusFirstField } from '../features/focus.js'
import { formatDateTime, formatIsoDay } from '../features/format.js'
import { visitorImageSrc } from '../features/visitor-image.js'
import { VISITORS_PAGE_SIZE, filterByFormGroups, lastPage, pageRows, sortRows } from '../features/visitors-table.js'
import { loadFormGroups } from '../services/form-groups.js'
import {
  FORM_GROUP_MAX_LENGTH,
  buildFormGroupSuggestions,
  findFormGroupMatch,
  formatFormGroup,
  getFormGroupOptions,
  normalizeFormGroupInput,
} from '../features/form-groups.js'
import {
  MANUAL_TRACK_ACTIONS,
  getManualTrackActionMeta,
  getManualTrackDialogCopy,
  getManualTrackSubmitLabel,
  getErpSyncNotice,
} from '../features/manual-tracking.js'
import { syncLogLocation } from '../features/erp-sync-log.js'

/* STATE */
const router = useRouter()

const visitors = ref([])
const q = ref('')
const qName = ref('')
const qGrade = ref('')
const loading = ref(false)
const saving = ref(false)
const uploading = ref(false)
const addingKey = ref(false)
const keyLoading = ref(false)
const formBusy = computed(() => uploading.value || addingKey.value || keyLoading.value)
const formRef = ref(null)
const formCardRef = ref(null)
const fileInputRef = ref(null)
const selectedFile = ref(null)
const imagePreview = ref(null)
const isImported = ref(false)

/* FORM */
const emptyForm = () => ({
  id: null,
  name: '',
  surname: '',
  is_student: false,
  grade: 0,
  form_group: '',
  keys: [],
  image: '',
})
const form = ref(emptyForm())
const newKey = ref('')

/* FORM RULES */
const formRules = {
  name: [{ required: true, message: 'Name is required', trigger: 'blur' }],
  surname: [{ required: true, message: 'Surname is required', trigger: 'blur' }],
  form_group: [{ max: FORM_GROUP_MAX_LENGTH, message: `Max ${FORM_GROUP_MAX_LENGTH} characters`, trigger: 'blur' }],
}

/* FORM GROUPS (autocomplete) */
const formGroups = ref([])
const formGroupError = ref('')

async function loadFormGroupSuggestions(force = false) {
  formGroups.value = await loadFormGroups({ force })
}

function fetchFormGroupSuggestions(query, cb) {
  const grade = form.value.is_student ? form.value.grade : null
  cb(buildFormGroupSuggestions(formGroups.value, query, grade))
}

// Warn about new values so near-duplicates (y4-a vs Y4-A) get noticed
const formGroupNotice = computed(() => {
  const value = normalizeFormGroupInput(form.value.form_group)
  if (!value || !formGroups.value.length) return ''
  const match = findFormGroupMatch(formGroups.value, value)
  if (!match) return 'New form group'
  if (match.form_group !== value) return `Similar to existing "${match.form_group}"`
  return ''
})

const formGroupFilters = computed(() =>
  getFormGroupOptions(visitors.value, null).map((value) => ({ text: value, value })),
)

function isFormGroupError(err) {
  const data = err.response?.data
  if (err.response?.status !== 400 || !data) return false
  if (data.field === 'form_group' || data.errors?.form_group) return true
  const message = String(data.error || data.message || '')
  return /form[_ ]group/i.test(message)
}

/* SEARCH */
const filtered = computed(() => {
  let list = visitors.value

  if (qName.value) {
    const s = qName.value.toLowerCase()
    list = list.filter((v) => v.name.toLowerCase().includes(s) || v.surname.toLowerCase().includes(s))
  }

  if (qGrade.value) {
    const s = qGrade.value.toLowerCase()
    list = list.filter((v) => String(v.grade).toLowerCase().includes(s))
  }

  if (q.value) {
    const searchWords = q.value
      .toLowerCase()
      .split(' ')
      .map((w) => w.replace(/\s+/g, ''))
      .filter(Boolean)

    list = list.filter((v) => {
      const searchString = (v.name + v.surname + v.grade + (v.form_group || '')).toLowerCase().replace(/\s+/g, '')
      return searchWords.every((word) => searchString.includes(word))
    })
  }

  return list
})

/* TABLE: column filter and sort on the whole list, then one page */
const formGroupFilter = ref([])
const sortState = ref({ prop: null, order: null })
const page = ref(1)

const sortedRows = computed(() => sortRows(filterByFormGroups(filtered.value, formGroupFilter.value), sortState.value))
const pagedRows = computed(() => pageRows(sortedRows.value, page.value))

// A new search, column filter or sort starts again from the first page
watch([q, qName, qGrade, formGroupFilter, sortState], () => {
  page.value = 1
})
// After a reload or a delete the list can get shorter: stay on the last page that still has rows
watch(
  () => sortedRows.value.length,
  (total) => {
    page.value = Math.min(page.value, lastPage(total))
  },
)

function onSortChange({ prop, order }) {
  sortState.value = { prop, order }
}

function onFilterChange(filters) {
  if ('form_group' in filters) formGroupFilter.value = filters.form_group ?? []
}

const rowClassName = ({ row }) => (form.value.id != null && row.id === form.value.id ? 'current-row' : '')

// Clicking the open visitor again keeps unsaved edits
function onRowClick(row) {
  if (row.id !== form.value.id) selectRow(row)
}

/* LOAD VISITORS */
onMounted(() => {
  refresh()
  loadFormGroupSuggestions()
})
async function refresh() {
  loading.value = true
  try {
    const { data } = await api.get('/visitors')
    visitors.value = data
  } catch {
    ElMessage.error('Failed to load visitors')
  } finally {
    loading.value = false
  }
}

/* ROW SELECT → EDIT */
function selectRow(row) {
  // a key typed for one visitor must never be added to another
  if (row.id !== form.value.id) newKey.value = ''
  clearFileSelection()
  formGroupError.value = ''
  isImported.value = !!row.imported_from_isams
  form.value = {
    id: row.id,
    name: row.name,
    surname: row.surname,
    is_student: row.is_student,
    grade: row.grade || 0,
    form_group: row.form_group || '',
    keys: [...(row.keys || [])],
    image: row.image || '',
  }
  // Below 900px the form sits under the whole table: bring it into view
  if (isNarrow()) {
    formCardRef.value?.$el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

const isNarrow = () => window.matchMedia('(max-width: 900px)').matches

// The keyboard path to the edit panel: open the row as a click does, then move focus into the
// panel. With a scroll on wide screens, where the panel can be above the view; without one below
// 900px, where selectRow already scrolls the panel smoothly.
async function editRow(row) {
  if (form.value.id !== row.id) selectRow(row)
  await nextTick()
  focusFirstField(formCardRef.value?.$el, { preventScroll: isNarrow() })
}

function onKeyEnter(event) {
  // Enter that confirms an IME composition is not a submit
  if (!event.isComposing) addKey()
}

/* KEY ADD / REMOVE (via API) */
async function addKey() {
  const key = newKey.value.trim()
  if (!key || !form.value.id) return

  addingKey.value = true
  try {
    await api.post(`/visitors/${form.value.id}/key`, { key })
    ElMessage.success('RFID added')
    newKey.value = ''
    form.value.keys.push(key)
    await refresh()
  } catch (err) {
    ElMessage.error(err.response?.data?.error || err.response?.data?.message || 'Failed to add RFID')
  } finally {
    addingKey.value = false
  }
}

async function removeKey(key) {
  if (!form.value.id) return

  keyLoading.value = true
  try {
    await api.delete(`/visitors/${form.value.id}/key/${encodeURIComponent(key)}`)
    ElMessage.success('RFID removed')
    form.value.keys = form.value.keys.filter((k) => k !== key)
    await refresh()
  } catch (err) {
    ElMessage.error(err.response?.data?.error || err.response?.data?.message || 'Failed to remove RFID')
  } finally {
    keyLoading.value = false
  }
}

/* SAVE (CREATE / UPDATE) */
async function save() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  const payload = {
    name: form.value.name,
    surname: form.value.surname,
    is_student: form.value.is_student,
    grade: form.value.is_student ? form.value.grade : null,
    form_group: normalizeFormGroupInput(form.value.form_group),
  }

  formGroupError.value = ''
  saving.value = true
  try {
    if (form.value.id) {
      await api.put(`/visitors/${form.value.id}`, payload)
      ElMessage.success('Visitor updated')
    } else {
      await api.post('/visitors', payload)
      ElMessage.success('Visitor created')
    }
    reset()
    await Promise.all([refresh(), loadFormGroupSuggestions(true)])
  } catch (err) {
    const message = err.response?.data?.error || err.response?.data?.message || 'Failed to save visitor'
    if (isFormGroupError(err)) formGroupError.value = message
    else ElMessage.error(message)
  } finally {
    saving.value = false
  }
}

/* IMAGE UPLOAD */
function onFileSelected(e) {
  const file = e.target.files?.[0]
  if (!file) return
  selectedFile.value = file
  imagePreview.value = URL.createObjectURL(file)
}

async function uploadImage() {
  if (!selectedFile.value || !form.value.id) return

  const fd = new FormData()
  fd.append('image', selectedFile.value)

  uploading.value = true
  try {
    const { data } = await api.post(`/visitors/${form.value.id}/image`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    form.value.image = data.image
    ElMessage.success('Image uploaded')
    clearFileSelection()
    await refresh()
  } catch (err) {
    ElMessage.error(err.response?.data?.error || err.response?.data?.message || 'Failed to upload image')
  } finally {
    uploading.value = false
  }
}

function clearFileSelection() {
  selectedFile.value = null
  if (imagePreview.value) {
    URL.revokeObjectURL(imagePreview.value)
    imagePreview.value = null
  }
  if (fileInputRef.value) fileInputRef.value.value = ''
}

/* DELETE VISITOR */
async function deleteVisitor(row) {
  if (!(await confirmDelete(`Delete visitor "${row.name} ${row.surname}"?`, { title: 'Confirm Delete' }))) return

  loading.value = true
  try {
    await api.delete(`/visitors/${row.id}`)
    ElMessage.success('Visitor deleted')
    if (form.value.id === row.id) reset()
    await refresh()
  } catch (err) {
    ElMessage.error(err.response?.data?.error || err.response?.data?.message || 'Failed to delete visitor')
    loading.value = false
  }
}

/* MANUAL TRACK */
const trackDialogVisible = ref(false)
const trackRow = ref(null)
const trackAction = ref('sign_in')
const trackReason = ref('')
const trackSaving = ref(false)
const trackActionOptions = MANUAL_TRACK_ACTIONS.map((key) => ({
  key,
  ...getManualTrackActionMeta(key),
}))
const trackDialogCopy = computed(() => getManualTrackDialogCopy(trackAction.value))
const trackSubmitLabel = computed(() => getManualTrackSubmitLabel(trackAction.value))
const trackReasonPlaceholder = computed(() =>
  trackAction.value === 'sign_in'
    ? 'Example: Visitor arrived at reception and forgot to scan.'
    : 'Example: Visitor left the building without scanning at the exit.',
)

function openTrackDialog(row) {
  trackRow.value = row
  trackAction.value = 'sign_in'
  trackReason.value = ''
  trackDialogVisible.value = true
}

// A 200 means the scan is saved. Whether iSAMS got it comes in erp_sync: a failed sync is a warning that
// stays until it is closed, with a link to the visitor's entry in the iSAMS sync log.
function showTrackResult(actionMeta, visitorId, erpSync) {
  const notice = getErpSyncNotice(erpSync)
  if (!notice) {
    ElMessage.success(`Visitor was ${actionMeta.successLabel} successfully`)
    return
  }
  if (notice.type === 'info') {
    ElMessage.info(notice.message)
    return
  }
  // the day the track was saved: the link opens that day, also when it is clicked after midnight
  const day = formatIsoDay(new Date())
  const location = syncLogLocation({ visitorId, logId: notice.logId, errorType: notice.errorType, day })
  const openLog = (event) => {
    event.preventDefault()
    warning.close()
    router.push(location)
  }
  const warning = ElMessage({
    type: 'warning',
    duration: 0,
    showClose: true,
    message: h('span', [
      `${notice.message} `,
      h(
        ElLink,
        { type: 'primary', href: router.resolve(location).href, onClick: openLog },
        () => 'View in iSAMS sync log',
      ),
    ]),
  })
}

async function submitTrack() {
  // A second click while the first request runs, or on the button of the closing dialog after a fast
  // answer, would record a second scan.
  if (trackSaving.value || !trackDialogVisible.value || !trackReason.value.trim() || !trackRow.value) return

  trackSaving.value = true
  try {
    const actionMeta = getManualTrackActionMeta(trackAction.value)
    const visitorId = trackRow.value.id
    const { data } = await api.post('/track/visit', {
      visitor_id: visitorId,
      signed_in: actionMeta.signedIn,
      description: trackReason.value.trim(),
    })
    trackDialogVisible.value = false
    showTrackResult(actionMeta, visitorId, data?.erp_sync)
    // the scan is saved even when iSAMS failed: reload, so the list shows it
    refresh()
  } catch (err) {
    // not saved: the dialog stays open and can be sent again
    ElMessage.error(err.response?.data?.error || 'Failed to track visit')
  } finally {
    trackSaving.value = false
  }
}

/* RESET */
function reset() {
  form.value = emptyForm()
  newKey.value = ''
  isImported.value = false
  formGroupError.value = ''
  clearFileSelection()
  formRef.value?.resetFields()
}
</script>

<style scoped>
.visitors-grid {
  grid-template-columns: minmax(0, 1fr) var(--il-side-panel-width);
}
.visitors-pagination {
  display: flex;
  margin-top: var(--il-space-4);
  /* With the edit panel beside the table (about 900 to 1110px) the card is narrower than the pager:
     smaller buttons below 440px, and the pager scrolls inside the card rather than being cut off. */
  container-type: inline-size;
  overflow-x: auto;
}

/* right-aligned by its margin, not justify-content: an overflow then goes to the right, where it can scroll */
.visitors-pagination :deep(.el-pagination) {
  margin-left: auto;
}

@container (max-width: 440px) {
  .visitors-pagination :deep(.el-pagination) {
    --el-pagination-button-width: var(--el-pagination-button-width-small);
    --el-pagination-button-height: var(--el-pagination-button-height-small);
  }

  .visitors-pagination :deep(.el-pagination.is-background .btn-prev),
  .visitors-pagination :deep(.el-pagination.is-background .btn-next),
  .visitors-pagination :deep(.el-pagination.is-background .el-pager li) {
    margin: 0 calc(var(--il-space-1) / 2);
  }
}
/* three across while each field keeps the filter width, then they wrap instead of cutting the placeholder */
.search-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(var(--il-filter-item-width), 1fr));
  gap: var(--il-space-4);
  margin-bottom: var(--il-space-3);
}
.visitor-avatar {
  display: block;
  width: 40px;
  height: 40px;
  border-radius: var(--il-radius-avatar);
}
.form-avatar {
  display: block;
  width: 120px;
  height: 120px;
  margin-bottom: var(--il-space-2);
  border-radius: var(--il-radius-avatar);
}
.upload-row {
  display: flex;
  align-items: center;
  gap: var(--il-space-3);
  margin-bottom: var(--il-space-4);
}
/* Element Plus spaces sibling buttons with a left margin; the row's gap does that here */
.upload-row .el-button + .el-button {
  margin-left: 0;
}
.full-width {
  width: 100%;
}
.upload-file-name {
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
}
.rfid-table {
  margin-bottom: var(--il-space-3);
}
.rfid-key {
  font-family: var(--il-font-mono);
}
.fg-option {
  display: flex;
  justify-content: space-between;
  gap: var(--il-space-3);
}
.fg-hint {
  color: var(--el-text-color-secondary);
  font-size: var(--il-fs-meta);
}
.fg-notice {
  width: 100%;
  margin-top: var(--il-space-1);
  color: var(--el-color-warning);
  font-size: var(--il-fs-meta);
  line-height: var(--il-lh-snug);
}

/* Manual-track dialog (reference: patterns/ActionChoiceCard); the hero is in global.css (.dialog-*) */
.track-visitor-title {
  font-size: var(--il-fs-body);
  font-weight: var(--il-fw-semibold);
  color: var(--il-text-strong);
}
.track-visitor-hint,
.track-reason-help {
  margin: 0;
  font-size: var(--il-fs-help);
  line-height: var(--il-lh-body);
  color: var(--il-text-dialog-soft);
}
.track-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--il-space-3);
}
.track-required {
  font-size: var(--il-fs-meta);
  font-weight: var(--il-fw-semibold);
  color: var(--il-text-required);
}
.track-action-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--il-space-3);
}
.track-action-card {
  display: grid;
  gap: 6px; /* no token: the kit uses this literal too */
  padding: 14px var(--il-space-4); /* no token for 14px: the kit uses this literal too */
  border: 1px solid var(--il-border-dialog);
  border-radius: var(--il-radius-dialog-card);
  background: var(--el-bg-color);
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--il-dur-fast) var(--il-ease),
    box-shadow var(--il-dur-fast) var(--il-ease),
    transform var(--il-dur-fast) var(--il-ease);
}
.track-action-card strong {
  font-size: var(--el-font-size-medium);
  color: var(--il-text-strong);
}
.track-action-card span {
  font-size: var(--il-fs-help);
  color: var(--il-text-dialog-soft);
}
.track-action-card:hover {
  transform: var(--il-lift-nudge);
}
.track-action-card:focus-visible {
  outline: var(--il-outline-focus);
  outline-offset: 2px;
}
.track-action-card.is-success.is-active {
  border-color: var(--el-color-success);
  box-shadow: var(--il-ring-success);
}
.track-action-card.is-danger.is-active {
  border-color: var(--el-color-danger);
  box-shadow: var(--il-ring-danger);
}
@media (max-width: 700px) {
  .track-action-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 900px) {
  .visitors-grid {
    grid-template-columns: 1fr;
  }
}
</style>
