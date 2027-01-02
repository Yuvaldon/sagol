# Sagol

Unit staffing and leave management web app. Vite + React 19 + TypeScript, layered (`src/<layer>/index.ts`).
The owner writes in Hebrew: answer in Hebrew. Code, identifiers and docs are in English. UI is Hebrew, RTL, light by default.

## Commands

- `npm run check`: typecheck, lint, layers, raw values, i18n, terms, unit tests (about 2 min). Must pass for every commit.
- `npm run build` · `npm run e2e` (two workers; desktop, mobile, RTL, axe) · `npm run dev` (port 5173)
- Commits are Conventional Commits. lefthook enforces one `src` layer per commit (`i18n` + `ui`, and `app` + `i18n`, may pair), types, lint and boundaries.

## Where things are (read only what the task needs)

- `docs/ROADMAP.md`: slice order and status. `docs/FEATURE_MAP.md`: the slice cards.
- `docs/ARCHITECTURE.md`: layers and current state. `docs/Design.md`: screens.
- `docs/DECISIONS.md` (large): read the index at the top, then only the entries you need
  (`grep -n "^## D-123" docs/DECISIONS.md`, then read from that line). Decisions win over habit.
- `docs/OPEN_ITEMS.md`: every `open` item targeted at the slice is in scope. `docs/schema.sql`: read the tables you touch.
- Slice and audit workflows: the `slice` skill and the `/audit` skill.

## Rules no tool checks

1. Layers talk only through each other's `index.ts`, via aliases (`@contracts`, `@domain`, ...).
2. No hardcoded values: strings → `i18n`, in the words of `src/i18n/he/terms.ts` (D-610); constants → `config`; entity names and vocabularies → `contracts`;
   colors and sizes → theme tokens; identities → environment.
3. No mock data outside test files. Never store what can be derived.
4. No bypasses: no code path skips validation or permission checks, in any mode.
5. Entity and column names come from `docs/schema.sql`. A model change updates `schema.sql`, `DECISIONS.md`
   and `contracts` together, in one commit, first in the slice.
6. No stubs and no dead controls: what is not built does not exist in a type or on screen (D-076).
7. No workarounds: a fix goes in the layer that owns it. Otherwise it becomes an open item with one target slice.
8. A choice not covered by `DECISIONS.md`: decide it yourself by these rules, the decisions and the product's
   direction, and record it. Product choices too: do not stop to ask the owner (D-170). Stop only for a credential
   or account only the owner holds, report it, and carry on with the rest.

9. A decision is not written in the interface (D-510). Who may, which day counts, when a state holds, what is counted,
   which sentence fits: it lives in `domain` or `logic`, with a test there, and `ui` asks and draws. `check:layers` sees
   imports only, so before every merge read the diff of `src/ui` for such a condition, move it, and say it was checked.
   **New work is built of the current parts, also inside an old screen** (D-586): `docs/Design.md`, "The parts to build from".
   `check:layers` refuses an old part to a file that did not stand on one.
10. A change to a screen is checked against the owner's rules (`docs/Design.md`, "The owner's rules for a screen", D-511)
   before he sees it. The pull request holds the result for each rule it touches, and how it was checked. What is not kept
   goes back to the work. What a screen shows is decided with him first: rule 8 does not cover it, and a thing he did not
   ask for is told to him before it joins a screen.

## Checking what the owner sees (D-508)

- The owner looks at staging, so every review of a screen starts from staging's commit of that moment, fetched anew:
  `git fetch origin staging`, `git worktree add --detach <dir> origin/staging`, `npm ci`, `VITE_APP_ENV=staging npm run dev`.
  Development mode (D-006), the pilot's scope, invented data. No copy is kept from one review to the next.
- Every finding and every picture names that commit in seven characters. It is the number at the end of the testing
  tools' menu on staging (D-507), so the owner can compare.
- Say what such a run cannot show: the Google sign-in, the server and its database, live updates, a real iPhone.
