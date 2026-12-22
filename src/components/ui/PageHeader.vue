<template>
  <div class="page-header">
    <div>
      <h2 class="page-header-title">{{ title }}</h2>
      <p v-if="subtitle" class="page-header-subtitle">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.actions" class="page-header-actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup>
// Card header (inside el-card #header): title, one-line subtitle, actions on the right.
// Port of Design System/components/navigation/PageHeader, sized like the app's card headers.
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
})
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--il-space-4);
}

.page-header-title {
  margin: 0;
  font-size: var(--il-fs-card-header);
  font-weight: var(--il-fw-semibold);
  line-height: var(--il-lh-snug);
  color: var(--il-text-slate);
}

.page-header-subtitle {
  margin: 2px 0 0;
  font-size: var(--il-fs-meta);
  color: var(--il-text-mute);
}

.page-header-actions {
  display: flex;
  align-items: center;
  gap: var(--il-space-2);
  flex-shrink: 0;
}
</style>
