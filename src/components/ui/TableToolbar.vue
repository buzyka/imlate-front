<template>
  <div class="table-toolbar">
    <el-input
      v-model="query"
      class="table-toolbar-search"
      :placeholder="placeholder"
      :aria-label="placeholder"
      :prefix-icon="Search"
      clearable
    />
    <span v-if="count" class="table-toolbar-count">{{ count }}</span>
    <span class="table-toolbar-spacer" />
    <slot />
    <el-button size="small" :icon="Download" :loading="csvLoading" @click="$emit('export-csv')">CSV</el-button>
    <el-button size="small" :icon="Document" :loading="pdfLoading" @click="$emit('export-pdf')">PDF</el-button>
  </div>
</template>

<script setup>
// Toolbar on top of a results table: search within the shown rows, a row count, CSV and PDF export.
// Port of Design System/components/data/TableToolbar. The search only narrows what is on screen;
// the parent decides what it matches.
import { Document, Download, Search } from '@element-plus/icons-vue'

const query = defineModel({ type: String, default: '' })

defineProps({
  placeholder: { type: String, default: 'Search within results' },
  // ready-made text, e.g. "2057 rows"
  count: { type: String, default: '' },
  csvLoading: { type: Boolean, default: false },
  pdfLoading: { type: Boolean, default: false },
})
defineEmits(['export-csv', 'export-pdf'])
</script>

<style scoped>
.table-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--il-space-3);
  padding: 10px var(--il-space-3); /* the UI kit's toolbar padding */
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.table-toolbar-search {
  width: 240px; /* the UI kit's search width */
}

.table-toolbar-count {
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
}

.table-toolbar-spacer {
  flex: 1;
}

.table-toolbar .el-button + .el-button {
  margin-left: 0;
}
</style>
