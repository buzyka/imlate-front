# Reports

Route `/reports` (menu: Reports). A filter card with the report tabs, the filters and the Applied row, then three counters, then the report. The **Fire list** shows today's status per visitor, 20 rows per page, people in the building first. The **Attendance Report** (cases ATT-01 to ATT-10 below) shows a visitor × day matrix for a date range. The **iSAMS Sync Log** (cases SYNC-01 to SYNC-08 below) has its own route, `/reports/isams-sync-log`. Filters apply only when you click `Apply filters`. Every visitor has a row from the start of the day, so the list is never empty while visitors exist.

### REP-01 Reports loads (smoke)
Data: read-only
Pre: signed in
1. Open Reports.

Expected:
- **First load:** skeleton placeholders shaped like the filter row, the three counters and the table. Later reloads (Apply, a page, a sort) keep the table and show a loading overlay on it.
- **Filter card:**
  - titled `Reports` (large page title), with the subtitle `Switch report type, then filter and export visitor activity.`;
  - three tabs, `Fire List` (selected), `Attendance Report` and `iSAMS Sync Log`;
  - four filters: `All visitors` (visitor type), `Status`, `Select grade(s)` (disabled) and `All form groups`. The surname search is in the results toolbar (REP-05). On the Attendance Report there is no `Status` filter, and a range row is added (ATT-02);
  - the Applied row below a thin line: `APPLIED`, then `No filters applied. Showing all visitors.`, then `Reset` and `Apply filters` (disabled).
- **Counters:** three cards `SIGNED IN` (green number), `SIGNED OUT` (amber) and `NOT SIGNED` (grey), with the hints `Currently in the building`, `Left today` and `No event recorded`. Below 900px they stack.
- **Fire list:**
  - the `Fire list` title, then the table card: a toolbar on top (`Search by surname` field with a search icon, the row count such as `2057 rows`, and small `CSV` and `PDF` buttons on the right), then a table with the columns #, Name, Surname, Form group, Last activity, Student and Status;
  - with no rows, the table reads `No data found` with a filter icon and `No visitor activity in this period.` (or `Try widening the filters.` when filters are applied, `Try clearing the search.` when only a search is applied, `Try widening the filters or clearing the search.` when both are).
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

### REP-05 Search by surname
Data: read-only
Pre: on Reports, page 2 of today's report; a visitor whose surname is not on page 1 (for example `Baggins`)
1. Type `Baggins` in `Search by surname` and wait.
2. Type `LOV` instead.
3. Clear the field with its X.
4. Type `bag`, press Enter, then reload the page (F5).

Expected:
- **Step 1:** about 300 ms after the last letter one request is sent with the surname filter. The table goes back to page 1 and shows every Baggins of today, from any page. The count (`3 rows`), the pager and the `Signed in / Signed out / Not signed` counters are for the found rows only. The Applied row shows the chip `Surname: Baggins`, with no `Unapplied changes`. The URL gets `?search=Baggins`.
- **Step 2:** the case does not matter: `Lovelace` and `Glover` are found (the surname contains the text).
- **Step 3:** the table reloads at once with every visitor, and the count and counters are back to the totals. The chip and `?search=` go away.
- **Step 4:** Enter searches without the pause. After F5 the field still reads `bag`, and the same rows and count come back.
- The search is on the surname only. The field stops at 64 characters. A screen reader reads it as `Search by surname`.
- Picking filters and clicking `Apply filters` while the search is still waiting sends one request with both.
- The same search is shown and applied on the Attendance Report tab (ATT-07).

### REP-06 Chips, remove and Reset
Data: read-only
Pre: Status applied, a surname searched, and a form group picked but not applied
1. Click the X on the `Status` chip.
2. Click `Reset`.

Expected:
- **Step 1:** the table reloads at once without the status filter; the Status select is cleared too. The pending form group stays in its select, and `Unapplied changes` is still shown.
- **Step 2:** every filter and chip is cleared, the search field too, the table reloads with all visitors, and the Applied row reads `No filters applied. Showing all visitors.`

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

### REP-10 Search, chips and the URL
Data: read-only
Pre: `Baggins` searched (REP-05)
1. Click the X on the `Surname: Baggins` chip.
2. Search `bag` again, open `Visitors` in the sidebar, then click the browser's Back button.
3. Click `Reports` in the sidebar.
4. Search `bag` and click `Reset` right away, before the table reloads.

