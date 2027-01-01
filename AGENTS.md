# Working on imlate-front

Instructions for AI coding agents (and humans) working in this repository.

## Project

ImLate Administration: the admin panel of an RFID visitor-tracking system. Vue 3.5 + Element Plus 2.14 + Pinia + Vue Router, built with Vite 8, tested with Vitest 5, `@vue/test-utils` and `happy-dom`. Node 24 (`.nvmrc`).

- `npm run dev`: dev server. The backend URL comes from `.env.development`; override it locally in `.env.development.local` (git-ignored).
- `npm run check`: everything CI runs (ESLint, Stylelint, Prettier, tests with coverage, knip, build). It must pass before every commit.
- `npm run test:ci-speed`: the tests with coverage and a 1.25 s timeout. The CI runner is about 4x slower than a laptop, so a test that passes here stays under the 5 s CI limit.
- `npm run coverage:compare`: line coverage of the working tree against `origin/main`, with the CI gate (a drop of more than 0.1 points fails).
- Design system (reference, React): `Design System/`. Tokens: `Design System/tokens/` is the source of truth, copied to `src/assets/styles/tokens/` (see `README.md` → *Design tokens*).
- Manual test cases: `docs/manual-tests/`, one file per feature area plus a smoke checklist.
- Redesign backlog: `issues/` (local only, not in git). `issues/README.md` holds the plan, phases, decisions and definition of done.

## Workflow for the redesign

### Branches, commits, pull requests
- **One branch and one PR per phase**, named `redesign/phase-<n>-<name>` (e.g. `redesign/phase-1-foundation`), branched from the latest `main` (or stacked on the previous phase branch while that PR is open).
- **One commit per task.** Conventional message, short: `feat: <what>` / `refactor: <what>` / `test: <what>`, with the task number in the body (`Task 02`). Fixes found later in the phase go into that task's commit (`git commit --fixup` + `git rebase --autosquash`), so the history stays one commit per task.
- **The user commits, not the agent.** When a task is reviewed and fixed, the agent stages exactly the task's files (`git add <paths>`) and gives the user a short commit message. The agent does not run `git commit`, `git push` or open PRs unless the user explicitly asks. Wait for the commit before staging the next task, so each commit holds one task.
- Never stage `.env.development.local`, `issues/`, screenshots or coverage output.

### Tests and coverage, every time
Before staging anything (a task, a fixup, a review fix) and before saying a branch is ready to push:
1. `npm run check`.
2. `npm run test:ci-speed`. A timeout here means CI will time out: split the test (one mount of a view per test where possible; every mount stays alive until the test ends and makes the next one slower). Do not raise the timeout instead.
3. `npm run coverage:compare`. Line coverage must not drop by more than 0.1 points against `origin/main`; also look at the per-file table and cover the new branches in files whose coverage dropped.
4. Report the three results to the user with the staged files (tests passed, slowest test, coverage delta).
After the user pushes, check CI (`gh pr checks <n>` or `gh run list --branch <branch>`); if a job fails, read its log (`gh run view <id> --log-failed`) and fix it as above.

### Review per commit
After a task is implemented and `npm run check` passes, and **before** it is committed:
1. Start the `task-reviewer` agent (`.claude/agents/task-reviewer.md`) in a **fresh session**. Give it only the task text, the decisions the user made for it, and how to see the change (`git diff`). Do **not** pass your own conclusions, test results or verification notes: the point is an independent read.
2. Fix the findings that make sense. Tell the user what was fixed and what was rejected, and why.
3. Stage the task's files and give the user the commit message. The user commits.

### Review at the end of a phase
When the user has committed the last task of a phase, start **several independent agents in parallel, each in a fresh session**, against the whole phase (`git log main..HEAD`, `git diff main...HEAD`):
- `architecture-reviewer` (`.claude/agents/architecture-reviewer.md`): architecture, code quality, consistency across the phase's commits, tests, maintainability.
- `ui-tester` (`.claude/agents/ui-tester.md`): manual-tester pass through the running app in a browser against the UI kit. It covers every screen the phase touched plus a smoke test of the rest.

Give each one only the phase's task texts, the decisions, and the branch. Fix sensible findings, stage each fix with a `fixup! <task commit subject>` message for the user (or a clear note which task commit it belongs to), rerun `npm run check`, then report the phase to the user with the PR title and description.

### Definition of done (every task)
- `npm run check` passes on Node 24, and so do `npm run test:ci-speed` and `npm run coverage:compare` (see *Tests and coverage, every time*).
- Literals replaced by tokens in the touched files (`var(--il-*)` / `var(--el-*)`); new hex colours only in `src/assets/styles/tokens/`.
- New components, composables and features come with tests (component tests use `// @vitest-environment happy-dom`, see `src/components/FireAlarmControl.test.js`). CI fails the PR if line coverage drops by more than 0.1 points.
- Screenshots before and after at 1440×900 against the local backend, compared with the UI kit. For a task that must not change the look, also compare the computed styles of every element before and after.
- The task file in `issues/` records anything decided or found while implementing.
- A change to behaviour or copy updates the matching case in `docs/manual-tests/` in the same commit.

## Rules from the design system

Short version of `Design System/readme.md` → *AI implementation rules*:
- No hard-coded value that has a token: colours, radii, shadows, durations, widths and font sizes come from `var(--el-*)` / `var(--il-*)`. Element Plus owns `--el-*`; never redeclare them.
- Brand navy/orange on the Dashboard only. Blue is interaction. Semantic colours keep the fixed status mapping.
- One primary button per card. Destructive actions go through a confirm dialog.
- CRUD = table on the left and edit panel on the right. No modal editing.
- Feedback is `ElMessage` with the copy formulas (`Visitor updated`, `Failed to load visitors`). No "please" in validation, no em dashes, no `!`, no emoji.
- No new fonts, dark mode, `:active` styles, or gradients (except the Settings preview wash).
- Keep features the design system does not know yet: the fire alarm and form groups.
