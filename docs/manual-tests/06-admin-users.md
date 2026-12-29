# Admin Users

Route `/admin-users` (menu: Admin Users). These are the accounts that sign in to this panel or to a terminal. The table is on the left and the Create/Edit User panel on the right.

Use usernames starting with `qa-` for every `writes` case and delete them afterwards. Never change or delete the account you are signed in with.

### ADM-01 Admin users list loads (smoke)
Data: read-only
Pre: signed in
1. Open Admin Users.

Expected:
- **Table:** a card titled `Admin Users` with the search field `Search by name, surname or username`.
- **Columns:** Username, Name, Surname, Role, Active, Created, Updated (dates as `25/09/2026, 14:19:56`), Actions (a round grey Edit button and a round red delete button). At 1440px the table scrolls sideways inside its card and Actions stays pinned on the right.
- **Role tag:** blue for `admin`, grey for `terminal`.
- **Active tag:** green `Yes` or grey `No`.
- **Right panel:** titled `Create User`, with Role `Admin` and Active on by default. The form labels are right-aligned next to the fields.
- **Look:** matches the UI kit Admin Users screen (`ui_kits/admin/index.html#/admin-users`): two white cards with 16px rounded corners and a soft shadow, the table in a rounded frame with a light slate header.
- **If loading fails:** an error message `Failed to load users`.

### ADM-02 Search
Data: read-only
Pre: on Admin Users
1. Type part of a username, a name or a surname.

Expected:
- Only matching rows are shown (case-insensitive). Clearing the search restores the list.

### ADM-03 Create form validation (smoke)
Data: read-only
Pre: Create mode
1. Click Create with every field empty.
2. Type a 5-character password and move to the next field.

Expected:
- **Empty fields:** `Username is required`, `Password is required`, `Name is required` and `Surname is required`. No request is sent.
- **Short password:** `At least 6 characters`.

### ADM-04 Create a user
Data: writes
Pre: Create mode
1. Fill in Username `qa-<date>`, a password of at least 6 characters, Name, Surname and Role `Terminal`.
2. Click Create.

Expected:
- **Message:** `User created`.
- **Form:** resets.
- **Table:** the user appears with a grey `terminal` tag.
- **Existing username:** an error message from the server (`Failed to save user` or the server's text).

### ADM-05 Select a user
Data: read-only
Pre: on Admin Users
1. Click a row.

Expected:
- **Panel:** filled with the user's details. There is no password field in Edit mode; the password changes through `Change Password`.
- **Primary button:** reads `Update`.
- **Below a divider:** an orange `Change Password` button.

### ADM-05a The Edit button opens a row with the keyboard
Data: read-only
Pre: on Admin Users
1. Press Tab until a row's Edit button (pencil) has the focus ring, then press Enter.
2. With the window short enough for the page to scroll, scroll down to the last row and press Enter on its Edit button.

Expected:
- The row is highlighted and the form shows it, as after a click (ADM-05).
- **Step 2:** the page scrolls so the focused field is visible.
- Focus moves to Name (Username is read-only in Edit mode) with its focus ring. Nothing is saved.

### ADM-06 Edit a user
Data: writes
Pre: a `qa-` user selected
1. Change the name, switch Active off and click Update.

Expected:
- **Message:** `User updated`.
- **Table:** the row shows the new name and Active `No`.
- **Form:** resets.

### ADM-07 Change password validation
Data: read-only
Pre: a user selected, `Change Password` clicked
1. Check the form title.
2. Enter these passwords in New Password, leaving the field after each one: `short`, `alllowercase1`, `ALLUPPERCASE1`, `NoDigitsHere`.
3. Enter a valid password and a different Confirm Password.
4. Clear Confirm Password and leave the field.

Expected:
- **Title:** `Change Password for <username>`.
- **Fields:** `New Password` and `Confirm Password` have wider labels (160px) than the form above (120px), so their inputs start about 40px further right. This is the UI kit's layout, not a finding.
- **Buttons:** `Save Password` and `Cancel` on one line with a 12px gap, starting at the same left edge as `Update` and `Reset` above.
- **Step 2 messages:** `At least 8 characters`, `Must contain an uppercase letter`, `Must contain a lowercase letter` and `Must contain a digit`.
- **Step 3:** `Passwords do not match`.
- **Step 4:** `Password confirmation is required`.
- **Requests:** none are sent.

### ADM-08 Change a password
Data: writes
Pre: a `qa-` user selected
1. Enter a valid new password twice and click `Save Password`.

Expected:
- **Message:** `Password updated successfully`.
- **Form:** the password form closes.
- **Sign-in:** the user can sign in with the new password.

### ADM-09 Cancel password change and switch rows
Data: read-only
Pre: password form open with text typed
1. Click Cancel.
2. Open the form again and click another row.

Expected:
- Cancel closes the form and clears it. Selecting another row also closes it.

### ADM-10 Delete asks for confirmation and cancel keeps the user (smoke)
Data: read-only
Pre: on Admin Users
1. Click the delete button on a row.
2. Click Cancel.

Expected:
- **Confirm dialog:** titled `Confirm Delete`, reading `Delete user "<username>"? This cannot be undone.`, with a red Delete button and Cancel.
- **Focus:** the dialog opens without focus on Delete, so pressing Enter right away does not delete.
- **After Cancel:** nothing is deleted.

### ADM-11 Delete a user
Data: writes
Pre: a `qa-` user
1. Delete it and confirm.

Expected:
- **Message:** `User deleted`.
- **Table:** the row disappears.
- **Panel:** resets if that user was selected.

### ADM-12 Stale validation messages
Data: read-only
Pre: Create mode
1. Click Create with empty fields so that the errors show.
2. Click a row.

Expected:
- The errors disappear once the form is filled from the row.
- Known issue: they stay today. Report it only if it changes.
