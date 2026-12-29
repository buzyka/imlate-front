# Reports

Route `/reports` (menu: Reports). A filter card with the report tabs, the filters and the Applied row, then three counters, then the report. The **Fire list** shows today's status per visitor, 20 rows per page, people in the building first. The **Attendance Report** (cases ATT-01 to ATT-10 below) shows a visitor × day matrix for a date range. Filters apply only when you click `Apply filters`. Every visitor has a row from the start of the day, so the list is never empty while visitors exist.

### REP-01 Reports loads (smoke)
Data: read-only
Pre: signed in
1. Open Reports.

Expected:
- **First load:** skeleton placeholders shaped like the filter row, the three counters and the table. Later reloads (Apply, a page, a sort) keep the table and show a loading overlay on it.
- **Filter card:**
  - titled `Reports` (large page title), with the subtitle `Switch report type, then filter and export visitor activity.`;
  - two tabs, `Fire List` (selected) and `Attendance Report`;
  - five filters: `All visitors` (visitor type), `Status`, `Select grade(s)` (disabled), `All form groups` and `Last name` (with a search icon). On the Attendance Report there is no `Status` filter, and a range row is added (ATT-02);
  - the Applied row below a thin line: `APPLIED`, then `No filters applied. Showing all visitors.`, then `Reset` and `Apply filters` (disabled).
- **Counters:** three cards `SIGNED IN` (green number), `SIGNED OUT` (amber) and `NOT SIGNED` (grey), with the hints `Currently in the building`, `Left today` and `No event recorded`. Below 900px they stack.
- **Fire list:**
  - the `Fire list` title, then the table card: a toolbar on top (`Search within results` field with a search icon, the row count such as `2057 rows`, and small `CSV` and `PDF` buttons on the right), then a table with the columns #, Name, Surname, Form group, Last activity, Student and Status;
  - with no rows, the table reads `No data found` with a filter icon and `No visitor activity in this period.` (or `Try widening the filters.` when filters are applied, `Try clearing the search.` or `Try widening the filters or clearing the search.` while a search is typed).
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
- **One grade:** a green `Single grade mode` tag right under `Select grade(s)`. `All form groups` is disabled, with the hint `Clear the grade filter to filter by form group` right under it.
- **Two grades:** the tag changes to amber `Multi grade mode`.
- **Form group:** `Select grade(s)` is disabled, with the hint `Clear the form group filter to filter by grade` under it.
- **Layout:** the other filters stay on the same line as before; the tag and hint only add height under their own control.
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

### REP-10 Search within results
Data: read-only
Pre: on Reports, page 1
1. Type part of a first name or surname in `Search within results` (for example `ada`).
2. Type two words, a first name and a surname, in any order.
3. Click another page.
4. Click `Reset`.

Expected:
- **Step 1:** the table narrows at once to the rows of this page whose name or surname contains the text, in any case. No request is sent. The count reads `N of 20 rows on this page`. The `#` column keeps each row's place in the report (for example 3, 17). No chip appears: the search is not a filter.
- **Step 2:** only rows that contain both words.
- **Step 3:** the search stays and narrows the new page.
- **Step 4:** the search is cleared along with the filters, and the count reads the total again.

### REP-11 Export CSV
Data: read-only
Pre: a filter applied (for example `Status` = Not signed) and a header sort chosen
1. Click `CSV`.
2. Type a search, then click `CSV` again.

Expected:
- **Step 1:** the button shows a spinner, then the browser downloads `fire-report-<today>.csv` and the message `Export started: CSV` appears. The file holds every row of the report (all pages) with the applied filters and in the table's order, with the columns `#, Name, Surname, Form group, Last activity, Student, Status`. It opens in Excel with names in the right encoding.
- **Step 2:** the same file (the search is not part of it), and the message reads `Export started: CSV. The search is not part of the export.`
- With no rows in the report (for example `Status` = Signed in when nobody is), the message `No rows to export` appears and nothing downloads.

### REP-12 Export PDF
Data: read-only
Pre: a filter applied
1. Click `PDF`.
2. In the print dialog, choose `Save as PDF` (or cancel).

Expected:
- The button shows a spinner while all rows load, then the message `Export started: PDF` and the browser's print dialog opens.
- **Preview:** only the report, without the menu or the filter card: the title `Fire list`, a line with today's date, the applied filters (`Status: Not signed`, or `All visitors`) and the row count, then a table of every row of the report (all pages, not just the page on screen), in the table's order, with the status as text. The column header repeats on every printed page.
- After the dialog closes, the screen looks as before.
- **Plain printing still works:** on Reports (or any other screen) without clicking `PDF`, Cmd+P previews the page itself, not a blank sheet.
- With no rows, the message `No rows to export` appears and no dialog opens.

### REP-13 Export fails
Data: read-only
Pre: on Reports
1. In DevTools → Network, block the `reports/visits/export` request URL, then click `CSV`.
2. Block `reports/visits`, then click `PDF`.

Expected:
- An error message `Failed to export report` each time. No file is downloaded and no print dialog opens.

