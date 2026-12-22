<template>
  <div class="filter-bar"><slot /></div>
</template>

<script setup>
// Row of filters inside the filter card; wraps on narrow screens. Use FilterItem for each control.
// Port of FilterBar in Design System/components/patterns/FilterBar.
</script>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--il-space-3);
}
</style>
