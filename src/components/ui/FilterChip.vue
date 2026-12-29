<template>
  <span class="filter-chip">
    <span class="filter-chip-label">{{ label }}:</span>
    <b class="filter-chip-value">{{ value }}</b>
    <button type="button" class="filter-chip-remove" :aria-label="`Remove ${label} filter`" @click="$emit('remove')">
      <el-icon><Close /></el-icon>
    </button>
  </span>
</template>

<script setup>
// One applied filter in the Reports "Applied" row: `label: value` and a remove button.
// Port of Design System/components/patterns/FilterChip. Neutral info tint only: a chip never carries
// semantic colour, even when its value is a status.
import { Close } from '@element-plus/icons-vue'

defineProps({
  label: { type: String, required: true },
  value: { type: String, required: true },
})
defineEmits(['remove'])
</script>

<style scoped>
.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px; /* no spacing token; the reference chip's gap */
  height: 24px; /* the reference chip's height */
  padding: 0 var(--il-space-2);
  background: var(--el-color-info-light-9);
  border: 1px solid var(--el-color-info-light-7);
  border-radius: var(--el-border-radius-base);
  font-size: var(--el-font-size-extra-small);
  color: var(--el-text-color-regular);
  white-space: nowrap;
  transition: border-color var(--il-dur-base) var(--il-ease);
}

.filter-chip:hover {
  border-color: var(--el-border-color);
}

.filter-chip-label {
  color: var(--el-text-color-secondary);
}

.filter-chip-value {
  font-weight: var(--il-fw-semibold);
  color: var(--el-text-color-primary);
}

.filter-chip-remove {
  display: flex;
  padding: 0;
  border: none;
  background: none;
  font-size: var(--el-font-size-extra-small);
  color: var(--el-text-color-secondary);
  border-radius: var(--el-border-radius-small);
  cursor: pointer;
}

/* the shared focus outline instead of the browser default */
.filter-chip-remove:focus-visible {
  outline: var(--il-outline-focus);
  outline-offset: 1px;
}
</style>