Expected:
- **Step 1:** the search field is cleared and the table reloads with every visitor.
- **Step 2:** Back opens Reports with `bag` in the field and its rows (the search is in the URL). Typing does not add history entries, so Back never steps through earlier searches.
- **Step 3:** the search is cleared and the Fire List shows every visitor. On the Attendance tab the link also goes back to the Fire List.
- **Step 4:** the field is empty and stays empty; no `Surname` chip appears afterwards.
- **Failed load:** if the server fails while searching, `Failed to load the report` appears and the field goes back to the search the rows on screen belong to, with no `Unapplied changes`.

### REP-11 Export CSV
Data: read-only
Pre: a filter applied (for example `Status` = Not signed) and a header sort chosen
1. Click `CSV`.
2. Search `Baggins`, then click `CSV` again.

Expected:
- **Step 1:** the button shows a spinner, then the browser downloads `fire-report-<today>.csv` and the message `Export started: CSV` appears. The file holds every row of the report (all pages) with the applied filters and in the table's order, with the columns `#, Name, Surname, Form group, Last activity, Student, Status`. It opens in Excel with names in the right encoding.
- **Step 2:** the file holds only the rows found (every Baggins of today), and the message reads `Export started: CSV`.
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
- **Step 3:** the table reads `No activity today`. Opened from the iSAMS sync log for an earlier day (SYNC-06), the label is only the date, an empty day reads `No activity on this day`, and there is no status tag.
- **Step 4:** an error message `Failed to load visitor activity`; the dialog keeps the visitor and the table reads `Activity could not be loaded`. Closing the dialog before a slow failing request answers shows no message.
- **Export:** CSV and PDF are the same as before (no new column).

## Attendance Report

One row per visitor and one column per day of the applied range, 20 visitors per page. The cells hold the hours present (first to last scan) and the state of the day. School days are weekdays up to today; there is no holiday calendar. The late-arrival time comes from Settings → Attendance (SET-07).

### ATT-01 Attendance Report loads (smoke)
Data: read-only
Pre: on Reports
1. Click the `Attendance Report` tab.

Expected:
- **Filters:** `All visitors`, `Select grade(s)`, and `All form groups`, without `Status`. Below them a row with `Day / Week / Month / Custom` (`Week` selected) and a date range field showing this week, Monday to Sunday. A screen reader reads the range as a `Range` group with two fields, `From` and `To`.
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
- **Present / day:** how many visitors of the whole report were present that day (the same on every page), `—` for weekends and days that have not occurred yet. With a search, the server counts only the visitors found. At the right, the hours of the rows shown.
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
2. Search a surname in `Search by surname`.
3. Click page 2.

Expected:
- **Step 1:** the header already shows an ascending arrow, because the default order is surname A to Z. The clicks give Z to A across all pages, then A to Z, then Z to A again. Each click goes back to page 1.
- **Step 2:** after a short pause the matrix reloads from the server with every matching visitor of the range, on any page, from page 1. The count, the pager, the KPIs and `Present / day` cover the found visitors only. The chip `Surname: <text>` appears and the URL gets `search=`. The same search stays when switching back to the Fire List.
- **Step 3:** the next 20 visitors; the counters stay the same.

### ATT-08 Export CSV and PDF
Data: read-only
Pre: a filter applied on the Attendance Report
1. Click `CSV`.
2. Click `PDF`, then cancel the print dialog.

Expected:
- **CSV:** `attendance-report-<from>.csv` downloads with `Export started: CSV`. It holds every visitor (all pages) with the applied filters and sort, `#`, `Surname & First Name`, one column per school day and `Total hours`.
- **PDF:** `Export started: PDF`, then the print dialog in landscape: the title `Attendance <from> to <to>`, the applied filters and the row count, and the matrix of every visitor with the cell values as text.
- With a search, CSV and PDF hold only the visitors found, and the PDF header lists `Surname: <text>`.
- With no visitors in the report, both say `No rows to export` and nothing downloads or prints.

