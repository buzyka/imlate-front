<template>
  <div class="filter-bar-item" :style="width ? { width } : undefined"><slot /></div>
</template>

<script setup>
// One fixed-width slot in a FilterBar (--il-filter-item-width).
// Port of FilterItem in Design System/components/patterns/FilterBar. `width` overrides the token,
// e.g. a wider date range: pass a token, not a literal.
defineProps({
  width: { type: String, default: '' },
})
</script>

<style scoped>
/* own name: the global .filter-item (old markup) would otherwise also apply */
.filter-bar-item {
  width: var(--il-filter-item-width);
}
</style>
