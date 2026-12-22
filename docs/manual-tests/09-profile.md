# Profile

Route `/profile`, opened by clicking the user name in the topbar. The signed-in user's details and their own password.

### PROF-01 Profile shows the signed-in user (smoke)
Data: read-only
Pre: signed in
1. Click the user name in the topbar.

Expected:
- **Details card:** titled `My Profile`, showing Username, Name, Surname and Role for the signed-in account.
- **Security card:** titled `Security`, with a `Change Password` button.
- **Width:** the content is no wider than 560px.
- **Look:** matches the UI kit Profile screen (`ui_kits/admin/index.html#/profile`): two white cards with 16px rounded corners and a soft shadow, labels right-aligned next to the fields, the details greyed out (read-only).
- **Menu:** no menu item is active.

### PROF-02 Change password validation
Data: read-only
Pre: on Profile, `Change Password` clicked
1. Leave both fields empty and click Save.
2. Enter these passwords in New Password, leaving the field after each one: `short`, `alllowercase1`, `ALLUPPERCASE1`, `NoDigitsHere`.
3. Enter a valid password and a different Confirm Password.

Expected:
- **Empty fields:** `Password is required` and `Password confirmation is required`.
- **Step 2 messages:**
  - `Password must be at least 8 characters`;
  - `Password must contain at least one uppercase letter`;
  - `Password must contain at least one lowercase letter`;
  - `Password must contain at least one digit`.
- **Step 3:** `Passwords do not match`.
- **Requests:** none are sent.

### PROF-03 Cancel
Data: read-only
Pre: password form open with text typed
1. Click Cancel.

Expected:
- The form closes and clears. `Change Password` shows again.

### PROF-04 Change own password
Data: writes
Pre: signed in as a throw-away `qa-` user (create it with ADM-04), never your real account
1. Enter a valid new password twice and click Save.
2. Log out and sign in with the new password.

Expected:
- **Message:** `Password updated successfully`.
- **Form:** closes.
- **Sign-in:** the new password works and the old one is rejected.
