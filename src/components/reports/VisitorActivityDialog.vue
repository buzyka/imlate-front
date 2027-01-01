<template>
  <!-- Read-only: the visitor and every track of the day, with where it came from (Task 25) -->
  <el-dialog
    :model-value="modelValue"
    class="visitor-activity-dialog"
    title="Visitor Activity"
    width="560px"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-if="visitor" class="dialog-shell">
      <!-- the hero shared with the Track Visit dialog on Visitors (.dialog-* in global.css) -->
      <div class="dialog-hero">
        <!-- decorative: the name is right next to it -->
        <el-image :src="visitorImageSrc(visitor.image)" class="dialog-avatar" fit="cover" alt="" />
        <div class="dialog-hero-copy">
          <div class="dialog-name">{{ visitor.name }} {{ visitor.surname }}</div>
          <div class="activity-meta">{{ visitorMeta(visitor) }}</div>
          <!-- wrapped, or the grid stretches the tag to the full width. The iSAMS sync log has no status. -->
          <div v-if="visitor.sign_status">
            <StatusTag :status="visitor.sign_status" soft />
          </div>
        </div>
      </div>

      <div class="dialog-section">
        <div class="dialog-section-label">{{ isToday ? `Today · ${date}` : date }}</div>
        <el-skeleton v-if="loading" animated class="activity-skeleton" aria-hidden="true">
          <template #template>
            <div v-for="i in 3" :key="i" class="activity-skeleton-row">
              <el-skeleton-item variant="text" class="activity-skeleton-time" />
              <el-skeleton-item variant="text" class="activity-skeleton-source" />
            </div>
          </template>
        </el-skeleton>
        <el-table v-else :data="rows" border max-height="320" class="activity-table">
          <el-table-column prop="time" label="Time" width="170" />
          <el-table-column label="Source">
            <template #default="{ row }">
              <template v-if="row.manual">
                <div class="activity-source">
                  <el-tag type="info" effect="plain" size="small">Manual</el-tag>
                  <span v-if="row.source" class="activity-author">{{ row.source }}</span>
                </div>
                <div class="activity-reason">{{ row.reason }}</div>
              </template>
              <template v-else>{{ row.source }}</template>
            </template>
          </el-table-column>
          <template #empty>
            <span class="activity-empty">{{
              failed ? 'Activity could not be loaded' : isToday ? 'No activity today' : 'No activity on this day'
            }}</span>
          </template>
        </el-table>
      </div>
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">Close</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import StatusTag from '../ui/StatusTag.vue'
import { toActivityRow, visitorMeta } from '../../features/visitor-activity.js'
import { visitorImageSrc } from '../../features/visitor-image.js'
import { getVisitorTracks } from '../../services/visitor-activity.js'
import { formatIsoDay } from '../../features/format.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  // a Fire list row: visitor_id, name, surname, form_group, is_student, sign_status, image
  // (the iSAMS sync log passes its visitor without sign_status and image)
  visitor: { type: Object, default: null },
  // the day to show (YYYY-MM-DD): today on the Fire list, the entry's day in the iSAMS sync log
  date: { type: String, required: true },
})
const emit = defineEmits(['update:modelValue'])

const isToday = computed(() => props.date === formatIsoDay(new Date()))

const rows = ref([])
const loading = ref(false)
const failed = ref(false)

// Opening another visitor while a request runs: only the latest response may land.
let latestRequest = 0

async function load() {
  const request = ++latestRequest
  rows.value = []
  failed.value = false
  loading.value = true
  try {
    const tracks = await getVisitorTracks(props.visitor.visitor_id, props.date)
    if (request !== latestRequest) return
    rows.value = tracks.map(toActivityRow)
  } catch {
    if (request !== latestRequest) return
    failed.value = true
    ElMessage.error('Failed to load visitor activity')
  } finally {
    if (request === latestRequest) loading.value = false
  }
}

// every opening loads afresh, so a visitor scanned since the last look shows the new track
watch(
  () => [props.modelValue, props.visitor, props.date],
  ([open, visitor]) => {
    if (open && visitor) load()
    // closed: a request still running may not land, nor show its error after the dialog is gone
    else latestRequest++
  },
  { immediate: true },
)
</script>

<style scoped>
.activity-meta,
.activity-reason {
  font-size: var(--il-fs-help);
  line-height: var(--il-lh-body);
  color: var(--il-text-dialog-soft);
}
.activity-source {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--il-space-2);
}
.activity-empty {
  color: var(--el-text-color-secondary);
}
.activity-skeleton-row {
  display: flex;
  gap: var(--il-space-4);
  padding: var(--il-space-3) 0;
}
.activity-skeleton-time {
  width: 150px; /* the Time column (170px) without its cell padding */
}
.activity-skeleton-source {
  flex: 1;
}
</style>
