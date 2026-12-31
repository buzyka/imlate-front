# Manual test cases

Step-by-step checks for every feature of ImLate Administration. Use them:
- before a release or after a redesign phase (full run);
- after any change to a screen (that screen's file plus the [smoke checklist](#smoke-checklist));
- as the script for the `ui-tester` agent (`.claude/agents/ui-tester.md`).

| File | Area |
| --- | --- |
| [01-auth.md](01-auth.md) | Login, logout, session, redirects |
| [02-shell.md](02-shell.md) | Sidebar, topbar, Help, page frame, narrow screens |
| [03-fire-alarm.md](03-fire-alarm.md) | Fire alarm button, dialog and red bar |
| [04-dashboard.md](04-dashboard.md) | Dashboard (home) |
| [05-visitors.md](05-visitors.md) | Visitors: list, search, create, edit, image, RFID, manual track, delete |
| [06-admin-users.md](06-admin-users.md) | Admin Users: list, search, create, edit, password, delete |
| [07-reports.md](07-reports.md) | Reports: filters with Apply and chips, Fire list, sorting, pagination, Attendance Report, iSAMS Sync Log |
| [08-settings.md](08-settings.md) | Settings: theme assets, animation timings |
| [09-profile.md](09-profile.md) | Profile: details, change own password |

## Setup
- **App:** `npm run dev` (Node 24), or the build under test. The backend URL comes from `.env.development` or `.env.development.local`.
- **Backend:** a local or test instance with some visitors, at least two admin users, and today's visits if you want the Reports table filled.
- **Account:** ask the team for an `admin` account for that backend. Never write passwords into these files, tickets or screenshots.
- **Browser:** latest Chrome, 1440×900, in a fresh profile or incognito window, so each run starts logged out. Keep DevTools → Console open: any red error is a finding.
- **Design reference:** the UI kit at `Design System/ui_kits/admin/index.html`. Serve it with `cd "Design System" && python3 -m http.server 8766`, then open `http://127.0.0.1:8766/ui_kits/admin/index.html`. Add `#/users`, `#/reports` and so on to the URL to open a screen directly.

## How a case is written
```
### VIS-07 Create a visitor            <- ID and title
Data: writes                           <- read-only | writes | building-wide
Pre: signed in, on /users              <- preconditions
1. Step
2. Step
Expected:
- What must be true afterwards
```

- **ID:** area prefix plus number (`AUTH`, `SHELL`, `FIRE`, `DASH`, `VIS`, `ADM`, `REP`, `SET`, `PROF`). Never reuse an ID; mark removed cases as `Removed` instead of deleting them.
- **Data:**
  - `read-only` is safe anywhere.
  - `writes` changes data. Run it only on a test backend, and use records named `QA ...` so you can find and remove them.
  - `building-wide` affects the real building (fire alarm). Run it only on a disposable test backend, and only with the team's OK.
- **Smoke:** cases marked **(smoke)** form the short pass below.

## Recording a run
Copy the smoke checklist (or a whole file's case list) into the PR or ticket and mark each case:
- **pass**;
- **fail**, with the steps that differed, a screenshot and the console output;
- **blocked**, with the reason;
- **skipped**, with the reason.

Note the commit, the backend and the browser you ran on.

## Smoke checklist
- [ ] AUTH-01 Sign in with valid credentials
- [ ] AUTH-03 Wrong password shows an error
- [ ] AUTH-06 Sign out
- [ ] SHELL-01 Menu navigates to every screen
- [ ] SHELL-04 Help popover opens with versions and links
- [ ] FIRE-01 Fire Alarm dialog opens and cancels
- [ ] DASH-01 Dashboard loads with links
- [ ] VIS-01 Visitors list loads
- [ ] VIS-02 Search narrows the list
- [ ] VIS-05 Selecting a row fills the form
- [ ] VIS-15 Manual track dialog opens and cancels
- [ ] VIS-18 Delete asks for confirmation and cancel keeps the visitor
- [ ] ADM-01 Admin users list loads
- [ ] ADM-03 Create form validation
- [ ] ADM-10 Delete asks for confirmation and cancel keeps the user
- [ ] REP-01 Reports loads (table or empty state)
- [ ] REP-03 Filters wait for Apply
- [ ] ATT-01 Attendance Report shows the week matrix
- [ ] SYNC-01 iSAMS Sync Log loads (entries or empty state)
- [ ] REP-04 Grade and form group filters exclude each other
- [ ] SET-01 Settings shows the four theme assets and timings
- [ ] PROF-01 Profile shows the signed-in user

## Keeping the cases current
A change that alters behaviour or copy updates the matching case in the same commit (see `AGENTS.md` → Definition of done). Redesign tasks change the look but not the behaviour. Cases describe behaviour and copy; "matches the UI kit" lines describe the target look.
