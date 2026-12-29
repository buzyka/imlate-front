# Fire alarm

The Fire Alarm button in the topbar switches the building-wide alarm mode. When the alarm is on, the topbar turns red on every admin screen. The state is checked every 10 minutes and on sign-in.

**Activating the alarm is `building-wide`.** Run FIRE-03 to FIRE-05 only on a disposable test backend, with the team's OK. On any other backend, check the red bar with FIRE-06 instead.

### FIRE-01 Fire Alarm dialog opens and cancels (smoke)
Data: read-only
Pre: signed in, alarm off
1. Click Fire Alarm (red outline button).
2. Look at the dialog.
3. Click Cancel.
4. Open it again and close it with the X.

Expected:
- **Dialog:**
  - the title is `Select Fire Alarm Duration`, and the text reads `Choose how long the alarm mode should stay active.`;
  - the duration select offers `1 hour`, `2 hours`, `3 hours` and `5 hours`;
  - `Activate Fire Alarm` is disabled until a duration is picked;
  - clicking outside the dialog does not close it.
- **After closing:** Cancel and X close it with no request sent, and the alarm stays off.
- **Reopening:** the select is empty again.

### FIRE-02 Duration must be chosen
Data: read-only
Pre: dialog open
1. Pick `2 hours`, then check the button.

Expected:
- `Activate Fire Alarm` becomes enabled. Cancel without activating.

### FIRE-03 Activate the alarm
Data: building-wide
Pre: disposable backend, signed in, alarm off
1. Open the dialog, pick `1 hour` and click `Activate Fire Alarm`.

Expected:
- **Message:** `Fire alarm activated`. The dialog closes.
- **Topbar:** turns red, with a warning icon and `Fire alarm is active` on the left. The user name is white and Logout stays readable.
- **Button:** Fire Alarm turns solid dark red, with a pressed look.

### FIRE-04 The alarm is visible everywhere and after a reload
Data: building-wide
Pre: FIRE-03 done
1. Open every screen, reload, and sign in from a second browser.

Expected:
- The red bar shows on every screen and in the second browser.

### FIRE-05 Deactivate the alarm
Data: building-wide
Pre: alarm on
1. Click Fire Alarm.

Expected:
- **No confirmation:** the alarm switches off at once.
- **Message:** `Fire alarm deactivated`.
- **Topbar:** turns white again and the button goes back to the red outline.

### FIRE-06 Red bar without touching the backend
Data: read-only
Pre: signed in
1. In the DevTools console, run:
   `document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('fireAlarm').$patch({ enabled: true })`
2. Check the bar at 1440px and at 560px wide.
3. Press Tab until Fire Alarm has focus, then Tab to the user name and Logout.
4. Reload the page to restore the real state.

Expected:
- **Bar:** red, with `Fire alarm is active` in white, a white user name, and Logout readable.
- **Step 3:** Fire Alarm, the user name and Logout show a 2px white focus ring (blue would not show on the red bar).
- **At 560px:** the text is cut off with `…` and does not wrap; the bar stays 36px tall.

### FIRE-07 Activation fails
Data: read-only
Pre: dialog open, the save request blocked in DevTools (or the backend down)
1. Pick a duration and click `Activate Fire Alarm`.

Expected:
- An error message (`Failed to activate fire alarm` or the server's text).
- The dialog stays open and the bar stays white.
