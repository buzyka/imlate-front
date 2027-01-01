# Settings

Route `/settings` (menu: Settings). Branding assets and animation timings for the public tracking page, and the late-arrival time for the attendance report. Every change here is visible on the tracking screens in the building, so run the `writes` cases on a test backend only.

### SET-01 Settings loads (smoke)
Data: read-only
Pre: signed in
1. Open Settings.

Expected:
- **Header:** the card is titled `Settings`, with the text `Manage tracking page branding, animation timings and the late arrival time.` and a `Refresh` button. Two tabs: `Theme` (selected) and `Attendance`.
- **Theme tab:** four asset cards:
  - `Favicon` (PNG);
  - `Logo background` (PNG, JPEG, WEBP);
  - `Welcome animation` (GIF);
  - `Goodbye animation` (GIF).
- **Each asset card:**
  - a preview, the `Accepted: ...` formats, and `Updated: 21/09/2026, 17:41:22` (day first, 24-hour clock, whatever the browser language) if the asset was changed;
  - a `Custom` (green) or `Default` (grey) tag on the title line, at the same height on every card, however long the description;
  - `Upload`, and a `Reset` button that is disabled for default assets.
- **Below the cards:** `Animation Duration`, with `Welcome animation (seconds)` and `Goodbye animation (seconds)`.
- **Look:** matches the UI kit Settings screen (`ui_kits/admin/index.html#/settings`): a large `Settings` title, white cards with 16px rounded corners, previews on a soft blue-grey gradient. An asset card gets a soft shadow on hover and does not move.
- **If loading fails:** an error message `Failed to load theme settings`.
- **Known issue:** the console shows 404s for default theme images. Report them only if previews are broken.

### SET-02 Refresh
Data: read-only
Pre: on Settings
1. Click Refresh.

Expected:
- The data reloads with the button showing a spinner, and nothing else changes.

### SET-03 Upload a theme asset
Data: writes
Pre: test backend
1. Click Upload on `Logo background` and pick a PNG.

Expected:
- **Picker:** the file dialog offers only the accepted types.
- **After upload:**
  - the message is `Asset uploaded`;
  - the preview changes;
  - the tag becomes `Custom`, and `Updated:` shows the current time;
  - `Reset` becomes enabled.

### SET-04 Reset a theme asset
Data: writes
Pre: SET-03 done
1. Click Reset on that asset.
2. Click Cancel in the confirmation.
3. Click Reset again and confirm.

Expected:
- **Confirmation:** titled `Confirm Reset`, reading `Reset logo background to the default asset?`, without focus on Reset. Cancel changes nothing.
- **After confirming:** the message is `Asset reset`, the default preview returns, the tag becomes `Default` and Reset is disabled.

### SET-05 Timing limits
Data: read-only
Pre: on Settings
1. In the Welcome field, use the arrows and type values below 1.8 and above 60.
2. Type `2,5` and press Tab.
3. Type letters, or clear the field, and press Tab.
4. Optional: set the browser language to German (Chrome Settings → Languages, move German to the top, relaunch) and open Settings again.

Expected:
- **Range:** values stay between 1.8 and 60.
- **Steps:** the arrows step by 0.1 and the value shows one decimal with a dot (`1.8`, `60.0`).
- **Comma:** `2,5` becomes `2.5`.
- **Letters or empty:** letters are dropped; an empty field goes back to `1.8` on Tab, so nothing saves as 0.
- **German browser:** the fields still show `1.8`, not `1,8`.

### SET-06 Save timings
Data: writes
Pre: test backend
1. Change both timings and click `Save timings`.
2. Reload the page.

Expected:
- **Message:** `Animation timings saved`.
- **After reload:** the new values are shown.

### SET-07 Late arrival time
Data: read-only
Pre: on Settings
1. Click the `Attendance` tab.

Expected:
- A card `Late arrival` with the text `The first sign-in of the day after this time counts as late in the attendance report.`, a `Late after` field (`09:00` unless changed, placeholder `HH:MM`) with a clock button (`Choose time`) inside it, and a `Save time` button.
- **Save time** is disabled until the time is changed to another valid one.
- **If loading fails:** an error message `Failed to load the late arrival time`; the field shows `09:00`, and `Save time` can save it.

### SET-08 Save the late arrival time
Data: writes
Pre: on Settings → Attendance, on a test backend
1. Set `Late after` to `09:15` and click `Save time`.
2. Open Reports → Attendance Report.

Expected:
- **Step 1:** the message `Late arrival time saved`. After a reload of the page the field still shows `09:15`.
- **Step 2:** the `Late arrivals` hint reads `After 09:15`, the legend reads `after 09:15`, and only first sign-ins after 09:15 are amber.
- Set the time back to what it was afterwards.

### SET-09 A wrong late arrival time is refused
Data: read-only (nothing is sent)
Pre: on Settings → Attendance
1. Type `25:99` in `Late after`, press Enter, then leave the field.
2. Type `24:00`, then `12:60`, then `9:5x`, leaving the field each time.
3. Clear the field and leave it.
4. Click the clock button, scroll the hours, then click `Cancel`.
5. Click the clock button again, pick a time with the mouse and click `OK`.

Expected:
- **Step 1:** the field keeps `25:99` with a red border and the error `Enter a time between 00:00 and 23:59` under it. It never turns into another time (such as `02:39`). `Save time` stays disabled and no request is sent.
- **Step 2:** the same error each time.
- **Step 3:** the error `Late after is required`; `Save time` stays disabled.
- **Step 4:** the panel opens under the field on the saved time (or the typed one, if it is valid). After `Cancel` the field still shows what was typed.
- **Step 5:** the field takes the picked time, the error goes away, and `Save time` is enabled.
- A time typed with one hour digit (`7:35`) is accepted and shown as `07:35`. `00:00` and `23:59` are accepted.
- **Panel on an invalid time:** with `25:99` typed, the clock button opens the panel on the saved time; `OK` without scrolling puts that time in the field.
- **Server refusal** (needs a backend that refuses the time, or a request intercepted to answer 400): its message is shown under the field (not as a pop-up message) and `Save time` stays disabled until the time is edited.
