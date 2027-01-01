<template>
  <el-card class="late-card" shadow="never">
    <template #header>
      <strong>Late arrival</strong>
      <p>The first sign-in of the day after this time counts as late in the attendance report.</p>
    </template>

    <el-form label-position="top" @submit.prevent>
      <el-form-item label="Late after" :error="fieldError">
        <!-- Typed times are checked strictly here. Element Plus's picker parses typed text loosely and
             turns 25:99 into 02:39, so it only serves the clock button (mouse picking, as before). -->
        <div class="late-field">
          <el-input
            v-model="text"
            class="late-time"
            placeholder="HH:MM"
            aria-label="Late after"
            :aria-invalid="fieldError ? 'true' : undefined"
            maxlength="5"
            :disabled="loading"
            @blur="touched = true"
            @keyup.enter="onEnter"
          >
            <template #suffix>
              <button
                ref="clockButton"
                type="button"
                class="late-clock"
                aria-label="Choose time"
                :disabled="loading"
                @click="openPicker"
              >
                <el-icon><Clock /></el-icon>
              </button>
            </template>
          </el-input>
          <el-time-picker
            :key="pickerKey"
            ref="picker"
            v-model="pickerValue"
            class="late-picker"
            popper-class="late-picker-panel"
            format="HH:mm"
            value-format="HH:mm"
            :clearable="false"
            :editable="false"
            :tabindex="-1"
            aria-hidden="true"
            @change="onPicked"
            @visible-change="onPanelToggle"
          />
        </div>
      </el-form-item>
      <el-button type="primary" :loading="saving" :disabled="!canSave" @click="save">Save time</el-button>
    </el-form>
  </el-card>
</template>

<script setup>
// Settings → Attendance: the late-arrival threshold (GET/PUT /admin-api/settings/attendance).
// It decides who is late in every report, so a wrong time is refused, never changed into another one.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Clock } from '@element-plus/icons-vue'
import { parseTimeOfDay } from '../../features/format.js'
import { DEFAULT_LATE_AFTER, fetchLateAfter, saveLateAfter } from '../../services/attendance-settings.js'

const text = ref(DEFAULT_LATE_AFTER)
// the time the server has, so Save only sends a change (null when it could not be loaded)
const saved = ref(DEFAULT_LATE_AFTER)
const loading = ref(true)
const saving = ref(false)
// the field shows its error once it was left or Enter was pressed, not while the first digits go in
const touched = ref(false)
// a 400 from the server, shown at the field until the time is edited
const serverError = ref('')

const time = computed(() => parseTimeOfDay(text.value))

const inputError = computed(() => {
  if (!text.value.trim()) return 'Late after is required'
  return time.value ? '' : 'Enter a time between 00:00 and 23:59'
})

const fieldError = computed(() => serverError.value || (touched.value ? inputError.value : ''))

// a time the server refused is not sent again until it is edited
const canSave = computed(() => !loading.value && !inputError.value && !serverError.value && time.value !== saved.value)

// ===== CLOCK BUTTON: the Element Plus time panel, for picking with the mouse =====
// The panel works on its own copy and the field takes it only on OK: scrolling the columns or
// Cancel leaves what was typed (even an invalid time) alone.
// Its Cancel goes back to the time the panel had when it was last closed, not to the one it opened
// with, so a fresh picker is made for every opening.
const picker = ref(null)
const clockButton = ref(null)
const pickerValue = ref(DEFAULT_LATE_AFTER)
const pickerKey = ref(0)
const openPicker = async () => {
  pickerValue.value = time.value || saved.value || DEFAULT_LATE_AFTER
  pickerKey.value += 1
  await nextTick()
  document.addEventListener('click', onPanelClick, true)
  picker.value?.handleOpen()
}
const onPicked = (value) => {
  if (!value) return
  text.value = value
  touched.value = true
}

// The picker reports no change for OK on the time it opened with, and OK and Cancel send the same
// value then; so OK is caught by its click. It replaces an invalid typed time too.
const onPanelClick = (event) => {
  if (event.target.closest?.('.late-picker-panel .el-time-panel__btn.confirm')) onPicked(pickerValue.value)
}

const onPanelToggle = (open) => {
  if (open) return
  document.removeEventListener('click', onPanelClick, true)
  // the picker's own input is hidden: focus goes back to the clock button unless it moved elsewhere
  if (!document.activeElement || document.activeElement === document.body) clockButton.value?.focus()
}
onBeforeUnmount(() => document.removeEventListener('click', onPanelClick, true))

const onEnter = () => {
  touched.value = true
  if (time.value) text.value = time.value
}

// an edit answers the server's complaint
watch(text, () => {
  serverError.value = ''
})

const load = async () => {
  try {
    saved.value = await fetchLateAfter()
    text.value = saved.value
  } catch {
    // unknown: the default in the field can still be saved on purpose
    saved.value = null
    ElMessage.error('Failed to load the late arrival time')
  } finally {
    loading.value = false
  }
}

const save = async () => {
  touched.value = true
  if (!canSave.value) return
  saving.value = true
  try {
    // the time as the server stored it
    saved.value = await saveLateAfter(time.value)
    text.value = saved.value
    ElMessage.success('Late arrival time saved')
  } catch (err) {
    const message = err.response?.data?.error
    if (err.response?.status === 400 && message) serverError.value = message
    else ElMessage.error(message || 'Failed to save the late arrival time')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.late-card {
  max-width: 560px; /* a single field does not need the full width */
  --el-card-border-radius: var(--il-radius-card-lg);
  --el-card-border-color: var(--il-border-card);
}

.late-card strong {
  font-size: var(--el-font-size-base);
  color: var(--el-text-color-primary);
}

.late-card p {
  margin: 6px 0 0; /* the Settings card headers' literal */
  color: var(--el-text-color-regular);
  font-size: var(--il-fs-help);
  line-height: var(--il-lh-snug);
}

/* the picker sits hidden under the field, so its panel opens where it always did */
.late-field {
  position: relative;
  width: 160px; /* fits HH:MM and the clock icon */
}

/* the picker's root does not carry the scoped attribute, hence :deep */
.late-field :deep(.late-picker) {
  --el-date-editor-width: 100%;
  position: absolute;
  inset: 0;
  visibility: hidden;
}

.late-clock {
  display: inline-flex;
  align-items: center;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.late-clock:hover {
  color: var(--el-color-primary);
}

.late-clock:focus-visible {
  outline: var(--il-outline-focus);
  outline-offset: 2px;
  border-radius: var(--el-border-radius-small);
}

.late-clock:disabled {
  cursor: not-allowed;
}
</style>
