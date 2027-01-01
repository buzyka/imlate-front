# Shared UI components

Small Vue components for the parts of the design system that carry ImLate-specific rules.
Everything else is Element Plus used directly (`el-button`, `el-input`, `el-select`, `el-tag`, `el-dialog`, …).
Components use tokens only (`var(--il-*)` / `var(--el-*)`) and Element Plus prop names (`type`, `size`).

| Component | Use | Design system source |
| --- | --- | --- |
| `PageHeader.vue` | Card header inside `el-card` `#header`: `title`, `subtitle`, `#actions` slot | `components/navigation/PageHeader.*` |
| `SectionTitle.vue` | Heading above a table card, e.g. "Fire list" | `components/navigation/PageHeader.*` (`SectionTitle`) |
| `StatusTag.vue` | `status` (`signed_in` / `signed_out` / `not_signed`) as an `el-tag`; `soft` for the 8px tag shape (`status-tag--soft`) | `components/data/StatusTag.*` |
| `KpiStat.vue` | Counter card: `label`, `value`, `type` (`''`, `primary`, `success`, `warning`, `info`, `danger`), `hint` | `components/data/KpiStat.*` |
| `FilterBar.vue` + `FilterItem.vue` | Wrapping row of filters; each item is `--il-filter-item-width` wide | `components/patterns/FilterBar.*` |
| `FilterChip.vue` | One applied filter: `label`, `value`, emits `remove`. Neutral info tint only | `components/patterns/FilterChip.*` |
| `TableToolbar.vue` | Top of a table card: `v-model` search (`placeholder`), `count` text, CSV and PDF buttons (`csv-loading`, `pdf-loading`, emits `export-csv` / `export-pdf`), default slot for more actions | `components/data/TableToolbar.*` |
| `PivotGrid.vue` | Visitor × day matrix: sticky `fixed` columns (`{ key, label, width, align, sortable }`), generated `columns` (`{ key, top, label, weekend }`), sticky total, footer. Slots `fixed-<key>`, `cell`, `total`, `footer-cell`, `footer-total`, `empty`; `cell-attrs(row, column)` gives a day cell its class and title; controlled `sort`, emits `sort-change`; `aria-label` names the table | `components/data/PivotGrid.*` |
| `GridLegend.vue` | Key for a tinted grid: `items` of `{ label, hint, swatch, border }` | `components/data/Legend.*` |

Composables in `src/composables/`:
- `useReportFilters.js`: draft and applied report filters (`draft`, `applied`, `isDirty`, `chips`, `apply`, `reset`, `remove`, and `settle` / `rollback` after a load succeeds or fails).
- `useReportExport.js`: CSV and PDF export of a Reports panel (`csvExporting`, `pdfExporting`, `printReport`, `onExportCsv`, `onExportPdf`).

Related helpers in `src/features/`:
- `visit-status.js`: `getStatusType`, `getStatusText`, `getStatusRowClass`, the fixed status mapping (unknown values fall back to not signed).
- `attendance-query.js`: range presets (`getRangePreset`, `matchRangePreset`), `formatRange`, `capRange` (45 days), `buildAttendanceRequestBody`.
- `attendance-grid.js`: `buildDayColumns`, `getAttendanceCell` (state, text, title per cell), `presentOnDay`, `totalHours`.
- `reports-export.js`: `rowCount`, `toExportBody`, `fileNameFromDisposition`, `downloadBlob`, `fetchAllRows` (every page, for the printed report).
- `confirm.js`: `confirmDelete(message, { title })`, the delete confirmation. Resolves to `true` or `false`.

Differences from the React references:
- `PageHeader` is sized as a card header by default (`--il-fs-card-header`, `--il-text-slate`, subtitle `--il-fs-meta`), like the app's existing headers. `size="page"` gives the reference's 22px page title (`--il-fs-h2`, subtitle `--il-fs-help`), used on Settings.
- `KpiStat` takes `type` instead of `intent`. The default colour is `--el-text-color-primary`, not brand navy (navy belongs to the Dashboard).
- `PivotGrid` sorting is controlled by the parent (the server sorts), and cell content comes from slots instead of render functions.
- `TableToolbar` takes the count as ready-made text (`2057 rows`) instead of `count` + `countLabel`. It emits `search` on Enter and on clear, so the parent can apply the search at once.
- Printed reports: a `.print-report` section teleported to `<body>` is the only thing printed (rules in `global.css`).
- `confirmDelete` uses `ElMessageBox.confirm` with a `danger` Delete button instead of a custom `ConfirmDialog`.
