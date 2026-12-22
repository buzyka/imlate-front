<template>
  <el-tag :type="getStatusType(status)" :size="size" :class="{ 'status-tag--soft': soft }">
    {{ getStatusText(status) }}
  </el-tag>
</template>

<script setup>
// Visit status as an el-tag with the fixed type and label from features/visit-status.js.
// Port of Design System/components/data/StatusTag. `soft` gives the 8px radius and wider padding (Tag `soft` in the reference).
import { getStatusText, getStatusType } from '../../features/visit-status.js'

defineProps({
  status: { type: String, default: 'not_signed' },
  size: { type: String, default: undefined },
  soft: { type: Boolean, default: false },
})
</script>

<style scoped>
/* 10px has no spacing token; same value as the reference Tag and the global .status-tag. */
.status-tag--soft {
  border-radius: var(--il-radius-tag);
  padding: var(--il-space-1) 10px;
}
</style>
