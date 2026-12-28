repo: buzyka/imlate-front
branch: main
path: src

## Last sync

date: 2026-12-28T00:00:00Z

### Updated in this project

2026-12-28, copy synced with the app (task 24):
- Attendance legend: the `Absent` hint reads `dash` (absent cells show `—`), in `ReportsScreen.jsx` and the `Legend` prompt.
- Profile password errors use the Validation wording of `readme.md`, as Admin Users does: `At least 8 characters`.
- Reports filters (task 21): `FilterBar` aligns its items to the top, and in the Reports screen the grade mode tag and the `Clear the form group filter...` hint sit under the grade select, the `Clear the grade filter...` hint under the form group select, as in the app.
- `_ds_bundle.js` updated for the changed modules (`ReportsScreen`, `ProfileScreen`, `FilterBar`: code and `sourceHashes`).

2026-12-22, synced by hand with the redesign branch (task 18):
- Fire alarm: `Topbar` takes `alarm` and `actions`; the UI kit shell shows the Fire Alarm button, the duration dialog and the red alarm bar with its banner. Documented in `readme.md` as the one state use of `danger`.
- Form groups: sample data, the Visitors form field with its notice and validation, the Visitors and Fire List column, and the Reports filter that excludes grade(s), with its hint.
- Copy: no em dashes in product copy (`Export started: CSV`, `No filters applied. Showing all visitors.`, ranges as `… to …`), plus the strings changed in the app (`Password confirmation is required`, `Confirm Reset`, fire alarm messages).
- Tokens: the kit and components use `--il-text-table-head`, `--il-text-strong`, `--il-text-label`, `--il-text-required` instead of hex; `--il-fs-kpi` and `--il-shadow-inset-pressed` added to the readme and `_ds_manifest.json`; `--el-bg-color-overlay` and `--el-font-family` marked reference only. `--el-color-white` added (stock Element Plus value the app already uses).
- Stack: Element Plus 2.14, Vite 8, Node 24.
- Profile: the kit keeps 560px of content inside the page padding, like the app.
- `_ds_bundle.js` rebuilt for the changed modules, in the bundle's own format (same Babel output, updated `sourceHashes`).

2026-09-02T13:25:05Z, first sync from `main`:

- Redesigned Reports as a multi-report workspace (Fire List / Attendance Report) — proposal in `guidelines/reports-workspace.md`.
- Added five primitives the redesign needs: SegmentedControl, DateRangePicker, FilterChip, TableToolbar, MiniBar.
- Extracted the full token set (Element Plus base + the app's own navy/orange, page wash, card shadow and 10px input radius) into `tokens/`.
- Rebuilt all seven admin views as a click-through UI kit in `ui_kits/admin/`.

## Screen map

| Project screen | Repo files |
| --- | --- |
| `ui_kits/admin/AppShell.jsx` | `src/App.vue`, `src/router/index.js`, `src/components/FireAlarmControl.vue`, `src/stores/fireAlarm.js` |
| `ui_kits/admin/LoginScreen.jsx` | `src/views/Login.vue` |
| `ui_kits/admin/DashboardScreen.jsx` | `src/views/Dashboard.vue` |
| `ui_kits/admin/VisitorsScreen.jsx` | `src/views/Users.vue`, `src/features/manual-tracking.js`, `src/features/form-groups.js` |
| `ui_kits/admin/AdminUsersScreen.jsx` | `src/views/AdminUsers.vue` |
| `ui_kits/admin/ReportsScreen.jsx`, `ui_kits/admin/reports.html` | `src/views/Reports.vue`, `src/features/reports-query.js`, `src/features/form-groups.js` — **redesigned**, not a 1:1 recreation |
| `ui_kits/admin/SettingsScreen.jsx` | `src/views/Settings.vue`, `src/services/theme.js` |
| `ui_kits/admin/ProfileScreen.jsx` | `src/views/Profile.vue` |
| `tokens/*.css` | `src/assets/styles/tokens/*.css` (copies of the `--il-*` tokens, checked by `tokens.test.js`), Element Plus 2.14 defaults |
| `assets/logo.png`, `assets/app-icon.png`, `assets/favicon.ico` | `src/assets/big-logo.png`, `src/assets/logo.png`, `src/assets/favicon.ico` |
