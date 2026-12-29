<template>
  <h2 class="section-heading"><slot /></h2>
</template>

<script setup>
// Title above a table card, e.g. "Fire report".
// Port of SectionTitle in Design System/components/navigation/PageHeader.
</script>

<style scoped>
.section-heading {
  margin: 6px 0;
  font-size: var(--il-fs-section);
  font-weight: var(--il-fw-semibold);
  color: var(--il-text-slate);
}
</style>
