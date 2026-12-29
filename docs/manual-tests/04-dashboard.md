# Dashboard

Route `/`. A welcome page with links to the documentation. White background, brand navy and orange (the only screen that uses them).

### DASH-01 Dashboard loads with links (smoke)
Data: read-only
Pre: signed in
1. Open `/` (or click the logo).

Expected:
- **Heading:** the eyebrow `IMLATE ADMINISTRATION`, the title `Registration system.`, and a welcome line with the user's name.
- **Buttons:** `Getting Started` (orange) and `Documentation` (outline).
- **Cards:** three feature cards, `Getting Started`, `Admin Panel` and `Tracking point`.
- **Links:** each button and card opens the matching imlate.buzyka.com page in a new tab.

### DASH-02 Hover states
Data: read-only
Pre: on the Dashboard
1. Hover each button and card.

Expected:
- Buttons darken (orange) or fill (outline). Cards lift slightly with a stronger shadow.
- No opacity fades.

### DASH-03 Narrow screens
Data: read-only
Pre: on the Dashboard
1. Resize to 900px, 768px and 700px.

Expected:
- **900px:** the hero stacks; the logo goes below the text.
- **768px and below:** the text keeps a 20px gap from the sidebar.
- **Known issues** (task 07), report them only if they get worse:
  - at 1440×900 the page scrolls by about 32px;
  - at 700px the hero buttons overflow by about 22px.