### ATT-09 Switching tabs
Data: read-only
Pre: `Visitor type` = Students applied on the Attendance Report
1. Switch to `Fire List`.
2. Switch back.
3. Switch to `iSAMS Sync Log`, then back to `Attendance Report`.
4. Switch to `iSAMS Sync Log`, open `Visitors` in the sidebar, then `Reports`.

Expected:
- **Step 1:** the Fire list reloads on page 1 with only students, in the default order (a header sort chosen before is cleared). The Range chip is not shown; a Status applied earlier shows again.
- A filter edited on one tab and not applied waits for that tab: `Apply filters` on the other tab does not apply it.
- **Step 2:** the matrix reloads with the same range, and the URL ends in `/reports?report=attendance`. A reload keeps the Attendance Report open; `Fire List` takes `?report=attendance` off again.
- **Step 3:** the filters applied before (and the ones edited but not applied) are still there, as with a switch between the other two tabs.
- **Step 4:** Reports starts with the default filters.
- Switching tabs with the arrow keys keeps the focus on the selected tab, also on the iSAMS Sync Log page.

### ATT-10 Report fails to load
Data: read-only
Pre: on the Attendance Report
1. Block the `reports/attendance` request in DevTools, then apply a filter.

Expected:
- An error message `Failed to load the report`. The loading overlay goes away. The matrix, the pager and the chips stay as they were; the filter that failed shows as `Unapplied changes`.

## iSAMS Sync Log

Route `/reports/isams-sync-log` (the third Reports tab; the sidebar keeps `Reports` marked). Every scan that could not be recorded in iSAMS is logged by the backend (B14); the scan itself is saved. Filters apply at once and live in the URL. Unlike the other tabs there is no `Apply filters`.

To see entries without writing to a live iSAMS, point the backend at an unreachable `ISAMS_BASE_URL` on a local setup, or stub the `reports/erp-sync-errors` response in DevTools (Overrides).

### SYNC-01 The log loads (smoke)
Data: read-only
Pre: signed in
1. Open Reports, then the `iSAMS Sync Log` tab.

Expected:
- The URL is `/reports/isams-sync-log`; `Reports` stays marked in the sidebar.
- **Filter card:** the same `Reports` header and tabs (`iSAMS Sync Log` selected), then:
  - `Period` with `Today` (selected), `Yesterday`, `Last 7 days`, `This month`, `Custom`, and a `From` to `To` range picker (future days disabled);
  - labelled fields `Visitor` (placeholder `Surname`), `Error type` (eight types selected: all but `No registration period`, shown as one tag and `+ 7`) and `Source` (`All sources`), and `Reset filters` (disabled) on the right.
- **Counters:** one pill per error type that has entries, with the count, coloured like its tag. With no entries there are none.
- **Table card:** `iSAMS sync log` and the count (`3 errors`), then Time (newest first), Visitor (name, and the grade and form group below in grey), Scan (`Sign in 08:17`), Source (`Kiosk (terminal-1)`, `Manual (admin)`), Error (tag) and Message (one line, the full text in a tooltip), and a round document button per row.
- **Tags:** red `iSAMS unavailable`, `iSAMS authentication failed`, `Periods not loaded`, `Status not loaded`; orange `Rejected by iSAMS`, `Partially sent`, `Not in schedule`, `Internal error`; grey `No registration period`, and any unknown type as it comes.
- A deleted visitor reads `Deleted visitor #<id>` in grey, not as a link.
- Below the table (not below the details panel), only when there are entries: `Total N`, `50/page` (50, 100, 200) and the pager.
- **Empty:** `No iSAMS sync errors for the selected period.` With `Today` and the default filters it has a green check; with any other period or filter a filter icon and `Try widening the filters.`

### SYNC-02 Period
Data: read-only
1. Click each preset in turn.
2. Pick a custom range in the picker.
3. Reload the page.

Expected:
- Each preset fills the picker (`Last 7 days` = the last seven days up to today, `This month` = from the 1st) and reloads from page 1. The URL shows `?period=last7` and so on; `Today` has no parameter.
- **Step 2:** `Custom` is selected and the URL has `period=custom&from=…&to=…`.
- **Step 3:** the same period and filters come back.
- The picker opens on last month and this month.
- An edited link is rewritten to what is applied: an unreadable value or an impossible date (`2026-02-30`) is dropped from the URL.
- In the picker, after the first day is clicked, days more than 92 days away from it are disabled. A link with a longer range is cut to 92 days from its start.

