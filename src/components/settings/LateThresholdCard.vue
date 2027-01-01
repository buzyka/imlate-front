<template>
  <el-card class="late-card" shadow="never">
    <template #header>
      <strong>Late arrival</strong>
      <p>The first sign-in of the day after this time counts as late in the attendance report.</p>
    </template>

    <el-form label-position="top" @submit.prevent>
      <el-form-item label="Late after" :error="fieldError">
        <div class="late-time-field" @input.capture="onTimeInput">
          <el-time-picker
            :model-value="lateAfter"
            format="HH:mm"
            value-format="HH:mm"
            :clearable="false"
            :disabled="loading"
            aria-label="Late after"
            class="late-time"
            @update:model-value="onTimeChange"
          />
        </div>
      </el-form-item>
      <el-button type="primary" :loading="saving" :disabled="loading || Boolean(validationError)" @click="save">
        Save time
      </el-button>
    </el-form>
  </el-card>
</template>

<script setup>
// Settings → Attendance: the late-arrival threshold (GET/PUT /admin-api/settings/attendance).
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { DEFAULT_LATE_AFTER, fetchLateAfter, saveLateAfter } from '../../services/attendance-settings.js'

const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const isValidTime = (value) => typeof value === 'string' && TIME_PATTERN.test(value.trim())

const lateAfter = ref(DEFAULT_LATE_AFTER)
const typedError = ref('')
const serverError = ref('')
const loading = ref(true)
const saving = ref(false)

const validationError = computed(() => {
  if (loading.value) return ''
  if (typedError.value) return typedError.value
  if (typeof lateAfter.value !== 'string' || lateAfter.value.trim() === '') {
    return 'Enter a time in HH:MM format'
  }
  if (!isValidTime(lateAfter.value)) {
    return 'Enter a valid time between 00:00 and 23:59'
  }
  return ''
})

const fieldError = computed(() => validationError.value || serverError.value)

const onTimeInput = (event) => {
  if (!(event.target instanceof HTMLInputElement)) return
  serverError.value = ''
  const raw = event.target.value.trim()
  if (raw === '') {
    typedError.value = 'Enter a time in HH:MM format'
    return
  }
  if (!isValidTime(raw)) {
    typedError.value = 'Enter a valid time between 00:00 and 23:59'
    return
  }
  typedError.value = ''
  lateAfter.value = raw
}

const onTimeChange = (value) => {
  // Ignore Element Plus's midnight rollover when the user typed an invalid string.
  if (typedError.value) return
  serverError.value = ''
  if (typeof value === 'string' && value.trim() !== '' && isValidTime(value)) {
    lateAfter.value = value.trim()
  }
}

const load = async () => {
  try {
    lateAfter.value = await fetchLateAfter()
  } catch {
    ElMessage.error('Failed to load the late arrival time')
  } finally {
    loading.value = false
  }
}

const save = async () => {
  if (validationError.value) return
  saving.value = true
  serverError.value = ''
  try {
    lateAfter.value = await saveLateAfter(lateAfter.value.trim())
    typedError.value = ''
    ElMessage.success('Late arrival time saved')
  } catch (err) {
    const message = err.response?.data?.error || 'Failed to save the late arrival time'
    serverError.value = message
    ElMessage.error(message)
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

/* the picker's root does not carry the scoped attribute, hence :deep */
.late-card :deep(.late-time) {
  --el-date-editor-width: 160px; /* fits HH:mm and the clock icon */
}
</style>
