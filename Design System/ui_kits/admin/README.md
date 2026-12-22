# UI kit: ImLate Administration

Click-through recreation of the Vue admin panel at `buzyka/imlate-front`. Open `index.html`.

## Flow

Login (`admin` / any password) → Dashboard. The sidebar moves between the four real routes; the topbar username opens Profile.

| Screen | Source view | Notes |
| --- | --- | --- |
| `LoginScreen.jsx` | `src/views/Login.vue` | 400px card, app icon, top-labelled fields, full-width primary button disabled until both fields are filled |
| `DashboardScreen.jsx` | `src/views/Dashboard.vue` | The one marketing-styled screen: navy hero on white, orange rule, pill CTAs, three link tiles |
| `VisitorsScreen.jsx` | `src/views/Users.vue` | Table + 380px edit panel; row click loads the form; form group field with its `New form group` / `Similar to existing` notice; manual-track dialog; RFID sub-table; delete confirmation |
| `AdminUsersScreen.jsx` | `src/views/AdminUsers.vue` | Table + 400px edit panel; username locked in edit mode; inline change-password block (`Password confirmation is required` on save) |
| `ReportsScreen.jsx` | `src/views/Reports.vue` | Filter card (grade(s) and form group(s) exclude each other, with a hint), KPI counters, "Fire report" table with a Form group column and status row washes, right-aligned pager, first-load skeleton |
| `SettingsScreen.jsx` | `src/views/Settings.vue` | Theme tab: four asset slots (reset asks `Confirm Reset` first) plus animation timings |
| `ProfileScreen.jsx` | `src/views/Profile.vue` | Read-only identity card + security card, 560px of content inside the page padding |
| `AppShell.jsx` | `src/App.vue` | 180px sidebar with logo and Help popover, 36px topbar with the Fire Alarm button (duration dialog, red bar and banner while active), scrolling main |

Screens are deep-linkable: append `#/reports`, `#/users`, `#/admin-users`, `#/settings` or `#/profile` to the URL to open one directly.

## Fidelity notes

- The Visitors form group field is a plain input with the app's notice and 32-character limit; the app uses an autocomplete that suggests existing groups (`grade 7 · 12 visitors`) and caps the input at 32, and its Form group column has column filters. The kit leaves both out.
- All data is local (`data.js`); no network calls. The fire alarm is local state too: activating it here changes nothing outside the page.
- The KPI tiles are an addition: `Reports.vue` computes the three counters but never renders them.
- The dashboard's feature-tile glyphs are Element Plus icons; the shipped Vue app uses emoji there.
