<template>
  <el-card class="late-card" shadow="never">
    <template #header>
      <strong>Late arrival</strong>
      <p>The first sign-in of the day after this time counts as late in the attendance report.</p>
    </template>

    <el-form label-position="top" @submit.prevent>
      <el-form-item label="Late after">
        <el-time-picker
          v-model="lateAfter"
          format="HH:mm"
          value-format="HH:mm"
          :clearable="false"
          :disabled="loading"
          aria-label="Late after"
          class="late-time"
        />
      </el-form-item>
      <el-button type="primary" :loading="saving" :disabled="loading" @click="save">Save time</el-button>
    </el-form>
  </el-card>
</template>

<script setup>
// Settings → Attendance: the late-arrival threshold (GET/PUT /admin-api/settings/attendance).
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { DEFAULT_LATE_AFTER, fetchLateAfter, saveLateAfter } from '../../services/attendance-settings.js'

const lateAfter = ref(DEFAULT_LATE_AFTER)
const loading = ref(true)
const saving = ref(false)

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
  saving.value = true
  try {
    lateAfter.value = await saveLateAfter(lateAfter.value)
    ElMessage.success('Late arrival time saved')
  } catch (err) {
    ElMessage.error(err.response?.data?.error || 'Failed to save the late arrival time')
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