### SYNC-03 Visitor
Data: read-only
1. Type `sm` in `Visitor` and wait.
2. Type one more letter, then pick a suggestion with the arrow keys and Enter.
3. Clear the field with its cross.

Expected:
- **Step 1:** after a short pause (300 ms) the log is searched by surname on the server, across every page, and the URL has `surname=sm`. Suggestions (`Surname, Name`, and below it the form group and the ID, `Y4-B · ID 551`) appear from two letters on, so two visitors with the same name can be told apart. One letter shows no suggestions and does not search (the URL and the list stay as they were). A trailing space is kept while typing, so `van der` can be typed.
- **Step 2:** only that visitor's entries; the URL has `visitor=<id>` and the field keeps `Surname, Name` after a reload.
- Editing a picked visitor's text searches its surname part again.
- **Step 3:** the visitor filter is gone.

### SYNC-04 Error type, source and counters
Data: read-only
1. Add `No registration period` in `Error type`.
2. Click a counter pill.
3. Choose `Manual` in `Source`.
4. Click `Reset filters`.

Expected:
- **Step 1:** its entries are listed too; the URL has `type=…`. Removing every type means all types (`type=all`), not none.
- **Step 2:** only that type stays selected, the pill looks pressed (darker border), the counters keep counting every type. A second click on the pressed pill goes back to the default types.
- **Step 3:** only manual tracks (`source=manual`).
- **Step 4:** back to `Today` with the default types and no visitor or source; the URL is plain `/reports/isams-sync-log`. The focus moves to `Visitor`.
- Every change goes back to page 1 and closes the details panel.

### SYNC-05 Sorting and pages
Data: read-only
Pre: more than 50 entries in the period (for the pager)
1. Sort by Visitor, then Error, then clear the sort.
2. Go to page 2, then choose `100/page`.

Expected:
- Sorting is done by the server over every page (`sort=surname:asc`); clearing goes back to newest first.
- **Step 2:** `page=2` is in the URL and survives a reload; a new page size starts again at page 1. Opening and closing a row's details keeps the page.
- A link with a page past the end (`page=9` with 120 entries) shows the last page.

### SYNC-06 Details panel
Data: read-only
1. Click a row (not on the name).
2. Press Esc.
3. Tab to a row's document button and press Enter, then Esc.
4. Click a visitor's name.

Expected:
- **Step 1:** `Entry details` opens on the right (wider than 1400; at 1400 and below it opens under the table and scrolls into view). The row turns light blue and the URL gets `log=<id>`. While it is beside the table, Source and Message are hidden in the table.
- The panel lists Time, Visitor (with the ID), Group, iSAMS school ID, Scan, Track ID, Source, Error (tag), Period ID, iSAMS status and the whole Message (`-` for what is missing), then `iSAMS response` in a grey monospace block that scrolls, with `Copy` (`Response copied`). Without a response: `No response from iSAMS.` and `Copy` is disabled.
- **Step 2:** the panel closes. Esc inside a field or an open list does not close it.
- **Step 3:** the focus moves to the panel's close button, and back to the row's button when it closes.
- **Step 4:** `Visitor Activity` opens for that visitor and the day of the entry (REP-16), not the details.

### SYNC-07 Widths
Data: read-only
1. Look at the log at 1440, 1300, 1200 and 1024, with and without the details panel.

Expected:
- From 1024 up the table and the page never scroll sideways (below 1024 the table may scroll inside its card).
- Time, Scan and Source stay on one line; a long source is cut with `…` and shown whole in a tooltip.
- With the panel beside the table (wider than 1400): Time, Visitor, Scan, Error. Without it, or with the panel under the table: from 1200 all six columns; below 1200 no Source and no Message (the panel shows them).

### SYNC-08 Load errors
Data: read-only
1. Block the `reports/erp-sync-errors` request in DevTools and reload.
2. Unblock it and click `Retry`.

Expected:
- **Step 1:** the table reads `Failed to load the iSAMS sync log.` with a red icon and `Retry`. No count in the card header and no pager. A 403 reads `You do not have access to the iSAMS sync log.`
- **Step 2:** the entries load.
