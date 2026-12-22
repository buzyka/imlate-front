# Settings

Route `/settings` (menu: Settings). Branding assets and animation timings for the public tracking page. Every change here is visible on the tracking screens in the building, so run the `writes` cases on a test backend only.

### SET-01 Settings loads (smoke)
Data: read-only
Pre: signed in
1. Open Settings.

Expected:
- **Header:** the card is titled `Settings`, with the text `Manage tracking page branding and animation timings.` and a `Refresh` button.
- **Theme tab:** four asset cards:
  - `Favicon` (PNG);
  - `Logo background` (PNG, JPEG, WEBP);
  - `Welcome animation` (GIF);
  - `Goodbye animation` (GIF).
- **Each asset card:**
  - a preview, the `Accepted: ...` formats, and `Updated: ...` if the asset was changed;
  - a `Custom` (green) or `Default` (grey) tag;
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
- **Confirmation:** titled `Confirm Reset`, reading `Reset logo background to the default asset?`. Cancel changes nothing.
- **After confirming:** the message is `Asset reset`, the default preview returns, the tag becomes `Default` and Reset is disabled.

### SET-05 Timing limits
Data: read-only
Pre: on Settings
1. In the Welcome field, use the arrows and type values below 1.8 and above 60.

Expected:
- **Range:** values stay between 1.8 and 60.
- **Steps:** the arrows step by 0.1 and the value shows one decimal.

### SET-06 Save timings
Data: writes
Pre: test backend
1. Change both timings and click `Save timings`.
2. Reload the page.

Expected:
- **Message:** `Animation timings saved`.
- **After reload:** the new values are shown.
