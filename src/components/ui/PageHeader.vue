<template>
  <div class="page-header" :class="`page-header--${size}`">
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
// Port of Design System/components/navigation/PageHeader. `size="card"` (default) is sized like the app's
// card headers; `size="page"` is the reference's page title (22px), as on the Settings screen.
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  size: { type: String, default: 'card', validator: (value) => ['card', 'page'].includes(value) },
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

.page-header--page .page-header-title {
  font-size: var(--il-fs-h2);
  line-height: var(--il-lh-tight);
  color: var(--el-text-color-primary);
}

.page-header--page .page-header-subtitle {
  margin-top: 6px; /* no token: the reference uses this literal too */
  font-size: var(--il-fs-help);
  line-height: var(--il-lh-snug);
  color: var(--el-text-color-regular);
}

.page-header-actions {
  display: flex;
  align-items: center;
  gap: var(--il-space-2);
  flex-shrink: 0;
}
</style>
