<template>
  <!-- The report switcher under the Reports header. The panes are empty: each report renders its own
       content below the tab bar. -->
  <el-tabs ref="tabsRef" :model-value="modelValue" class="report-tabs" @update:model-value="onChange">
    <el-tab-pane v-for="tab in REPORT_TABS" :key="tab.name" :label="tab.label" :name="tab.name" />
  </el-tabs>
</template>

<script>
// set by the tab bar that is left, read by the one that comes with the new route
let focusOnMount = false
</script>

<script setup>
import { onMounted, ref } from 'vue'
// Fire List and Attendance Report live in views/Reports.vue; the iSAMS Sync Log has its own route
// (/reports/isams-sync-log, views/IsamsSyncLog.vue), so its link and a reload keep its filters.
const REPORT_TABS = [
  { name: 'fire', label: 'Fire List' },
  { name: 'attendance', label: 'Attendance Report' },
  { name: 'isams', label: 'iSAMS Sync Log' },
]

defineProps({
  modelValue: { type: String, required: true },
})
const emit = defineEmits(['update:modelValue'])

// A switch to or from the iSAMS Sync Log changes the route, so the view and its tab bar are new and the
// focus would fall to the page. When it was on a tab (an arrow key, Enter), the new tab bar takes it on
// its active tab. The flag only lives until the navigation has rendered.
const tabsRef = ref(null)
function onChange(tab) {
  focusOnMount = !!tabsRef.value?.$el.contains(document.activeElement)
  setTimeout(() => (focusOnMount = false))
  emit('update:modelValue', tab)
}
onMounted(() => {
  if (focusOnMount) tabsRef.value?.$el.querySelector('.el-tabs__item.is-active')?.focus()
  focusOnMount = false
})
</script>

<style scoped>
/* The tab bar starts right under the header line, as in the UI kit */
.report-tabs {
  margin-top: calc(-1 * var(--el-card-padding));
}

.report-tabs :deep(.el-tabs__content) {
  display: none;
}
</style>
