# Visitors

Route `/users` (menu: Visitors). The table of visitors is on the left and the Create/Edit Visitor panel on the right. Visitors imported from iSAMS are read-only.

Use visitors named `QA ...` for every `writes` case and delete them afterwards.

## List and search

### VIS-01 Visitors list loads (smoke)
Data: read-only
Pre: signed in
1. Open Visitors.

Expected:
- **Header:** the card is titled `Visitors`, with three search fields: `Search by name or surname`, `Search by name` and `Search by grade`. They sit in one row at 1440px and wrap to two rows at 900px and one per row at 700px. Between about 900 and 1110px the edit panel still sits beside the table, so the card is narrow and the fields stack one per row. No placeholder is cut off at any width.
- **Columns:** avatar (or a grey `No image` circle), ID, Name, Surname, RFID Count, Student (`Yes` or `No`), Grade, Form group, Updated (as `25/09/2026, 14:19:56`), then a round grey Edit button, a blue track button and a red delete button per row, side by side in one pinned column.
- **Narrow table:** at 1440px the table scrolls sideways inside its card; the Edit, track and delete buttons stay pinned on the right. With no visitors it reads `No data found`.
- **Pages:** 20 rows per page, with a pager (`prev`, page numbers, `next`) at the bottom right of the card. No pager when 20 or fewer visitors match. Between about 900 and 1110px (edit panel beside the table) the pager buttons are smaller and the whole pager stays inside the card; at 901px it scrolls sideways inside the card. Nothing is cut off at any width.
- **Below 900px:** the edit panel moves under the page of 20 rows and the pager; clicking a row scrolls down to it.
- **Right panel:** titled `Create Visitor`, with the form labels right-aligned next to the fields.
- **Look:** matches the UI kit Visitors screen (`ui_kits/admin/index.html#/users`): two white cards with 16px rounded corners and a soft shadow on a light grey page, the table in a rounded frame with a light slate header, round avatars with no stray dots beside them.
- **If loading fails:** an error message `Failed to load visitors`.

### VIS-02 Search narrows the list (smoke)
Data: read-only
Pre: on Visitors
1. In `Search by name or surname`, type part of a name and part of a surname separated by a space (for example `ada love`).
2. Clear it with the X.

Expected:
- **Step 1:** only rows whose name, surname, grade and form group together contain every word, in any order, case-insensitive. The list starts again on page 1.
- **Step 2:** clearing restores the full list.

### VIS-03 Name and grade search
Data: read-only
Pre: on Visitors
1. Type a name fragment in `Search by name`.
2. Type a grade (for example `7`) in `Search by grade`.

Expected:
- **Name search:** matches the name or the surname.
- **Grade search:** matches the grade text.
- **Combined:** all three fields combine (AND).

### VIS-04 Form group column filter
Data: read-only
Pre: on Visitors
1. Open the filter on the Form group column and pick a group.

Expected:
- Only visitors in that group (matched case-insensitively) are shown, from the whole list, not only the page that was open; the list starts again on page 1.

### VIS-04a Paging
Data: read-only
Pre: on Visitors, more than 40 visitors
1. Go to page 3 with the pager.
2. Click the sort arrow on the Form group column.
3. Open a visitor, go to another page, then back.
4. Type a search that matches a handful of visitors.

Expected:
- **Step 1:** the 41st to 60th visitors in the list show; the table does not reload from the server.
- **Step 2:** the whole list is sorted (visitors without a form group first when ascending) and the pager goes back to page 1.
- **Step 3:** the panel keeps the visitor while you page; the row is highlighted again on its page. Clicking the open row again keeps unsaved edits.
- **Step 4:** one page of results from the top, no pager.

## Edit panel

### VIS-05 Selecting a row fills the form (smoke)
Data: read-only
Pre: on Visitors
1. Click a visitor row that was not imported from iSAMS.

Expected:
- **Panel:** titled `Edit Visitor`, with the visitor's image, Name, Surname, the Is Student switch, Grade (shown only for students) and Form group.
- **Extra sections:** `Choose Image`, `RFID Add`, and the visitor's RFID list if they have any.
- **Primary button:** reads `Update`.

