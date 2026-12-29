# Authentication

Route `/admin/login`. Session tokens live in `localStorage` (`access_token`, `refresh_token`, `user`).

### AUTH-01 Sign in with valid credentials (smoke)
Data: read-only
Pre: logged out, on `/admin/login`
1. Check that the Username field has focus and the Login button is disabled.
2. Type the username, then the password.
3. Click Login.

Expected:
- **Step 1:** the Username field shows the indigo focus ring without being clicked.
- Login turns enabled once both fields have text, and shows a spinner while it waits.
- The app opens the Dashboard (`/admin/`) with the sidebar and topbar.
- The topbar shows the user's name and surname (or the username if those are empty).

### AUTH-02 Enter submits the form
Data: read-only
Pre: logged out
1. Fill in both fields and press Enter in the Password field.

Expected:
- Same as AUTH-01.

### AUTH-03 Wrong password shows an error (smoke)
Data: read-only
Pre: logged out
1. Enter a valid username and a wrong password, then click Login.

Expected:
- An error message: `Incorrect username or password.`
- You stay on the login page and the fields keep their values.

### AUTH-04 Empty fields cannot be submitted
Data: read-only
Pre: logged out
1. Without typing, click or Tab from Username to Password and back.
2. Leave one or both fields empty and press Enter.
3. Type in a field and then clear it.

Expected:
- **Untouched form:** no `required` errors while moving between the empty fields.
- Login stays disabled and no request is sent.
- A cleared field shows `Username is required` or `Password is required` as soon as it is empty; it goes away when you type again.

### AUTH-05 Deep link redirects through login
Data: read-only
Pre: logged out
1. Open `/admin/reports` directly.
2. Sign in.

Expected:
- Step 1 lands on `/admin/login?redirect=/reports`.
- After signing in, the app opens Reports, not the Dashboard.

### AUTH-06 Sign out (smoke)
Data: read-only
Pre: signed in
1. Click Logout in the topbar.

Expected:
- The browser opens `/admin/login`.
- The four `localStorage` keys (`access_token`, `refresh_token`, `access_expires_at`, `user`) are gone.
- **Back:** the browser Back button does not show the previous screen or its data, not even for a moment from the browser cache; it lands on the login page (`/admin/login?redirect=...`). Protected routes opened directly redirect to login too.

### AUTH-07 Signed-in user is kept away from the login page
Data: read-only
Pre: signed in
1. Open `/admin/login`.

Expected:
- The app redirects to the Dashboard.

### AUTH-08 Session survives a reload
Data: read-only
Pre: signed in, on any screen
1. Reload the page.

Expected:
- The same screen opens, still signed in.

### AUTH-09 Sign-out in another tab
Data: read-only
Pre: signed in, the app open in two tabs
1. Log out in tab A.
2. Switch to tab B and click a menu item.

Expected:
- Tab B ends up on the login page and does not show data.

### AUTH-10 Server unreachable
Data: read-only
Pre: signed in
1. In DevTools → Network, set the throttling to Offline.
2. Open Visitors.
3. Go back online.

Expected:
- A warning: `Connection problem. Retrying...`. A single message, not one per request.
- After reconnecting, the screen loads without a reload.

### AUTH-11 Login fails without a server message
Data: read-only
Pre: signed out, on the login page
1. In DevTools → Network, set the throttling to Offline (or block the login request URL).
2. Enter any username and password and click Login.
3. Go back online.

Expected:
- An error message `Failed to log in`. Never the raw `Network Error` or `Request failed with status code ...`.
- The form stays filled and the Login button is enabled again.

### AUTH-12 Login matches the UI kit
Data: read-only
Pre: logged out, 1440×900, the UI kit open at the same size (`ui_kits/admin/index.html` without a hash shows Login)
1. Compare the login page with the kit.

Expected:
- **Card:** 400px wide, centred on a white page, large rounded corners (16px), soft slate shadow, no sidebar or topbar.
- **Header:** the 64px app icon above `ImLate Control Panel` (22px, semibold).
- **Fields:** labels above the fields with a red asterisk, placeholders `admin` and `••••••••`, a 1px grey border on each field, the eye icon to show the password once it has text.
- **Button:** full-width primary `Login`, pale until both fields have text.
