# App shell

The sidebar, topbar, Help popover and page frame shown on every signed-in screen.

### SHELL-01 Menu navigates to every screen (smoke)
Data: read-only
Pre: signed in
1. Click Visitors, Admin Users, Reports and Settings in turn.
2. Click the logo.

Expected:
- **Menu items:** in this order, text only, no icons.
- **Routes:** each opens its screen (`/users`, `/admin-users`, `/reports`, `/settings`). The logo opens the Dashboard (`/`).
- **Active item:** blue text and a 2px blue line on its right edge. No item is active on the Dashboard or Profile.
- **Links:** each item is a link: hovering shows its URL in the browser status bar, and Cmd/Ctrl+click opens the screen in a new tab.
- **Errors:** none in the console.

### SHELL-02 Page frame
Data: read-only
Pre: signed in, 1440×900
1. Open each screen.

Expected:
- **Dashboard:** white.
- **Visitors, Admin Users, Reports, Settings and Profile:** sit on the grey wash, with 20px between the content and the sidebar and topbar.
- **Scrolling:**
  - the page itself never scrolls, only the content area below the topbar;
  - there is no second vertical scrollbar;
  - a screen that fits in the window does not scroll;
  - scroll down on a long screen (Visitors), then open another screen from the menu: it opens at the top.

### SHELL-03 Topbar
Data: read-only
Pre: signed in
1. Look at the topbar.
2. Click the user name.

Expected:
- **Size:** the bar is 36px tall, with a hairline bottom border.
- **Contents:** Fire Alarm, the user name and Logout, on the right, 12px apart.
- **User name:** opens Profile (`/profile`).

### SHELL-04 Help popover opens with versions and links (smoke)
Data: read-only
Pre: signed in
1. Click Help at the bottom of the sidebar.
2. Hover each link tile.
3. Click outside the popover.
4. Open it again with Enter on Help and press Esc. Open it once more, Tab to Fire Alarm and press Esc.

Expected:
- **Popover:** 320px wide, opens to the right of Help.
- **Text:** `About ImLate`, then the description `Student attendance and visitor registration system. ...`.
- **Versions:** `UI version: <x>` and `Server: <y>`. While the server version loads, it shows `loading...`.
- **Link tiles:** two, `Documentation` and `Getting Started`, each with an icon. Each opens imlate.buzyka.com in a new tab.
- **Tile hover:** a blue border and a soft shadow.
- **Closing:** clicking outside closes the popover. Esc on Help (or on a link tile) closes it too and keeps focus on Help, with its ring. Esc while focus is elsewhere (Fire Alarm) leaves Help open: it is for that control.
- **Link tiles from the keyboard:** the popover sits at the end of the page, so Tab reaches the tiles only after the page content. A focused tile shows the 2px blue ring.

### SHELL-05 Help when the server version fails
Data: read-only
Pre: signed in, the backend's `/version` failing (DevTools → Network → block the request URL)
1. Open Help.

Expected:
- `Server: unavailable`.
- No error toast.

### SHELL-06 Matches the UI kit
Data: read-only
Pre: signed in, 1440×900, UI kit open in a second window at the same size
1. Compare the sidebar, topbar and Help popover with the kit.

Expected:
- **Sidebar:** 180px wide, logo full width, 56px menu items, Help at the bottom.
- **Topbar:** 36px tall.
- **Fonts and colours:** the system sans-serif font everywhere, including buttons and inputs. Grey text tones and the blue are the same as the kit's.
- **Inputs and selects** (text, select, autocomplete, date): a 1px grey border at rest, an indigo ring on hover and a stronger indigo ring on focus, as in the kit. A disabled field keeps its light grey border without a ring; a field with a validation error keeps a red border on hover and focus.

### SHELL-07 Narrow screens
Data: read-only
Pre: signed in
1. Resize the window to 900px, 768px and 700px wide, and open each screen.

Expected:
- **Layout:**
  - the sidebar and topbar stay in place;
  - table headers wrap between words, never inside one: at 1000px and below the Fire list `Name` and `Surname` headers show the whole word with the sort arrows below; at 1000px the Fire list has no sideways scroll, below 900px it scrolls inside its frame;
  - two-column screens (Visitors, Admin Users) stack into one column at 900px and below;
  - Reports filters wrap.
- **Overflow:** no content is hidden under the sidebar. A horizontal scrollbar on the page is a finding (wide tables and the attendance grid scroll inside their own frame).

### SHELL-08 Keyboard
Data: read-only
Pre: signed in
1. Press Tab from the top of the page.

Expected:
- Focus moves through the logo, the four menu items, Help, Fire Alarm, the user name, Logout, and then the page content, with a visible focus ring.
- **Menu items and Help:** a 2px blue ring inside the item. Enter on a menu item opens its screen.
- **Logo:** a 2px blue ring inside the logo area, not the browser's default outline.
- **Fire Alarm, the user name, Logout:** a 2px blue ring around the button, not Element Plus's faint light ring (all three white while the alarm is on, see FIRE-06). The same ring on every Element Plus button on the screens (for example `CSV`, `PDF`, `Apply filters`).
- **Dialogs:** Tab to the close `×` of any dialog, including the confirm dialogs (for example the delete confirm on Visitors): a 2px blue ring around the icon.
- **Clicking** a menu item with the mouse shows no ring.