### VIS-05a The Edit button opens a row with the keyboard
Data: read-only
Pre: on Visitors
1. Press Tab until a row's Edit button (pencil) has the focus ring, then press Enter.
2. Do the same on an imported visitor's row.
3. Type a key in `RFID Add` without adding it, then press Enter on another visitor's Edit button.
4. Scroll to the bottom of the page of rows and press Enter on the last row's Edit button.

Expected:
- **Step 1:** the row is highlighted and the panel shows it, as after a click (VIS-05). Focus moves to the panel's first field (Name) with its focus ring. Nothing is saved.
- **Step 2:** the fields are read-only, so focus moves to `RFID Add`.
- **Step 3:** `RFID Add` is empty for the new visitor and no key is added.
- **Step 4:** the page scrolls back so the focused field is visible.
- **Below 900px:** the panel also scrolls into view.

### VIS-06 Imported visitors are read-only
Data: read-only
Pre: a visitor imported from iSAMS
1. Click that row.

Expected:
- **Disabled:** Name, Surname, Is Student, Grade, Form group and `Update`.
- **Hidden:** `Choose Image`.
- **Still available:** RFIDs can be added and removed.

### VIS-07 Create a visitor
Data: writes
Pre: on Visitors, panel in `Create Visitor` mode (click Reset if needed)
1. Enter Name `QA`, Surname `Visitor <date>`, turn Is Student on, set Grade `7`, and type a form group.
2. Click Create.

Expected:
- **Message:** `Visitor created`.
- **Form:** resets to Create mode.
- **List:** stays on the same page; search for the new visitor (`QA`) to find it, with Student `Yes` and Grade 7.

### VIS-08 Create form validation
Data: read-only
Pre: Create mode
1. Click Create with Name and Surname empty.
2. Type 33 or more characters into Form group.

Expected:
- **Empty fields:** `Name is required` and `Surname is required` under the fields, and no request is sent.
- **Form group:** stops at 32 characters.

### VIS-09 Form group suggestions
Data: read-only
Pre: Create mode, Is Student on, Grade 7
1. Click into Form group.
2. Type `Y7`.
3. Type a value that differs from an existing group only in case (for example `y7a` when `Y7A` exists).
4. Type a value that does not exist.

Expected:
- **Step 1:** suggestions open on focus. Each shows the group and a grey hint with the grade and visitor count. Groups for the chosen grade are listed first.
- **Step 2:** the list narrows.
- **Step 3:** a notice: `Similar to existing "Y7A"`.
- **Step 4:** the notice reads `New form group`.

### VIS-10 Edit a visitor
Data: writes
Pre: a `QA` visitor selected
1. Change the surname and click Update.

Expected:
- **Message:** `Visitor updated`.
- **Form:** resets to Create mode.
- **List:** stays on the same page and shows the new surname.

### VIS-11 Reset
Data: read-only
Pre: a visitor selected
1. Click Reset.

Expected:
- The panel goes back to an empty `Create Visitor` form, and any validation messages are gone.

## Image and RFID

### VIS-12 Upload an image
Data: writes
Pre: a `QA` visitor selected
1. Click `Choose Image` and pick a PNG or JPEG.
2. Check the preview and the file name, then click Upload.

Expected:
- **After choosing:** the preview shows the new image before upload, and the file name appears next to the buttons.
- **After Upload:**
  - the message is `Image uploaded`;
  - the avatar in the list updates;
  - the Upload button and the file name disappear.

### VIS-13 Add an RFID
Data: writes
Pre: a `QA` visitor selected
1. Type a test key (for example `QA-RFID-<date>`) into RFID Add and press Enter (or click Add).

Expected:
- **Message:** `RFID added`.
- **Form:** the key appears in the RFID list and the input clears.
- **List:** RFID Count goes up by one.
- **Duplicate key:** an error message from the server.

### VIS-14 Remove an RFID
Data: writes
Pre: VIS-13 done
1. Click X next to the test key.

