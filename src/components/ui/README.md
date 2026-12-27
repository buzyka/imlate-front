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

Composables in `src/composables/`:
- `useReportFilters.js`: draft and applied report filters (`draft`, `applied`, `isDirty`, `chips`, `apply`, `reset`, `remove`).

Related helpers in `src/features/`:
- `visit-status.js`: `getStatusType`, `getStatusText`, `getStatusRowClass`, the fixed status mapping (unknown values fall back to not signed).
- `reports-export.js`: `searchRows` (search within results), `rowCount`, `toExportBody`, `fileNameFromDisposition`, `downloadBlob`, `fetchAllRows` (every page, for the printed report).
- `confirm.js`: `confirmDelete(message, { title })`, the delete confirmation. Resolves to `true` or `false`.

Differences from the React references:
- `PageHeader` is sized as a card header by default (`--il-fs-card-header`, `--il-text-slate`, subtitle `--il-fs-meta`), like the app's existing headers. `size="page"` gives the reference's 22px page title (`--il-fs-h2`, subtitle `--il-fs-help`), used on Settings.
- `KpiStat` takes `type` instead of `intent`. The default colour is `--el-text-color-primary`, not brand navy (navy belongs to the Dashboard).
- `TableToolbar` takes the count as ready-made text (`2057 rows`, `3 of 20 rows on this page`) instead of `count` + `countLabel`.
- Printed reports: a `.print-report` section teleported to `<body>` is the only thing printed (rules in `global.css`).
- `confirmDelete` uses `ElMessageBox.confirm` with a `danger` Delete button instead of a custom `ConfirmDialog`.
