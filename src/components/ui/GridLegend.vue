<template>
  <div class="legend">
    <span v-for="item in items" :key="item.label" class="legend-item">
      <span
        class="legend-swatch"
        :style="{ background: item.swatch || 'transparent', borderColor: item.border || undefined }"
        aria-hidden="true"
      />
      <span class="legend-label">{{ item.label }}</span>
      <span v-if="item.hint" class="legend-hint">{{ item.hint }}</span>
    </span>
  </div>
</template>

<script setup>
// Key for a tinted grid: swatch, label and an optional hint per item. A tinted grid without one
// is not shippable. Port of Design System/components/data/Legend (GridLegend: Vue component names are multi-word).
defineProps({
  // { label, hint?, swatch?: CSS colour (a token), border?: CSS colour }
  items: { type: Array, required: true },
})
</script>

<style scoped>
.legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--il-space-5);
  font-size: var(--il-fs-meta);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 7px; /* the UI kit's swatch to label gap */
  white-space: nowrap;
}

.legend-swatch {
  flex: none;
  width: 16px; /* the UI kit's swatch */
  height: 14px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 3px; /* the UI kit's swatch corner */
}

.legend-label {
  color: var(--el-text-color-regular);
}

.legend-hint {
  color: var(--el-text-color-placeholder);
}
</style>