### REP-14 Report fails to load
Data: read-only
Pre: on Reports
1. In DevTools → Network, block the `reports/visits` request URL (or set the throttling to Offline).
2. Apply a filter (or click another page).

Expected:
- An error message `Failed to load the report` at the top.
- The loading overlay goes away. The table keeps the rows it showed before, and the pager, the `#` numbering and the chips stay with them: a filter that failed to load shows no chip, and its control shows `Unapplied changes` so `Apply filters` can try again.

### REP-15 Console
Data: read-only
Pre: on Reports
1. Use every filter, Apply, a chip remove, Reset, a sort, a page, the search, CSV and PDF, on both tabs, and open a visitor's activity on the Fire list (REP-16).

Expected:
- No errors in the console.
- Known warning: `ElOption` with a `null` value. Report it only if new warnings appear.

### REP-16 Visitor activity
Data: read-only
Pre: on the Fire list; one visitor scanned at a terminal today, and one with a manual track from Visitors → Track Visit (with a reason)
1. Click anywhere in the row of the visitor scanned at a terminal (not on the name).
2. Close, then press Tab until the name of the visitor with the manual track has focus, and press Enter.
3. Open a visitor who is `Not signed`.
4. In DevTools → Network, block the `tracks` request URL and open any visitor.

Expected:
- **Fire list:** the pointer is a hand over every row. Names look like the other cells, turn blue on hover and show a full blue focus ring around the name from the keyboard. A screen reader reads each name as `Show activity for <Name> <Surname>`. The light blue row highlight moves to the visitor that was opened, by row or by name. Selecting text in a row with the mouse does not open the dialog.
- **Dialog (steps 1 and 2):** `Visitor Activity`, 560px wide, with:
  - the photo (or the round `No image` placeholder), `Name Surname`, `Form group · Student: Yes/No` and the status tag as in the row;
  - `TODAY · YYYY-MM-DD`, the day of the Fire list;
  - a `Time` / `Source` table, oldest first, times as in `Last activity` (`2026-12-28 08:02`). The last time matches the row's `Last activity`;
  - a terminal track shows the terminal name (the terminal user's name in Admin Users, or `Unknown terminal` for old scans);
  - a manual track shows a grey `Manual` tag, `by <admin name>`, and the reason on the next line (`No reason given` when none was saved);
  - no `Sign in` or `Sign out` anywhere in the dialog;
  - `Close` and the cross close it, and focus goes back to the name.
- **Step 3:** the table reads `No activity today`.
- **Step 4:** an error message `Failed to load visitor activity`; the dialog keeps the visitor and the table reads `Activity could not be loaded`. Closing the dialog before a slow failing request answers shows no message.
- **Export:** CSV and PDF are the same as before (no new column).

## Attendance Report

One row per visitor and one column per day of the applied range, 20 visitors per page. The cells hold the hours present (first to last scan) and the state of the day. School days are weekdays up to today; there is no holiday calendar. The late-arrival time comes from Settings → Attendance (SET-07).

### ATT-01 Attendance Report loads (smoke)
Data: read-only
Pre: on Reports
1. Click the `Attendance Report` tab.

Expected:
- **Filters:** `All visitors`, `Select grade(s)`, `All form groups` and `Last name`, without `Status`. Below them a row with `Day / Week / Month / Custom` (`Week` selected) and a date range field showing this week, Monday to Sunday. A screen reader reads the range as a `Range` group with two fields, `From` and `To`.
- **Applied row:** a chip `Range: <Monday> to <Sunday>` (with `to`, no dash), plus any filters applied on the Fire list except Status.
- **Counters:** `AVG HOURS / DAY` (blue number, hint `N of M working days elapsed`), `LATE ARRIVALS` (amber, hint `After 09:00` or the saved time) and `ABSENCES` (grey, hint `Working days with no check-in`).
- **Title:** `Attendance <from> to <to>`.
- **Matrix card:** the toolbar (search, `N rows`, CSV, PDF), then a legend row (`Signed in`, `Completed`, `Late arrival` with `after 09:00`, `Absent` with `dash`, `Weekend / not yet`), then the grid.
- **Grid:** `#` and `Surname & First Name` frozen on the left (surname in bold), one column per day with the weekday above the day number (the month next to the first column and the 1st), `Total hrs` frozen on the right, and a `Present / day` footer.
- **Below:** `N visitors × 7 days` and the pager.
- **First load:** skeletons shaped like the counters and the grid.

### ATT-02 Range presets and Custom
Data: read-only
Pre: on the Attendance Report
1. Click `Month`, then `Day`.
2. Pick another range in the date field.
3. Click `Apply filters`.

Expected:
- **Step 1:** the date field changes to the whole month, then to today. `Unapplied changes` shows; the matrix does not reload yet. After `Apply filters` on `Day`, the counts read in the singular where they are one: `N visitors × 1 day` below the grid, `0 of 1 working day elapsed` (or `1 of 1 working day elapsed`) under `AVG HOURS / DAY`; a single visitor reads `1 visitor`.
- **Step 2:** the calendars start the week on Monday (`Mon` in the first column), the same as the `Week` preset. The segmented control switches to `Custom`.
- **Step 3:** the matrix reloads on page 1 with one column per day of the new range, and the Range chip and title follow.
- `Reset` goes back to this week and `Week`. Removing the Range chip does the same.

### ATT-03 Cell states
Data: read-only
Pre: a range with past school days and scans
1. Look at the cells and hover over them.

Expected:
- **Completed:** hours to one decimal (`7.4`) on a light grey cell. Tooltip `Lovelace, 08:41 to 16:07, 5.4 h without breaks`.
- **Late arrival:** hours in bold amber on a pale amber cell. Tooltip ends with `(late arrival)`.
- **Signed in, still inside (today only):** a green dot and `In` on a pale green cell (amber when they came late). Tooltip `..., signed in 09:12, still in the building`.
- **A single scan on a past day:** the check-in time (`08:30`), never `In`. Tooltip `..., signed in 08:30, no sign-out recorded`.
- **Hours but no sign-out (the last scan was a sign-in):** the hours, with the tooltip `..., signed in 09:30, no sign-out recorded`.
- **Absent:** a grey `—` with no tint. Tooltip `..., no check-in recorded`. The legend's `Absent` hint reads `dash`, matching the cell.
- **Weekends and days that have not occurred yet:** empty, on a recessed grey. Never `0`.
- **Days before the visitor was added:** empty with no tint.
- No row tints: only the cells carry state.

### ATT-04 Totals and the legend row
Data: read-only
Pre: this week (some days still to come) or this month
1. Look at the footer and the legend row.

Expected:
- **Total hrs:** each row's hours for the range.
- **Present / day:** how many visitors of the whole report were present that day (the same on every page), `—` for weekends and days that have not occurred yet. While a search is typed, only the matching rows are counted. At the right, the hours of the rows shown.
- **Counters:** cover every visitor of the report, not the page.
- **Legend row:** `Totals cover N of M working days. The rest have not occurred yet.` while the range reaches into the future.

### ATT-05 Range over 45 days
Data: read-only
Pre: on the Attendance Report
1. Choose a custom range of three months and apply.

Expected:
- The grid shows the first 45 days, and the legend row says `Showing the first 45 days of the range` in amber. No error.
- The title, the counters, the CSV and the PDF cover the same 45 days (`Attendance 2026-01-01 to 2026-02-14`); the Range chip keeps the range you chose.

### ATT-06 Scroll and frozen columns
Data: read-only
Pre: `Month` applied, at 1440×900
1. Scroll the grid to the right, then the page down.
2. Hover over a row.

Expected:
- **Step 1:** only the grid scrolls sideways; the page does not get a horizontal scrollbar. `#`, the name and `Total hrs` stay in place, each frozen edge with a soft shadow.
- **Step 2:** the whole row, including the frozen cells, gets the hover wash.

### ATT-07 Sorting, search and pages
Data: read-only
Pre: more than 20 visitors in the report
1. Click `Surname & First Name` three times.
2. Type a name in `Search within results`.
3. Click page 2.

Expected:
- **Step 1:** the header already shows an ascending arrow, because the default order is surname A to Z. The clicks give Z to A across all pages, then A to Z, then Z to A again. Each click goes back to page 1.
- **Step 2:** the page narrows to the matching rows, `N of 20 rows on this page`; `#` keeps each row's place.
- **Step 3:** the next 20 visitors; the counters stay the same.

### ATT-08 Export CSV and PDF
Data: read-only
Pre: a filter applied on the Attendance Report
1. Click `CSV`.
2. Click `PDF`, then cancel the print dialog.

Expected:
- **CSV:** `attendance-report-<from>.csv` downloads with `Export started: CSV`. It holds every visitor (all pages) with the applied filters and sort, `#`, `Surname & First Name`, one column per school day and `Total hours`.
- **PDF:** `Export started: PDF`, then the print dialog in landscape: the title `Attendance <from> to <to>`, the applied filters and the row count, and the matrix of every visitor with the cell values as text.
- With a search typed, the CSV message adds `The search is not part of the export.`
- With no visitors in the report, both say `No rows to export` and nothing downloads or prints.

### ATT-09 Switching tabs
Data: read-only
Pre: `Visitor type` = Students applied on the Attendance Report
1. Switch to `Fire List`.
2. Switch back.

Expected:
- **Step 1:** the Fire list reloads on page 1 with only students, in the default order (a header sort chosen before is cleared). The Range chip is not shown; a Status applied earlier shows again.
- A filter edited on one tab and not applied waits for that tab: `Apply filters` on the other tab does not apply it.
- **Step 2:** the matrix reloads with the same range.

### ATT-10 Report fails to load
Data: read-only
Pre: on the Attendance Report
1. Block the `reports/attendance` request in DevTools, then apply a filter.

Expected:
- An error message `Failed to load the report`. The loading overlay goes away. The matrix, the pager and the chips stay as they were; the filter that failed shows as `Unapplied changes`.
