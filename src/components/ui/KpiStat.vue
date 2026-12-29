<template>
  <div class="kpi-stat" :class="`kpi-stat--${type || 'default'}`">
    <span class="kpi-stat-label">{{ label }}</span>
    <span class="kpi-stat-value">{{ value }}</span>
    <span v-if="hint" class="kpi-stat-hint">{{ hint }}</span>
  </div>
</template>

<script setup>
// Small counter card: uppercase label, big number, optional hint.
// Port of Design System/components/data/KpiStat. The default type uses the primary text colour,
// not brand navy: navy is for the Dashboard only (decision D6).
defineProps({
  label: { type: String, required: true },
  value: { type: [Number, String], required: true },
  type: {
    type: String,
    default: '',
    validator: (value) => ['', 'primary', 'success', 'warning', 'info', 'danger'].includes(value),
  },
  hint: { type: String, default: '' },
})
</script>

<style scoped>
.kpi-stat {
  --kpi-stat-color: var(--el-text-color-primary);

  display: grid;
  gap: var(--il-space-1);
  padding: var(--il-space-4) var(--il-space-6);
  background: var(--il-surface-card);
  border: 1px solid var(--il-border-card);
  border-radius: var(--il-radius-card);
  box-shadow: var(--il-shadow-card);
}

.kpi-stat--primary {
  --kpi-stat-color: var(--el-color-primary);
}

.kpi-stat--success {
  --kpi-stat-color: var(--el-color-success);
}

.kpi-stat--warning {
  --kpi-stat-color: var(--el-color-warning);
}

.kpi-stat--info {
  --kpi-stat-color: var(--el-color-info);
}

.kpi-stat--danger {
  --kpi-stat-color: var(--el-color-danger);
}

.kpi-stat-label {
  font-size: var(--il-fs-meta);
  font-weight: var(--il-fw-semibold);
  color: var(--il-text-mute);
  text-transform: uppercase;
  letter-spacing: var(--il-tracking-label);
}

.kpi-stat-value {
  font-size: var(--il-fs-kpi);
  font-weight: var(--il-fw-bold);
  line-height: var(--il-lh-tight);
  color: var(--kpi-stat-color);
}

.kpi-stat-hint {
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
}
</style>
