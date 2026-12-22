# Reports

Route `/reports` (menu: Reports). A filter card on top, three counters, then the **Fire report**: today's latest status per visitor, 20 rows per page. The page needs visits for today on the backend to show rows. With none, it shows the empty state.

### REP-01 Reports loads (smoke)
Data: read-only
Pre: signed in
1. Open Reports.

Expected:
- **First load:** skeleton placeholders shaped like the filter row, the three counters and the table. Later reloads (after a filter change) keep the table and show a loading overlay on it.
- **Filter card:**
  - titled `Reports` (large page title), with the subtitle `Filter and analyze visitor activity.`;
  - four filters: `Visitor type`, `Status`, `Select grade(s)` (disabled) and `All form groups`.
- **Counters:** three cards `SIGNED IN` (green number), `SIGNED OUT` (amber) and `NOT SIGNED` (grey), with the hints `Currently in the building`, `Left today` and `No event recorded`. Below 900px they stack.
- **Fire report:**
  - the `Fire report` title, then a table with the columns #, Name, Surname, Form group, Last activity, Student and Status;
  - with no data, the table reads `No data found`.
- **Pager:** below the table on the right.

### REP-02 Status tags and order
Data: read-only
Pre: visits exist for today
1. Look at the Status column without any status filter.

Expected:
- **Tags:** green `Signed in`, amber `Signed out` and grey `Not signed`, with 8px rounded corners.
- **Row tint:** each row has a light wash of its status colour (green, amber, grey).
- **Counters:** each counter equals the number of rows with that status on the page.
- **Order:** Signed in first, then Signed out, then Not signed.
- **One row per visitor:** each visitor appears once, with their latest event.

### REP-03 Visitor type filter
Data: read-only
Pre: on Reports
1. Choose `Students`.
2. Choose `Teachers`.
3. Choose `All visitors`, then clear the filter with the X.

Expected:
- **Students:** only students; `Select grade(s)` becomes enabled.
- **Teachers:** only teachers; the grade filter is disabled and cleared.
- **All visitors:** all visitors again.
- **Every change:** the table reloads after about 0.3s and returns to page 1.

### REP-04 Grade and form group filters exclude each other (smoke)
Data: read-only
Pre: `Visitor type` = Students
1. Pick one grade.
2. Pick a second grade.
3. Clear the grades and pick a form group.

Expected:
- **One grade:** a green `Single grade mode` tag. `All form groups` is disabled, with the hint `Clear the grade filter to filter by form group`.
- **Two grades:** the tag changes to amber `Multi grade mode`.
- **Form group:** `Select grade(s)` is disabled, with the hint `Clear the form group filter to filter by grade`.

### REP-05 Status filter
Data: read-only
Pre: visits exist
1. Choose each status in turn, then clear it.

Expected:
- **Each status:** only rows with that status.
- **Cleared:** all statuses again.

### REP-06 Form groups follow the visitor type
Data: read-only
Pre: a form group picked
1. Switch `Visitor type` to the other type.

Expected:
- Form groups that do not exist for the new type are removed from the selection, so the report does not go empty for that reason alone.

### REP-07 Pagination
Data: read-only
Pre: more than 20 visitors in today's report
1. Click page 2, then the next and previous arrows.
2. Change a filter.

Expected:
- **Step 1:** each page shows the next 20 rows, and the `#` column continues the numbering (21, 22, ...).
- **Step 2:** changing a filter goes back to page 1.

### REP-08 Column sorting
Data: read-only
Pre: rows on screen
1. Click the Name, Surname, Form group, Last activity and Student headers.

Expected:
- Each header sorts the current page ascending, then descending.

### REP-09 Console
Data: read-only
Pre: on Reports
1. Use every filter once.

Expected:
- No errors in the console.
- Known warning: `ElOption` with a `null` value. Report it only if new warnings appear.

### REP-10 Report fails to load
Data: read-only
Pre: on Reports
1. In DevTools → Network, block the `reports/visits` request URL (or set the throttling to Offline).
2. Change any filter.

Expected:
- An error message `Failed to load the report` at the top.
- The loading overlay goes away. The table keeps the rows it showed before.