Expected:
- **Message:** `RFID removed`.
- **Form:** the key leaves the list.
- **List:** RFID Count goes down by one.

## Manual track

### VIS-15 Manual track dialog opens and cancels (smoke)
Data: read-only
Pre: on Visitors
1. Click the blue track button on a row.
2. Switch between the Sign In and Sign Out tiles.
3. Click Cancel.

Expected:
- **Dialog:**
  - the title is `Track Visit`, with the visitor's avatar and name;
  - Sign In is preselected, its small round badge (not a full-width bar) is green, and its text reads `Register arrival`;
  - choosing Sign Out turns the badge red and changes the text to `Register departure` and the submit label to `Sign Out Visitor`;
  - the Reason placeholder changes with the action.
- **Reason:** marked `Required`. The submit button (`Sign In Visitor` or `Sign Out Visitor`) stays disabled until the Reason has text other than spaces.
- **Closing:** Cancel closes it with no request sent. Clicking outside does not close it.

### VIS-16 Sign a visitor in manually
Data: writes
Pre: a `QA` visitor
1. Open the track dialog, keep Sign In, type a reason and click `Sign In Visitor`.

Expected:
- **While it sends:** the submit button shows a spinner; Cancel, the tiles and the Reason are disabled, the cross is hidden and Esc does nothing. A second click sends nothing (one scan only).
- **Message:** `Visitor was signed in successfully`. The dialog closes and the list reloads.
- **Reports:** today shows the visitor as Signed in.
- With iSAMS integration on, the message depends on what iSAMS made of it: see VIS-17a.

### VIS-17 Sign a visitor out manually
Data: writes
Pre: VIS-16 done
1. Open the dialog, choose Sign Out, type a reason and submit.

Expected:
- **Message:** `Visitor was signed out successfully`.
- **Reports:** shows the visitor as Signed out.

### VIS-17a The track is saved but iSAMS did not record it
Data: writes
Pre: a `QA` student with an iSAMS ID who is in today's iSAMS schedule (otherwise `Not in schedule` or no registration period comes back); on a local setup, the backend pointed at an unreachable `ISAMS_BASE_URL` (or a stubbed `track/visit` response with `erp_sync`)
1. Sign the student in manually (VIS-16).
2. Click `View in iSAMS sync log` in the message.
3. Repeat on a weekend or holiday (no registration period), or with a stubbed `no_registration_period` answer.
4. Make the request fail (block `track/visit` in DevTools) and send again.

Expected:
- **Step 1:** the dialog closes and the list reloads. Instead of the green message, a yellow warning with the backend's text (`Track saved, but it may not have been recorded in iSAMS: ...`, or `Track saved, but it may not have been recorded in iSAMS. Check the iSAMS sync log.` when the backend sends none) and the link `View in iSAMS sync log`. It has a cross and stays until it is closed.
- **Step 2:** the warning closes and Reports → iSAMS Sync Log opens for that visitor and the day of the track (`Custom`, from and to that day), with the entry's details open (SYNC-06). A warning left open past midnight still opens that day.
- **Step 3:** a blue information message with the backend's text, no link, no warning.
- **Step 4:** a red error, the dialog stays open with the reason kept, and the visitor can be sent again. No scan was recorded.
- An older backend that sends no `erp_sync` gives the green message as before.

## Delete

### VIS-18 Delete asks for confirmation and cancel keeps the visitor (smoke)
Data: read-only
Pre: on Visitors
1. Click the red delete button on a row.
2. Click Cancel.

Expected:
- **Confirm dialog:** titled `Confirm Delete`, reads `Delete visitor "<name> <surname>"?`, with a red Delete button and Cancel.
- **Focus:** the dialog opens without focus on Delete, so pressing Enter right away does not delete.
- **After Cancel:** nothing is deleted.

### VIS-19 Delete a visitor
Data: writes
Pre: a `QA` visitor, selected in the panel
1. Delete it and confirm.

Expected:
- **Message:** `Visitor deleted`.
- **List:** the row disappears.
- **Panel:** resets to Create mode, because the deleted visitor was selected.
