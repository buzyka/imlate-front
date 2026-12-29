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
  /* The kit centres; with equal-height controls that is the same. A tag or hint under one control
     (Reports grades) must not move the others down to its middle, so align to the top. */
  align-items: flex-start;
  gap: var(--il-space-3);
}
</style>
