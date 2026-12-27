# Reports

Route `/reports` (menu: Reports). A filter card with the report tabs, the filters and the Applied row, then three counters, then the **Fire list**: today's status per visitor, 20 rows per page, people in the building first. Filters apply only when you click `Apply filters`. Every visitor has a row from the start of the day, so the list is never empty while visitors exist.

### REP-01 Reports loads (smoke)
Data: read-only
Pre: signed in
1. Open Reports.

Expected:
- **First load:** skeleton placeholders shaped like the filter row, the three counters and the table. Later reloads (Apply, a page, a sort) keep the table and show a loading overlay on it.
- **Filter card:**
  - titled `Reports` (large page title), with the subtitle `Switch report type, then filter and export visitor activity.`;
  - one tab, `Fire List` (the Attendance Report tab comes later);
  - five filters: `All visitors` (visitor type), `Status`, `Select grade(s)` (disabled), `All form groups` and `Last name` (with a search icon);
  - the Applied row below a thin line: `APPLIED`, then `No filters applied. Showing all visitors.`, then `Reset` and `Apply filters` (disabled).
- **Counters:** three cards `SIGNED IN` (green number), `SIGNED OUT` (amber) and `NOT SIGNED` (grey), with the hints `Currently in the building`, `Left today` and `No event recorded`. Below 900px they stack.
- **Fire list:**
  - the `Fire list` title, then a table with the columns #, Name, Surname, Form group, Last activity, Student and Status;
  - with no rows, the table reads `No data found` with a filter icon and `No visitor activity in this period.` (or `Try widening the filters.` when filters are applied).
- **Pager:** below the table on the right.

### REP-02 Rows, order and counters
Data: read-only
Pre: visits exist for today
1. Look at the table without any filter.
2. Click page 2.

Expected:
- **Tags:** green `Signed in`, amber `Signed out` and grey `Not signed`, with 8px rounded corners.
- **Row tint:** each row has a light wash of its status colour (green, amber, grey).
- **Order:** everyone signed in comes first across all pages (page 1 starts with them), then signed out, then not signed; within a status by surname, then name, A to Z.
- **Counters:** the totals for the whole report, not the page: they do not change on page 2, and they add up to all visitors when no status filter is applied.
- **Last activity:** date and time of the last scan (`2026-12-22 12:45`) for anyone with scans, only the date for not signed.
- **Student:** `Yes` or `No`.
- **One row per visitor.**

### REP-03 Filters wait for Apply (smoke)
Data: read-only
Pre: on Reports
1. Choose `Visitor type` = Students and `Status` = Signed in. Wait a few seconds.
2. Click `Apply filters`.
3. Change `Status` to Signed out, then back to Signed in.

Expected:
- **Step 1:** nothing reloads. The Applied row shows `Unapplied changes` (amber) and `Apply filters` turns enabled. No chips yet.
- **Step 2:** the table reloads once, on page 1, with only signed-in students. Chips `Visitor type: Students` and `Status: Signed in` appear; `Unapplied changes` goes away and `Apply filters` is disabled again.
- **Step 3:** back to the applied values, so there are no unapplied changes.
- **Counters** after Apply: the status counters follow the visitor type but ignore the status filter (signed out and not signed keep their numbers).

### REP-04 Grade and form group filters exclude each other (smoke)
Data: read-only
Pre: `Visitor type` = Students (draft is enough)
1. Pick one grade.
2. Pick a second grade.
3. Clear the grades and pick a form group.

Expected:
- **One grade:** a green `Single grade mode` tag. `All form groups` is disabled, with the hint `Clear the grade filter to filter by form group`.
- **Two grades:** the tag changes to amber `Multi grade mode`.
- **Form group:** `Select grade(s)` is disabled, with the hint `Clear the form group filter to filter by grade`.
- The mode tags describe the controls (draft); the chips only change after Apply (`Grade: 9`, `Grades: 9, 11`, `Form group: 6 A`).

### REP-05 Last name
Data: read-only
Pre: on Reports
1. Type part of a surname (for example `ngu`) and press Enter.
2. Type `NGU` and apply.

Expected:
- **Step 1:** Enter applies like the button. Only visitors whose surname contains the text, in any case (`Nguyen`, `Smith-Nguyen`). Chip `Last name: ngu`.
- **Step 2:** the same rows.
- The field stops at 64 characters.

### REP-06 Chips, remove and Reset
Data: read-only
Pre: Status and Last name applied, and a form group picked but not applied
1. Click the X on the `Status` chip.
2. Click `Reset`.

Expected:
- **Step 1:** the table reloads at once without the status filter; the Status select is cleared too. The pending form group stays in its select, and `Unapplied changes` is still shown.
- **Step 2:** every filter and chip is cleared, the table reloads with all visitors, and the Applied row reads `No filters applied. Showing all visitors.`

### REP-07 Form groups follow the visitor type
Data: read-only
Pre: a form group picked
1. Switch `Visitor type` to the other type.

Expected:
- Form groups that do not exist for the new type are removed from the selection, so the report does not go empty for that reason alone.

### REP-08 Pagination
Data: read-only
Pre: more than 20 visitors in today's report
1. Click page 2, then the next and previous arrows.
2. Apply a filter.

Expected:
- **Step 1:** each page shows the next 20 rows, and the `#` column continues the numbering (21, 22, ...). The counters stay the same.
- **Step 2:** applying goes back to page 1.

### REP-09 Column sorting
Data: read-only
Pre: more than one page of rows
1. Click the Surname header twice, then a third time.
2. Repeat with Name and Form group.

Expected:
- **Sorting covers every page:** ascending, then descending; page 1 starts with the first names of the whole report, not of the old page. Sorting goes back to page 1.
- **Third click:** the sort is cleared and the order returns to people in the building first.
- Last activity, Student and Status have no sort arrows.

### REP-10 Report fails to load
Data: read-only
Pre: on Reports
1. In DevTools → Network, block the `reports/visits` request URL (or set the throttling to Offline).
2. Apply a filter (or click another page).

Expected:
- An error message `Failed to load the report` at the top.
- The loading overlay goes away. The table keeps the rows it showed before, and the pager, the `#` numbering and the chips stay with them: a filter that failed to load shows no chip, and its control shows `Unapplied changes` so `Apply filters` can try again.

### REP-11 Console
Data: read-only
Pre: on Reports
1. Use every filter, Apply, a chip remove, Reset, a sort and a page.

Expected:
- No errors in the console.
- Known warning: `ElOption` with a `null` value. Report it only if new warnings appear.
