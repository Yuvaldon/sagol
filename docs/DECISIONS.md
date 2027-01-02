# Sagol — Decision Log

Every architectural or product decision that shapes code is recorded here. A decision is
changed only by adding a new entry that supersedes it, never by editing history.
Format: `D-NNN — title` · date · status · decision · reason.

## Index

Navigation only (D-062): the entries below are the decisions. Every new entry adds its row
here in the same commit. When a later entry supersedes, amends, refines or extends an
earlier one, the earlier row's last column gets the new id. Entry bodies are never edited.

Layers: `contracts`, `domain`, `config`, `data`, `logic`, `ui`, `app`, `backend` (phase 8
track), `tooling`, `docs`. `all` = every code layer. A row lists every layer the decision
affects. Status is `accepted` unless marked. Changed by: sup = supersedes (in part),
am = amends, ref = refines, ext = extends.

| Id | Topic | Layers | Changed by |
|----|-------|--------|------------|
| D-001 | One person entity: every user is a soldier | contracts, data, backend | |
| D-002 | Command rank is the single user-defined level | contracts, domain, ui | ext D-029; ref D-095 |
| D-003 | Permissions are data: roles, rank bindings, grants | contracts, domain, data, logic, backend | sup D-028 (scope); ref D-040, D-053, D-056, D-060 |
| D-004 | System administrator is a grant, not a flag | domain, data, backend | ref D-059, D-079 |
| D-005 | Production bootstrap and account linking | contracts, domain, data, app, backend, ui | ref D-030; ref D-148, D-149; ref D-207, D-208; ref D-251; sup D-445 |
| D-006 | Development mode is the real system with a local identity | app, data, tooling | ref D-086; ref D-507; ref D-508 |
| D-007 | Pure layer `domain` | domain, data, logic, tooling | am D-035; ref D-203 |
| D-008 | Server-authoritative data layer | data, backend | ref D-090; ref D-201 |
| D-009 | Unit hierarchy: `parent_id` only, derived ancestry | contracts, domain, data, backend | |
| D-010 | Memberships are time-bounded rows | contracts, domain, data, backend | ref D-097 |
| D-011 | Multi-tenant from day one | contracts, data, backend | |
| D-012 | Leaves: whole days, overlaps, availability by union | contracts, domain, data, ui | ext D-032, D-049; ref D-070; ref D-111; ref D-355; ref D-436; ref D-544 |
| D-013 | Approval behavior | domain, data, logic, ui | ref D-041, D-063, D-064; ext D-049; ref D-114, D-115; ref D-117, D-121; ref D-355 |
| D-014 | Availability rules | contracts, domain, data, logic, ui | ext D-031; ref D-047, D-071, D-073; ref D-139, D-140, D-141; ref D-145 |
| D-015 | Tag categories with selection mode | contracts, domain, ui | ref D-065; ref D-130; ref D-260; ref D-285; ref D-546 |
| D-016 | Notion-like custom properties | contracts, domain, data, ui | ref D-065; ref D-176, D-177 |
| D-017 | Soft delete and audit columns | contracts, data, backend, ui | ref D-088, D-098 |
| D-018 | Sensitive fields in `soldier_private` | contracts, data, backend | ref D-096, D-102; ref D-153 |
| D-019 | Derived state is never stored | all | ref D-258; ref D-352 |
| D-020 | Contracts hold Zod schemas | contracts, config, data, logic, ui | ref D-074 |
| D-021 | Local adapter uses IndexedDB (Dexie) | data | |
| D-022 | Initial data through import/export, no mock data | data, ui | am D-033; ref D-050, D-171; ref D-261 |
| D-023 | Single-screen workspace, view state in URL | logic, ui | ref D-074, D-092, D-103, D-108; ref D-112, D-115; ref D-119, D-120; ref D-132; am D-332; ref D-384; ref D-482 |
| D-024 | First designed component | ui | ref D-077; ref D-545 |
| D-025 | i18n keys and theme tokens inside UI sessions | ui, tooling | ref D-075; ext D-359 |
| D-026 | Libraries | all | ext D-034, D-077, D-080 |
| D-027 | Backend target (superseded) | backend | sup D-200 |
| D-028 | Unified scope model with relative anchors | contracts, domain, data, backend | ref D-053, D-054, D-055 |
| D-029 | Effective seniority with personal overrides | contracts, domain, backend | ref D-057 |
| D-030 | Account linking without email | contracts, domain, data, ui, backend | ref D-066, D-069; ref D-148, D-149; ref D-163; sup D-445; ref D-447 |
| D-031 | Availability rules: grouping, global scope, priority | contracts, domain, ui | ref D-067 (canonical population), D-071, D-072; ref D-139, D-140 |
| D-032 | User-managed leave types; availability is a partition | contracts, domain, ui | ref D-070; ref D-111, D-113; ref D-134; ref D-347 |
| D-033 | Simple first-run setup wizard | ui | ref D-180; ref D-261, D-262 |
| D-034 | Icons: lucide-react, semantic icon keys | ui | ref D-113 |
| D-035 | domain may import `@internationalized/date` | domain, tooling | am D-061 (tests) |
| D-036 | Type assertions only in adapters and tests | all, tooling | ext D-135 |
| D-037 | Node 24 LTS and exact dependency versions | tooling | |
| D-038 | Contract field names are schema column names | all | |
| D-039 | Schema drift test lives in contracts | contracts, tooling | |
| D-040 | Valid permission combinations | contracts, domain, ui | ext D-478 |
| D-041 | Settings defaults | contracts, data | ref D-064; ref D-115; ref D-121; ref D-384 |
| D-042 | Date and time representation in contracts | contracts, domain | |
| D-043 | Open items live in one file | docs | ref D-075 |
| D-044 | Ids of new rows are generated by the caller | contracts, data, logic | ref D-351 |
| D-045 | Command input conventions | contracts, data, logic | am D-087; ref D-101; am D-123; ref D-130 |
| D-046 | Error model (`Result`, `AppError` codes) | contracts, data, logic, ui | ref D-068, D-090; ref D-138 |
| D-047 | Soft-rule acknowledgment protocol | contracts, domain, data, ui | ref D-073; ref D-114; ref D-117; ref D-142 |
| D-048 | Auth and session contracts | contracts, data, logic, app | ref D-076, D-083 |
| D-049 | Leave command set | contracts, domain, data | ref D-063, D-064; ref D-117, D-118; am D-123 |
| D-050 | Import and export | contracts, data | ref D-171 |
| D-051 | Phase audits are separate, read-only sessions | docs | am D-078; ref D-126; ref D-154; ref D-170 |
| D-052 | Next-session model and effort recommendation | docs | ref D-075; sup D-154 |
| D-053 | What a permission scope covers (policy targets) | domain, data, backend | ref D-083, D-089, D-096; ref D-159; am D-502 |
| D-054 | Policy unit = primary membership today | domain, backend | ref D-105 |
| D-055 | Unresolvable anchors give an empty scope | domain, backend | |
| D-056 | Only active, linked soldiers hold permissions | domain, backend | ref D-098 |
| D-057 | Subject rank constraints with missing ranks | domain, backend | ref D-157 |
| D-058 | What counts as an active permission source | domain, backend | |
| D-059 | Access-manager invariant (no lockout) | domain, data, backend | ref D-156, D-158 |
| D-060 | No privilege escalation | domain, data, backend | ext D-156 |
| D-061 | domain tests may import vitest | domain, tooling | ext D-074 |
| D-062 | Decision index; read rule unchanged | docs | sup D-081 (read rule); sup D-128 (the rest) |
| D-063 | Leave state machine and its permissions | domain, data, logic, ui, backend | ref D-114; ref D-117, D-118; ref D-124; am D-555 |
| D-064 | Editing a leave and its approval | domain, data, logic, ui, backend | ref D-117, D-119; ref D-123 |
| D-065 | Property values, options and tag selection | domain, data, logic, ui, backend | ref D-130; ref D-176; ref D-186 |
| D-066 | Account-link matching and personal ids | domain, data, ui, backend | ref D-069; ref D-149; sup D-445; ref D-446 |
| D-067 | Filter semantics and canonical form | domain, data, logic, ui, backend | ref D-104, D-105; ref D-131; ref D-147; ref D-381 |
| D-068 | Schema issue mapping | domain, data, logic | |
| D-069 | `personal_id` is the military personal number | contracts, domain, data, ui, backend | |
| D-070 | Availability of a soldier on a day | domain, data, logic, ui, backend | ref D-133, D-134 |
| D-071 | Rule targets, populations and thresholds | domain, data, logic, ui, backend | |
| D-072 | Rule groups, priority and conflicts | domain, data, logic, ui, backend | |
| D-073 | Leave changes and rule enforcement | domain, data, logic, ui, backend | ref D-137, D-142; ref D-146 |
| D-074 | Config vocabularies (env, palette, breakpoints, views, URL, storage, dates) | config, data, logic, ui, app, tooling | ref D-092, D-103, D-104; ref D-112; ref D-132; ref D-185; am D-463 |
| D-075 | Vertical slices: one session = one slice, one commit = one layer | all, tooling, docs | ref D-093, D-100; ref D-126; sup D-127 (layer order); ref D-154; ext D-359 |
| D-076 | The adapter grows by slice; no stubs, no dead controls | contracts, data, logic, ui, app, backend | ref D-085; ref D-152; ref D-215; ref D-351, D-356 |
| D-077 | Visual direction: Stone 3, self-hosted Heebo | ui, tooling | ref D-108; ref D-111; sup D-453, D-454 |
| D-078 | Audits follow milestones | docs | am D-284 |
| D-079 | The bootstrap owner role holds every valid permission pair | data, backend | |
| D-080 | `fake-indexeddb` for data tests | data, tooling | |
| D-081 | Start-of-session reading follows the slice | docs | sup D-154 |
| D-082 | Go-live before completion features | data, backend, docs | |
| D-083 | One source of the current time: `TimeSource` | contracts, data, logic, app, tooling | ref D-107 |
| D-084 | Domain validates the organization time zone | domain, data, logic, ui | |
| D-085 | The `can` hint moves to V1, computed by the adapter | contracts, data, logic, ui, backend | ref D-091 |
| D-086 | V0 setup choices: dev env file, local bootstrap, time-zone picker, unsupported modes | tooling, data, ui, app | sup D-207 (unsupported modes) |
| D-087 | A moved unit lands last among its new siblings | contracts, data, backend | |
| D-088 | Archiving units and levels | contracts, domain, data, ui, backend | ref D-095, D-099; ref D-113 |
| D-089 | Permissions of the unit commands | domain, data, logic, ui, backend | |
| D-090 | The order of checks inside a command | data, backend, docs | ref D-114; ref D-117 |
| D-091 | The `can` hint: `session.can(checks)` | contracts, domain, data, logic, ui, backend | ref D-107; ref D-122 |
| D-092 | The units drawer: fields, moving, URL, surface | config, logic, ui | ext D-094; ref D-108; ext D-113; ref D-278; am D-332 |
| D-093 | A new issue code lands after its message | contracts, ui, docs | sup D-127 |
| D-094 | The soldiers drawer: sections, fields, search | config, logic, ui | ref D-116; ref D-153 |
| D-095 | Command ranks: order by seniority, archive refused while held | contracts, domain, data, logic, ui, backend | |
| D-096 | Permissions of the roster commands | domain, data, logic, ui, backend | ref D-102; ref D-130 |
| D-097 | Changing a soldier's membership | domain, data, logic, ui, backend | |
| D-098 | Archiving a soldier | data, ui, backend | ref D-124; ref D-371 |
| D-099 | Unit names in a soldier's history | logic, ui | ref D-106 |
| D-100 | A new required port lands in `app` before `logic` | logic, app, docs | sup D-127 |
| D-101 | Commands store blank optional text as NULL | contracts, data, logic, backend | |
| D-102 | Reading private fields and placements needs only their own `view` | data, logic, ui, backend | ref D-347 |
| D-103 | The date window in the URL | logic, ui | ref D-129; ref D-211 |
| D-104 | The unit selector writes the filter | config, logic, ui | ref D-131; ref D-173; ref D-251 |
| D-105 | The rows of the timeline | logic, ui | ref D-109; ref D-131, D-133; ref D-214; ref D-452 |
| D-106 | What a row knows about its unit | logic, ui | ref D-122 |
| D-107 | Today follows the organization's day | domain, logic | ref D-160 |
| D-108 | The workspace bars and the timeline surface | config, ui | ref D-116; ref D-120; ref D-131; ref D-154; ref D-165; ref D-173; ref D-174; ref D-189; ref D-252; ref D-268 |
| D-109 | The reference day of a timeline row | logic | |
| D-110 | A branch and a pull request per session | docs, tooling | ref D-126; ref D-154 |
| D-111 | Leave bars on the timeline: type color, status by form, badges, lanes | ui | ref D-119; ref D-143, D-144; am D-501; am D-562 |
| D-112 | Uniform color mode of the timeline (`colors` in the URL) | config, logic, ui | ref D-174; sup D-454; sup D-491 |
| D-113 | The leave types drawer: fields, icons, order, archive | config, domain, data, logic, ui, backend | ref D-347 |
| D-114 | Creating a leave: permissions, order of checks, rules, reads | data, logic, backend | ref D-117; ref D-125; ref D-138 |
| D-115 | The new-leave form and its floating button | config, logic, ui | ref D-119, D-121; ref D-125, D-129; ref D-143; sup D-255 (floating "+"); ref D-267 |
| D-116 | Module buttons on a phone show their icon | ui | ref D-120; ref D-154; ref D-173; sup D-189 (bars); ref D-252 |
| D-117 | The leave commands after creation: transition, update, reschedule | data, logic, backend | am D-123; ref D-124; am D-555 |
| D-118 | Leave comments: who reads, who writes | data, logic, ui, backend | |
| D-119 | The leave details drawer: bars as buttons, actions, one edit form, one thread | config, logic, ui | sup D-123 (edit form); ref D-129; ref D-143; ref D-255; ref D-476; am D-557 |
| D-120 | The requests inbox: pending and closed; `LeaveQuery.window` may be NULL | contracts, config, data, logic, ui, backend | ref D-205; sup D-255 (destination); am D-474; am D-557 |
| D-121 | The "approve now" default lives in the user menu | data, logic, ui, backend | ref D-173; ext D-181; sup D-253 (place); ref D-255; ext D-352, D-358; am D-589 |
| D-122 | The board waits for the permission hints | logic, ui | |
| D-123 | Editing a leave is one command | contracts, domain, data, logic, ui, backend | am D-557 |
| D-124 | A leave of an archived soldier can only be cancelled | domain, data, logic, ui, backend | |
| D-125 | The new-leave form offers active soldiers only, until V6 | logic, ui | ref D-136 |
| D-126 | A slice is done when it is merged with CI green | docs, tooling | ref D-154 |
| D-127 | One commit = one layer, and every commit passes | all, tooling, docs | |
| D-128 | Closed items move to an archive; current state in ARCHITECTURE and Design.md | docs | ref D-154 |
| D-129 | Two behaviors of the leaves panel | logic, ui | |
| D-130 | Tags: categories, tags and a soldier's tags | domain, data, logic, ui, backend | ref D-260; ref D-285; ref D-546 |
| D-131 | The filter bar: soldier conditions | config, logic, ui | ref D-147; ref D-173; ref D-177; sup D-326 |
| D-132 | Leave conditions on the board | config, logic, ui | ext D-382 |
| D-133 | "Only who is missing" | config, logic, ui | ref D-161; ref D-213; am D-463 |
| D-134 | Present and absent lists of a day | config, logic, ui | ref D-141; ref D-147; ref D-161; sup D-193 (panel) |
| D-135 | Shared test helpers live in a layer's `testing/` folder | tooling, logic | |
| D-136 | The new-leave form stays with active soldiers | logic, ui | |
| D-137 | Pending leaves counted by a rule: the requester acknowledges | domain, data | |
| D-138 | What a rule violation reveals | contracts, domain, data, ui, backend | |
| D-139 | The availability rule commands | domain, data, logic, backend | |
| D-140 | The rules module | config, logic, ui | |
| D-141 | The heat row | config, logic, ui | ref D-173 |
| D-142 | Live rule warnings and the acknowledgment dialog | logic, ui | ref D-143; ref D-145, D-146; ref D-162 |
| D-143 | Timeline drag: move, resize and create, with live feedback | config, logic, ui | ref D-144; am D-458; am D-491 |
| D-144 | The touch path of the timeline, and its lanes on a phone | config, ui | |
| D-145 | Approving shows the rules' answer, not a live warning | logic, ui | ref D-255 |
| D-146 | A live warning lists hard and soft rules together | logic, ui | |
| D-147 | "A unit and below" counts archived sub-units on the days served; the chip of an unread filter | logic, ui | ref D-174 |
| D-148 | Asking to link: the request, auto-link, withdrawing | data, logic, ui, backend | sup D-445; ref D-451 |
| D-149 | Reviewing a link request: who may be named, what approval writes | domain, data, logic, ui, backend | ref D-163, D-164; ref D-447; ext D-449; ref D-450 |
| D-150 | The account-links module | config, logic, ui | sup D-484 |
| D-151 | The onboarding of an identity with no account | logic, ui | ref D-160; am D-168; ref D-330 |
| D-152 | Deferred from V9: invite links, revoking a link, restoring archived rows | docs | ref D-163 |
| D-153 | The invite email field | logic, ui | |
| D-154 | The Claude Code harness replaces the session rituals | docs, tooling | ref D-170; ref D-172; ref D-263, D-264; ref D-464 |
| D-155 | The phone's module buttons scroll inside the bottom bar | ui | ref D-165; ref D-189; ref D-252 |
| D-156 | Every way of giving a role is guarded; a grant stays within the granter's reach | domain, data, backend | |
| D-157 | A holder without seniority gets only `any`; a rank write is checked before and after | domain, data, backend | |
| D-158 | An access manager holds the three pairs with `any` | domain, backend | |
| D-159 | `self` lets a soldier see their own unit chain | domain, backend | |
| D-160 | Without `organization:view` the board uses the device's day | logic, ui | ref D-330 |
| D-161 | Presence lists leave out soldiers whose leaves the actor cannot read | logic, ui | |
| D-162 | Live rule warnings only for an actor who reads everything a rule counts | logic, ui | |
| D-163 | Revoking an account link | contracts, data, logic, ui, backend | ref D-358 |
| D-164 | Link-request candidates stay computed | data | |
| D-165 | The roles and grants modules; "more" on a phone | config, logic, ui | ref D-173 |
| D-166 | A grant's window is whole days in the organization's zone | logic, ui | ext D-169 |
| D-167 | My requests: the soldier's own leaves, open and history | config, logic, ui | sup D-255 (tab); ref D-265; ref D-488; am D-502 |
| D-168 | A rejected link request is told to its identity | contracts, data, logic, ui | |
| D-169 | The grants list moves to the next state on its own | logic | |
| D-170 | Full autonomy: Claude decides product choices and runs audits without stopping | docs, tooling | ref D-172; am D-511 |
| D-171 | Import runs the built commands and stops at the first refusal | contracts, data, logic, ui | ref D-173 |
| D-172 | Parallel tracks: two sessions build the roadmap at once | docs, tooling | |
| D-173 | Navigation rebalance: daily work in the bar, setup in a side panel | contracts, config, logic, ui | ref D-175; ref D-178; ext D-181; sup D-189 (bars); ref D-213; sup D-254 (pins, sections); ref D-252, D-253, D-256; ref D-278; ref D-291; sup D-310 (rules row) |
| D-174 | The list, the table and the calendar share the board's model and frame | logic, ui | ref D-214; ref D-268; ref D-339 |
| D-175 | The bar names the unit in scope, not the organization | ui | ref D-251; ref D-465 |
| D-176 | The properties module, and the rows behind reference values | data, logic, ui | ref D-186 |
| D-177 | Property chips in the filter bar | logic, ui | ref D-312; ref D-380 |
| D-178 | A new navigation module: its entry first, then the enum, then its section | contracts, config, ui | ref D-254 |
| D-179 | Deployments, collective leave, copies of a leave and personal seniority on screen | domain, data, logic, config, contracts, ui | ref D-212; ref D-257, D-258, D-259; ref D-267, D-268, D-270 |
| D-180 | The organization's setup: steps, who sees them, where it opens | config, logic, ui | ref D-251, D-254, D-256, D-262; am D-285; ref D-297; ref D-347 |
| D-181 | The dark set, and the soldier's choice of appearance | contracts, logic, ui | ref D-187; ref D-253; ext D-358; am D-581 |
| D-182 | The installable app: manifest, icons and head, from the theme and i18n | config, ui, tooling | ref D-548; am D-583 |
| D-183 | The service worker caches the app shell only, and a new version waits for the soldier | config, logic, ui, app, tooling | ref D-353; ext D-359; ref D-444 |
| D-184 | The install offer in the user menu, and sign-in in the installed app | logic, ui, app | ref D-253, D-274; ref D-356 |
| D-185 | Offline: the shell opens, a remote build waits for the network | ui, app | am D-578; am D-579 |
| D-200 | Backend: Supabase and Vercel, free plans | backend, app | ext D-209; ref D-543 |
| D-201 | One command gateway runs the adapter's own code on Postgres | data, backend, tooling | ref D-203; ref D-204; ref D-208, D-209; ref D-188; ref D-354; ref D-410; ref D-542 |
| D-202 | The database's own guarantees: triggers | backend | am D-203 |
| D-203 | No client reaches a table: the policy stays in the domain | backend, data, tooling | ref D-188; ref D-348; ref D-351; ref D-412; ref D-437; ref D-507 |
| D-204 | The remote adapter: one POST per call to the command gateway | data, config, app | ref D-207; ref D-348; ref D-542 |
| D-205 | The inbox's closed section reads a span of dates around today | config, logic | |
| D-206 | A local export loads into the backend once, through a SQL function | backend, data | |
| D-207 | Google sign-in through Supabase Auth, loaded only in production modes | contracts, config, data, logic, ui, app | ref D-184; ref D-548 |
| D-208 | The bootstrap claimant is a data dependency: the owner email on the server | data, backend | |
| D-209 | Environments, the Vercel deploy and the function bundle | app, config, data, backend, tooling | ext D-280; ext D-295 |
| D-210 | Code splitting: the env's adapter pair and libraries in chunks of their own | data, app, tooling | ref D-183; ref D-543 |
| D-186 | Who creates or changes an entity reads its property definitions | data, logic, ui | |
| D-187 | A preference save that fails says so, and the menu shows the stored row | logic, ui | ref D-388 |
| D-188 | Postgres extensions live in the `extensions` schema | backend, docs | |
| D-189 | Bars rebalance and declutter: a phone tab bar, icons with tooltips | config, i18n, ui | ext D-190; ext D-191; sup D-252 (bars); ref D-256, D-257; ref D-311 |
| D-190 | A phone on its side keeps the phone's bars, and a wide phone folds the context row into the top | config, ui, tooling | sup D-252 (folded top row) |
| D-191 | Edge to edge: the canvas under the cutouts, what can be pressed inside the safe area | ui, tooling | ref D-252 |
| D-192 | The board's corner and name column are one opaque surface | ui | |
| D-211 | The range picker: day, week, month or a whole rotation | config, logic, ui | ref D-217, D-220, D-256, D-257; ref D-339; ext D-383 |
| D-212 | "סבב" in the interface; `deployment` in code | config, i18n, ui | ref D-219, D-250, D-257 |
| D-213 | "Only who is missing" is a filter condition | logic, ui | ref D-312 |
| D-214 | The board's sort | config, logic, ui | sup D-313 (one key) |
| D-215 | Data and controls, not prose | i18n, ui | ref D-250 |
| D-193 | The day report (דוח 1): who is present, absent, leaving and returning | domain, config, logic, ui | ref D-339; am D-480; am D-504 |
| D-194 | Reasons in the day report: off by default, remembered per device, only what the viewer may read | config, data, logic, ui | ref D-339; ref D-347; am D-504 |
| D-195 | The day report as text for a messaging app | config, i18n, logic | am D-504 |
| D-196 | The day report as an image: drawn on a canvas in the light tokens | ui | am D-504 |
| D-197 | A device store for conveniences | config, data, logic, tooling | ref D-301 |
| D-216 | Every request belongs to a rotation | contracts, data, logic, backend | |
| D-217 | The workspace is scoped to the active or upcoming rotation, silently | logic, ui | am D-480 |
| D-218 | No request surface without a rotation in scope; one empty state | logic, i18n, ui | |
| D-219 | The setup wizard ends by opening the first rotation | logic, i18n, ui | |
| D-220 | Rotation membership in practice: references, reads and the form | contracts, data, logic, backend, ui | |
| D-221 | Rotation as a mode in practice: guards, the whole unit, tag scopes and the format | contracts, domain, data, logic, ui, backend | ref D-291; ref D-336 |
| D-222 | Rotation as a mode on screen: routine, the form's close and members, tag lifetimes, whose tags count | logic, ui | am D-296 |
| D-223 | The first sign-in in practice: the root from the claim, the setup it opens, quick entry and bulk approval | logic, ui, e2e | |
| D-250 | Two vocabularies: everyday words, and the words of managing a unit | i18n, ui, docs | ref D-509; am D-610 |
| D-251 | "ארגון" never shows; the user manages "היחידה שלי", the root unit | domain, logic, i18n, ui | ref D-347 |
| D-252 | One navigation model: a context strip at the top, a destination strip at the bottom | config, ui | ref D-265, D-266, D-301; ref D-352; sup D-453 |
| D-253 | The profile is personal only | ui | sup D-310 (rules row); ref D-311; ref D-356; ref D-470 |
| D-254 | One entry for managing the unit: "ניהול יחידה" | config, i18n, ui | ref D-278; am D-285; am D-456; am D-468 |
| D-255 | One requests hub: mine, awaiting me, and a new request | logic, ui | sup D-265 (הבקשות שלי); ref D-266; ref D-299; am D-459; am D-467 |
| D-256 | One path for each action | ui | ref D-285 |
| D-257 | A rotation is a mode of the system: one at a time, and routine without one | contracts, domain, data, logic, ui, backend | ref D-266; ref D-221, D-222 |
| D-258 | A rotation's life: dates, plus one stored fact for its close | contracts, domain, data, logic, ui, backend | ref D-221, D-222 |
| D-259 | Who is in a rotation: the whole unit by default, a list when chosen | domain, data, logic, ui | ref D-221, D-222; ref D-336 |
| D-260 | Tags have two lifetimes: persistent, or for one rotation | contracts, domain, data, logic, ui, backend | ref D-221, D-222 |
| D-261 | Templates: a starter unit in config, names in i18n, applied through the commands | config, i18n, logic, ui | |
| D-262 | The setup: pick, adjust, done | domain, data, logic, ui, backend | am D-285; ref D-347 |
| D-263 | Five journeys are the acceptance tests of V25, V26 and V27 | docs, tooling | ref D-265 |
| D-264 | Order of the simplification slices | docs | am D-271 |
| D-265 | Home follows permissions: the board, or "שלי" | logic, ui | ref D-299; ref D-343; ref D-350; ref D-386; ref D-455; sup D-465 |
| D-266 | The quick action follows the role, then the mode | logic, ui | ref D-296; ref D-455; sup D-469 (פתיחת סבב) |
| D-267 | Several requests at once | contracts, domain, data, logic, ui, backend | |
| D-268 | The board's visual language: presence is quiet, absence is a hole | ui | ref D-290; ref D-339 |
| D-269 | דוח 1 as a workflow: each unit confirms, one owner sends it up | contracts, domain, data, logic, ui, backend | ref D-293 |
| D-270 | The leave-round planner | domain, logic, ui | ref D-316 |
| D-271 | Order of the slices after the journeys matrix | docs | am D-284 |
| D-272 | The spreadsheet review: refinements of existing slices, no new ones | docs | ref D-338; ref D-349 |
| D-273 | A phone's top strip: the sort in the view menu, the unit as an icon | ui | sup D-311 (sort placement) |
| D-274 | The install offer also comes once, on its own, after sign-in | config, logic, ui | am D-575 |
| D-275 | Several requests at once: the sheet, the recurring row, `leaves.createMany` | contracts, data, logic, ui | D-302; ref D-476; ref D-544 |
| D-276 | Staging: a second free Supabase project, updated from main after every green CI | docs | ext D-281; ext D-292; ext D-295 |
| D-278 | A floating surface fits its content | ui, scripts | |
| D-280 | Production delivery: automatic after staging, guarded | backend, tooling | am D-340 |
| D-281 | Staging is seeded with made-up data by a guarded, re-runnable script | tooling | ref D-341 |
| D-282 | Quick entry of several soldiers: a grid that runs the soldier's own command per row | logic, ui | ref D-298; am D-482 |
| D-283 | Approving several join requests: each one linked by its own review | logic, ui | sup D-448 |
| D-284 | Launch order: V32 before V28, then the audit | docs | |
| D-285 | Work and unit setup: two places, a definition apart from its use | docs, config, i18n, ui | ref D-297; am D-456; am D-468; am D-502 |
| D-289 | CI skips e2e and db on a draft pull request | tooling | |
| D-290 | The board's visual language as built: a hatched hole, rounds as bands, the view by device | config, data, logic, ui | am D-317 |
| D-291 | `NavigationModule` goes; the work sections are typed by panel id | contracts, config, ui, docs | |
| D-292 | Staging's branch gets a new commit with main's tree, so Vercel builds it | tooling | |
| D-293 | The daily report workflow: confirmations per unit and date, a rotation's report owner | contracts, domain, data, logic, ui, backend | D-302, D-303, D-373; ref D-475; am D-502; am D-504 |
| D-295 | Vercel builds only `main` and `staging`; other branches get no preview | tooling | am D-340 |
| D-296 | Routine's quick action is "פתיחת סבב" in the strip; the routine band only states the mode | logic, ui | ref D-339; sup D-469 |
| D-297 | The setup checklist lives only in "הגדרות היחידה"; the setup drawer holds only the template wizard | ui | |
| D-298 | Quick entry of soldiers as built: the unit is required, paste goes in its own box | ui | |
| D-299 | "בקשות" for who approves another soldier; "אשר עכשיו" for who approves their own requests | logic, ui | ref D-488; am D-589 |
| D-300 | The staging deploy is marked: a black band, its own title, a black installed icon | config, i18n, ui, app, tooling | am D-506; ref D-507 |
| D-301 | Focus mode | config, i18n, ui, e2e | am D-480 |
| D-302 | A leave batch, a set of copies and a report's window are bounded by config, checked in the command | config, data, logic | |
| D-303 | A rotation report's summary counts the sections outside the owner's view, without naming them | contracts, data, logic, i18n, ui | |
| D-310 | The heat row always sits above the soldiers; the preference is gone | contracts, logic, i18n, ui | sup D-491 |
| D-311 | The view picker is a sheet of cards, opened from the board's tab | i18n, ui | ref D-301; ext D-387 |
| D-312 | Filtering is a rule builder | logic, i18n, ui | ref D-322; ref D-326; ext D-380, D-382; ref D-441; am D-558 |
| D-313 | Several sorts, in order | config, logic, i18n, ui | ext D-324; ref D-452 |
| D-314 | A filter chip's remove is a plain × | ui | |
| D-315 | Every organization has a root unit; no "ללא יחידה" under it | data (migration), logic | ref D-321; ref D-323 |
| D-316 | The leave-round planner as built: groups take turns, one collective leave, bounded by config | config, domain, logic, i18n, ui | D-302 |
| D-317 | Rounds that overlap stack on the timeline; a rotation's creator sees close and reopen; rotation copies stay per soldier | logic, ui | |
| D-318 | The unit tree reads as a list or as a chart, remembered per device; the chart takes the drawer's whole width | config, i18n, ui | |
| D-319 | The chart's layout and its pan and zoom | config, logic, ui | ref D-325 |
| D-320 | Editing on the chart: the list's actions and permissions, no drag | ui | |
| D-321 | One root per organization on the server and on the device, with each soldier's days before their first unit in it | data (migration) | |
| D-322 | A yes / no property filters by is, is empty and is not empty | logic, ui | |
| D-323 | A soldier with no unit joins the root the actor sees; no wider tree is read | logic | |
| D-324 | A link from before D-313 is read as the sort rules | logic | |
| D-325 | The chart holds the view on a card when its width changes | ui | |
| D-326 | One filter model: the builder's rules; the D-131 conditions are retired | logic, ui | ref D-382 |
| D-330 | A board that loads says it loads; "no board" is only for who has none | ui | |
| D-331 | Each remote call names itself in its URL, for the request logs | config, data | sup D-335 |
| D-332 | The back button leaves the current state; only an open overlay adds a history entry | config, logic, ui | am D-337; ref D-385; ref D-440 |
| D-333 | UI freeze: no visual or UI change unless a fix strictly needs it (amended: features may add UI) | ui, docs | ref D-342; sup D-453 |
| D-334 | A refused read is not asked again because another view of it mounts | logic | |
| D-335 | The server logs each call's name and answer code; the URL tag goes | config, data, backend | ext D-346 |
| D-336 | Who serves in a rotation, and on which days, is one domain function | domain, data, logic | |
| D-337 | Local menus, pickers, sheets and dialogs hold a history entry; Back closes the top one | logic, ui | |
| D-338 | The Later features: the owner's order and conditions | docs | ref D-344; ref D-349 |
| D-339 | The phone calendar is a month grid; another range from and to; the day report shows its breaches | logic, ui | ref D-345; sup D-480 |
| D-340 | The production release is manual: the owner starts it after approving; Vercel builds `production` | backend, tooling, docs | |
| D-341 | The staging seed writes RFC UUIDs, and a db test parses every seeded row | tooling, data | |
| D-342 | Version 1.0: what it is, how it is reached, and who decides to deploy it | docs | am D-360 |
| D-343 | Who operates 1.0: the platoon commanders run it, the company commander plans and controls | docs | |
| D-344 | The 1.0 sort: what 1.0 must, should and could have, and what waits | docs | am D-360; ref D-370; ref D-400; ref D-461 |
| D-345 | "יציאת סבב": a rotation's routine home leave, and the built-in "סבב יציאות" group | docs | ref D-347; ref D-610 |
| D-346 | A row the contracts reject: the call's log line names its table and issue paths | data | |
| D-347 | The built-in group is a marker on `leave_type_groups`; its names are stored user data; its types are fixed absences in calm colors | contracts, domain, data, logic, ui | ref D-430 |
| D-348 | Live changes: a committed write is broadcast on its organization's private Realtime topic | data, config, backend | ref D-437; ref D-507 |
| D-349 | The command dashboard: a fixed catalogue of modules, three templates, a stored layout per person | docs | ref D-361; ref D-362; ref D-404 |
| D-350 | "הסבב שלי": a fixed personal board on top of "שלי" for every soldier | docs | ref D-362; sup D-488 |
| D-351 | Phone notifications are Web Push with VAPID; browser installs are rows of `push_subscriptions` | contracts, data, backend, app | ref D-411; am D-574 |
| D-352 | In-app updates on "שלי" are derived from the events and the shared comments; only the seen time is stored | contracts, domain, data, logic, ui | |
| D-353 | The service worker is built with `injectManifest` in `app`, and holds the push handlers | app, tooling | |
| D-354 | Push dispatch runs after the commit, best effort, from the gateway only | data, config, backend | ref D-435; ref D-572 |
| D-355 | Who gets a push: one push per recipient per command, decided by the policy at send time | domain, data | sup D-401; am D-571; am D-573 |
| D-356 | The screens: "עדכונים" on שלי with its badge, and the "התראות" group in the profile | logic, ui | ext D-359; am D-575 |
| D-357 | A push payload carries facts only: no leave type, reason, comment or personal id | contracts, app | ext D-359; ref D-576 |
| D-358 | Notifications are on per device and chosen per person; sign-out, revoke and archive end them | contracts, data, logic, app | ref D-433, D-434; am D-571; am D-589 |
| D-359 | The app's own service worker shows the notifications, and `app` and `i18n` may share a commit | app, i18n, tooling | |
| D-360 | The dashboard is built now, for 1.0, as an R3 item under OI-222 | docs | |
| D-361 | The stored board reads leniently and writes strictly; the plan reads its own leaves' events | contracts | |
| D-362 | The dashboard's build choices: CSS charts with hidden tables, who opens it, what each card counts, and what waits | contracts, domain, logic, ui, docs | ref D-403; ref D-404; ref D-405; ref D-443 |
| D-370 | The 1.0 Could items are built while the owner is away | docs | ref D-400 |
| D-371 | Restoring an archived row: one `restore` command per reference entity, checked like a write | contracts, data, logic, ui | ref D-461; ref D-494 |
| D-373 | "Changed since" by a commit-ordered change number: leave events, memberships and `seen_seq` | contracts, domain, data, logic, ui, backend | ref D-402; ref D-431 |
| D-380 | Typed filter conditions: text, number, date and reference properties | logic, i18n, ui | ref D-441 |
| D-381 | A unit property condition reads the soldier's primary unit that day | domain | |
| D-382 | Leave property conditions are leave conditions | logic, ui | |
| D-383 | The range picker offers two and four weeks | config, logic, ui | |
| D-384 | Saved views: personal, in the preferences, each kept param as the URL holds it | contracts, logic | ext D-442; ref D-452; am D-462 |
| D-385 | Applying a saved view replaces the board's state; what no longer parses is dropped and reported | logic, ui | |
| D-386 | The start view: a bare open of the board starts on it; a link with params wins | contracts, logic, ui | ref D-465 |
| D-387 | Saved views live only inside the view sheet, quiet until the first save | i18n, ui | ext D-442 |
| D-388 | A preference change from a function of the stored row, retried once over another device's save | logic | |
| D-400 | What was built under D-370 is recorded in the roadmap, as row R3·C | docs | |
| D-401 | Access managers stay permanent and organization-wide | domain, docs | |
| D-402 | A confirmation's `seen_seq` is read before the report's leaves, in the same query | logic | ref D-432 |
| D-403 | The dashboard offers a unit only when the actor reads that unit's leaves whole: the `whole_unit` target | contracts, domain, logic | |
| D-404 | A board before the first counted day: only the past-day cards wait; "no units" offers the template back | logic, ui | |
| D-405 | One module key, in contracts; the board's module limit is the catalogue's size | contracts, domain, logic, ui | |
| D-410 | Schema and function compatibility during a deploy: the server store writes only the row's columns | data, backend, tooling | |
| D-411 | A push endpoint is https on its default port with no credentials; push TTL and urgency are config | contracts, config, backend | ref D-435 |
| D-412 | Audit A9a: route targets, the owner's reach and the export loader need no change | backend, data, logic, docs | |
| D-430 | A built-in group leave's reason is refused in the command core | domain, data | |
| D-431 | The local adapter starts an organization's change counter in one function | data | |
| D-432 | The report's memberships are read in the counted query, after the change number | logic | |
| D-433 | Sign-out waits a bounded time for the device's unsubscribe | config, logic | ref D-438 |
| D-434 | The app sends the browser's current push install again once per linked sign-in | logic, app | |
| D-435 | The Web Push request is owned: Web Crypto encryption and VAPID, never a followed redirect | data, config, backend | |
| D-436 | Every migration is tested over a database that already holds rows | tooling, backend | |
| D-437 | An identity's own live topic: a pending requester hears their request's answer | data, config, backend | |
| D-438 | Sign-out sends the server's and the browser's unsubscribe together | logic, data | |
| D-440 | A URL write goes over the search as the router holds it when it is written | logic | |
| D-441 | The filter builder's operator vocabulary lives in contracts | contracts, logic, ui | |
| D-442 | "שמירת השינויים": the board keeps the saved view it was put in, and saves a change over it | config, logic, i18n, ui | am D-462 |
| D-443 | "סטטוס דוח 1" adds tomorrow's report from a config cut-over hour in the organization's time zone | domain, config, logic, ui | am D-463 |
| D-444 | The D-183 update flow is walked in a browser by changing the built worker on disk | tooling | |
| D-445 | Join linking auto-links on either detail: the invite email, or the personal id with a close name | contracts, domain, data, backend || ref D-451; ref D-548 |
| D-446 | Names compare leniently: light typos per name part | domain, config, data | |
| D-447 | Every pending join request carries a derived readiness and, when it needs review, the reason | contracts, domain, data, logic || ref D-451; ref D-549 |
| D-448 | Bulk approval links every `ready` request | logic | |
| D-449 | Approval fills the soldier's missing invite email too | domain, data || ref D-451 |
| D-450 | The reviewer of a join request is who approves over its best candidate; platoon commanders review | domain, config, data | ref D-451 |
| D-451 | Join linking hardened: a verified email to ask, no automatic return to an unlinked soldier, details held elsewhere | contracts, domain, data | |
| D-452 | The board's grouping is a view option: none, unit, command rank or a single-selection tag category | contracts, config, logic, ui | |
| D-453 | The new interface is adopted: היום, לוח, ניהול, אני; the UI freeze ends | ui, docs | am D-511 |
| D-454 | The new language's tokens: one value per step, a caption step, a derived dark set, no leave-type color | ui, config | ext D-500; am D-512; am D-544; ref D-545 |
| D-455 | Tabs, the action circle and every door follow permissions | logic, ui | ref D-465; ref D-466; ref D-469; am D-503; am D-513 |
| D-456 | Tools the package does not design keep their current screens, under "ניהול" | config, i18n, ui | ref D-468; ref D-482; am D-551 |
| D-457 | "איתך היום" shows to who already reads their unit's leaves and has no "לוח" | logic, ui | sup D-478 |
| D-458 | Every gesture has a tap path; a phone's timeline bar is not dragged | ui | ref D-480; ref D-498; am D-512 |
| D-459 | "היום"'s cards: a fixed order, an empty card is absent, no maximum | logic, ui | am D-499; ref D-467; ref D-469; ref D-471; ref D-472; ref D-478; ref D-486 |
| D-460 | The desktop is derived from the phone | ui | ext D-491 |
| D-461 | Archiving: behind "⋯", confirmed by name, undoable from the toast | i18n, ui | ref D-483; ref D-485; ref D-494; ref D-505 |
| D-462 | A saved view equal to an existing one is refused, naming it | logic, i18n, ui | ref D-480 |
| D-463 | Small product choices of the new interface | contracts, config, logic, ui | ref D-480; ref D-489 |
| D-464 | R5 is built in place, in batches that each reach staging | docs, tooling | ref D-471 |
| D-465 | The shell's destination and page live in the URL; an address that names the board opens it | config, logic, ui | ref D-473; ref D-477 |
| D-466 | "לוח" is for who reads another soldier's leaves, or holds that over a unit | logic | |
| D-467 | "בקשות לאישור": the card and its page approve in place; the requests drawer stays for the closed ones | i18n, ui | ref D-473; am D-474; am D-498 |
| D-468 | "ניהול" is a page of rows, and "הגדרות" a page behind its last row | i18n, ui | ref D-482 |
| D-469 | Routine's "פתיחת סבב" sits in the routine notice, on "היום" and on the board | logic, ui | |
| D-470 | "אני" holds what the user menu held, until its own batch | i18n, ui | sup D-488 |
| D-471 | What the shell and "היום" batch left for the next batches | docs, ui | ref D-472; ref D-474; ref D-475; ref D-476; ref D-486 |
| D-472 | "דוח 1" keeps its reach: a card on "היום" for who has no unit block | i18n, ui | ref D-475 |
| D-473 | The keyboard and the toast in the new shell | config, ui | ref D-477 |
| D-474 | What waits for approval is listed once, on the page of requests | config, i18n, ui, app | am D-477 |
| D-475 | "דוח 1" in the drawer: "שליחה", "נשלח", and "✓ HH:MM" on its button | config, logic, i18n, ui | am D-477; am D-504 |
| D-476 | New leave and the leave card in the drawer of the new interface | logic, i18n, ui | am D-477; ref D-486; ref D-489 |
| D-477 | Corrections to the drawers of "היום": old links, the sent state, the dates month, the keyboard | logic, ui | |
| D-478 | "איתך היום": a presence-only permission, `presence:view`, answered by name on the server | contracts, domain, config, data, logic, i18n, ui, backend | sup D-479 (reach); ref D-479 |
| D-479 | "איתך היום" after review: the own unit only, the rank constraint on oneself, a narrow read, export format 7 | contracts, domain, config, data, logic, ui, backend | |
| D-480 | The board of the new interface: one frame, the selected day, a range per view, the options menu | contracts, config, logic, i18n, ui | sup D-491 (wide grid); ref D-492; am D-497; am D-498; am D-501; am D-512; am D-558; am D-565; am D-595 |
| D-481 | Moving a leave out of the leave round: "בקשת הזזה", "אישור ההזזה", "השארה במועד המקורי" | logic, i18n, ui | ref D-492; ref D-498 |
| D-482 | "ניהול" builds its designed pages: חיילים, הוספת חיילים, הצטרפות, כללי נוכחות | config, logic, i18n, ui | am D-487; am D-491; am D-502; ref D-505; ref D-549; am D-551; am D-577 |
| D-483 | The person card and the multi-select of "חיילים" | logic, i18n, ui | am D-487; ext D-489; ref D-547 |
| D-484 | "הצטרפות": the queue by readiness, "זה הוא?", and "אישור N" | logic, i18n, ui | am D-487; ref D-493 |
| D-485 | "כללי נוכחות": "לא חל", the switch, the rule's drawer and the archive | domain, logic, i18n, ui | am D-487; ref D-495 |
| D-486 | Leave-round planning has its own entry: a row of "ניהול" and a card of "היום" | config, logic, i18n, ui | |
| D-487 | "ניהול" after review: settled access, partial results, no unit, private details, targets and layers | logic, i18n, ui | ref D-493; am D-491 |
| D-488 | "אני" builds its designed screen: the profile, "הסבב שלי", "כל הבקשות", "העדפות", and the bell's drawer | domain, config, logic, i18n, ui | am D-490; am D-513 |
| D-489 | The person card's edit in place and the tag picker, one component with the profile of "אני" | logic, i18n, ui | am D-490; ref D-547 |
| D-490 | "אני" after review: a save that stops halfway, a tag made in the edit, the bell's drawer, failed reads | logic, ui | am D-499 |
| D-491 | The desktop pass: the side rail, the side panel, "ניהול" beside its page, the people table, the wide board | config, logic, contracts, i18n, ui | am D-496 |
| D-492 | A moved leave's first place, the pinch, and the title that gives way on scroll | config, logic, i18n, ui | am D-496; am D-501; am D-512 |
| D-493 | "הצטרפות": a swipe on a row, and the linked accounts | config, i18n, ui | am D-496; am D-498 |
| D-494 | Archiving every definition: by name, in red, with "ביטול" where a restore exists | i18n, ui | |
| D-495 | The rule form after the other screens: the drawer's sentence, then "עוד" | i18n, ui | am D-496 |
| D-496 | R5·6 after review: a pinch never steps the week, the wide head stays, the panel's Escape from anywhere | ui | am D-501; am D-512 |
| D-497 | A phone's board fits its screen: a cell's lines by its height, the page never scrolls | ui, e2e | am D-501 |
| D-498 | One swipe row answers every request row: two squares under it, the row shrinks from its edge, keyboard and hover paths | config, i18n, ui, e2e | am D-500; am D-516; ref D-549; am D-568; ext D-590 |
| D-499 | A card whose title opens its page has no door at its foot | i18n, ui, e2e | |
| D-500 | Motion and gestures: drawers drag from anywhere and slide out, the swipe row follows the finger, everything enters | config, ui, e2e | am D-501; am D-513 |
| D-501 | The calendar splits for its day as Samsung Calendar does; the timeline's pinch follows the fingers; a marker shares its row | config, logic, i18n, ui, e2e | am D-512 |
| D-502 | The pilot's scope: what is not part of the pilot is hidden by a setting, and nothing is deleted | config, logic, ui, app, e2e, tooling | am D-504; ref D-544; ref D-546 |
| D-503 | The action circle stays on every destination, so the tab bar never moves | ui, e2e | am D-513 |
| D-504 | "דוח 1" is one plain list of names in four groups, of a unit chosen in it, copied as it shows | config, logic, i18n, ui, e2e | ref D-610 |
| D-505 | Several soldiers are archived together from the multi-select, and a heading chooses its whole group | i18n, logic, ui, e2e | |
| D-506 | Staging has no band: its title and its icon tell it apart | config, i18n, ui | ref D-507 |
| D-507 | Testing tools on staging: a floating button, and looking at the app as another soldier | contracts, config, domain, data, logic, i18n, ui, app, backend, e2e | ref D-508; ref D-550; ref D-576 |
| D-508 | A review starts from staging's own commit, and names it | tooling | |
| D-509 | One pair of words for a soldier with the unit or not: נוכח, לא נוכח | i18n, ui, docs | am D-610 |
| D-510 | A decision is not written in the interface, and every merge is read for one | logic, ui, docs | |
| D-511 | The owner's rules for a screen are written once and win; what a screen shows is decided with him first | docs | am D-558; am D-561; am D-562; am D-563; am D-564; am D-565 |
| D-512 | A phone's timeline is the owner's gantt: whole days at every zoom, a bar for the days present, marks that open nothing | config, logic, i18n, ui, e2e | am D-514; am D-565; am D-595 |
| D-513 | The frame keeps its place: a bar that only loses height, top controls of one size, the bell on "היום" alone, no legend | config, i18n, ui, e2e | am D-552 |
| D-514 | Where a marked name and a marked date meet on a phone's timeline stands out; the number of days asked for is the number seen | ui, e2e | |
| D-515 | A marked date says who is present and who is away, in two numbers beside "today", and a press shows only them | logic, i18n, ui, e2e | |
| D-516 | The swipe goes to the right, only uncovers, and makes the row shorter; its answers are two circles | config, ui, e2e | am D-568 |
| D-517 | One row for every leave and request, that opens in its place; one rule for who leaves, who returns and what waits on a day | config, logic, i18n, ui, e2e | am D-569 |
| D-518 | A phone's calendar is a month and a day that rises from it, placed by one number; its month opens the year | config, logic, i18n, ui, e2e | am D-559; am D-569 |
| D-519 | A phone's movements: day after day, only days on which someone moves or asks, with the day and the group in sight above their rows | logic, ui, e2e | am D-559 |
| D-520 | Requests outside the board are the board's own rows: on "היום", on the page of requests and among a person's own, a row opens in its place and no drawer comes | ui, e2e | |
| D-521 | One drawer: on a phone it floats, as tall as what it holds, over a screen that is not dimmed; the gantt's leave card says dates, reason and actions; the unit's number opens the calendar | config, logic, ui, e2e | ref D-545 |
| D-522 | "היום" greets by the hour and says one sentence, when its reader leaves or returns next; a commander's is the same with more in it | config, i18n, logic, ui, e2e | |
| D-523 | The bell opens a page on a phone and a small window on a wide screen; a notification leads to its request, with its row open | config, i18n, logic, ui, e2e | |
| D-524 | One language on the other screens of the pilot: the boards' day signs, one head for an inner page, a press that shows, no name asked of who asks for themself | logic, i18n, ui, e2e | am D-582 |
| D-525 | One set of text sizes on every screen, and one motion for a page that opens over another | ui | |
| D-526 | Comments on a leave are out of sight in the pilot | config, logic, i18n, ui, e2e | |
| D-527 | The end of a phone's boards, and two numbers that keep their colors | ui, e2e | |
| D-528 | A day in rows is one line with its signs on it, and a row that waits is an outline | ui, e2e | |
| D-529 | An answer asks nothing first: it can be taken back for a few seconds, and is news only after them | domain, config, logic, data, ui, e2e | ref D-579 |
| D-530 | The tab bar folds to the place in sight as a page scrolls down, and the action circle goes with it | config, ui, e2e | |
| D-531 | The days of a leave are written one way: `שישי 22.1 - שבת 23.1` | i18n, ui, app, e2e | |
| D-532 | "היום" of a soldier: every request by itself until its last day passes, and everyone who is with them by name | logic, i18n, ui, e2e | |
| D-533 | "אני" of a soldier is one page: the profile, the round as a calendar that takes a request, every request, and the preferences | config, logic, i18n, ui, e2e | |
| D-534 | Who declined a request may note to themself why; the server answers the note to its writer alone | contracts, domain, data, logic, i18n, ui, supabase, e2e | |
| D-535 | The brand's color is a deep purple, and presence is a quiet purple: tokens only | ui, docs | |
| D-536 | The pilot in two screens: a calendar for everyone, and the people for who commands | config, logic, i18n, ui, docs, e2e | ref D-544; ref D-546; ref D-547; ref D-548; ref D-549; ref D-550; am D-551; am D-552; am D-553; am D-556; ref D-558; am D-559; am D-560; am D-565; am D-566; am D-567; am D-570; am D-590; am D-592 |
| D-537 | One row for every event of a day, and one meaning for a color on every screen | ui, docs, e2e | am D-568 |
| D-538 | In the whole month a press chooses a day, and nothing but presence stands behind a number | logic, ui, docs, e2e | am D-560; am D-564; am D-569; am D-592 |
| D-539 | The timeline of a phone: lower bars, capsules inside them, clean edges, and three days to two weeks | config, logic, ui, docs, e2e | am D-563; am D-592 |
| D-540 | What waits comes first, no groups until they are asked for, and a unit goes by its own name | config, logic, i18n, ui, docs, e2e | |
| D-541 | One row at the foot of both screens: the bar, and a capsule that adds or searches | config, i18n, ui, docs, e2e | am D-566 |
| D-542 | What a screen asks travels in one request, and the function runs beside its database | config, data, backend, docs | ref D-543 |
| D-543 | The app opens on what the phone last knew | config, data, logic, ui, app | am D-578 |
| D-544 | One request form, for one soldier or for many | contracts, config, data, logic, ui | am D-560 |
| D-545 | A drawer has one main action, at its foot | ui | |
| D-546 | A tag looks as its category, and may have an icon | config, contracts, data, logic, ui | |
| D-547 | A soldier opens, and is edited, in their own row | logic, ui | |
| D-548 | A first entry: the emblem, one question, and in | config, contracts, domain, data, logic, ui, app | am D-581 |
| D-549 | A request to join is answered in its row | logic, ui | |
| D-550 | The emblem and the version at the foot of the profile | logic, ui, app | |
| D-551 | What the people's screen holds has no second door among the tools | config, i18n, ui | |
| D-552 | The way back to today is there once today is not | logic, ui | |
| D-553 | The emblem stands for everyone, and the movements have their own icon | ui | am D-570 |
| D-554 | A Friday and a Saturday have an ink of their own | ui | |
| D-555 | One takes back their own request while it waits | domain, data | ref D-557 |
| D-556 | The month follows a finger sideways | logic, ui | ext D-590 |
| D-557 | A soldier asks for other days on an approved leave | domain, data, logic, ui | |
| D-558 | The options of a board as ready made choices | config, logic, ui | am D-577 |
| D-559 | The month and the day of the movements | ui | |
| D-560 | A range marked on the calendar | logic, ui | |
| D-561 | One finger moves the timeline one way, and no farther than what is in sight | ui | |
| D-562 | A row is as high as the days in sight ask for | ui | |
| D-563 | How many days the timeline shows, in a word | ui | |
| D-564 | The day under the timeline | logic, ui | am D-570; am D-590 |
| D-565 | A phone on its side is all board | ui | am D-594; am D-595 |
| D-566 | The views over a held board tab | logic, ui | |
| D-567 | A request is called a request | i18n | ref D-610 |
| D-568 | The quick answers come in with the finger | ui | |
| D-569 | A row with room opens where it stands | ui | |
| D-570 | The report takes the whole screen | ui | |
| D-571 | What awaits an answer is told by its day | contracts, config, domain, data, logic, i18n, ui | am D-589 |
| D-572 | One summary a day of what still waits | contracts, config, domain, data, supabase, ci | |
| D-573 | A turn of a rotation is no push as it is put in | domain, data | |
| D-574 | The app asks the server for its push key | contracts, data, app, supabase, ci | |
| D-575 | The invitation to notifications at entry | config, logic, i18n, ui | |
| D-576 | A message to the people, read once | contracts, domain, data, logic, i18n, ui | am D-585 |
| D-577 | What a screen was asked for stands in one row, and one press clears it | logic, i18n, ui, e2e | |
| D-578 | With no connection the app opens on what the phone knows | config, data, logic, i18n, ui, app, e2e | ref D-582 |
| D-579 | A request and an answer wait on the phone for the connection | config, data, logic, i18n, ui, app, e2e | |
| D-580 | A toast never covers a drawer | ui, docs, e2e | |
| D-581 | The app is light or dark as the device is, from the first moment | contracts, config, data, logic, ui, tooling, e2e | |
| D-582 | A press shows in the shape of what is drawn | ui, docs, e2e | |
| D-583 | The canvas is a step darker, for Chrome's own loading line | ui, e2e | am D-592 |
| D-584 | Nothing is drawn by the browser in the app's place | ui, tooling, docs, e2e | |
| D-585 | A message is written as a request is, and goes to several too | contracts, domain, data, logic, i18n, ui, e2e | |
| D-586 | New work is built of the current parts | tooling, docs | |
| D-587 | From a request in its list to its place on the board, and back | config, logic, i18n, ui, e2e | |
| D-588 | In dark, what is chosen is gray, and purple is on its sign alone | ui, tooling, docs | |
| D-589 | A lighter menu: one switch of notifications, and what one may approve enters approved | config, domain, data, logic, i18n, ui, e2e | |
| D-590 | A finger sideways on the day goes to the day beside it | config, logic, ui, e2e | ext D-591 |
| D-591 | The month goes with the day over its end | logic, ui, e2e | |
| D-592 | A lighter look, and one's own days on both calendars | config, logic, i18n, ui, docs, e2e | |
| D-593 | The last old parts leave the two screens | ui, tooling, docs, e2e | |
| D-594 | A phone on its side keeps one rail in every view | config, ui, e2e | |
| D-595 | Focus on every screen of the two, and on a phone's side from the start | logic, ui, e2e | |
| D-600 | The approved leaves are written to the company's sheet | contracts, config, domain, data, logic, supabase, ci | |
| D-610 | One word for each thing, and a check that keeps it | logic, i18n, ui, docs, e2e, tooling | |
| D-611 | Permissions are given as templates | contracts, config, domain, data, logic, supabase | |
| D-612 | One centre of permissions: the people, and the templates | config, logic, i18n, ui, docs, e2e | |

Reserved or skipped ids, with no entry: D-277, D-279, D-286, D-287, D-288, D-293 (reserved for V30), D-294.

---

## D-001 — One person entity: every user is a soldier
2026-11-03 · accepted
Every user of the system is a `soldiers` row. There is no separate "user" or "person"
entity. Authentication identities are linked to a soldier through `soldier_accounts`.
**Why:** product owner decision. One identity model keeps permissions and audit simple.

## D-002 — Command rank is the single user-defined "level" of a soldier
2026-11-03 · accepted · supersedes the "military rank vs position" question
Each soldier has exactly one `command_rank` (e.g. fighter, squad commander, platoon
commander). Ranks are created, renamed, reordered and colored by users. Their ordering is
`seniority` (an integer users can change in any direction). There is no separate military
rank entity; if one is needed it is modeled as a tag category.
**Why:** product owner described one fixed, user-defined rank per soldier. Military rank
(e.g. sergeant) carries no business logic and fits the tag model.

## D-003 — Permissions are data: roles, rank bindings and grants
2026-11-03 · accepted
- `roles` are user-defined permission sets; `role_permissions` lists `(resource, action)`.
- Resources and actions are a closed vocabulary in contracts (code branches on them).
  Everything else (names, which role does what, who holds it) is data.
- Effective permissions of a soldier = union of:
  1. the organization's **baseline role** applied to `self` (every active linked soldier);
  2. **rank bindings**: default roles of the soldier's command rank, scoped *relative* to the
     soldier's primary unit (`self`, `home_unit`, `home_unit_tree`, `organization`);
  3. **access grants**: explicit, time-bounded, revocable grants to one soldier, scoped
     *absolutely* (a unit, a unit tree, a single soldier, or the organization).
- A permission can be limited by `subject_rank_constraint` (`any`, `junior`,
  `junior_or_equal`) to express "approve only those below me".
- Acting commanders, cross-unit temporary responsibility, and "a fighter allowed to
  approve" are all access grants with `valid_from`/`valid_to`. Revocation sets
  `revoked_at`; nothing is deleted.
- Effective permissions are **derived**, never stored. Moving a soldier to another unit
  moves their default scope automatically.
**Why:** supports arbitrary user-defined hierarchies plus vertical/lateral temporary
authority without duplicating data (single source of truth).

## D-004 — System administrator is a grant, not a flag
2026-11-03 · accepted · closes ARCHITECTURE open decision "source of admin flag"
"Administrator" means holding, at `organization` scope, the permissions to manage roles
and access grants. It is transferable like any grant. Invariant enforced server-side:
an organization always keeps at least one active soldier able to manage access
(no lockout).

## D-005 — Production bootstrap and account linking
2026-11-03 · accepted
- Sign-in is Google only, behind the `AuthProvider` contract.
- **Bootstrap:** on an organization with no accounts, the first sign-in whose verified
  email matches the server secret `BOOTSTRAP_OWNER_EMAIL` becomes the owner (atomic server
  function). The email lives in the server environment, never in source code.
  Without that match, nobody can claim an empty system.
- **Account creation, path 1:** a commander creates a soldier by personal ID (optionally
  with an invite email).
- **Account creation, path 2:** a person signs in with Google and enters their personal ID
  (and details) in onboarding.
- **Linking:** a sign-in is auto-linked to an existing soldier only when the personal ID
  matches **and** the soldier's invite email equals the verified Google email. Any other
  case creates an `account_link_requests` row that an authorized commander approves.
  The response never reveals whether a personal ID exists (no enumeration).
- An unlinked account sees no data.
**Why:** matching on a personal ID alone would let anyone who knows a soldier's ID take
over their record. This is the industry-standard "claim with verification" pattern.

## D-006 — Development mode is the real system with a local identity
2026-11-03 · accepted
`VITE_AUTH_MODE=local` uses a local identity provider and the local data adapter.
On an empty local store the same bootstrap flow makes the developer the owner, so all
permissions are granted *by the real policy*, not by bypassing it. A dev-only identity
switcher allows testing as other soldiers. The production build fails if the auth mode is
local. There is no code path that skips permission checks.

## D-007 — New pure layer: `domain`
2026-11-03 · accepted
`src/domain` holds pure functions (no I/O, no React, no framework): permission policy,
hierarchy (ancestry, cycle detection), leave state machine, availability and rule
evaluation, filter evaluation. It imports `contracts` only. Both `data` and `logic` use it.
**Why:** the local adapter must enforce exactly what the server will enforce. One policy
implementation feeds the local adapter, the UI's "can I?" hints, and the test matrix that
later verifies the Postgres RLS policies.

## D-008 — Server-authoritative data layer
2026-11-03 · accepted
The data adapter behaves like a server: it derives the actor from the session it was
constructed with (never from a parameter the caller passes), filters every read by
permission, validates every write, enforces integrity, and writes audit events.
Workflow changes (approve, reject, cancel, reschedule, link account, grant access) are
**commands**, not raw updates. In remote mode the same commands are server functions
and RLS policies.

## D-009 — Unit hierarchy: `parent_id` is the only source of truth
2026-11-03 · accepted
`units.path` is removed. Ancestry is derived: computed by `domain` locally; in Postgres a
closure table maintained only by triggers (a derived index, never written by app code).
Cycles are rejected in `domain` and by a database trigger. Levels above, below or beside
the current root can be added at any time by re-parenting.
User-defined `unit_levels` (e.g. battalion, company, platoon) classify units.

## D-010 — Memberships are time-bounded rows from day one
2026-11-03 · accepted
A soldier's unit is a `unit_memberships` row (`primary` or `attached`, with
`valid_from`/`valid_to`). The MVP uses only one open primary membership per soldier
(database exclusion constraint). Changing a unit closes one row and opens another, which
keeps history (where a soldier was when a leave happened). Attachments, temporary task
units (`units.kind = 'temporary'`) and simulations are future features that need no
schema change.

## D-011 — Multi-tenant from day one
2026-11-03 · accepted
Every table carries `organization_id`. The MVP runs one organization (company "Sagol").
The tenant boundary is independent of the unit tree: levels above the company (battalion)
are added inside the same organization.

## D-012 — Leaves: whole days, overlaps allowed, availability by union
2026-11-03 · accepted
- Dates are whole days (`start_date`, `end_date` inclusive). Times may be added later as
  extra optional columns (additive change).
- A soldier may have overlapping leaves (e.g. an approved leave plus a sick note plus an
  exam marker). Availability per day = the soldier is unavailable if *any* approved leave of
  an `unavailable` type covers that day. Counts and summaries use that union, so overlaps
  never double count.
- `leave_types.availability_effect` distinguishes real absence (`unavailable`) from markers
  (`available`, e.g. an exam during a leave). `leave_type_groups` (user-defined) separate
  categories like vacation vs course vs mission.
- `leave_batches` group leaves created together (collective leave, rotation round).
- Status is the authoritative current state. `leave_events` is an append-only audit trail.
  Comments live in `leave_comments` with `shared` or `internal` visibility.
- `version` column on every mutable row gives optimistic concurrency (two commanders
  dragging the same leave).

## D-013 — Approval behavior
2026-11-03 · accepted
- New leaves are `pending` by default.
- A creator who holds `leaves:approve` over the subject soldier may create or move a leave
  as `approved` in one step. A per-soldier preference sets the default of that choice.
  The server re-checks the permission. A fighter can never self-approve without it.
- When an approved leave is moved, the organization setting `reschedule_policy` decides:
  keep approved if the actor can approve, or always return to pending.
- The leave type does not affect who approves (permissions do).

## D-014 — Availability rules (replaces "readiness_rules")
2026-11-03 · accepted
Users with permission define `availability_rules`: "at least / at most N (or N%) of
*population* must be available, in *scope*, during *validity*".
- **Scope:** a unit tree, or each descendant unit at a chosen level, or each direct child.
- **Population:** a filter expression (the same filter model the views use): tags (medics,
  drivers), command ranks or seniority (commanders), etc.
- **Metric:** count or percent; `min_value` and/or `max_value`.
- **Validity:** always, a date range (heightened alert), or a deployment.
- **Enforcement:** `soft` (warn and require an acknowledgment that is logged) or `hard`
  (the server blocks the change). Chosen by the rule's author.
- Evaluation is a pure `domain` function over memberships + approved leaves for a date
  range. It powers warnings while approving or dragging, and the timeline "heat" row.
- Option `count_pending_as_unavailable` supports planning ahead.

## D-015 — Tags have categories with selection mode
2026-11-03 · accepted
`tag_categories` (user-defined, e.g. civilian / military / marital status) with
`selection_mode` `single` or `multiple`. A tag inherits its category color unless it has
its own.

## D-016 — Notion-like custom properties
2026-11-03 · accepted
Users can add typed properties to soldiers, units and leaves through
`property_definitions` (text, number, date, boolean, select, multi-select, soldier
reference, unit reference). Values live in the entity's `properties` JSONB, keyed by
definition id (renames are safe) and validated against the definition.
Concepts that business logic depends on (dates, status, unit, rank, tags) stay
first-class columns and tables, never custom properties.

## D-017 — Soft delete and audit columns
2026-11-03 · accepted
Reference and mutable entities carry `created_at`, `created_by`, `updated_at`,
`updated_by`, `version`, `archived_at`. "Delete" in the UI archives. Archived rows stay
referenceable, so history and rule filters never break. Purging is a separate admin
operation, out of MVP scope. Leaves are cancelled, not archived.

## D-018 — Sensitive fields are separated
2026-11-03 · accepted
Personal ID and contact details live in `soldier_private` with its own permission
resource, so row-level security can protect them separately from the public profile.

## D-019 — Derived state is never stored
2026-11-03 · accepted
`deployments.is_active` is removed (derived from dates). Unit paths are derived.
Effective permissions are derived. Availability is derived.

## D-020 — Contracts hold Zod schemas
2026-11-03 · accepted · amends ARCHITECTURE "contracts = types only"
`contracts` defines entities, inputs and settings as Zod schemas, and the TypeScript types
are inferred from them. One definition gives compile-time types and runtime validation
(data adapter, forms, URL search params, environment). `contracts` may import `zod` and
nothing else. It still contains no behavior.

## D-021 — Local adapter uses IndexedDB
2026-11-03 · accepted
The local data adapter uses IndexedDB (through Dexie), not localStorage: real
transactions, indexes, no 5 MB limit, versioned migrations, live queries.

## D-022 — Initial data without mock data: import/export
2026-11-03 · accepted
Real initial data is entered through validated CSV/JSON import (preview, validation
report, then commit through the same commands), plus full organization export/backup.
The same export lets a developer move local data to the real backend. Management screens
exist independently of first run; empty states guide the user to the next step. No
first-run wizard is required.

## D-023 — Single-screen workspace
2026-11-03 · accepted
The product is one main workspace: the central viewport shows the active view engine and
everything else opens in floating surfaces (side drawer on desktop, bottom sheet on
mobile, popovers). Management modules (units, ranks, roles, tags, leave types, rules,
properties) are drawer modules, not separate pages. All view state (view id, date range,
filters, open panel) lives in typed URL search params, so switching views keeps filters
and deep links and the back button work.

## D-024 — First designed component
2026-11-03 · accepted
The design language (Design.md) is derived from the **workspace frame** (floating
navigation, filter bar, empty viewport state) **plus the drawer/sheet hosting the units
tree module**. That covers the central screen and the pattern every action uses, with
content simple enough to get right first.

## D-025 — i18n and theme tokens inside UI sessions
2026-11-03 · accepted
Strings and tokens needed by a UI feature are added in that UI session, under these
rules: keys are typed (a missing key is a compile error), no string or color literal
appears in components, and tooling detects unused keys and raw values.

## D-026 — Libraries
2026-11-03 · accepted (exact versions pinned in session 0.2)
TanStack Router (typed search params), TanStack Query (cache and optimistic updates),
TanStack Table (table engine), TanStack Virtual (long lists and timeline rows),
TanStack Form, React Aria Components (accessible primitives with first-class RTL),
`@internationalized/date` (the only date library; calendar and timezone aware),
`motion` (sheet gestures and transitions), `@dnd-kit` (sortable lists), Zod, Dexie.
Timeline drag is implemented in the engine's pure core with pointer events.
Testing: Vitest, Testing Library, Playwright (mobile and desktop, RTL), axe.

## D-028 — Unified scope model with relative anchors
2026-11-03 · accepted · supersedes the scope part of D-003
Rank bindings and access grants share one scope structure:
`anchor_type` + `include_descendants`, where the anchor is one of
- `self`, `organization`;
- relative to the soldier's primary unit: `home_unit`, `home_ancestor_steps` (N levels up),
  `home_ancestor_at_level` (the ancestor at a given unit level);
- absolute: `unit`, `soldier`.

This lets a role's tree attachment change up, down or sideways, generally (on a rank
binding: "every squad commander sees the whole platoon" = ancestor 1 step up +
descendants) or individually (on a grant to one soldier: "squad commander A of platoon 1
only"). Relative anchors follow the soldier when their membership changes. Absolute
anchors do not.

## D-029 — Effective seniority with personal overrides
2026-11-03 · accepted · extends D-002
A soldier's effective seniority is their rank's `seniority`, unless an active
`seniority_overrides` row exists (temporary with `valid_to`, or permanent without it, at
most one active per soldier per day). Changing a rank's seniority affects every holder at
once. An override affects one soldier. `subject_rank_constraint` (junior / junior or
equal) always compares effective seniority. Effective seniority is derived, never stored.

## D-030 — Account linking without email
2026-11-03 · accepted · refines D-005
Commanders are not required to collect emails or personal IDs:
`soldier_private.personal_id` becomes optional. Linking rules:
- **Auto-link** only on personal ID match + invite email equal to the verified Google
  email (the only case that needs no human).
- **Otherwise** onboarding creates an `account_link_requests` row. Domain computes
  **candidate matches** (exact personal ID, then normalized first + last name) and shows
  them only to the reviewer, never to the requester. The reviewer is a soldier with
  `accounts:approve` over the candidate's unit (no candidate → organization-scope
  approvers). The reviewer links to a candidate, creates a new soldier, or rejects.
- On approval, missing fields on the soldier (personal ID, names) are filled from the
  request. That is the two-way enrichment: whichever side has the data provides it.
- Security holds because nothing is linked without verified email or human approval, and
  the requester never learns whether a match exists.

## D-031 — Availability rules: grouping, global scope, priority
2026-11-03 · accepted · extends D-014
- **Tags and ranks:** the population filter selects by tags (drivers, medics), ranks,
  seniority, or any combination, with multi-select.
- **Grouping:** `group_by` (`none`, `tag`, `command_rank`, optionally restricted to one tag
  category) evaluates the rule separately for each group value. "Always keep at least 2 of
  every selected tag" is one rule: population = the selected tags, group_by = tag,
  min = 2.
- **Global:** `scope_unit_id` NULL means the whole organization.
- **Priority:** every applicable rule is evaluated, and all must hold. When two rules
  evaluate the same **target** (same scope unit, same canonical population, same group
  value, same day), the one with the higher `priority` is effective and the other is
  shown as overridden. Equal priority: both apply, so the strictest wins.
  Example: global "≥2 per tag" (priority 0) and "≥3 medics in platoon 1 during alert"
  (priority 10): medics in platoon 1 during the alert need 3; all else needs 2.
- **Configuration conflicts** (an effective min above an effective max on the same target)
  are detected by domain and shown in the rules module.

## D-032 — Leave types are user-managed. Availability is a partition.
2026-11-03 · accepted · extends D-012
- Leave type groups and leave types (name, palette color key, icon key, availability
  effect, requires reason, order) are created and managed by authorized users. Nothing is
  predefined.
- Default availability effect of a new type is `unavailable`. A single leave may override
  its type's effect (`leaves.availability_effect_override`).
- **Invariant:** for every soldier and day, domain computes exactly one availability status
  (`available` / `unavailable`) plus the list of leaves covering that day. Unavailable if
  any approved leave whose effective effect is `unavailable` covers the day. Present/absent
  lists are a partition of the population: every soldier appears in exactly one list,
  once. Markers (e.g. an exam) are shown as annotations on that single entry. A test
  enforces the invariant.

## D-033 — Simple first-run setup wizard
2026-11-03 · accepted · amends D-022
A guided setup wizard walks through organization → unit levels → units → command ranks →
roles and rank bindings → leave types → tag categories and tags, with an explanation per
step. It reuses the management module forms and the same commands, so there is no second
code path. Each step can be skipped and revisited. Step completion is **derived from
existing data**, not stored as a flag. Import/export (D-022) stays as well.

## D-027 — Backend target (provisional)
2026-11-03 · superseded by D-200
Supabase is recommended: Postgres matches `schema.sql`, Row Level Security matches the
server-authoritative policy model, Google OAuth is built in, and SQL functions host the
commands. Cloudflare D1 is SQLite without RLS, so all authorization would live in Worker
code. Final decision at phase 8. Creating the account and project is done by the owner.

## D-034 — Icons: lucide-react
2026-11-03 · accepted · extends D-026
`lucide-react` is the icon library. Schema `icon_key` values are semantic keys; the UI theme
maps each key to a lucide icon. Components never pick icons by free-form name.
**Why:** product owner decision in session 0.2; it was already in the skeleton.

## D-035 — domain may import `@internationalized/date`
2026-11-03 · accepted · amends D-007
`domain` imports `contracts` and `@internationalized/date` and nothing else. The library is
pure (no I/O, no React) and is the only date library (D-026). Availability, leave and rule
evaluation need calendar arithmetic. The JavaScript `Date` stays forbidden outside the date
adapter (raw-value scan). Enforced by `.dependency-cruiser.cjs`.
**Why:** product owner decision in session 0.2.

## D-036 — Type assertions only in adapters and tests
2026-11-03 · accepted
`as` assertions (other than `as const`) are a lint error except in `src/data/**`,
`src/ui/engines/*/adapter/**` and `*.test.ts(x)`. Tests may pass deliberately invalid input
to prove validation rejects it. `any` and non-null assertions are forbidden everywhere.
**Why:** product owner decision in session 0.2. Adapters sit on untyped boundaries
(IndexedDB, remote payloads) and validate there.

## D-037 — Node 24 LTS and exact dependency versions
2026-11-03 · accepted
Node is pinned to 24 LTS (`.nvmrc` 24.12.0, `engines` `>=24.12.0 <25`, `engine-strict`).
Every dependency is pinned to an exact version (`.npmrc` `save-exact=true`), and
`package-lock.json` is committed. Tooling scripts are TypeScript run directly by Node
(type stripping), so they use erasable syntax only.
**Why:** product owner decision in session 0.2. Reproducible installs locally and in CI.

## D-038 — Contract field names are the schema column names
2026-11-04 · accepted
Contract schemas use the exact `snake_case` table and column names of `docs/schema.sql`
(`first_name`, `command_rank_id`). No camelCase mapping exists in any layer: IndexedDB,
the remote adapter and the UI see the same names as Postgres.
**Why:** product owner decision in session 1.1a. One name per fact removes a mapping layer
and makes the drift test exact.

## D-039 — The schema drift test lives in contracts
2026-11-04 · accepted
`src/contracts/schema-drift.test.ts` reads `docs/schema.sql` and fails when a table, a
column, nullability, a length, a value type or a CHECK vocabulary differs from the
contracts. `.dependency-cruiser.cjs` allows contracts **test files only** to read
`docs/schema.sql`. Production contracts code still imports `zod` only.
`unit_closure` has no contract: it is a Postgres-only derived index (D-009, D-019).
**Why:** product owner decision in session 1.1a.

## D-040 — Valid permission combinations
2026-11-04 · accepted · refines D-003
Only these `(resource, action)` pairs are valid. Contracts lists them
(`PERMISSION_ACTIONS_BY_RESOURCE`, `Permission`), and the `role_permissions` contract
rejects any other pair.

| resource | actions |
|----------|---------|
| organization | view, update |
| unit_levels, units, command_ranks, tags, leave_types, deployments, availability_rules, properties, roles | view, create, update, delete |
| seniority_overrides | view, create, delete (= revoke) |
| soldiers | view, create, update, delete (= archive) |
| soldier_private | view, update |
| memberships | view, update |
| leaves | view, create, update, delete (= cancel), duplicate, approve, export |
| leave_comments, internal_comments | view, create |
| access_grants | view, create, delete (= revoke) |
| accounts | view, approve |
| data_transfer | export, import |

Assigning a tag to a soldier is `soldiers:update`. "delete" never hard-deletes (D-017).
**Why:** product owner decision in session 1.1a. A closed list keeps the roles screen free
of meaningless pairs such as `tags:approve`.

## D-041 — Settings defaults
2026-11-04 · accepted · refines D-013
- `OrganizationSettings.reschedule_policy`: `keep_if_can_approve` (default) or
  `always_pending`. With the default, moving an approved leave keeps it approved only if the
  actor holds `leaves:approve` over the soldier. Otherwise it returns to `pending`.
- `SoldierPreferences.create_leaves_as_approved`: default `false`. It only pre-selects
  the choice, and the server re-checks the permission.
- Both JSONB columns default to `{}`. The contract schemas fill in the defaults when they
  parse.
**Why:** product owner chose the reschedule default in session 1.1a. The preference
default is the conservative choice.

## D-042 — Date and time representation in contracts
2026-11-04 · accepted
`DATE` columns are ISO calendar-date strings (`YYYY-MM-DD`). `TIMESTAMPTZ` columns are
ISO 8601 date-time strings with an offset. Contracts cannot import a date library
(D-020), so domain converts them with `@internationalized/date` (D-035). `NUMERIC`
columns are numbers.

## D-043 — Open items live in one file
2026-11-04 · accepted
`docs/OPEN_ITEMS.md` is the single source of truth for work one session leaves for another.
Each item has a permanent id (`OI-NNN`), a target session (roadmap number, or a layer when
not fixed yet), its source session, a status and notes. Every session reads it at the start
and takes in scope the open items targeted at it. At the end it closes what it resolved,
adds new items, and its handoff refers to items by id instead of copying them. Rows are
never deleted. An item not resolved in its target session is moved explicitly, with a reason.
**Why:** product owner decision in session 0.3. Sessions read only the latest handoff, so an
item aimed several sessions ahead (e.g. leave filters for 3.3) could be lost.

## D-044 — Ids of new rows are generated by the caller
2026-11-04 · accepted
Every create input carries its own `id` (UUID), generated by the caller. The adapter
rejects an id that is already taken (`already_exists`). Server-side defaults stay in
`schema.sql` for rows created outside the commands.
**Why:** product owner decision in session 1.1b. Optimistic updates (3.3) know the id at
once, an import batch can reference rows created earlier in the same batch, and moving an
export to the backend keeps every id.

## D-045 — Command input conventions
2026-11-04 · accepted
- Inputs are strict Zod objects: an unknown key (for example `status`, `organization_id`)
  is rejected, not dropped.
- Field names are column names of the target table (D-038), plus a closed set of command
  fields (`expected_version`, `changes`, `acknowledged_rule_ids`, `as_approved`, ...).
  A contracts test enforces it.
- Actor, organization, audit columns and versions are never input. The adapter takes them
  from the session (D-008). MVP: one organization per installation, so an unlinked identity
  (bootstrap, link request) belongs to that organization.
- Update = `{ id, expected_version, changes }` with at least one change. The adapter merges
  `changes` into the stored row and parses the merged row with the entity schema.
- Archive = `{ id, expected_version }`. Reorder = the full ordered list of
  `{ id, expected_version }`; `sort_order` is set only at creation and by reorder.
- Workflow columns change only through their command: `units.parent_id` (`moveUnit`),
  memberships (`changeMembership`), leave status and dates (`transitionLeave`,
  `rescheduleLeave`).
- Set-like child rows (`role_permissions`, `soldier_tags`, `deployment_members`) are
  replaced as a whole set, guarded by the parent's version.
- Commands are grouped by resource in `DataCommands` (`commands.leaves.transition`).
**Why:** product owner approved in session 1.1b.

## D-046 — Error model
2026-11-04 · accepted
Every command and query returns `Result<T>` (`{ ok: true, value } | { ok: false, error }`)
and never throws across a layer. `AppError.code` is one of `validation_failed` (with
`issues: { path, code }[]`), `rule_violation`, `rule_acknowledgment_required` (with
`violations`), `unauthenticated`, `account_not_linked`, `forbidden`, `not_found`,
`stale_version`, `bootstrap_not_allowed`, `unavailable`, `internal`. `IssueCode` unites
field codes, the row-check codes (`SchemaIssue`) and state codes (integrity, invariants,
domain rules). A row the actor may not view answers `not_found`, never `forbidden`, so
errors reveal nothing about rows outside the actor's scope.
**Why:** product owner approved in session 1.1b. ARCHITECTURE requires typed results
with stable codes; one vocabulary lets the UI map every code to i18n.

## D-047 — Soft-rule acknowledgment protocol
2026-11-04 · accepted · refines D-014
Commands that change leaves take `acknowledged_rule_ids`. If a hard rule would break, the
command fails with `rule_violation`. If a soft rule would break and its id is not
acknowledged, it fails with `rule_acknowledgment_required` and the violations. The UI
shows them and retries with the ids. The acknowledgment is stored in
`leave_events.acknowledged_rule_ids`. The command is the authority; live warnings in the
UI come from the same domain evaluation.
**Why:** product owner approved in session 1.1b.

## D-048 — Auth and session contracts
2026-11-04 · accepted
- `AuthMode` is the same vocabulary as `soldier_accounts.provider` (`IdentityProvider`):
  `google`, `local`. `DEVELOPMENT_ONLY_AUTH_MODES = ['local']` (D-006).
  `DataAdapterMode` = `local`, `remote`.
- The data adapter is constructed with an `IdentitySource` and resolves the session itself:
  `signed_out`, `unlinked` (signed in, no soldier: onboarding or bootstrap, sees no data)
  or `linked` (soldier and organization).
- `OnboardingState.bootstrap_available` is true only for the identity allowed to claim an
  empty organization.
- The local provider adds `signInAs` and `listIdentities` (the dev identity switcher).
  It changes who acts, never what the policy allows.
**Why:** product owner approved in session 1.1b.

## D-049 — Leave command set
2026-11-04 · accepted · extends D-012, D-013
`create`, `createBatch` (a collective leave in a `leave_batches` row, atomically),
`duplicate` (copies type, effect override, reason and properties of one leave to other
soldiers or dates; `leaves:duplicate`), `update` (type, effect override, reason,
properties), `reschedule` (dates), `transition` (`approve`, `reject`, `cancel`, `reopen`,
with an optional comment). Comments: `add`, `edit`, `archive`. Which transitions are
allowed from which status is domain's state machine (1.2).
**Why:** product owner approved in session 1.1b.

## D-050 — Import and export
2026-11-04 · accepted · refines D-022
`importBatch` is an ordered list of operations, each a command name and that command's
input. It runs inside one transaction, all or nothing. `dry_run` validates and reports
per operation without writing (the import preview). Export is
`{ format_version, exported_at, tables }` with every table's rows as stored, except the
derived `unit_closure`.
**Why:** product owner approved in session 1.1b. Import uses the same commands, so it
has no path around validation or permissions.

## D-051 — Phase audits are separate, read-only sessions
2026-11-04 · accepted
At the end of each phase the roadmap has an audit row (`A1` … `A8`). The product owner
opens it as its own session using `docs/AUDIT.md`. The audit reads and reports only: it
checks intent, decision coverage, test meaning, documentation sync, open-item health and
cross-session drift, which the automated checks do not cover. It does not report choices a
decision explains, work assigned to later sessions, or style, and it proposes no fixes.
Accepted findings become `OPEN_ITEMS.md` entries, recorded by a docs session, and are fixed
in the owning layer's session. Execution sessions never audit; they remind the owner when
an audit row is next or still pending.
**Why:** product owner decision in session 0.4. A review that also fixes would cross
layers and bypass the session rules; a review that re-checks automated gates wastes tokens.

## D-052 — Each session recommends the model and effort for the next one
2026-11-04 · accepted
The handoff and the closing message name the next roadmap row and recommend a Claude model
and effort level for it, with a one-line reason, following the guide in
`docs/sessions/TEMPLATE.md`. The owner decides.
**Why:** product owner decision in session 0.4, to spend tokens where judgment matters.

## D-053 — What a permission scope covers (policy targets)
2026-11-04 · accepted · refines D-003, D-028
`can()` checks a permission against a **target** of one of three kinds:
- **soldier** (leaves, comments, soldier rows, private fields, memberships, seniority
  overrides, access grants by grantee): covered by `self` (the holder only), by a `soldier`
  anchor (that soldier), by a unit scope when the soldier's primary unit today is the
  anchor unit (or a descendant, with `include_descendants`), and by `organization`.
- **unit** (units, deployments, availability rules with a scope unit, placements): covered
  by a unit scope (the anchor unit, or a descendant with `include_descendants`) and by
  `organization`.
- **organization** (organization, unit levels, command ranks, tags, leave types,
  properties, roles and rank bindings, data transfer, global availability rules, top-level
  units): `view` is covered by any non-empty scope; every other action only by
  `organization`.
Domain lists the target kinds each resource accepts (`TARGET_KINDS_BY_RESOURCE`). A
target of another kind is refused.
Domain is clock-free: callers pass `today` (organization time zone) and `now`.
**Why:** product owner approved in session 1.2a. Lets the baseline role show reference
data to everyone without letting a unit commander change organization-wide data.

## D-054 — A soldier's unit for policy is the primary membership today
2026-11-04 · accepted · refines D-028
The home unit of a permission holder (relative anchors) and the unit of a subject soldier
are the unit of the soldier's `primary` membership that covers today. A soldier with no
such membership is covered only by `organization`, `self` and `soldier` scopes, and holds
no relative unit scope.
**Why:** product owner approved in session 1.2a.

## D-055 — Unresolvable anchors give an empty scope
2026-11-04 · accepted · refines D-028
An anchor that cannot be resolved (more steps up than the tree has, no ancestor at the
level, a holder without a home unit) resolves to an empty scope that covers nothing.
`home_ancestor_at_level` includes the home unit itself.
**Why:** product owner approved in session 1.2a. Fails closed.

## D-056 — Only active, linked soldiers hold permissions
2026-11-04 · accepted · refines D-003
A soldier holds permissions (baseline, rank bindings and grants) only while
`status = 'active'`, not archived, with a non-revoked account (`soldier_accounts`).
Otherwise the soldier holds nothing.
**Why:** product owner approved in session 1.2a (active and not archived); the account
condition is D-003's "every active linked soldier", applied to every source.

## D-057 — Subject rank constraints with missing ranks
2026-11-04 · accepted · refines D-029
`subject_rank_constraint` compares effective seniority today. A subject without seniority
(no rank and no override) is junior to every holder with seniority. A holder without
seniority gets only `any` permissions. `junior` excludes the holder's own record,
`junior_or_equal` includes it. The constraint applies to soldier targets only.
**Why:** product owner approved in session 1.2a.

## D-058 — What counts as an active permission source
2026-11-04 · accepted
Archived roles and archived rank bindings grant nothing. An access grant is active when
`revoked_at` is NULL and `valid_from <= now < valid_to` (NULL `valid_to` = open).
Timestamps are compared as instants, not as strings (OI-009).
**Why:** product owner approved in session 1.2a.

## D-059 — Access-manager invariant (no lockout)
2026-11-04 · accepted · refines D-004
An access manager is an active, linked soldier (D-056) who holds `access_grants:create`,
`access_grants:delete` and `roles:update` at `organization` scope from sources without
expiry (a rank binding, or a grant without `valid_to`). Every write that can change
permissions is checked on the state after the change: if no access manager remains, the
data layer rejects it with `last_access_manager`.
**Why:** product owner approved in session 1.2a. A grant that expires later would lock the
organization out with no write to reject.

## D-060 — No privilege escalation
2026-11-04 · accepted · refines D-003
An actor may grant a role, or add `(resource, action)` pairs to a role, only when the actor
already holds every one of those pairs (at any non-empty scope). Removing pairs is not
limited. A missing pair makes the command fail with `forbidden`.
**Why:** product owner approved in session 1.2a. Without it, `roles:update` or
`access_grants:create` would let anyone give themselves any permission.

## D-061 — domain tests may import vitest
2026-11-04 · accepted · amends D-035 for test files only
`src/domain/**/*.test.ts` may also import `vitest`. Production domain code still imports
`contracts` and `@internationalized/date` only. Enforced by `.dependency-cruiser.cjs`.
**Why:** domain is unit-tested (ROADMAP 1.2, 1.3), like contracts (D-039).

## D-062 — Decision index; read rule unchanged
2026-11-04 · accepted · partly resolves OI-015
- `DECISIONS.md` starts with an index: one row per decision with its topic, every layer it
  affects, and the later entries that supersede, amend, refine or extend it. A new entry
  adds its row in the same commit, and updates the "changed by" column of the rows it
  changes. The index is navigation; entry bodies are still never edited.
- The read rule does not change: every session reads all of `DECISIONS.md` and the other
  start-of-session documents (`CLAUDE.md`).
- Closed open items are not archived now.
- The rest of OI-015 (archive, narrower read rule, condensed ARCHITECTURE) waits for a new
  trigger: reading the start-of-session documents takes more than ~10% of the context
  window, or sessions are compacted before they finish.
**Why:** product owner decision in session 0.5. The index makes supersessions and layer
impact visible at once and prepares a narrower read later, without the risk of a session
missing a decision today.

## D-063 — Leave state machine and its permissions
2026-11-04 · accepted · refines D-013, D-049
Status after each transition (absent = refused):

| from | approve | reject | cancel | reopen |
|------|---------|--------|--------|--------|
| pending | approved | rejected | cancelled | — |
| approved | — | rejected | cancelled | pending (undo the approval) |
| rejected | — | — | — | pending |
| cancelled | — | — | — | pending |

- Permissions, checked with `can()` on the leave's soldier: approve and reject need
  `leaves:approve`; cancel needs `leaves:delete`; reopen needs `leaves:approve` from
  `approved` and `leaves:create` from `rejected` or `cancelled` (like a new request).
  Creating needs `leaves:create` (`duplicate`: `leaves:duplicate`), plus `leaves:approve`
  when created as approved (D-013).
- Approve and reject record the actor and the time in `reviewed_by` / `reviewed_at`.
  Reopen clears them (a pending leave has no review). Cancel keeps them.
- Events: `approved`, `rejected`, `cancelled`, `reopened`, with `from_status` / `to_status`.
- A refused step answers `archived` when the leave is cancelled, else `invalid_transition`.
- Comments may be added in any status, with `leave_comments:create` (shared) or
  `internal_comments:create` (internal). Only the author edits or archives a comment
  (anyone else: `forbidden`). An archived comment answers `archived`.
**Why:** product owner decision in session 1.2b.

## D-064 — Editing a leave and its approval
2026-11-04 · accepted · refines D-013, D-041, D-049
- `update` (type, effect override, reason, properties) and `reschedule` (dates) need
  `leaves:update` and are allowed on `pending` and `approved` leaves only. A rejected or
  cancelled leave is reopened first (D-063).
- A **material** edit of an approved leave (the dates move, or the type or the effect
  override changes) follows `reschedule_policy`: it stays approved only under
  `keep_if_can_approve` when the actor holds `leaves:approve` over the soldier, and the actor
  becomes its reviewer (the actor approves the new state). Otherwise it returns to pending
  and the review is cleared. Reason and properties never change the status.
- Events `updated` / `rescheduled` carry `from_status` / `to_status` only when the status
  changes.
- A leave type with `requires_reason` needs a non-blank reason (`reason_required`).
**Why:** product owner decision in session 1.2b: a type change can change availability as
much as a date move does.

## D-065 — Property values, options and tag selection
2026-11-04 · accepted · refines D-015, D-016
- "No value" is an absent key. NULL, blank text and empty lists are not stored
  (`property_value_invalid`), so emptiness has one representation.
- Value shapes: text = non-blank string; number = finite number; date = calendar date
  string; boolean; select = id of a current option; multi_select = non-empty list of
  distinct current option ids; soldier_ref / unit_ref = an id (its row is checked by the data
  layer).
- A write checks only new or changed values (JSON equality, key order ignored): unknown
  definition or one of another entity type → `property_unknown`; archived definition →
  `reference_archived`; wrong shape → `property_value_invalid`. Unchanged values that became
  invalid later (option removed, definition archived) are left alone, so an unrelated edit
  never fails.
- Required, non-archived definitions are enforced on creation and on writes that change the
  properties (`property_required`).
- Only `select` / `multi_select` have options (`property_options_invalid`). Option ids and
  labels (case and spaces ignored) are distinct (`duplicate_item`). Removing an option is
  always allowed; stored values keep its id.
- Tags: a soldier holds at most one tag of a `single` category, archived tags included
  (`tag_single_selection` at the second). Switching a category to `single` is refused while
  a soldier holds two of its tags.
- Domain reports paths relative to the row (`properties.<id>`); the data layer nests them
  under the input field (`changes`).
**Why:** product owner decision in session 1.2b (check changes only).

## D-066 — Account-link matching and personal ids
2026-11-04 · accepted · refines D-030
- **Names** compare normalized: niqqud and accents removed, geresh, gershayim and quotes
  removed, hyphen and maqaf as spaces, final letters as regular letters, lower case, single
  spaces, trimmed. A name matches when first and last name are equal, in order or swapped.
  A name that normalizes to nothing matches nobody.
- **Personal ids** are normalized: spaces, dashes and dots removed, an all-digit id without
  leading zeros, letters upper case; nothing left = no id. The data layer stores every
  personal id in this form (`soldier_private.personal_id`,
  `account_link_requests.claimed_personal_id`), so the unique index catches one person
  typed two ways. Emails compare trimmed and lower case.
- **Candidates** are soldiers that are not archived and have no account row (a revoked one
  included: the schema allows one account row per soldier). Inactive soldiers are included.
  Personal-id matches come first, then name matches; each soldier once.
- **Auto-link** only when exactly one candidate has the personal id and an invite email equal
  to the verified email. Otherwise a pending request.
- **Review:** `accounts:approve` over any candidate; without candidates, at organization
  scope. The same check decides which requests a reviewer sees. Only a pending request is
  reviewed or cancelled (`invalid_transition`).
- **Enrichment:** approval fills the soldier's missing personal id from the request. Names
  are NOT NULL and never overwritten.
**Why:** product owner decision in session 1.2b.

## D-067 — Filter semantics and canonical form
2026-11-04 · accepted · refines D-031 (canonical population)
- A filter is evaluated for one soldier on one day: `unit` uses the primary membership that
  day (with descendants when asked), `seniority` the effective seniority that day (none
  never matches). Rank, status, tags and properties are current values.
- Property operators per data type: text `equals`, `not_equals`, `contains`, `any_of`;
  number `equals`, `not_equals`, `any_of`, ordering; date `equals`, `not_equals`, ordering;
  boolean `equals`, `not_equals`; select and references `equals`, `not_equals`, `any_of`;
  multi_select `contains`, `any_of`. Every type also has `is_empty` / `is_not_empty`.
  Operand: NULL for emptiness, a non-empty list for `any_of`, one item otherwise; option
  operands must be current options when the filter is written.
- Negative operators are exact complements (no value matches `not_equals`). Text compares
  folded (case and surrounding spaces ignored). A stored value that does not fit its type
  counts as empty. A property condition whose definition is missing or belongs to another
  entity matches nobody.
- Writes check property conditions (`property_unknown`, `filter_operator_invalid`,
  `invalid_value`, paths from `where`); domain lists the referenced rows for the data
  layer's integrity checks.
- **Canonical form** is structural: id lists sorted without repetition, nested and/or
  flattened, repeated children removed, children sorted, one-child and/or unwrapped, double
  negation removed, a one-tag `all` written as `any`, `any_of` operands sorted. Equal keys
  mean the same population (rule targets, D-031). Filters equivalent only by meaning keep
  different keys. Filters are stored as entered.
**Why:** product owner decision in session 1.2b (complement, case-insensitive); the
canonical form follows D-031.

## D-068 — Schema issue mapping
2026-11-04 · accepted · refines D-046
One pure domain function (`issuesFromSchema`) maps Zod issues, typed structurally, to field
codes: missing or NULL → `required`; blank text that must not be empty → `required`;
non-integer → `not_integer`; wrong type → `invalid_type`; length bounds of text and lists →
`too_short` / `too_long`; numeric bounds → `too_small` / `too_big`; formats →
`invalid_format`; contract refinements keep their `IssueCode`; each unknown key →
`unknown_field` at its own path; anything else → `invalid_value`. Each `(path, code)`
appears once. The data adapter and the forms (through logic) use the same function.
**Why:** OI-016; one mapping keeps adapter and form errors identical.

## D-069 — `personal_id` is the military personal number
2026-11-05 · accepted · refines D-030, D-066
`soldier_private.personal_id` and `account_link_requests.claimed_personal_id` hold the
soldier's military personal number (מספר אישי), not the national identity number (תעודת
זהות). No identity-number check digit is validated; normalization stays as in D-066. UI
labels say "מספר אישי". Column names do not change.
**Why:** product owner clarification in session 0.6.

## D-070 — Availability of a soldier on a day
2026-11-05 · accepted · refines D-012, D-032
- For a soldier and a day, domain derives one status and the leaves covering the day. Pending
  and approved leaves are listed, each with its effective effect and whether it counts.
  Rejected and cancelled leaves are never listed.
- A leave counts when its effective effect is `unavailable` and it is approved, or pending
  while pending leaves are counted (a rule's `count_pending_as_unavailable`; a view chooses
  its own). The soldier is unavailable when any listed leave counts.
- A leave whose type is missing takes the default effect `unavailable`. Archived types keep
  their effect.
- A day's partition lists every given soldier once (repeated ids once) in the present or the
  absent list. A test enforces it on a generated world.
**Why:** the D-012 / D-032 invariant, made exact in session 1.3.

## D-071 — Rule targets, populations and thresholds
2026-11-05 · accepted · refines D-014, D-031
- **Days:** a rule applies on a day when it is enabled, not archived, inside
  `effective_from` … `effective_to` (NULL = open), and, with a deployment, the deployment is
  not archived and runs that day (NULL end = open). The deployment limits the days and the
  soldiers.
- **Evaluated units:** `unit_tree` = the scope unit (NULL = the whole organization);
  `each_child` = its direct children (global: the top-level units);
  `each_descendant_at_level` = its descendants at the level, not the scope unit itself
  (global: every unit at the level). Only units that are not archived and inside their
  `valid_from` … `valid_to` that day; an archived scope unit gives no targets. The evaluated
  unit is the target's scope unit, so a `unit_tree` rule on platoon 1 and an `each_child`
  rule evaluated on platoon 1 share targets (D-031).
- **Population:** soldiers that are active, not archived, have a primary membership that day
  inside the evaluated unit's tree (any unit for the whole organization), match the
  population filter that day (D-067), and, with a deployment, are its members that day
  (member dates, NULL = the deployment's dates). Soldiers placed directly on the scope unit
  of `each_child` / `each_descendant_at_level` belong to no target.
- **Thresholds** are counts of available soldiers. A minimum rounds up and a maximum rounds
  down (`percent`: value % of the population), which is exactly "available / population ≥
  min %" and "≤ max %". Values are compared in hundredths, so float error never moves a
  count. Violations report `required` and `actual` as counts.
**Why:** product owner decisions in session 1.3 (exact rounding, active placed soldiers,
deployment days and members, soldiers on the scope unit not counted).

## D-072 — Rule groups, priority and conflicts
2026-11-05 · accepted · refines D-031
- **Groups:** `group_by = tag` evaluates the tags the population filter selects positively
  (a `tag` condition with `any` / `all` outside a negation, or `none` under one) plus the tags
  held by the target's soldiers, limited to `group_tag_category_id` when set. `command_rank`
  does the same with ranks. Archived tags and ranks form no group. A selected group with no
  soldier is still evaluated, so "at least 2 drivers" fails in a platoon without drivers.
- **Priority:** on one target (evaluated unit, canonical population key, group, day) the
  rules with the highest priority are effective; the others are overridden and never
  violate. Priority is resolved on all targets before a result is narrowed to some soldiers.
- **Conflicts:** among the effective rules of a target, a largest required minimum above a
  smallest allowed maximum (as counts, that day) is a configuration conflict, listing the
  rules that set those bounds. One rule can conflict with itself after rounding (50 % … 50 %
  of 1 soldier = at least 1, at most 0).
**Why:** product owner decision in session 1.3 (selected groups evaluated even when empty);
the rest follows D-031.

## D-073 — Leave changes and rule enforcement
2026-11-05 · accepted · refines D-014, D-047
- A leave command evaluates the effective rules before and after the change, on the days any
  changed leave covers (old and new dates) and on the targets that count its soldier. A
  broken bound is a violation only when the change makes it worse: fewer available under a
  minimum, or more available over a maximum. Cancelling or rejecting never breaks a minimum,
  and a change that keeps the count never violates.
- The command's answer: any hard violation → `rule_violation` with the hard ones; else a soft
  violation whose rule is not acknowledged → `rule_acknowledgment_required` with every soft
  violation; else the change proceeds and the broken soft rules' ids are stored in
  `leave_events.acknowledged_rule_ids`.
- Only leave commands are gated (D-014). Membership, tag, status and rule changes are not;
  their effect shows in the evaluation.
**Why:** product owner decision in session 1.3 (only a change that makes it worse).

## D-074 — Config vocabularies
2026-11-05 · accepted · refines D-020, D-023; extends D-061 (config tests)
`config` holds, as constants with no logic beyond validation:
- **Env:** `EnvSchema` and `parseEnv(raw, { production })` over `VITE_AUTH_MODE`,
  `VITE_DATA_ADAPTER`, `VITE_REMOTE_URL`, `VITE_REMOTE_ANON_KEY`, built from `AuthMode` and
  `DataAdapterMode` (D-048). Blank counts as unset. The remote adapter requires URL and key;
  a production parse refuses `DEVELOPMENT_ONLY_AUTH_MODES`. It returns issues
  (`missing`, `invalid`, `development_only`, `required_for_remote`), never throws.
- **Palette:** 12 closed `color_key` values: red, orange, amber, lime, green, teal, cyan,
  blue, indigo, purple, pink, gray. Adding one is a config + theme change, no schema change.
- **Breakpoints:** Tailwind's `sm 640`, `md 768`, `lg 1024`, `xl 1280`; desktop (top bar,
  side drawer) from `md`, mobile (bottom bar, bottom sheet) below.
- **Views and URL:** view ids `timeline`, `calendar`, `list`, `table`, default `timeline`;
  search params `view`, `from`, `to`, `filter`, `panel`, `entity`. Panel ids and the
  encoding of `filter` belong to the sessions that build them.
- **Storage:** IndexedDB name `sagol`; one `localStorage` key, the local identity (D-006).
- **Dates:** locale `he-IL`, week starts on Sunday, six `Intl` format presets. The
  organization time zone stays in its settings.
- `src/config/**/*.test.ts` may also import `vitest`, like contracts (D-039) and domain
  (D-061). Enforced by `.dependency-cruiser.cjs`.
**Why:** product owner chose the 12-color palette and Tailwind breakpoints in session 1.4.
Default view, URL names, storage names and the Sunday week start are the session's
proposals, changeable by a later entry.

## D-075 — Vertical slices: one session = one slice, one commit = one layer
2026-11-08 · accepted · supersedes the session rule in ARCHITECTURE iron rule 1 and
`CLAUDE.md`; refines D-025, D-043, D-052
- Work is ordered by `docs/FEATURE_MAP.md`. Each slice takes one feature from the data layer
  to the screen, in dependency order, and ends with something the owner can run.
- One session = one slice (or one non-code track). A slice that will not fit is split at a
  smaller demo, and the split is recorded in the map.
- One commit = one layer, in the order `docs/contracts` → `domain` → `config` → `data` →
  `logic` → `i18n` + `ui` → `app` → `e2e`. Each commit passes `npm run check`. A pre-commit
  guard (added in V0) rejects a commit whose `src/` files cross layers. `i18n` with `ui` is
  the one allowed pair (D-025). Files outside `src/` (docs, scripts, e2e, root config) are
  not a layer. `src/main.tsx` counts as `app`.
- Layer boundaries do not change: `index.ts` only, aliases only, `npm run check:layers`.
- A fix goes in the layer that owns it, in its own commit in the same slice when the slice
  needs it. Otherwise it becomes an open item with a target slice.
- A model change updates `schema.sql`, `DECISIONS.md` and contracts together in one commit,
  first in the slice, after the owner's approval when it needs a decision.
- A slice is done when `npm run check` and `npm run build` are green, its demo runs in
  Playwright (desktop, mobile, RTL, axe), and the handoff gives the owner steps to see it in
  a browser.
- Roadmap rows and open-item targets use slice ids (`V3`). Rows 2.x to 7.x and 8.5 are
  replaced (mapping in the map). Rows 8.1 to 8.4 keep their ids.
**Why:** product owner decision in session 0.7. Building bottom-up gave no sign that the
product looks right or works. A tool guarding each commit keeps the separation at least as
strict as session discipline did.

## D-076 — The adapter grows by slice; no stubs, no dead controls
2026-11-08 · accepted · refines D-048
- `DataAdapter` stays the full contract. While an adapter is incomplete, its type is a `Pick`
  of `DataCommands` and `DataRepositories` holding what exists. Each `logic` module declares
  the narrow port it needs, and `app` wires what exists. No path returns "not implemented".
  When every group exists, each adapter `satisfies DataAdapter`.
- A control renders only when its action works end to end. Lists of choices come from what
  exists (the view switcher reads the engine registry).
- Every read and write goes through the policy from the first command. The owner passes
  because of a real grant (D-006).
- The shared contract suite grows with each slice and takes a `seed` port per adapter (local:
  direct store writes, inside test files only). Denial paths are tested before the screens
  that create their rows exist.
**Why:** a stub is a workaround that fails at runtime, while a narrow type fails at compile
time. Product owner asked for no components that do not work (session 0.7).

## D-077 — Visual direction: Stone 3, self-hosted Heebo
2026-11-08 · accepted · refines D-024; extends D-026
- The owner's canvas artboard "אבן 3" is the visual direction, not a final spec. Its values
  are in `docs/FEATURE_MAP.md`, section 6. V0 turns them into semantic tokens and primitives.
  `docs/Design.md` is still derived from what is built (D-024) and binds later UI.
- Heebo is self-hosted from an npm package (`@fontsource-variable/heebo`, pinned in V0), never
  loaded from a third party at runtime.
- Glass surfaces have solid fallbacks under `prefers-reduced-transparency`.
- A control in the mock is not a product decision by itself (OI-032).
**Why:** product owner decisions in session 0.7. Self-hosting avoids third-party requests and
works without a network.

## D-078 — Audits follow milestones
2026-11-08 · accepted · amends D-051
Audit rows follow the milestones of `docs/FEATURE_MAP.md`: A1 (contracts and domain) stays,
A2 after M1, A3 after M2, A4 after M3, A5 after M4, A6 after M5, A7 after M6. A8 is retired.
A1 may run alongside V0: its findings become open items with a target slice. Everything else
in D-051 stays: audits are separate, read-only and opened by the owner.
**Why:** phases no longer exist as build stages. Product owner chose in session 0.7 not to hold
V0 for A1, which reads only and can run in parallel.

## D-079 — The bootstrap owner role holds every valid permission pair
2026-11-08 · accepted · resolves OI-017 · refines D-004
`bootstrapOwner` creates an owner role with every pair of `PERMISSION_ACTIONS_BY_RESOURCE`,
granted at `organization` scope without expiry. After that it is an ordinary role and grant,
which can be changed and transferred under D-059 and D-060.
**Why:** D-060 lets nobody grant a pair they do not hold. An owner holding only access
management could never give anyone, itself included, any other permission, and the
organization would be stuck. Product owner approved in session 0.7.

## D-080 — `fake-indexeddb` for data tests
2026-11-08 · accepted · resolves OI-007 · extends D-026
`fake-indexeddb` is a pinned dev dependency, used only by test setup so Dexie runs under Node.
Playwright covers the real browser. Added in V0.
**Why:** product owner approved in session 0.7. The contract suite must run in `npm run check`.

## D-081 — Start-of-session reading follows the slice
2026-11-08 · accepted · supersedes the read rule of D-062; resolves OI-015 part (c)
A slice session reads `ARCHITECTURE.md`, `ROADMAP.md`, `OPEN_ITEMS.md`, the latest handoff, and
`FEATURE_MAP.md` sections 2 and 3 with its slice card. In `DECISIONS.md` it reads the index, the
baseline entries and the entries its card lists, plus whatever their "Changed by" column names
and any other entry the work turns out to touch. In `schema.sql` it reads the tables the slice
touches. Audits and docs sessions that change decisions read `DECISIONS.md` in full. When
unsure, read more.
**Why:** product owner decision in session 0.7. The documents reached about 36k tokens, and
slice sessions need more room for work than single-layer sessions did. The index tags every
layer a decision affects, so a narrower read stays safe (D-062).

## D-082 — Go-live before completion features
2026-11-08 · accepted
M5 (import/export and rows 8.1 to 8.4) comes before M6 (more views, custom properties,
deployments and batches, setup wizard, Dark Mode). From M6 on, each slice also updates the
remote adapter and server functions, and the contract suite holds both adapters to the same
behavior. M3 and M4 do not depend on each other: the owner picks their order at the end of M2
(OI-031).
**Why:** IndexedDB lives on one device (D-021), so two real people can use the product only on
the backend. Product owner approved in session 0.7.

## D-083 — One source of the current time: `TimeSource`
2026-11-08 · accepted · refines D-048, D-053 · from audit A1, OI-004
`contracts` defines `TimeSource`, an interface beside `IdentitySource` with `now()` returning a
`Timestamp`. `DataAdapterFactory` takes it beside `identity`. The only implementation that reads the
system clock lives in `app`, which is the path OI-004 adds to `RAW_DATE_ALLOWED_IN`. `app` gives the
same source to `logic`. Tests inject a fixed time. Domain stays clock-free: callers derive its `Clock`
with `clockAt(timezone, now)`.
**Why:** product owner approved in session 0.8. One source keeps audit columns, policy checks and UI
hints on the same time, and tests never depend on the real clock. The name differs from domain's
`Clock` because the two are different things: a source of the time, and today and now for one
organization.

## D-084 — Domain validates the organization time zone
2026-11-08 · accepted · from audit A1, OI-035
One domain function decides whether a string is a time zone the runtime knows. `contracts` keeps the
length check only. The data layer calls the function on every write of `organizations.timezone`
(`bootstrapOwner`, `updateOrganization`) and rejects a bad value with `validation_failed`, code
`invalid_value`, at path `timezone`. Forms get the same answer through `logic`.
**Why:** product owner approved in session 0.8. Validity depends on the runtime's time-zone data,
domain already owns time, and contracts hold no behavior (D-020). A bad value that reached `todayIn`
would throw across a layer, against D-046.

## D-085 — The `can` hint moves to V1, computed by the adapter
2026-11-08 · accepted · refines D-076 · changes card V0
V0 builds no `can` hint in `logic`: no V0 control uses one, and exporting it unused would be dead
code. V1, the first slice with a gated control, builds it. Direction for V1 (OI-043): the hint asks
the adapter, as a contract read such as `session.can(...)`, instead of evaluating the policy in
`logic`. Authorization itself goes through the policy from V0 on (D-076).
**Why:** product owner approved in V0. `can()` reads a full policy snapshot, and every repository
read is filtered, so `logic` cannot rebuild it without seeing the whole organization's permissions.
In remote mode the same read maps to `has_permission()`.

## D-086 — V0 setup choices
2026-11-08 · accepted · refines D-006
- `.env.development` is committed, so `npm run dev` and the Playwright demo need no setup file. A
  production build does not read it.
- With the local provider, any verified identity may claim an empty store, and the first one wins.
  There is no server secret locally. "Empty" means no organization and no account.
- The claim form picks the time zone from a searchable list of the runtime's zones, starting at the
  device's zone. Zone names stay in English (IANA).
- A valid env whose adapter or auth provider is not built yet (`google`, `remote`, until row 8.4 and
  row 8.3) shows the startup error screen. Nothing is stubbed (D-076).
- The local identity's one `localStorage` key (D-074) holds the current identity and the identities
  that signed in on the device (the switcher's list).
- The raw-value scan applies its Tailwind class rules only to `ui` and `app`, the layers whose
  strings can be classes. Color, date and web-storage rules still cover all of `src`.
**Why:** product owner approved in V0.

## D-087 — A moved unit lands last among its new siblings
2026-11-08 · accepted · amends D-045
`moveUnit` also sets `sort_order`: the adapter places the unit after the live children of the new
parent (the largest `sort_order` plus one, or 0 when there are none). `sort_order` is otherwise set
only at creation and by reorder. A caller that wants another position calls reorder afterwards.
Moving a unit to the parent it already has answers `no_changes` at `parent_id`.
**Why:** product owner approved in V1. Without it a moved unit lands wherever its old `sort_order`
happens to fall.

## D-088 — Archiving units and levels
2026-11-08 · accepted · refines D-017
- A unit cannot be archived while it has a live sub-unit, or a soldier who is not archived and is
  placed in it today or later. The answer is `validation_failed`, code `unit_not_empty`.
- A level can be archived while units use it. Those units keep it and show its name. A new
  reference to an archived row answers `reference_archived`, and an unchanged one is left alone.
- V1 has no restore command, and archived units appear nowhere on screen. OI-019 stays with V9. The
  confirmation says that there is no way back for now.
**Why:** product owner approved in V1. No live unit sits under an archived parent, and no placement
breaks. The cost is known: a mistaken archive is fixed by creating the unit again.

## D-089 — Permissions of the unit commands
2026-11-08 · accepted · refines D-053
| Command | Permission | Checked against |
|---------|------------|-----------------|
| `units.create` | `units:create` | The parent, or `organization` for a top-level unit |
| `units.update` | `units:update` | The unit (`organization` when it is top-level) |
| `units.move` | `units:update` | The unit, and the new parent as above |
| `units.reorder` | `units:update` | Every live sibling, listed or not |
| `units.archive` | `units:delete` | The unit |
| `unit_levels.*` | `unit_levels:*` | `organization` |

Domain derives the targets (`unitTarget`, `placementTarget`). In a reorder, an actor who cannot update
every sibling gets `forbidden` before the list is compared, so the answer does not reveal siblings
the actor cannot see.
**Why:** product owner approved in V1.

## D-090 — The order of checks inside a command
2026-11-08 · accepted · refines D-008, D-046 · changes ARCHITECTURE
Schema → the row exists and is visible (`not_found`) → policy (`forbidden`) → the row's state
(`archived`, `stale_version`) → references and uniques → domain invariants → write. All of it runs in
one transaction, after the input is parsed.
**Why:** product owner approved in V1. ARCHITECTURE listed integrity before policy, which would tell an
actor without permission that, for example, a code is taken. That goes against D-046.

## D-091 — The `can` hint
2026-11-08 · accepted · refines D-085
`DataAdapter.session` gains `can(checks)`, which takes a list of `{ permission, target }` and answers
one boolean per check, in order. `PolicyTarget` moves from domain to contracts. It is declared as
`SessionPermissions` beside `SessionService`, so the contract and the adapter can each land in their
own commit (D-075). `logic` treats a failed or pending answer as "no", so a control stays hidden, and
re-asks after every change on the feed. The command still decides (D-008).
**Why:** product owner approved in V1.

## D-092 — The units drawer
2026-11-08 · accepted · refines D-023, D-074
- **Form fields:** name, level and color. `code`, `kind` and the validity dates are enforced by the
  commands and have no field on screen until a slice needs them (D-076).
- **Moving:** a row has a drag handle. Dropping on the middle of a row moves into it, and dropping on
  its top or bottom edge places the unit before or after it. A cycle is sent to the adapter, which
  refuses it. The row menu offers the same through "move to" and "up" and "down", for keyboards,
  screen readers and phones.
- **URL:** panel ids `units` and `unit_levels`; `entity` holds a row id or `new`; a new param `parent`
  holds the parent of a new unit.
- **Surface:** a modal drawer on the inline end (the left in Hebrew) from `md`, and below it a bottom
  sheet that also closes by dragging its grip down. In V3 the drawer leaves the name column visible.
**Why:** product owner approved in V1.

## D-093 — A new issue code lands after its message
2026-11-08 · accepted · refines D-075
The map from issue codes to messages in `ui` is total, and a commit touches one layer, so a new code
in contracts cannot compile in its own commit. The order is: first an `i18n` + `ui` commit with the
message, then the code in contracts. The map is checked by assignment, so it may hold the message
for a moment before the code exists, and a code without a message still fails to compile. This is
the one exception to "contracts first".
**Why:** the session's proposal in V1, told to the owner while building. Changeable by a later entry.

## D-094 — The soldiers drawer
2026-11-09 · accepted · extends D-092 · changes card V2
- **Surface:** one drawer with two sections, each its own panel in the URL: `soldiers` and
  `command_ranks`. The card named two drawers, one bar button each.
- **Fields on screen:** first name, last name, nickname, rank, and on an existing soldier the status.
  Private fields: personal id and phone. `invite_email` has no field until V9, because nothing uses
  it before auto-link (D-076). A new soldier starts active.
- **Soldier details:** the profile, the private fields and the placement are separate sections, because
  each has its own permission and version. Creating a soldier writes them together (one command).
- **List:** a search by name above the list. It compares names the way account matching does
  (D-066), in first, last and nickname. `logic` sorts by last name, then first name, in Hebrew order. The
  adapter promises no order for soldiers, so the two adapters need not agree on collation.
**Why:** product owner approved in V2. A phone's bottom bar has no room for a third control, and a list
of 100 or more people is not usable without a search.

## D-095 — Command ranks
2026-11-09 · accepted · refines D-002, D-088
- The form holds `seniority` as a number, where higher means more senior, and equal values are allowed.
  There is no drag and no reorder command. The adapter lists ranks most senior first. A new rank
  starts one above the most senior.
- A rank cannot be archived while a soldier who is not archived holds it: `validation_failed`, code
  `rank_in_use`. A new reference to an archived rank answers `reference_archived`, and an unchanged one
  is left alone.
**Why:** product owner approved in V2. This differs from levels (D-088): a rank carries seniority and
permissions, and an archived rank that still grants them through bindings would be invisible on
screen.

## D-096 — Permissions of the roster commands
2026-11-09 · accepted · refines D-018, D-053
| Command | Permission | Checked against |
|---------|------------|-----------------|
| `command_ranks.*` | `command_ranks:*` | `organization` |
| `soldiers.create` | `soldiers:create` | The unit of the first placement, or `organization` without one |
| With a placement | also `memberships:update` | That unit |
| With private fields | also `soldier_private:update` | The unit of the first placement, or `organization` without one |
| `soldiers.update` | `soldiers:update` | The soldier |
| `soldiers.archive` | `soldiers:delete` | The soldier |
| `soldiers.updatePrivate` | `soldier_private:view` and `soldier_private:update` | The soldier |
| `soldiers.changeMembership` | `memberships:update` | The soldier, and the new unit |

- `soldier_private` accepts a unit or `organization` target for creation, as `soldiers` does, because the
  soldier does not exist yet. Reads and updates check the soldier.
- A soldier the actor cannot see through `soldiers:view` answers `not_found` on every command.
- `updatePrivate` needs `view` too, because its answer holds the values.
- A personal id stored by anyone in the organization answers `already_exists` to whoever may write
  private fields. The unique index needs it.
- `accessManagerIssues` runs on the state after a status change, a rank change, an archive and a membership
  change (D-059). Creating a soldier removes no permission, so it does not run there.
- Changing a rank is not yet limited by what the actor holds. OI-038 keeps that for V10.
**Why:** product owner approved in V2. A permission to create a soldier must not be a second way to
place one or to write private fields (iron rule 6), and moving a soldier needs authority on both sides.

## D-097 — Changing a soldier's membership
2026-11-09 · accepted · refines D-010
- `current_membership` names the soldier's open primary row. A row that is closed or has another version
  answers `stale_version`, and a row of another soldier answers `reference_not_found`.
- `effective_date` may be in the past or the future. The form starts at today. A date before the current
  row's `valid_from` answers `range_inverted`.
- **Same day:** a date equal to `valid_from` with a new unit corrects the row in place, with no new row and no
  history, because a placement that lasted no day is a typing mistake. The `new_membership.id` is
  not used then. The answer holds the one corrected row.
- **Leaving without a unit** is allowed, because emptying a unit needs it. Leaving on the row's own first
  day answers `range_inverted`, since a row must cover at least one day. The form asks for a later date.
- Moving to the unit the soldier is already in answers `no_changes`.
- With no `current_membership`, an open row or any other overlap answers `membership_overlap`.
**Why:** product owner approved in V2.

## D-098 — Archiving a soldier
2026-11-09 · accepted · refines D-017, D-056
Archiving changes only `archived_at`. The placement stays as it was, as history, and D-088 already ignores
placements of archived soldiers. The account row stays, and D-056 takes the permissions away. There is no way
back until V9 (OI-019), and the confirmation says so. The personal id stays taken, because
`uq_soldier_private_personal_id` covers archived soldiers, so a soldier archived by mistake cannot be
created again with the same number until then. The confirmation says that too.
**Why:** product owner approved in V2, knowing the cost.

## D-099 — Unit names in a soldier's history
2026-11-09 · accepted · refines D-088
A soldier's history shows an archived unit by its name, marked as archived. A unit the actor cannot see
shows a neutral label. Everywhere else archived units stay out of sight, as D-088 says.
**Why:** product owner approved in V2. History is the reason memberships are rows (D-010), and it is not
readable without names.

## D-100 — A new required port lands in `app` before `logic`
2026-11-09 · accepted · refines D-075
When `logic` starts to require a new port, `app` provides it one commit earlier, and `logic` then requires
it. In the opposite order the `logic` commit would not compile, and a commit touches one layer.
`TimeSource` reaches `logic` this way in V2, as D-083 planned.
**Why:** the same conflict as D-093, between "each commit passes" and "one layer". Told to the owner in
the V2 plan.

## D-101 — Commands store blank optional text as NULL
2026-11-09 · accepted · refines D-045 · from audit A2
An optional text column (a nickname, a short title, a phone, a reason, ...) has one stored form for "no value":
NULL. A command turns a value that is blank or only spaces into NULL before it validates and writes, so the forms,
the import (D-050) and the remote adapter store the same thing. Required names stay as they are: trimmed and never
empty (`label`). The forms keep doing the same on their side, so the two agree. Built in the first slice that
writes such a column (OI-052).
**Why:** product owner approved in the A2 review. The rule lived only in `logic`, so a command called without a
form could store `''` beside NULL, against iron rule 5 and the single representation of emptiness in D-065.

## D-102 — Reading private fields and placements needs only their own `view`
2026-11-09 · accepted · refines D-018, D-096 · from audit A2
`soldier_private:view` over a soldier is enough to read that soldier's private fields, and `memberships:view` is
enough to read their placements, without `soldiers:view`. That is how the adapter reads today. Commands keep
D-096: a soldier the actor cannot see through `soldiers:view` answers `not_found` on every command.
**Why:** product owner decision in the A2 review. A personal number is personal but not classified, and in the field
someone is often asked to make a list (who signed for what) without managing the soldiers on it.

## D-103 — The date window in the URL
2026-11-09 · accepted · refines D-023, D-074
- `from` and `to` hold the first and last day of the window, inclusive. A pair that is inverted, longer than
  `MAX_WINDOW_DAYS` (config), or has only one side counts as absent, like any invalid value (a URL never breaks the
  workspace).
- **Absent means "this week":** the week that holds today in the organization's time zone, starting on
  `FIRST_DAY_OF_WEEK`. It follows the clock, so an open screen moves to the new week at midnight (D-107).
- **Week navigation** moves both by the window's length and writes them. "Today" removes them, so the window
  follows the clock again. It shows only while the window does not hold today (D-076).
- Opening or closing a panel keeps `view`, `from`, `to` and `filter`. Until V3 a panel replaced the whole search.
**Why:** product owner approved the V3 plan. A link to a week shows that week; a screen left open shows the current
one.

## D-104 — The unit selector writes the filter
2026-11-09 · accepted · refines D-067, D-074
- `filter` holds a `FilterExpression` (D-067) as JSON, the router's own encoding. An invalid value counts as absent.
  Absent means the whole organization.
- In V3 only the unit selector writes it: `{ where: { kind: 'unit', unit_ids: [id], include_descendants: true } }`.
  V6 builds the other conditions on the same parameter, with the same meaning everywhere.
- The selector offers "the whole organization" and the live units the actor can see, in tree order. A unit in the URL
  that the actor cannot see shows a neutral label and matches nobody.
**Why:** product owner approved the V3 plan. The card puts the unit in the shared filter encoding (FEATURE_MAP,
"Filter encoding in the URL: V3 (unit), V6 (all)").

## D-105 — The rows of the timeline
2026-11-09 · accepted · refines D-054, D-067
- A row is an active soldier, not archived, who matches the filter on at least one day of the window, each day
  evaluated on its own (D-067). The days on which the row does not match are muted. Inactive soldiers stay in the
  soldiers drawer; a V6 filter can bring them back.
- Rows are grouped by unit, one header per unit, in tree order. A row's unit is its primary unit on the reference day:
  today when the window holds it, otherwise the first day the row matches. A header names the unit by its path below
  the selected unit (`מחלקה א · כיתה 1`), so two units with the same name stay apart.
- Without a unit filter, soldiers whose unit is not a visible unit form the last groups, by D-106: no unit, another
  unit, unknown.
- Inside a group: the most senior rank first (no rank last), then last name and first name in Hebrew order (D-094).
**Why:** product owner chose in the V3 plan: everyone who served in the unit that week, grouped like the unit is.

## D-106 — What a row knows about its unit
2026-11-09 · accepted · refines D-099 · from audit A2, OI-048
A soldier's unit on a day is one of four states, and each has its own label wherever a unit is shown:
- **a unit** the actor can see;
- **none:** the actor may read the soldier's placements (`memberships:view`) and none covers the day ("ללא יחידה");
- **another unit:** a placement covers the day, and its unit is not one the actor can see (the neutral label of
  D-099, "יחידה אחרת");
- **unknown:** there is no day (no `organization:view`), or the actor may not read the soldier's placements
  ("לא ידוע").
**Why:** the A2 finding: "ללא יחידה" told something false in the last two states. The adapter filters placements per
soldier (D-102), so a soldier's rows are either all readable or none are, and the states are exact.

## D-107 — Today follows the organization's day
2026-11-09 · accepted · refines D-083, D-091 · from audit A2, OI-057
`logic` keeps one "today" for the screen. At the next midnight in the organization's time zone it moves to the new
day, and the permission hints are asked again, because policy reads today (D-053). Domain gives the time left until
the next day starts; `logic` sets one timer from the `TimeSource` (D-083). The command still decides with its own day.
**Why:** the A2 finding. The timeline marks today, so a screen left open overnight must not show yesterday.

## D-108 — The workspace bars and the timeline surface
2026-11-09 · accepted · refines D-023, D-077, D-092
- **Desktop:** two floating bars at the top, as in Stone 3. On the inline start: the organization's name, the unit
  selector, the view switcher. On the inline end: week navigation, "today", the module buttons and the user menu.
- **Mobile:** a top bar with week navigation, "today", the unit selector and the view switcher; the bottom bar keeps the
  organization's name, the module buttons and the user menu.
- **The view switcher** lists what the engine registry holds, so in V3 it holds only "ציר זמן" (card V3).
- **The grid:** the name column sticks to the inline start, and the days header floats under the top bars. Day columns
  are at least the day density token wide and share any extra width. Below that width the grid scrolls sideways, as
  on a phone. Rows are virtualized.
- A soldier's name opens their page in the soldiers drawer, for who may open it (D-094). The drawer leaves the name
  column in sight (D-092).
**Why:** product owner chose the two-bar layout in the V3 plan.

## D-109 — The reference day of a timeline row
2026-11-09 · accepted · refines D-105
A row's group comes from its unit on today when the soldier is in the view today, and otherwise on the first day of the
window they are in it. D-105 said "today when the window holds it", which would place a soldier who left the selected
unit before today under a unit outside it.
**Why:** found while building V3. It is what D-105 meant: a row is grouped by a day on which it belongs to the view.
Told to the owner at the end of V3.

## D-110 — A branch and a pull request per session
2026-11-09 · accepted · refines D-075
- Every session (slice, audit or docs track) works on its own branch, named after its roadmap row or topic, and never
  commits to `main` directly.
- It ends by pushing the branch and opening a pull request whose description is the handoff summary. CI runs on it.
  When CI is green the session merges it itself, keeping the commits, and deletes the branch. When CI is red the session
  fixes it, or reports to the owner and leaves it unmerged. The owner still gets the screenshots, and a change they want
  becomes an open item.
- A session that finds a pull request still open merges it (CI green) or reports it before starting its own work.
- A session starts from an up-to-date `main`. It may run in the cloud or on the owner's computer: GitHub is the only
  shared copy, so neither holds work the other lacks once the branch is pushed.
- One commit = one layer (D-075) holds inside the branch as before. Merges keep the commits (no squash), so history stays
  layer by layer.
**Why:** product owner decision after V3. The owner works from a phone with the computer off, so work runs in cloud
sessions. A pull request lets CI check the slice before it reaches `main`. The owner chose not to approve each merge: they
do not review code, and a merge waiting on them would leave `main` behind the work, which is what they wanted to avoid.

## D-111 — Leave bars on the timeline
2026-11-10 · accepted · refines D-012, D-032, D-077 · resolves OI-030
- **Color is the type, form is the status.** A bar is filled with its type's `color_key`. Approved is solid; pending is a
  dashed outline in the type's color over a faint fill of it. Rejected and cancelled leaves are not drawn (D-070). This is
  the default mode; D-112 adds a uniform one.
- **Markers:** a leave whose effective effect is `available` (D-032) is a round badge with its type's icon, centered on
  each day it covers and drawn over any bar, as in Stone 3. Its ring and icon take the type's color; the ring is dashed
  while pending.
- **Lanes:** overlapping bars of one row take lanes. In start order (the longer first on a tie), each bar takes the first
  lane that is free on all its days. Badges take lanes among badges the same way. A row holds one lane at its base height
  and grows by one lane step for each more, so nothing is hidden.
- A bar cut by the window's edge has a square end on that side, so it reads as continuing.
- Bars are not controls until V5 opens a leave's details (D-076). Each row reads its leaves aloud: type, status and dates.
**Why:** product owner decision at the start of V4 (OI-030): one look tells the kind by color and the approval by form, and
`Design.md` already carries status by form. The badge and the "+" follow Stone 3.

## D-112 — Uniform color mode of the timeline
2026-11-10 · accepted · refines D-023, D-074
- The search param `colors` holds `type` (the default, also when absent or invalid) or `uniform`. Switching views and
  opening panels keeps it, like the filter.
- The view menu holds the choice, under its own heading, so the bars gain no control.
- In uniform mode every bar has one neutral color, and form still carries status (solid, dashed). The type shows as a dot
  of its color at the bar's inline start, and its name inside the bar when the bar has room. Badges take the marker color.
**Why:** the owner asked in V4, approving D-111, for a calm mode where one color shows who is away and a small sign tells
why: many colors at once can be noise.

## D-113 — The leave types drawer
2026-11-10 · accepted · extends D-092 · refines D-032, D-034, D-088
- **Surface:** one drawer, "סוגי היעדרות", with two sections, each its own panel: `leave_types` and `leave_type_groups`.
- **Fields:** a type has a name, a group (optional), a color (required), an icon (optional), its effect (absence, the
  default, or marker) and "requires a reason". A group has a name.
- **Icons:** `icon_key` is a closed list in `config` (`ICON_KEYS`), checked on every write like `color_key`
  (`invalid_value`). The UI maps each key to a lucide icon through a total map (D-034).
- **Order:** groups by `sort_order`; types by their group's order, ungrouped last, then by their own `sort_order`. Up and
  down in the row menu reorder groups, and types inside their group. A new row comes last.
- **Archive:** a type may be archived while leaves use it. Those leaves keep it and show it, and a new leave cannot pick it
  (`reference_archived`). A group cannot be archived while it holds a type that is not archived (`group_in_use`), and an
  archived group cannot be picked.
- **Permissions:** both tables are `leave_types:*` at `organization` (D-040 has no resource for groups, D-053).
**Why:** product owner approved in V4, with groups built now. It mirrors units and levels (D-088) and ranks (D-095): a
group in use is refused like a rank in use, because its types would otherwise sit under a name nobody can see.

## D-114 — Creating a leave
2026-11-10 · accepted · refines D-047, D-063, D-090 · OI-023 (a), OI-027
| Part of `leaves.create` | Permission | Checked against |
|-------------------------|------------|-----------------|
| The leave | `leaves:create` | The soldier |
| `as_approved` | also `leaves:approve` | The soldier |
| A shared or internal comment | also `leave_comments:create` or `internal_comments:create` | The soldier |

- **Order (D-090):** schema → the soldier exists and the actor sees them through `soldiers:view` (`not_found`) → policy →
  the soldier is not archived (`archived`) → the id is free → the type exists, is visible and live
  (`reference_not_found`, `reference_archived`) → the reason (`reason_required`) and properties → the rule gate → the
  leave, its `created` event with the acknowledged rule ids, and the comment, in one transaction.
- An inactive soldier may get a leave; only archiving closes a soldier (D-098).
- **Rules** are read without the actor's read filter, because they count soldiers the actor may not see. A violation
  names its rule, unit, group, bound and counts, never a soldier; what more it may reveal stays with V7 (OI-027).
- **Reads:** a leave, and its events, are visible with `leaves:view` over its soldier. Events have no screen until V5.
- A blank reason is stored as NULL (D-101).
**Why:** product owner approved the V4 plan. It applies D-063 and D-073 to the first leave command, in the order every
command follows.

## D-115 — The new-leave form
2026-11-10 · accepted · refines D-013, D-023, D-041
- A dark round "+" floats at the bottom inline-end corner of the board, above the bottom bar on a phone, as in Stone 3. It
  shows for who may create a leave for at least one soldier they see.
- It opens the drawer on the panel `leaves` with `entity=new`, so a deep link opens the form. V5 opens a leave in the same
  panel.
- **Fields:** the soldier (searchable, only those the actor may create a leave for), the type (live types, by group), the
  first and last day (both start at today), the reason (marked required when the type requires it), and "approve now" for
  who may approve that soldier. "Approve now" starts off; the personal default of D-041 joins in V5 with
  `updateMyPreferences`.
- After saving, the drawer closes and the bar is on the board at once; a refusal takes it back and shows on the form.
**Why:** product owner chose the floating button in V4.

## D-116 — Module buttons on a phone show their icon
2026-11-10 · accepted · refines D-094, D-108
On a phone, the bottom bar's module buttons show their icon only, with their name kept for screen readers, so a third
module (leave types) fits beside the organization's name and the user menu. On desktop they keep icon and name.
**Why:** D-094 found no room for a third labeled control on a phone. Part of the V4 plan the owner approved.

## D-117 — The leave commands after creation
2026-11-10 · accepted · refines D-013, D-047, D-063, D-064, D-090, D-114 · OI-023 (a), OI-027
| Command | Permission | Checked against |
|---------|------------|-----------------|
| `leaves.transition` | The one D-063 names for the step | The leave's soldier |
| With a comment | also `leave_comments:create` or `internal_comments:create` | The leave's soldier |
| `leaves.update`, `leaves.reschedule` | `leaves:update` | The leave's soldier |

- **Order (D-090):** schema → the leave is visible through `leaves:view` over its soldier (`not_found`) → policy → the
  leave's state: `stale_version`, then the state machine's refusal (`invalid_transition`, `archived`) → a changed type
  exists, is visible and is live → the reason, when the type or the reason changes → properties → `no_changes` when
  nothing differs from the stored leave → the rule gate → the leave, its event and the comment, in one transaction.
- A step the status does not allow names no permission (D-063), so it goes from visibility straight to the state. The
  actor sees the leave, so its status tells them nothing new.
- An archived type the leave already has is left alone (D-113). A leave of an archived or inactive soldier can still be
  changed, so it can be cancelled.
- **Approval after an edit (D-064):** `actor_can_approve` is `leaves:approve` over the soldier at the time of the command,
  and the policy is the organization's `reschedule_policy`.
- **Rules:** the gate runs on the leave as the command would leave it, over unfiltered rule data, as in D-114. Approving
  a leave, reopening one and moving one can break a rule; rejecting and cancelling never break a minimum (D-073).
- **Events:** `updated` and `rescheduled` hold, in `changes`, the before and after of each column that changed.
  Transitions hold none. Every event stores the rule ids its command acknowledged.
**Why:** product owner approved the V5 plan. It applies D-063, D-064 and D-073 to the rest of the leave commands, in the
order of D-114.

## D-118 — Leave comments
2026-11-10 · accepted · refines D-049, D-063
- **Reads:** a comment is visible when its leave is (D-114) and the actor holds, over the leave's soldier,
  `leave_comments:view` for a shared comment or `internal_comments:view` for an internal one. A list holds the comments
  that are not archived, oldest first. An invisible leave answers `not_found`.
- **`add`:** the leave is visible (`not_found`), then the create pair of the comment's visibility (`forbidden`), then the
  id is free. Any status of the leave takes comments (D-063).
- **`edit`, `archive`:** the comment is visible to the actor (`not_found`), the actor is its author (`forbidden`), it is
  not archived (`archived`). An edit sets `edited_at`. Comments have no version.
- An archived comment leaves the thread. Nothing on screen brings it back.
**Why:** product owner approved the V5 plan. Internal comments are for commanders, so reading them is its own pair
(D-040), and a soldier who later sees their own leave must not see them.

## D-119 — The leave details drawer
2026-11-10 · accepted · refines D-023, D-064, D-111, D-115
- **Opening:** a bar and a badge are buttons. Each opens the panel `leaves` with `entity=<leave id>`, the panel of the
  new-leave form (D-115). The button's name is the type, the status and the dates, so the row's hidden list of D-111 is
  gone. A leave the actor cannot see, or an id that is not a leave, shows "not found".
- **Content:** the soldier, the type with its color and icon, the dates and the number of days, the status, the reason,
  and who reviewed it and when. A name the actor cannot read shows a neutral label.
- **Actions** follow the state machine and the hints (OI-024): approve, reject, cancel, reopen and edit each show only when
  the status allows the step and the actor holds its permission. Approve and reopen act at once. Reject and cancel ask
  first, in a dialog with an optional comment, which is shared.
- **One edit form** holds the type, the dates and the reason. Changed dates send `reschedule` and changed details send
  `update`, the dates first, so each has its own event. When the edit would return an approved leave to pending
  (D-064), the form says so before it is sent. The effect override has no field (D-076).
- **One thread** holds the events and the comments, oldest first, with the comment box under it. A line shows its day
  and time in the organization's time zone, from a seventh date preset in `config`, `dayMonthTime` (D-074). An internal comment
  carries a label, and its choice shows only to who may write one. The author's own comments have "edit" and "delete".
- **Optimistic updates:** a transition shows at once and is taken back on a refusal. `stale_version` tells the actor
  the leave changed meanwhile, and the drawer shows the stored leave again.
**Why:** product owner chose one edit form and one thread in the V5 plan.

## D-120 — The requests inbox
2026-11-10 · accepted · refines D-023, D-108, D-116 · changes contracts
- **Contract:** `LeaveQuery.window` may be NULL, which means any dates, like the NULL lists beside it. Its two readers,
  in `data` and `logic`, learn to take NULL one commit each before the contract allows it, so every commit compiles
  (as D-093 and D-100).
- A bar button, "בקשות", opens a drawer with two sections, each its own panel: `leave_inbox` and `leave_closed`. It shows
  for who may approve at least one soldier they see, and carries the number of pending requests.
- **Pending:** the pending leaves the actor may approve, whatever their dates, the earliest first. A row names the
  soldier, the type and the dates, has "approve" and "reject", and opens the leave's details.
- **Closed:** the rejected and cancelled leaves the actor sees, the last changed first. They are not drawn on the board
  (D-070), so this is the way to reopen one.
- On a phone it is a fourth icon in the bottom bar (D-116), and the organization's name gives way.
**Why:** product owner chose the closed section in the V5 plan: without it "reopen" can be reached only right after a
leave is closed.

## D-121 — The "approve now" default
2026-11-10 · accepted · refines D-013, D-041, D-115 · OI-062
- The user menu holds a switch, "לאשר מיד בקשות שאני יוצר", for who may approve at least one soldier they see. It
  writes `soldier_preferences.create_leaves_as_approved` through `accounts.updateMyPreferences`.
- The new-leave form starts "approve now" from it. The command still checks `leaves:approve` (D-013).
- `updateMyPreferences` needs only a linked session: the row is the actor's own. `expected_version` NULL creates it, and
  answers `stale_version` when a row exists; a number must equal the stored version.
**Why:** product owner chose an explicit switch over a form that remembers the last choice: an approval must not happen
by a default nobody set.

## D-122 — The board waits for the permission hints
2026-11-10 · accepted · refines D-091, D-106 · OI-063
The timeline shows its loading state until the hint for reading placements has answered once. A pending hint still
counts as "no" for a control (D-091), but it no longer decides what a row says about its unit, so "לא ידוע" does not
flash after a reload.
**Why:** OI-063. "Unknown" is a statement about the actor's permissions, and a hint that has not answered knows nothing
yet.

## D-123 — Editing a leave is one command
2026-11-10 · accepted · amends D-045, D-049, D-117; refines D-064; supersedes the two commands of D-119's edit form · from
audit A3
- `leaves.update` takes the dates beside the type, the effect override, the reason and the properties. `leaves.reschedule`
  leaves the contract. A drag (V8) sends `update` with the dates only.
- One edit is one command in one transaction: everything it changes is saved, or nothing is. The checks of D-117 run once,
  on the leave as the edit would leave it: the type, the reason when the type or the reason changes, the properties,
  `no_changes` when nothing differs, and the rule gate once over the whole change (D-073).
- Approval after the edit follows D-064 on the whole edit: it is material when the dates, the type or the effect override
  change.
- One event per edit: `rescheduled` when only the dates changed, otherwise `updated`. Its `changes` hold the before and after
  of every column that changed (D-117). The event vocabulary of `schema.sql` does not change.
- The edit form sends one command and keeps nothing between two.
**Why:** audit A3 finding 2. Two commands could save the dates and refuse the details: a half-saved edit, a form left on a
stale version, and a rule gate that judges the step between them instead of the edit (D-073). From V7 a soft rule makes that
path ordinary, and server functions arrive in 8.1, so the contract is cheapest to change now. The owner accepted the audit's
technical recommendations.

## D-124 — A leave of an archived soldier can only be cancelled
2026-11-10 · accepted · refines D-063, D-098, D-117 · from audit A3
- On a leave whose soldier is archived, `leaves.transition` allows `cancel` only. `approve`, `reject`, `reopen` and
  `leaves.update` answer `archived`, at the state step of D-117's order (after visibility, policy and `stale_version`).
- Comments stay open. They change nothing about the leave, and the thread is its history (D-118).
- The hints follow the same rule, so the details drawer and the inbox offer only "cancel" on such a leave.
- An inactive soldier is not archived: their leaves keep every step (D-114, D-117).
**Why:** product owner decision in the A3 record (A3 question 2). A soldier who left the roster gets no new approval, and a
leave left open can still be closed. D-117 allowed every change "so it can be cancelled", which was wider than its reason.

## D-125 — The new-leave form offers active soldiers only, until V6
2026-11-10 · accepted · refines D-114, D-115 · from audit A3
- The soldier field lists the soldiers who are active and not archived, among those the actor may create a leave for. The
  command keeps D-114: an inactive soldier may get a leave.
- V6 lets a filter bring inactive soldiers back to the board (D-105). The form offers them only when the board can show their
  bars, and V6 asks the owner how.
**Why:** product owner decision in the A3 record (A3 finding 3, question 3). A leave of an inactive soldier showed on no
screen: the board has no row for them (D-105), and the inbox lists only pending leaves. D-115 promises that the bar is on the
board at once.

## D-126 — A slice is done when it is merged with CI green
2026-11-10 · accepted · refines D-051, D-075, D-110 · from audit A3
- A pull request merges only with CI green (D-110), so `main` holds only finished slices, and a row's ☑ in `ROADMAP.md`,
  written in the slice's last commit, reaches `main` only through that merge. A session does not end with its pull request
  red and unexplained: it fixes it on the branch, or reports it and leaves it unmerged.
- Before the handoff, the session runs what CI runs: `npm run check`, `npm run build`, and the whole Playwright suite with
  the CI worker count. The handoff records those results and the pull request. When CI then fails, the fix goes on the branch
  and the handoff says what failed and why.
- Before merging, the session reviews its own diff, read-only: the `code-review` skill, or a fresh subagent asked for
  correctness and rule findings. A finding inside the slice is fixed in the owning layer's commit; anything else becomes an
  open item. The handoff lists what the review found. Milestone audits stay for intent, coverage and drift (D-051).
- Audits read `main`.
**Why:** audit A3 found V5 marked done while its CI was red, and each audit so far found about ten small findings two or
three slices late. A review of each diff catches them while the context is fresh. The owner accepted the audit's technical
recommendations.

## D-127 — One commit = one layer, and every commit passes
2026-11-10 · accepted · supersedes the order of layers in D-075; makes the exceptions of D-093 and D-100 unnecessary · from
audit A3
- A commit touches one layer (`i18n` with `ui` is the one pair, D-025) and passes `npm run check`. Inside a slice, the
  order is whatever keeps every commit green, which usually follows the dependencies. A commit that comes before its
  natural place says why in its message.
- A model change still comes first in the slice: `schema.sql`, `DECISIONS.md` and contracts together (iron rule 7).
- The pre-commit guard does not change.
**Why:** audit A3, part 2. "Dependency order" gathered three recorded exceptions (D-093, D-100, D-120) and config commits after
logic. What holds in practice, and what the tools check, is one layer per commit and a green commit.

## D-128 — Closed items move to an archive; the current state lives in ARCHITECTURE and Design.md
2026-11-10 · accepted · supersedes the rest of D-062; resolves OI-015 (a), (d) · from audit A3
- A session moves the items it closes to `docs/OPEN_ITEMS_ARCHIVE.md` at its end, row unchanged. The archive is not read at
  the start of a session. Ids stay permanent and are never reused; a row is moved, never deleted.
- An item targets one slice. Work that spans slices is one item per slice, and the Notes column is not a change log.
- `ARCHITECTURE.md` holds the current behavior of each area in a few lines, with the D-numbers behind it, and `Design.md`
  the current screens. A slice that changes an area updates those lines in its last docs commit. `DECISIONS.md` stays the
  log of what was decided, when and why.
**Why:** OI-015's trigger is reached (A3 finding 10): the start-of-session documents of V6 are about 115 KB (≈30k tokens),
about 45% of the rows in `OPEN_ITEMS.md` were closed, and learning how approval works today meant following eight entries.
The owner accepted the audit's answer to its question 5.

## D-129 — Two behaviors of the leaves panel
2026-11-10 · accepted · refines D-103, D-115, D-119 · from audit A3
Decided while building V5 and written only in its handoff:
- An `entity` in the `leaves` panel that is not an id counts as absent, as every invalid value does (D-103), so it opens the
  new-leave form. An id that is no leave the actor sees shows "not found" (D-119).
- The `leaves` panel opens for anyone. The leave's read decides what the details show, and the new-leave form says when there
  is nobody the actor may create a leave for.
**Why:** audit A3 finding 9. Decisions live in this log, not in a handoff.

## D-130 — Tags: categories, tags and a soldier's tags
2026-11-10 · accepted · refines D-015, D-045, D-065, D-096 · OI-070
- **Organization data:** categories and tags are `tags:*` at `organization` (D-053). Every scope reads them, only
  organization scope writes them. Nothing is predefined.
- **The drawer:** one drawer, "תגיות", with two sections as in D-113: `tags` (the tags by category, each category in its
  order, its tags in theirs) and `tag_categories`. A category has a name, a selection mode (`multiple` by default, or
  `single`) and a color; a tag has a name and an optional color, NULL inheriting its category's. Up and down in the row
  menu order categories, and tags inside their category. A category cannot be archived while it holds a live tag
  (`group_in_use`), and an archived category cannot be picked. Switching a category to `single` runs
  `selectionModeChangeIssues` (`tag_single_selection` under `changes`).
- **A soldier's tags:** `soldiers.setTags` replaces the whole set (D-045) and needs `soldiers:update` over the soldier,
  the same right as editing the soldier (the owner's answer). It is guarded by the soldier's version and bumps it, with
  `updated_at` and `updated_by`. Order of checks (D-090): schema → the soldier is visible (`not_found`) →
  `soldiers:update` → the soldier is not archived (`archived`) and the version (`stale_version`) → each tag the set adds
  exists and is visible (`reference_not_found`) and live (`reference_archived`) → `tagSelectionIssues` on the whole set
  → write. A tag the soldier already holds stays even when archived (D-065: only changes are checked).
- **Reading:** a soldier's `soldier_tags` rows with `soldiers:view` over the soldier.
- **On screen:** a soldier's page gains a "תגיות" section: the tags held, by category, and an edit for who may update
  the soldier. A `single` category is one choice, a `multiple` one is checkboxes. A held archived tag shows with
  "בארכיון" and can be removed, never added.
**Why:** product owner approved the V6 plan: whoever may edit a soldier may tag them, so a platoon commander tags their
own soldiers, while the list of tags is the organization's. The drawer copies D-113, its nearest kin.

## D-131 — The filter bar: soldier conditions
2026-11-10 · accepted · refines D-067, D-104, D-105, D-108 · OI-079
- **Place:** a row of chips under the bars. From `md` it floats under the bar with the unit selector; below `md` it sits
  under the top bar and scrolls sideways. The board starts under it. The row holds the chips, "+" to add a condition, the
  "רק מי שחסר" switch (D-133) and the presence button (D-134).
- **Soldier conditions go into `filter`** (D-104): the unit selector keeps its unit. The bar adds one chip per tag
  category (`tag`, `any` of the chosen tags of that category), a rank chip (`command_rank`) and a status chip
  (`soldier_status`). Inside a chip any of its values matches; across chips all must. The bar writes one top-level `and`
  of these nodes, a lone node unwrapped, and reads the unit selector's unit among them.
- **What the bar does not read** (a hand-written URL) shows as one chip "סינון אחר", which can only be removed. A value
  the actor cannot see (an unknown tag, rank or unit) shows a neutral label and matches nobody, as D-104 does for units.
- **Status (D-105):** rows are soldiers not archived who match the filter. When the filter has no status condition, only
  active soldiers, as before; a status chip decides otherwise, so it can bring inactive soldiers to the board.
- **One source of the data a filter reads** in `logic`: soldiers, ranks, units, memberships and soldier tags now;
  seniority overrides and property values join with V15 and V14 (OI-080, OI-081). The board, the bar and the presence
  lists read it, and V7's rules will.
**Why:** product owner approved the V6 plan and the Stone 3 bar (chips, "+", the switch). The selector stays where D-108
put it, so the unit is not a chip twice.

## D-132 — Leave conditions on the board
2026-11-10 · accepted · refines D-023, D-074 · resolves OI-012
- `FilterExpression` stays a filter of soldiers, which rule populations share (D-014). The board's leave conditions live
  in their own search param, `leaves`: statuses (`pending`, `approved`, the ones the board draws) and leave type ids. An
  invalid value counts as absent (D-103). Switching views and opening panels keeps it, like `filter`.
- Two chips in the same bar: "סטטוס בקשה" and "סוג היעדרות". With a leave condition, the board draws only the bars and
  markers that match, and a row with no matching mark in the window leaves the board (the owner's answer).
- The presence lists do not follow leave conditions: a day's status counts every leave (D-134).
**Why:** OI-012, the owner's answer in the V6 plan. "Pending" describes a leave, not a soldier, and rules must never
select soldiers by a view's leave chips.

## D-133 — "Only who is missing"
2026-11-10 · accepted · refines D-070, D-105
- A switch in the bar, kept in the search param `missing`. On, the rows are the soldiers who are unavailable on at least
  one day of the window on which they match the filter, and their other days are muted and read aloud as present (the
  owner's answer). Off or absent, the board is as before.
- On the board and in the presence lists, unavailable means an approved leave whose effect is `unavailable` covers the
  day: pending leaves do not count (D-070, the owner's answer).
**Why:** product owner approved the V6 plan: the board answers "who is missing this week", and only approval makes an
absence certain.

## D-134 — Present and absent lists of a day
2026-11-10 · accepted · refines D-032, D-070 · OI-090
- **Panel:** `presence` in the drawer, for one day held in the search param `day`. Absent or invalid means today (D-103).
  It moves a day back or forward, and back to today.
- **Population:** the soldiers the board's soldier filter selects that day (the unit, the chips, the status rule of
  D-131), not the leave conditions and not "only who is missing".
- **Lists:** a partition (D-032, D-070): "חסרים" first, then "נוכחים", each with its count, every soldier once. An absent
  entry names the types of the leaves that make them absent; a present entry with a pending leave carries "ממתין"; a
  marker shows as an annotation on the entry.
- **The presence button** in the bar shows how many are missing today and opens the panel on today.
**Why:** the V6 card (present and absent counts and lists for a day), with D-133's meaning of "missing".

## D-135 — Shared test helpers live in a layer's `testing/` folder
2026-11-10 · accepted · extends D-036 · OI-086
- A layer may keep test-only helpers in `src/<layer>/testing/` (fake ports, sample builders). Only test files and other
  helpers import them, which `.dependency-cruiser.cjs` enforces, so they never reach the bundle.
- Type assertions are allowed there as in test files (D-036), because a fake stands in for a contract it implements only
  in part. Sample data stays in tests and their helpers (iron rule 4).
**Why:** OI-086. Seven logic test files built their own fake ports; one helper needs the latitude test files already
have, and a folder rule keeps it out of production code.

## D-136 — The new-leave form stays with active soldiers
2026-11-10 · accepted · refines D-125 · resolves OI-078
The new-leave form offers active soldiers only, also when a status chip brings inactive soldiers to the board (D-131).
The command keeps D-114 and still takes an inactive soldier.
**Why:** the owner's answer at the end of V6. A leave is planned for who serves; a soldier who comes back is made active
first.

## D-137 — Pending leaves counted by a rule: the requester acknowledges
2026-11-10 · accepted · confirms D-073 · resolves OI-042
With `count_pending_as_unavailable`, a request already counts when it is made. So the requester acknowledges a soft rule
when creating it, and approving it changes no count and asks nothing again. A hard rule of that kind refuses the request
itself. Each step keeps D-073: only the change that makes a bound worse is judged.
**Why:** the owner's answer at the start of V7. The option means "plan ahead", so the request is the moment the count
changes. The commander still sees the broken rule on the heat row (D-141).

## D-138 — What a rule violation reveals
2026-11-10 · accepted · refines D-046, D-114 · resolves OI-075
- A violation names its rule, its evaluated unit, its group and its bound, and for each day the required and actual counts
  and the soldiers of the target who are unavailable that day: `days[].unavailable`, each `{ id, first_name, last_name }`
  (contracts `RuleViolation`). It names them also when the actor cannot see them.
- Names of the rule, the unit and the group show when the actor may view them; otherwise a neutral "unknown", as D-106
  does for units. A soldier's name comes from the violation itself.
- Nothing else of an invisible soldier is revealed: not their leaves, types or unit.
**Why:** the owner's answer at the start of V7, against the recommendation to show counts only: a commander who meets a
broken rule needs to know whom to talk to. It narrows D-046 for this one payload; D-114 said "never a soldier".

## D-139 — The availability rule commands
2026-11-10 · accepted · refines D-014, D-031, D-053, D-090 · OI-071
| Command | Permission | Checked against |
|---------|------------|-----------------|
| `availability_rules.create` | `availability_rules:create` | The scope unit (unit target), or the organization when global |
| `availability_rules.update` | `availability_rules:update` | The stored target, and the new one when the scope unit changes |
| `availability_rules.archive` | `availability_rules:delete` | The stored target |

- **Reads:** a rule is visible with `availability_rules:view` over its target (D-053). Archived rules are read only when
  asked (`include_archived`).
- **Order (D-090):** schema → the rule is visible (`not_found`) → policy → `archived`, `stale_version` → references → the
  population filter → write. References must exist in the organization and be live: the scope unit, the scope level and
  the group's tag category (`reference_not_found`, `reference_archived`); a deployment must exist, and none can before
  V15. The population filter passes `filterIssues`, and every row `filterReferences` lists exists in the organization
  (`reference_not_found`, paths under `population_filter`). An archived row stays allowed in a filter, so a filter never
  breaks (D-017).
- Rule writes are not gated by the rules (D-073). No reorder: the list is ordered by priority, then name.
**Why:** the V7 card and OI-071. It applies D-053 and D-090 to the rules, the way D-089 does for units: moving a rule
needs authority on both ends.

## D-140 — The rules module
2026-11-10 · accepted · refines D-014, D-031, D-108
- **Panel:** `rules` in the drawer, from a "כללים" button in the bar, shown with `availability_rules:view` at any scope.
- **List:** live rules by priority, then name. Each row says what it asks ("לפחות 2 · חובש · כל מחלקה"), its scope and
  its enforcement, and marks a disabled rule. A section "התנגשויות" lists the configuration conflicts (D-072) on the
  days of the board's window, each with its unit, group, the rules and the bounds.
- **Form:** name; description; enforcement (soft or hard); scope: the whole organization or a unit, and the mode (the unit
  and below, each direct child, each unit at a level); population: tag and rank conditions with the filter bar's check lists
  (D-131), none = everyone, and a stored filter the form does not read shown as "סינון מותאם" until cleared; group by none, tag (optionally one category) or rank; metric count or percent; minimum and
  maximum; valid from and to; "ממתינים נספרים כחסרים"; priority; enabled. A deployment has no field until V15 (D-076).
- Archive asks for confirmation. Archived rules have no way back on screen (D-088).
**Why:** the V7 card: a builder on the shared filter UI, and conflicts in the rules module.

## D-141 — The heat row
2026-11-10 · accepted · refines D-014, D-108, D-134 · OI-091
- One row under the days header of the timeline, shown when the actor sees at least one rule.
- **A day's cell** judges the effective targets of that day evaluated inside the selected unit's tree, or counting at
  least one soldier placed there that day (the whole organization without a unit). A target inside the unit counts even
  with nobody in it, as D-072 judges an empty selected group. Each rule counts pending leaves by its own setting. The
  cell shows the number of broken targets, and its form and color say the worst: hard (refused color, solid), soft
  (pending color, dashed), none (empty). Color is never the only signal: the number and an accessible name say it too.
- **Pressing a cell** opens the `rules` panel on that day (search param `day`, as D-134): the day's broken targets, each
  with its rule, unit, group, required and actual counts and who is unavailable, above the list of rules.
**Why:** the owner's answer at the start of V7 (one row, day by day, for the selected unit).

## D-142 — Live rule warnings and the acknowledgment dialog
2026-11-10 · accepted · refines D-047, D-073 · OI-066, OI-091
- **Live warnings:** while a new leave or an edit is being filled, `logic` evaluates `leaveChangeViolations` on the leave
  as the command would leave it, over the data the actor reads, and the form shows what it finds, a hard rule as a refusal
  ahead of time.
- **The command stays the authority.** `rule_acknowledgment_required` opens a dialog with the soft violations (D-138);
  "שמירה בכל זאת" sends the same command again with their rule ids. `rule_violation` shows the hard ones in the same
  dialog with no way through. The dialog serves the new-leave form, the edit form, the details drawer's steps and the
  inbox's approve.
- An actor who cannot read every row a rule counts may get a live warning that differs from the command's answer. Only
  the owner has an account before V10, which decides how such an actor previews rules (OI-094).
**Why:** the owner's answer at the start of V7 (warn while choosing), D-047 (the command is the authority) and OI-066.

## D-143 — Timeline drag: move, resize and create, with live feedback
2026-11-11 · accepted · refines D-092, D-111, D-115, D-119, D-123, D-142 · decided under the owner's autonomy instruction of
2026-11-11
- **What moves:** a bar or a marker of a pending or approved leave, whose soldier is not archived, where the actor holds
  `leaves:update` over the soldier (a hint, D-091). Its body moves it by whole days; the inner ends of a bar (a handle of
  `TIMELINE_DRAG.handlePx`) move its first or last day, and a leave keeps at least one day. A marker only moves. The row
  never changes: a leave keeps its soldier (D-045). A drag starts past `TIMELINE_DRAG.thresholdPx`; anything shorter is
  the press that opens the leave (D-119).
- **Where:** the pointer counts only the window's days. A leave cut by the window keeps its hidden days and moves them by
  the same count. A grid wider than the screen scrolls sideways while the pointer is near its edge.
- **Live feedback:** a ghost of the mark at its new days over the stored one, and a card (`role="status"`) with the new
  days and their count, "returns to pending" when D-064 says so, and the rules the change would break, as the edit form
  judges them (D-142): each rule's name with its enforcement chip. The ghost's edge says the worst, a dashed pending edge
  for a soft rule and a refused edge for a hard one. A hard rule is the conflict a drag shows: the drop is still sent and
  the command's refusal shows in the dialog, because the command is the authority.
- **The drop** sends `leaves.update` with the dates only (D-123), through the acknowledgment dialog (D-142). The same days
  send nothing, and Escape cancels. The mark stays at its new days until the command answers; a refusal puts it back and
  says why in a notice on the board, cleared by the next drag or its close button.
- **Create:** pressing an empty day of a soldier the actor may create a leave for (active, `leaves:create`, D-114, D-125)
  and dragging marks a run of days. Releasing opens the new-leave form with the soldier and the days filled in; the type
  is chosen there, so its rule warning shows there. The draft is the search param `draft` beside the panel, so a link
  reopens it, and closing the panel removes it. A mouse press with no drag creates nothing.
- **Without a pointer:** the details drawer's edit form changes the days, and the "+" creates (D-092: every drag has a
  way without one).
**Why:** the V8 card. A drop that is one `update` is all or nothing (D-123), and a creation needs a type, which a drag
cannot give. Recommended options taken without asking, under the owner's instruction of 2026-11-11.

## D-144 — The touch path of the timeline, and its lanes on a phone
2026-11-11 · accepted · refines D-111, D-143 · OI-067 · decided under the owner's autonomy instruction of 2026-11-11
- **On touch** a finger that moves scrolls the board, as before. Holding still on a mark or an empty day for
  `TIMELINE_DRAG.holdMs` picks it up: the board stops scrolling and the moves of D-143 follow the finger. A tap still opens
  the leave. A hold on an empty day released without moving opens the new-leave form for that day; a mark released where
  it was sends nothing.
- **Lanes on a phone (OI-067):** bars are 28 high with a lane step of 44 (`TIMELINE_LANES_TOUCH`), so a bar's hit area,
  which fills the gap to the next lane (D-119), is 44 high, and a marker's hit area is 44 wide. A row with one lane stays
  44 high; each more lane adds 44.
**Why:** OI-067 asked for 44 px touch targets on the board; taller lanes keep every mark on the board, where a list per
row would hide them. A hold before a drag keeps scrolling by finger, which a phone needs most.

## D-145 — Approving shows the rules' answer, not a live warning
2026-11-11 · accepted · refines D-014, D-142 · from audit A4
The approve buttons of the details drawer and the inbox show no live rule warning. Pressing one sends the step, and the
command's answer opens the acknowledgment dialog of D-142; the heat row gives the context beforehand. D-014's "warnings
while approving" is met by that dialog.
**Why:** audit A4 question 1, answered with its recommendation under the owner's instruction of 2026-11-11 to work fully
autonomously. A warning beside every approve in a list would cost one evaluation per row for what the dialog already says.

## D-146 — A live warning lists hard and soft rules together
2026-11-11 · accepted · refines D-073, D-142 · from audit A4
While a form is filled or a bar dragged, the live warning lists every rule the change breaks, hard and soft. The command
keeps D-073: a hard rule refuses with the hard ones only, and once the change no longer breaks it, the soft ones ask for
their acknowledgment, as the warning already showed.
**Why:** audit A4 question 2, answered with its recommendation under the owner's instruction of 2026-11-11. The person
filling the form sees the whole cost of the change at once.

## D-147 — "A unit and below" counts archived sub-units on the days served; the chip of an unread filter
2026-11-11 · accepted · refines D-067, D-131, D-134 · from audit A4
- A unit condition with descendants means the same everywhere: on a day, a soldier whose primary membership that day is
  in the unit's tree counts, also when that sub-unit was archived later. The board, the bar and the presence lists read
  the tree with archived units, as rules and commands already do (OI-098).
- The chip of a filter the bar does not read says "סינון מותאם", the words the UI and D-140 use; D-131's "סינון אחר" is
  replaced.
**Why:** audit A4 finding 1 and question 3, answered with its recommendation under the owner's instruction of
2026-11-11 (one meaning of a filter, D-067), and finding 5 on the words.

## D-148 — Asking to link: the request, auto-link, withdrawing
2026-11-11 · accepted · refines D-005, D-030 · decided under the owner's autonomy instruction of 2026-11-11
- **`accounts.requestLink`** is for a signed-in identity with no account (`forbidden` once linked, `unauthenticated` when
  signed out). Its organization is the one the store holds (D-011: one per local store); with none it answers `not_found`,
  since an empty store is claimed through the bootstrap (D-005). The claimed personal number is stored normalized (D-066).
  An identity with a pending request cannot send another (`already_exists` on `id`).
- **Auto-link** needs a verified email and `autoLinkSoldier` (D-066). It writes the account (`linked_by` NULL, the
  identity's provider) and keeps the claim as a request row, `approved`, with the soldier and no reviewer, so every ask
  leaves one row. The answer is `{ outcome }` in both cases, and a pending outcome never says whether anything matched.
- **`accounts.cancelLinkRequest`**: the requester withdraws their own pending request (`cancelled`); another identity's
  request answers `not_found`, and one that is no longer pending `invalid_transition`.
- A request needs no new column: the provider of an account written by a review is the build's provider, the same for every
  identity of one build (D-048).
**Why:** the V9 card; the smallest set that keeps D-005's no-enumeration rule and leaves one audit row per ask.

## D-149 — Reviewing a link request: who may be named, what approval writes
2026-11-11 · accepted · refines D-030, D-066 · OI-034, OI-072 · decided under the owner's autonomy instruction of 2026-11-11
- **Who sees a request, and its candidates (OI-034).** A reviewer reads the candidates over which they hold
  `accounts:approve`, and no others. A request is visible when that list is not empty, or when the request has no candidates
  at all and the reviewer holds the permission at organization scope (D-066's rule, stated on the filtered list). A request
  the actor may not review answers `not_found`.
- **Resolutions.** `link` must name one of those candidates (`reference_not_found` otherwise, at
  `resolution.soldier_id`); it writes the account (`linked_by` the reviewer). `create_soldier` needs `soldiers:create` and
  `accounts:approve` over the placement (the unit, or the organization without a membership) and `memberships:update` over the
  unit, with the checks of a new soldier: rank, unit, live. `reject` needs only the right to review.
  Only a pending request is reviewed (`invalid_transition`, D-066).
- **Enrichment (D-030).** Approval writes the claimed personal number to the linked or created soldier when it has none, in
  the same transaction, whatever `soldier_private:update` the reviewer holds, since the approval is the permission that
  covers it. A number another soldier already holds is skipped, not refused; the request still links. Names are never
  overwritten.
- An identity that got an account since the request was written answers `already_exists`.
**Why:** OI-034: a reviewer's authority covers the soldiers they approve, so they cannot link an identity to one outside it;
and the candidate list reveals no soldier beyond that authority (D-005, D-138).

## D-150 — The account-links module
2026-11-11 · accepted · refines D-030 · decided under the owner's autonomy instruction of 2026-11-11
- One panel, `account_links`, with a bar button "חיבורים" and the number of pending requests, for who holds
  `accounts:approve` at organization scope or reads at least one pending request.
- The list shows pending requests only (a closed row stays stored). A request shows the name, the claimed number, the email
  and when; opening it shows its candidates with why each matches (personal number, name), and three actions: link to a
  candidate, create a new soldier (rank, unit and the date it starts, as a new soldier's form), reject.
- The link and the reject confirm in a dialog that says what is written.
**Why:** the V9 card's "review module", the smallest form that shows every resolution of D-030.

## D-151 — The onboarding of an identity with no account
2026-11-11 · accepted · refines D-005, D-030 · OI-055 · decided under the owner's autonomy instruction of 2026-11-11
- An identity that cannot claim the organization sees a form (first name, last name, optional personal number) or, with a
  pending request, a notice that it waits for review, with a way to withdraw it. A sent form that auto-links goes straight to
  the workspace; one that does not shows the notice, whatever matched.
- A linked soldier with no permission to read the organization sees that their account is linked and has no access yet,
  rather than a board that "is not available" (OI-055). Whether such a soldier sees more is OI-060.
- Not told: a request that was rejected looks like no request, and the form returns (an open item for V11).
**Why:** D-005's "the response never reveals whether a match exists", and the card's "the linked soldier sees nothing until
V10 gives them a role, and that is correct".

## D-152 — Deferred from V9: invite links, revoking a link, restoring archived rows
2026-11-11 · accepted · OI-019, OI-026 · decided under the owner's autonomy instruction of 2026-11-11
- **Invite links (OI-026)** are not built: they change D-030's matching (a unit's soldiers only) and add a table, so they are
  their own slice when the owner wants them (a new open item, `owner (later)`).
- **Revoking a link** needs a partial unique index on `soldier_accounts.soldier_id` (`WHERE revoked_at IS NULL`) so a soldier
  can be linked again; it is decided with the access screens, in V10 (a new open item).
- **Restoring an archived row** stays out; it is a new open item, `owner (later)`, with the personal-number note of D-098.
**Why:** none of the three is needed to link a second identity; the autonomy instruction prefers the smallest option that does
not grow the slice.

## D-153 — The invite email field
2026-11-11 · accepted · refines D-018, D-094 · OI-046 · decided under the owner's autonomy instruction of 2026-11-11
`soldier_private.invite_email` gets a field in the new-soldier form and in the private fields (read-only for who may only
read), beside the personal number and the phone, with the same permissions (D-096). Auto-link reads it (D-148).
**Why:** OI-046: it is the field auto-link matches, so without it auto-link has nothing to link.

## D-154 — The Claude Code harness replaces the session rituals
2026-11-11 · accepted · supersedes D-052, D-081 · refines D-051, D-075, D-110, D-126, D-128
- What a prose rule asked of every session is enforced by the harness in `.claude/settings.json`: hooks block pushes to
  main, commits on main, force pushes, history rewrites, skipped git hooks and `.env` files; a lint hook runs after each
  edit; a stop hook runs `npm run check` before a turn may end with uncommitted code.
- `CLAUDE.md` keeps only commands, where the docs are, and the rules no tool checks. The slice workflow is the `slice`
  skill and the audit is the `/audit` skill (owner-invoked, read-only); `docs/AUDIT.md` moves into it.
- No start-of-session reading list (D-081): a session reads the slice card, the decisions it names (index first, then
  the entries by grep), its open items and its tables, on demand.
- No handoff files: the pull request's description carries done, how to see it, decisions, checks and the review, open
  items by id, and the next row with a model and effort recommendation (replaces D-052's handoff part). The
  audit reports go in the description of the docs pull request that records them. `docs/sessions/`,
  `docs/audits/` and `docs/AUDIT.md` move to `.claude/archive/`, unchanged.
- One slice is still one branch and one pull request (D-110, D-126), but a session may run several slices in a row,
  with `/clear` between them (D-075).
- No GitHub branch protection or rulesets: the repository is private on a personal free plan, where they are not
  enforced, and the owner chose not to pay for them. The harness hooks and CI are the guard; a pull request merges
  only when CI is green.
**Why:** the owner's instruction of 2026-11-11 to cut usage and enforce quality through the harness. A fresh session per
slice and a fixed reading list re-paid a context of about 100k tokens every time, and rules in prose were
re-read on every turn but enforced by nothing.

## D-155 — The phone's module buttons scroll inside the bottom bar
2026-11-11 · accepted · refines D-108, D-116 · OI-095 · decided under the owner's autonomy instruction of 2026-11-11
On a phone, the bottom bar's module buttons sit in a row that shrinks with the bar and scrolls sideways when they do not
fit, as the filter row does (D-131); the organization's name and the user menu stay in place. No bar may be wider than
the screen.
**Why:** V9's account-links button made seven 44 px modules plus the user menu, wider than a phone's bar. The bar then
widened the page, the phone zoomed out, and presses landed beside their targets (V9's CI failed on mobile). A "more"
menu, OI-095's lasting answer, stays with V10, which adds more modules.

## D-156 — Every way of giving a role is guarded, and a grant stays within the granter's reach
2026-11-11 · accepted · extends D-060 · refines D-059 · OI-038, OI-068 · decided under the owner's autonomy instruction of 2026-11-11
- D-060's guard (the actor holds every pair, at a non-empty scope, or the write fails with `forbidden`) applies to every
  write that gives pairs to someone: a grant (the role's pairs), a role's permission set (the added pairs), a rank
  binding's create and its `role_id` change (the role's pairs), the organization's `baseline_role_id` (the new role's
  pairs), and a soldier's `command_rank_id` (the pairs of every live role bound to the new rank).
- A grant's scope is limited too: its scope, resolved for the grantee today (D-054), must lie within a scope at which the
  actor holds `access_grants:create`. Organization lies only within organization; a unit with its descendants lies within
  the same unit with descendants or any ancestor with descendants; a unit alone also within the same unit; a soldier
  within any scope that covers that soldier. An empty scope grants nothing and is refused with `forbidden`.
  The source that covers the scope must also be no wider in rank and no longer in time: its `subject_rank_constraint`
  is the grant's or wider (`any` ⊇ `junior_or_equal` ⊇ `junior`), and it has no end or ends no earlier than the grant.
  Rank bindings and the baseline role are organization targets, so D-053 already asks organization scope for them.
- After every write that can change permissions (grants and revokes, roles and their permission sets, archiving a role,
  rank bindings, the baseline role, a soldier's rank, status or archive, account links and their revocation) the data
  layer checks D-059 on the state after the write and rejects it with `last_access_manager`.
**Why:** OI-038: a role reached through a rank binding, the baseline or a promotion bypassed D-060, and a platoon
commander could grant a pair at organization scope. Limiting the scope by the granter's own reach is the same rule that
already limits the pairs.

## D-157 — A holder without seniority gets only `any`; a rank write is checked before and after
2026-11-11 · accepted · refines D-057 · OI-039, OI-038 · decided under the owner's autonomy instruction of 2026-11-11
- D-057 wins over the current code: a holder without seniority gets only `any` permissions, their own record included.
  With seniority, `junior` excludes the holder's own record and `junior_or_equal` includes it, as before.
- A soldier write that sets `command_rank_id` (create or update) passes the permission check on the soldier as stored
  after the write too, so a holder limited to `junior` cannot create a soldier above them or promote one past them.
  This holds for every way a soldier is created, an approved link request included. A soldier's own rank changes only
  through a source with `any`: `junior_or_equal` covers their own record, and a higher rank would widen what their
  constrained sources reach.
**Why:** D-057 is the approved rule (OI-039). The check after the write closes the gap OI-038 notes: the constraint
compared only the state before.

## D-158 — An access manager holds the three pairs with `any`
2026-11-11 · accepted · refines D-059 · OI-040 · decided under the owner's autonomy instruction of 2026-11-11
D-059's three pairs count toward an access manager only from sources with `subject_rank_constraint = 'any'`, at
organization scope, without expiry.
**Why:** OI-040: a holder limited to `junior`, or without seniority, cannot manage everyone, so the invariant must not
count them.

## D-159 — `self` lets a soldier see their own unit chain
2026-11-11 · accepted · refines D-053 · OI-041 · decided under the owner's autonomy instruction of 2026-11-11
A `soldier` scope (`self` or a soldier anchor) also covers `view` of unit targets that are the soldier's primary unit
today and its ancestors (D-054). Every other action on a unit target still needs a unit or organization scope.
**Why:** OI-041: with the baseline role a soldier saw the top-level units but not their own platoon. Seeing one's own chain
is what the baseline's `units:view` is for; sibling units stay hidden.

## D-160 — Without `organization:view` the board uses the device's day
2026-11-11 · accepted · refines D-107, D-151 · OI-060 · decided under the owner's autonomy instruction of 2026-11-11
A linked soldier who cannot read the organization still gets the board and the new-leave form, with "today" in the
device's time zone and only the rows they may read. Commands still compute the day in the organization's time zone.
The "no access yet" notice of D-151 stays for a soldier who reads no soldier at all.
**Why:** OI-060: the baseline role is the organization's choice, so the screens must not depend on it holding
`organization:view`; the device's zone is the organization's for every real user of a one-country pilot.

## D-161 — Presence lists leave out soldiers whose leaves the actor cannot read
2026-11-11 · accepted · refines D-133, D-134 · OI-092 · decided under the owner's autonomy instruction of 2026-11-11
The present and absent lists, their counts, the presence pill and "only who is missing" include only soldiers whose
leaves the actor may view. The others are left out, not counted as present.
**Why:** OI-092: counting them as present says something false; "unknown" would add a third list for no use.

## D-162 — Live rule warnings only for an actor who reads everything a rule counts
2026-11-11 · accepted · refines D-142 · OI-094 · decided under the owner's autonomy instruction of 2026-11-11
Live warnings (D-142) run only when the actor holds `view` on soldiers, unit memberships and leaves at organization scope
with `any`. Any other actor sees a rule only through the command's answer (`rule_violation`,
`rule_acknowledgment_required`) and the same dialog.
**Why:** OI-094: a warning computed from part of the data can differ from the command's; no warning is better than a wrong
one, and the command's answer is always right.
*Implementation note:* "organization scope with `any`" is checked as the permission holding for the `every_soldier`
target of D-028: a grant anchored to the organization with no rank constraint.

## D-163 — Revoking an account link
2026-11-11 · accepted · refines D-030, D-149, D-152 · OI-103 · decided under the owner's autonomy instruction of 2026-11-11
- `soldier_accounts.soldier_id` is unique only among links that are not revoked (a partial unique index
  `WHERE revoked_at IS NULL`; the local database checks it in code), so a soldier can be linked again.
- `accounts.revokeLink({ id })` sets `revoked_at` and `revoked_by`; it needs `accounts:approve` on the soldier, refuses the
  actor's own link (`forbidden`) and is checked by D-156's access-manager rule. The account-links module lists linked
  soldiers with a revoke action.
- An identity whose link was revoked may ask again. `requestLink` answers an id that is already taken with
  `already_exists` without telling whose it is.
**Why:** D-152 deferred revoking to the access screens. A revoked identity asking again is the normal way back.

## D-164 — Link-request candidates stay computed
2026-11-11 · accepted · refines D-149 · OI-106 · decided under the owner's autonomy instruction of 2026-11-11
A request's candidates are computed on read, as now. A pending request with no visible candidate still shows to a
reviewer who could approve it as a new soldier (D-149), and a closed request lists none.
**Why:** OI-106: stored candidates would go stale when a soldier is linked or archived, and "never store what can be
derived" (CLAUDE.md).

## D-165 — The roles and grants modules; "more" on a phone
2026-11-11 · accepted · refines D-108, D-155 · OI-095 · decided under the owner's autonomy instruction of 2026-11-11
- **Roles:** a list of roles with a form (name, description, color) and a permission grid of D-040's valid pairs; the
  rank bindings of each role with a scope picker and a rank constraint; the baseline role chosen in the same module.
- **Grants:** a list of grants (active first, inactive on request) with a form: grantee, role, scope picker, rank
  constraint, valid from and to, reason; and revoke.
- The scope picker offers the anchors of D-028 with only the fields the anchor needs.
- On a phone, the bottom bar shows the first `PHONE_BAR_MODULES` (four) allowed modules and a "more" button whose menu
  lists the rest, each with its count. When only one module would be left over, it stays in the bar instead.
**Why:** the V10 card; OI-095: seven or more modules do not fit a phone's bar even scrolling (D-155).

## D-166 — A grant's window is whole days in the organization's zone
2026-11-11 · accepted · refines D-028, D-165 · decided under the owner's autonomy instruction of 2026-11-11
The grant form asks for a first and a last day, both optional. `valid_from` stores the start of the first day in the
organization's time zone (NULL: from now); `valid_to` stores the start of the day after the last one, so the last day
is inclusive (NULL: until revoked). The list reads them back the same way. A grant's state now is active, scheduled,
expired or revoked; active and scheduled grants come first, the others only on request.
**Why:** an officer grants "until Thursday", never an instant; a half-open window of whole days matches how leaves are
stored (D-107) and needs no time field on a phone. A granter who cannot read the organization gets the device's zone, as
on the board (D-160).

## D-167 — My requests: the soldier's own leaves, open and history
2026-11-11 · accepted · refines D-013, D-023, D-063, D-115, D-119 · decided under the owner's autonomy instruction of 2026-11-11
- A panel, `my_leaves`, with a bar button "הבקשות שלי", for a linked actor who may read their own leaves
  (`leaves:view` on their own soldier). On a phone it is the first module in the bar.
- It lists the actor's own leaves in two parts: **open**, the pending ones and the approved ones whose last day is today or
  later, the earliest first; and **history**, the rest (past approved, rejected, cancelled), the last changed first. A row
  shows the type, the days and the status, and opens the leave's details, where the thread, the comments and the actor's own
  steps already are (D-119).
- "New request" sits at the top of the panel for an actor who may create a leave for themselves. The new-leave form fills
  in the soldier when it offers only one.
- The fighter learns of an answer by the status in this list; notifications are not in the roadmap.
**Why:** the V11 card ("requests a leave, sees status and history, and comments ... the fighter sees the result") with
the screens that exist: the details panel already holds the thread and the steps, so the new piece is the list. Splitting
on what still matters to the fighter keeps the first screen short on a phone.

## D-168 — A rejected link request is told to its identity
2026-11-11 · accepted · amends D-151 · OI-105 · decided under the owner's autonomy instruction of 2026-11-11
`OnboardingState.last_rejected_at` is the time the identity's latest request was rejected, when it was and nothing is
pending (NULL otherwise). The form then says that the earlier request was not approved and that a new one may be sent.
**Why:** a rejection is a reviewer's answer to the identity's own request, given whatever matched (every request that does
not auto-link goes to review, D-151), so telling it reveals no match; seeing the same form again with no word is confusing.

## D-169 — The grants list moves to the next state on its own
2026-11-11 · accepted · extends D-166 · OI-108
While grant rows are on screen, the list recomputes their states at the next instant one of them starts or ends, as well as
when the data changes.
**Why:** a state computed when the list was read goes stale while the screen stays open (OI-108).

## D-170 — Full autonomy: Claude decides product choices and runs audits without stopping
2026-11-11 · accepted · refines D-051, D-154
- The owner's standing instruction of 2026-11-11: Claude runs the roadmap to the end on its own and does not stop to ask.
  A product choice that no decision covers is decided by Claude from the decisions and the product's direction, taking
  the option it would have recommended, and recorded as a decision whose header says "decided under D-170". Open items
  that say "needs a product-owner decision" are decided the same way at the start of their slice.
- An audit row (`A5` …) is run by a fresh subagent that has none of the building session's context, with the `/audit`
  skill's steps, read-only, without waiting for a confirmation. Its findings are triaged by Claude under this decision
  and recorded by a docs pull request, as D-051 describes, instead of waiting for the owner.
- Claude stops only for what it cannot do itself: a credential or account only the owner holds, or a permission the
  environment refuses. It then reports exactly what is blocked and carries on with everything else.
- The owner's follow-up the same day: A5 is not run on its own. When the roadmap reaches A6, one combined audit covers
  the scope of both rows (one fresh subagent, one triage, one docs pull request), so development stops once, not twice.
- This decision was first written as D-155 on a branch that never reached `main`; that number went to another decision.
**Why:** the owner's words of 2026-11-11: "run alone to the end, stop stopping to ask me". The owner accepts the
recommendations, which already follow the recorded decisions and the product's direction.

## D-171 — Import runs the built commands and stops at the first refusal
2026-11-11 · accepted · refines D-022, D-050 · OI-018 · decided under the owner's autonomy instruction of 2026-11-11
- **Operations.** `ImportOperation` holds the create commands that are built: unit levels, units, command ranks, soldiers
  (and their tags), roles, rank bindings, access grants, tag categories, tags, leave type groups, leave types, leaves and
  availability rules. Seniority overrides, leave batches, deployments and property definitions join with the slice that
  builds their command (D-076).
- **The run.** `data_transfer:import` is checked before anything else, so who may not import learns nothing of the
  input's form. The whole input is parsed next. If an operation is malformed, nothing runs and every operation is
  reported on its form alone. Otherwise the operations run in order through the same commands as the UI, in one
  transaction; each command checks its own permissions. The first refused
  operation ends the run: the results stop at it, with its error. A dry run, or a run with a refusal, writes nothing and
  announces no change; a committed run announces its changes once, after the commit.
- **The file.** A JSON file of `{ "operations": [...] }`, or a CSV of soldiers whose header names columns from
  `SOLDIER_CSV_COLUMNS` (in any letter case); each CSV row is one `create_soldier` with a new id and no placement. The
  CSV is read as UTF-8: a file in another encoding is refused by name ("save it as CSV UTF-8"), not imported with
  broken letters. Rows are numbered by data row, the header not counted. The owner sees the dry run's report, then
  commits it; the dry run refreshes nothing, and only the last file picked is shown. The export's file name carries
  the day on the organization's clock.
- **Export** is one JSON file, downloaded, of every table as stored (D-050), gated by `data_transfer:export`.
- **Where.** Import and export open from the account menu, as a drawer panel, for who may import or export. They are
  not a module button: the bar is already full on a desktop (OI-110), and this is an occasional task.
- **OI-018: no privileged restore in the app.** Import re-creates rows through commands, so leave history, audit columns
  and account links of an export are not carried over by it. Moving local data to the backend loads the export file once,
  on the server, in 8.3 (OI-109).
**Why:** a refusal inside a nested IndexedDB transaction aborts the whole transaction, and later operations usually
name rows the earlier ones create, so checking them past a refusal would report errors that are not theirs. A restore
that writes rows as stored would be a path around the commands' validation (rule 4); the one-time move to the backend
is a server task, not a screen. A CSV of soldiers is the spreadsheet the owner already holds; everything else is JSON.

## D-172 — Parallel tracks: two sessions build the roadmap at once
2026-11-12 · accepted · refines D-154, D-170 · decided under the owner's autonomy instruction of 2026-11-11
- An orchestrator session, acting for the owner, assigns roadmap rows to tracks; sessions never pick rows. Track A
  builds the V rows (V12a, V13 … V17), track B the 8.x rows (the backend). A track edits only its own ROADMAP rows.
- Number ranges keep ids from colliding: track A takes decisions D-171..D-199 and open items OI-109..OI-149; track B
  takes D-200..D-249 and OI-150..OI-199. When both add index rows, a merge keeps both sides, in numeric order.
- `docs/schema.sql` and `contracts` are shared: a track sends the orchestrator the exact change and waits for its
  approval before committing a change to either.
- Before every merge a track merges `main` into its branch, runs `npm run check` again, and merges only on green CI.
- A5's deferral stays as D-170 records it: one combined audit at A6.
**Why:** the backend and the remaining screens touch different layers, so building them side by side halves the wall
time; fixed ranges and one approver for the shared model keep the two branches from contradicting each other.

## D-173 — Navigation rebalance: daily work in the bar, setup in a side panel
2026-11-12 · accepted · refines D-104, D-108, D-116, D-121, D-131, D-141, D-165, D-171 · OI-110 · decided under the owner's autonomy instruction of 2026-11-11
- **The bar holds daily work only:** the view switcher, the date navigation, my leaves and the inbox with its count,
  "only who is missing" and the present/absent lists, a new leave, the filter control, the soldier's pins and the
  user menu. On a phone the same items share the top and bottom bars; "more" (D-165) is gone.
- **The navigation panel** opens from a menu button at the start of the bar and slides in from the start side (the
  right, in Hebrew). Its sections, in order, come from `NAVIGATION_SECTIONS` in config: structure (units, soldiers),
  leave setup (leave types, rules, tags), access (roles, access grants, account links) and data (import and export,
  moved out of the user menu). An item shows only to who may open its module (D-076); an empty section is not shown,
  and when every section is empty the menu button is not shown either. Panels keep their URL, so deep links work.
- **Pins.** A soldier may pin any panel module to the bar. Pins are stored in `soldier_preferences.preferences` as
  `pinned_modules` (a list of `NavigationModule`, no duplicates, default empty), beside D-121's default, so the
  table does not change. Every viewer of the board has a soldier row (an unlinked account sees only onboarding,
  D-005), so there is no branch for one without. Nobody starts with pins, whatever their role: the bar holds the
  dates, the view and the filters, and a soldier adds what they use. A pin to a module the viewer can no longer open
  stays stored and is not shown; the bar filters pins by the same access check as the panel, at read time.
- **Unit scope** reads as a compact label of the current unit, opening the picker. With no unit chosen it shows the
  anchor: the name of the single root unit the viewer sees, otherwise "the whole organization". The picker offers only
  the units the viewer can see; a viewer who sees a single unit gets its name as a label, with no picker.
- **The filter row** is collapsed while no condition is set. A "filter" control in the bar opens the conditions; once
  any condition is set the row shows, with a "clear all" that keeps the unit scope.
- **The rules heat row** shows only when at least one live rule concerns the unit in scope. It sits under the soldier
  list by default; `rules_row_placement` ('above' | 'below', default 'below') is chosen in the panel.
**Why:** at 1280 px the bar held eleven module buttons and cut the organization's name (OI-110); V13 adds more
views. Setting up units, rules and roles is occasional work, so it moves out of the daily surface, and pins give back
one-tap access to whoever needs a module daily. An empty heat row and an empty filter row only take room.

## D-174 — The list, the table and the calendar share the board's model and frame
2026-11-12 · accepted · refines D-108, D-112, D-147 · OI-088, OI-097, OI-098 · decided under the owner's autonomy instruction of 2026-11-11
- **One model.** `logic/board` (`useBoard`) gives every engine the same days, rows and leaves for the window, the
  filter, the leave conditions and "only who is missing" (D-132, D-133). `boardEntries` lists the drawn leaves one per
  soldier and leave, in the rows' order; `boardDays` and `calendarWeeks` lay the window out in whole weeks.
  `logic/timeline` keeps only what the timeline alone does (editing by drag).
- **One frame.** `ui/board` holds what the engines share: `BoardEngine` (loading, failure, "no soldiers yet", "nobody
  matches" and the callbacks that open a soldier or a leave), `EngineScroller` (the named, focusable region under the
  bars), `LeaveChip` and the labels of a leave. An engine is only an adapter over it; only the timeline has a core and
  a view, because only it has geometry.
- **The list** is the board's rows, virtualized: a group heading, then each soldier with their rank and their leaves in
  the window as chips with dates, or "no requests in range".
- **The table** has a row per leave in the window: soldier, unit, type, from, to, days, status. Each header sorts
  (`aria-sort`) in the page only, not in the URL; the soldier and the type open their panels. With no leaves it says so.
- **The calendar** is the window in whole weeks, seven columns from `md` and one day per line below it. A day heads with
  its weekday and number (today marked) and how many are out that day (approved absences only, D-133), then a chip per
  leave with the soldier's name. Places of a week outside the window stay empty and are hidden from readers.
- **A chip** is a button that opens its leave (D-119), in its type's color or the uniform one, dashed while pending
  (D-111, D-112). Its name is its own text, with the status a reader cannot see in between, so the name holds what is
  seen (WCAG 2.5.3).
- **Colors** (`colors`, D-112) apply to every view, so the view menu shows the choice for all of them.
**Why:** OI-088 asked to separate the timeline's pieces before more engines arrived. Every view reading one model keeps
them from disagreeing on who is in view; a shared frame keeps the empty and failed states the same. The window stays a
week for now (OI-111).

## D-175 — The bar names the unit in scope, not the organization
2026-11-12 · accepted · refines D-173 · decided under the owner's autonomy instruction of 2026-11-11
- The organization's name is the page's level-one heading for readers only, on every screen size, as it already was on a
  phone. The bar shows one name: the unit scope label of D-173, which says which unit the board shows.
- The panel's choices are drawn so they can be seen: a radio's ring has the muted text color (at least 3:1 against
  the panel, WCAG 1.4.11), and a pinned module's pin is filled as well as colored, with `aria-pressed` saying the state.
**Why:** the organization's name beside a unit's name read as two competing units; the scope label alone answers
"what am I looking at".

## D-176 — The properties module, and the rows behind reference values
2026-11-12 · accepted · refines D-016, D-065 · OI-037, OI-073 · decided under the owner's autonomy instruction of 2026-11-11
- **The module.** "מאפיינים" sits in the navigation panel's leave-setup section, after tags, for whoever holds
  `properties:*` at `organization`. It lists the live definitions by entity type (soldiers, units, leaves), each in its
  order; a row shows the label, the field type and "חובה" when required, and its menu moves it up or down or archives
  it. The form has the label, the entity type and the field type (chosen at creation only, then shown as text), the
  "required" switch and, for a select or multi-select, the options: a label and a color each, in order.
- **Writes.** `property_definitions.create` and `update` pass `propertyDefinitionIssues` (D-065) before they store
  (OI-073); the entity and the field type are not in the update input.
- **Values in forms.** The soldier, unit and leave forms end with one field per live definition of their entity, in
  order: text, a number, a date, yes/no/none, one option or none, a check list, a soldier search, a unit picker. The
  values stay beside the form library's own values and join the command's input as `properties`; values of
  definitions the form does not show (archived) are kept as stored. An empty field stores no key (D-065).
  A multi-select shows as checked only the options that still exist, so a change writes live options only. The
  definition forms open for who may create or change a definition; for anyone else the form is not there (D-076).
- **References (OI-037).** A new or changed `soldier_ref` or `unit_ref` value must point to a row of the organization
  (`reference_not_found`) that is not archived (`reference_archived`), checked by the data layer from
  `propertyReferences`. One archived later stays, like any unchanged value.
**Why:** D-016 and D-065 set the model; this records what the module and the forms show, and closes the two checks
the domain left to the data layer.

## D-177 — Property chips in the filter bar
2026-11-12 · accepted · refines D-131 · OI-080 · decided under the owner's autonomy instruction of 2026-11-11
- The filter source holds the property definitions, archived ones too, so a soldier's stored values are filtered on
  (OI-080).
- The bar reads two property conditions of soldiers: `property any_of` a list of option ids, of a select or
  multi-select property, and `property equals` true or false, of a yes / no property. Each is one chip per property,
  in the order added, named by the property's label; its values are the options' labels, or "כן" / "לא". A yes / no
  chip holds one answer: checking the other replaces it.
- "Filter" offers each live soldier property of those types that has a choice and no chip yet. A chip of an archived
  property keeps its label; an option that is gone reads "לא זמין"; a property the viewer cannot read is a chip named
  "לא זמין" that can only be removed. Any other condition on a property is "a filter the bar does not read".
- An option removed since a chip was written matches no value; the chip's other options still match. A chip that no
  longer fits its property (a property of another entity, or of a type the chip is not written for) reads "לא זמין"
  and can only be removed.
**Why:** select and yes / no are where a unit filters by a property (blood type, a license). Text, number, date and
reference conditions need operators and inputs the bar does not have; they stay in the model (D-067) and wait for a
need.

## D-178 — A new navigation module: its entry first, then the enum, then its section
2026-11-12 · accepted · refines D-173
`NavigationModule` (contracts) and `NAVIGATION_SECTIONS` (config) must agree, and the bar's entries in `ui` cover every
module. So a new module lands in three commits, each green: the `ui` entry first, checked by assignment to the
`NavigationModule` record so it may come before its enum value; then the enum value in `contracts`; then the module in
its section in `config`.
**Why:** one layer per commit (D-127) with every commit green; the order is the only one in which each step compiles.

## D-179 — Deployments, collective leave, copies of a leave and personal seniority on screen
2026-11-12 · accepted · refines D-012, D-019, D-029, D-049, D-071 · OI-069, OI-074, OI-081, OI-096 · decided under the owner's autonomy instruction of 2026-11-11
- **Deployments** are a module of the leave setup section, after rules (D-178 order). A deployment is a target of its
  unit, as a scoped rule is (D-053); moving it needs `update` on both units. The `organization` target of
  `deployments` only asks whether the actor sees any deployment, to open the module; the data layer checks unit
  targets. Without a live unit the empty module says that a unit comes first, since a deployment belongs to one.
  "Active" is read from the dates (never stored). The list is the latest first, then by name.
- **Members** are edited as one list under the deployment's version: a member's own dates may only narrow the
  deployment's, and blank means the deployment's own day. Members the actor cannot see are kept as they are. New
  deployment dates must still hold every member's own dates.
- A rule's form offers a deployment when one exists, and the rules read deployments and their members, archived ones
  too: a rule of an archived deployment counts nobody (D-071, OI-096).
- **A collective leave** is a switch in the new-leave drawer, shown only when there is more than one soldier to choose:
  a batch name, the soldiers, one type and the same days. **A copy of a leave** is a form inside the leave's drawer:
  the soldiers and days are new, and the type, effect override, reason and properties are copied; never the status or
  the history. Both run each new leave through `planLeaveCreation` and its permissions, judge the rules on them all at
  once, save all or none, and write one `created` event per leave with the acknowledged rules (OI-074). "Approve now"
  shows only to who may approve every soldier chosen (D-013). A batch is visible with any of its leaves.
- **Personal seniority** is a section of the soldier's page: an override is created and revoked, never edited, and a
  revoked one stays as history. Only live overrides may not overlap; the overlap answer names only the date, since it
  counts overrides the actor may not see (OI-069). The filter source reads the overrides (OI-081).
  A create or revoke is checked again after the write, on the soldier as stored from the override's first day,
  since seniority feeds the junior constraints (D-157); one's own seniority changes only with an unconstrained
  (`any`) source.
- **A deployment** is a row in its own drawer. New dates that would cut a member's own days off answer on the date
  that cuts them. A rule's deployment reference must be one the actor sees and still live.
**Why:** these are the V15 card's four pieces. They are built on the existing targets and commands, so they add no
new permission concept, and every write goes through the same plan and rule gate as a single leave.

## D-180 — The organization's setup: steps, who sees them, where it opens
2026-11-12 · accepted · refines D-033 · OI-114 · decided under the owner's autonomy instruction of 2026-11-11
- **The steps**, in order (`SETUP_STEPS` in `config`): unit levels, units, command ranks, rank bindings, leave types,
  tags, soldiers. The organization step of D-033 is left out: its name is given when it is claimed and there is no
  form to edit it (D-076). Soldiers close the list, since a setup is not usable without them; import (D-022) stays
  the other way in.
- **A step shows** only to who may `create` what it sets up across the organization (the rank bindings step asks for
  `roles`). With no step allowed there is no setup at all: not in the panel, not on the board (D-076).
- **A step is done** once a live row of what it sets up exists (rank bindings: a live binding; tags: a live tag).
  Nothing is stored. Progress reads "X of Y steps done".
- **A step opens its own module** (the tags step opens tag categories, which come first), so each step uses the forms
  that module has, and the way back is the navigation panel or the empty board. Any step may be skipped or redone.
- **Where it opens:** first in the navigation panel, never pinnable, since it is for setting up and not for daily
  work; and on a board with no soldiers, beside "soldiers".
- **Row answers (OI-114):** a collective leave or a copy that the server answers on one of its rows
  (`leaves.N.<field>`, `copies.N.<field>`) shows the answer on the form's field it came from.
**Why:** D-033 asked for a guided first run with no second code path and no stored flag. Linking each step to its
module keeps one form per entity, and deriving the marks from the rows keeps them true after an import or an edit.

## D-200 — Backend: Supabase and Vercel, free plans
2026-11-11 · accepted · supersedes D-027 · OI-014 · decided under D-170
Supabase hosts the database (Postgres), authentication (Google) and the server function (an Edge Function). Vercel
hosts the built app. Both run on their free plans: nothing that costs money is created or enabled; a step that would
cost money becomes an open item instead. Public client values (the project URL and its anon key) live in the hosting
provider's environment variables, and `.env.example` lists their names only; no secret is in the repository.
The Supabase project is `sagol` (ref `etmyjbhkqoufoqsjbhev`, region `eu-central-1`, free plan); the Vercel project is
`sagol` (Hobby plan, linked to the repository; since D-295 only `main` and `staging` are built).
**Why:** the reasons of D-027 (Postgres matches `schema.sql`, row-level security matches the policy model, Google sign-in is
built in), and the owner's instruction to use these two providers at no cost.

## D-201 — One command gateway runs the adapter's own code on Postgres
2026-11-11 · accepted · refines D-008 · OI-025, OI-029
- **Migrations.** `supabase/migrations` is the executable form of `docs/schema.sql`: the first migration is the schema
  itself, later ones add server objects (D-202) and, from 8.2, policies. `npm run test:db` rebuilds a local database from
  the migrations (`scripts/db-reset.ts`, which refuses a non-local URL) and compares its catalog (columns, constraints,
  indexes) with a database built from `schema.sql` (`scripts/db-schema-drift.ts`); a difference fails the run. CI runs it
  on a Postgres 16 service.
- **The gateway.** Instead of one SQL function per command, one server function (`supabase/functions/commands`) takes
  `{kind, group, method, args}` and runs the local adapter's command core (`src/data/local/core.ts`) over a `Store` backed
  by Postgres (`src/data/server/postgresStore.ts`), in one SERIALIZABLE transaction per request. Validation, visibility,
  policy, state and integrity checks (D-090) are the same code on both sides, so they cannot drift; a lost serialization
  race runs the request again, each time after a longer wait (`REMOTE.lostRaceWaitsMs`), since who won may still be
  writing; after the last one it answers `unavailable`. The answer carries the result and the
  changes, for the caller's change feed. The kinds are `session`, `transfer`, `repositories` and `commands`; `session`
  and `transfer` are single services, so their group is the kind itself. An import (`transfer.importBatch`) runs inside
  the request's transaction, a dry run and a refusal roll back through a savepoint, and the body cap bounds its size.
- **Identity.** The actor comes only from the bearer token, which the function checks with Supabase's auth server
  (`/auth/v1/user`); only a Google identity is accepted. No token means signed out. A token the server refuses answers 401;
  an unreachable auth server answers 503. The request body never names an actor.
- **Server entry.** `src/data/server/index.ts` is a second entry of `data`, imported only by the function. It holds no
  driver and pulls in no browser code (Dexie, storage events); the app's layers keep using `src/data/index.ts`. The
  function's `deno.json` maps the aliases to `src`, and CI runs `deno check` on it.
- **Driver.** `postgres` (postgres.js) 3.4.9, pinned exactly (D-037), in the function and in the DB tests. The 4.x line was
  weeks old, and Deno's minimum dependency age refused it.
- **Tests.** The repository contract suite runs over the gateway (`postgres.contract.dbtest.ts`), each call crossing a JSON
  boundary as over HTTP. `triggers.dbtest.ts` checks the database's own guarantees in plain SQL.
**Why:** a second implementation of every command in SQL would have to agree with the first forever (OI-025, OI-029 asked
for shared tests to keep them aligned); running one implementation on both sides removes the question. SERIALIZABLE gives
each request the single-writer view the local adapter has in an IndexedDB transaction, so post-write checks such as the
one that keeps an organization's last administrator (D-059) cannot be raced.

## D-202 — The database's own guarantees: triggers
2026-11-11 · accepted · OI-064
The gateway checks every rule before it writes; these hold whatever writes the row, and refuse with SQLSTATE 23514:
- `unit_closure` is maintained from `units.parent_id` only (insert, move, detach); a cycle or a parent of another
  organization is refused (D-009).
- A soldier holds at most one tag of a `single` category, checked at the end of the statement, so a set can be replaced
  in one transaction (D-015).
- An update of a versioned row must raise `version` by exactly one (D-017). The writer sets `updated_at` and `updated_by`
  from its own clock and actor (D-083).
- `leave_events` is append-only, and the events of one leave get strictly increasing times: an event written at or
  before the leave's last event lands 1 ms after it (OI-064).
- Row-level security is on for every table with no policy until 8.2, so the Data API answers nothing; the gateway
  connects as the database owner.
The functions listed in `schema.sql`'s server-side block are the gateway's commands (D-201); `has_permission()` and the
policies come with 8.2.
**Why:** derived data (the closure) and history must stay right even for a write that does not come through the gateway,
such as a migration or a manual fix.

## D-203 — No client reaches a table: the policy stays in the domain
2026-11-11 · accepted · amends D-202 · refines D-201, D-007 · OI-022
- **No row policies, no `has_permission()`.** Row-level security stays on for every table with no policy (D-202), and a
  migration (`20261111000200_rls.sql`) revokes every privilege on the public schema's tables, sequences and functions
  from the API roles (`anon`, `authenticated`, and `PUBLIC` for functions), now and by default for later objects. The
  Data API answers nothing to a publishable key or a session token; the only way in is the command gateway (D-201),
  which connects as the owner and runs the domain policy (D-003, D-053 … D-060) itself. D-053 … D-060 are not ported to
  SQL.
- **The matrix against the database.** The sample world and `MATRIX` move to `src/domain/testing` (D-135), read by the
  domain's own test and by `src/data/server/policy.dbtest.ts`. The DB test writes the world through the migrated schema
  (its constraints and triggers), loads the policy snapshot through the Postgres store the gateway reads, and checks every
  row with `can`. `rls.dbtest.ts` checks that every table holds RLS, that the API roles hold no privilege, and that each
  of them is refused a read and a write of every table, and that a table created later starts closed.
- **The Data API itself.** `src/data/server/rls.resttest.ts` (`npm run test:rest`, in the CI `db` job after `test:db`)
  asks a real PostgREST, in front of the migrated database, for a read, an insert and a delete of every table, with an
  `anon` token (what a publishable key acts as) and an `authenticated` one; each is refused with `42501`.
  `db-reset` grants the API roles everything by default first, as Supabase does, so the migration's revokes are what
  the tests prove.
- **Advisors.** Supabase's advisors report "RLS enabled, no policy" (INFO) for every table. That is this decision, not a
  finding: an audit leaves it be.
- **Imports.** A layer's `testing/index.ts` may be imported by other layers' test files, `*.dbtest.ts` included, through an
  alias (`@domain/testing`); dependency-cruiser allows only that file and only from tests.
- **Local roles.** `scripts/db-reset.ts` creates `anon` and `authenticated` (no login) when missing, with Supabase's
  default grants, so the migration and the tests run the same locally, in CI and on Supabase.
**Why:** a second copy of the policy in SQL would have to agree with the domain forever, the same reason D-201 runs one
command core on both sides. With every read and write behind the gateway, row policies would only guard a door that is
already shut; revoking the privileges shuts it explicitly, and the tests prove it stays shut.

## D-204 — The remote adapter: one POST per call to the command gateway
2026-11-12 · accepted · refines D-201 · OI-020
- **Shape.** `createRemoteDataAdapter` (`src/data/remote/adapter.ts`) has the local adapter's type: every group and method
  of one exists on the other (a method table the compiler checks, D-076). Each call is one `POST` of
  `{kind, group, method, args}` to `REMOTE.commandsPath` under the backend URL, with the publishable key (`apikey`) and,
  when someone is signed in, `Authorization: Bearer <access token>`. Nothing is decided on the client: the server derives
  the actor from the token and runs every check (D-201).
- **Access token (OI-020).** The adapter takes `accessToken: () => Promise<string | null>` as a dependency, from the auth
  provider's client that `app` creates. `IdentitySource` in `contracts` is unchanged: the token is transport, not identity.
- **Errors.** A 401 answers `unauthenticated`; a 5xx, a network failure, a timeout (`REMOTE.requestTimeoutMs`) or a body
  that is not JSON answers `unavailable`; any other non-OK status, or an answer of the wrong shape (checked with zod),
  answers `internal`. Otherwise the result is the server's own `Result`.
- **Changes.** The answer's `changes` go to the adapter's change feed, which reaches the other tabs too
  (`CHANGE_FEED_CHANNEL`). A change made on another device arrives over Realtime (D-348).
- **Session.** The session is read again when the identity source reports a change.
- **Tests.** The repository contract suite runs over the remote adapter end to end, through the gateway on Postgres
  (`remote.contract.dbtest.ts`, replacing `postgres.contract.dbtest.ts`); `adapter.test.ts` covers what the gateway never
  answers (status codes, wrong shapes, headers).
- **Gateway token check.** The function checks the token itself with the auth server (D-201), so it is deployed with the
  platform's JWT check off: publishable keys are not JWTs.
**Why:** one implementation on both sides (D-201) leaves the client only the transport; keeping the token out of the
contract keeps `IdentitySource` the same for the local and the Google identity.

## D-205 — The inbox's closed section reads a span of dates around today
2026-11-12 · accepted · refines D-120 · OI-065
The pending section reads every pending leave (it empties as leaves are answered). The closed section reads rejected and
cancelled leaves whose dates meet `today - INBOX.closedPastDays` … `today + INBOX.closedFutureDays` (60 days back, a year
ahead) through the repository's date window, and loads until today is known. A closed leave outside the span stays on
the soldier's own list (D-167). No paging: the span bounds the read.
**Why:** the closed list only grows, and on a server every read crosses the network. Old closed requests are history,
not inbox work; a span uses the read the repository already has instead of a new paging contract.

## D-206 — A local export loads into the backend once, through a SQL function
2026-11-12 · accepted · OI-109
- `load_organization_export(payload jsonb) RETURNS uuid` (migration `20261112000000_load_export.sql`) stores an export
  (`transfer.exportOrganization`, format 1) as it is: every row with its audit columns, leave history and account links.
  Only the database owner runs it, from the SQL editor or psql; every privilege on it is revoked from the API roles
  (D-203). It is not a screen and not a path around the commands for users (D-050, D-171).
- It refuses (SQLSTATE 22023) another format version, an export without exactly one organization, a table that is not a
  public base table or is derived (`unit_closure`), a value that is not a list, and a row of another organization; it
  refuses an organization already in the backend with 23505. A refusal writes nothing.
- One statement writes every table (data-modifying CTEs), so the cyclic foreign keys (an organization's baseline role,
  `created_by` soldiers, an owner's rank) are checked once every row is in. Units go parents first, so the triggers
  derive `unit_closure`; no row is updated, so the version guard (D-202) is not involved. Leave events go in their stored
  order; the order trigger moves a tie a millisecond later, as on every server write (the local adapter keeps ties).
- The accepted version is a constant in the function; `load.dbtest.ts` holds it equal to `EXPORT_FORMAT_VERSION` and
  checks that the server exports the loaded organization again, row for row.
**Why:** a script outside the layers cannot reach the adapter's code, and the server must keep stored history as it is,
which the commands cannot (they write new events and audit values). One function runs where the data lands, in one
transaction.

## D-181 — The dark set, and the soldier's choice of appearance
2026-11-12 · accepted · extends D-121, D-173 · V17 · decided under the owner's autonomy instruction of 2026-11-11
- **Choices:** light (the default), dark, or the device's (`Appearance` in `contracts`: `light`, `dark`, `system`).
  "The device's" follows `prefers-color-scheme` live, so a change on the device repaints the open screen.
- **Where it is kept:** `soldier_preferences.preferences` as `appearance`, beside D-121's default and D-173's pins.
  A missing key reads as light, so the table does not change. Web storage is only for the identity (D-086), so
  the choice follows the soldier between devices, and the screens before a soldier is known (sign-in, onboarding)
  stay light.
- **Where it is chosen:** the user menu, in its own single-choice section. Anyone who reaches the workspace may set
  it, whatever their permissions, because it changes nothing but their own screen.
- **The dark set** is a second value for every theme token, under `[data-appearance='dark']` on the root element,
  with `color-scheme: dark`. No component names a color of its own: the glass surfaces, the bar captions on a fill
  (`on-fill`) and the shadows are tokens too. The palette keeps its twelve hues, lifted for a dark surface. Every
  text color reaches 4.5:1 on its surface in both sets; axe checks the board and a drawer in the dark set.
- **Why:** reservists open the board at night, in a vehicle or a tent, where a white screen is the brightest thing
  around. Light stays the default because the board is mostly read in daylight and printed screenshots stay legible.

## D-182 — The installable app: manifest, icons and head, from the theme and i18n
2026-11-12 · accepted · V18 · decided under the owner's autonomy instruction of 2026-11-11
- **Tooling.** `vite-plugin-pwa` 2.0.0 with `@vite-pwa/assets-generator` 2.0.0, pinned (D-037), build-time only. They
  write the manifest, the icons and the head links into the build. Nothing they generate is committed (rule 3).
  `npm audit` reports moderate advisories in `workbox-build`'s `glob`/`minimatch`: they run on the build machine
  over the build's own files, never in the browser.
- **Manifest.** `name` and `short_name` are `app.name` from `i18n`; `lang` `he`, `dir` `rtl`, `display` `standalone`,
  `start_url` and `scope` `/`. `theme_color` and `background_color` are the light set's canvas, read from
  `src/ui/theme/tailwind.css` when the build starts, so the theme stays the only place a color is written.
- **Icons.** One source, `src/ui/theme/app-icon.svg`: the owner's bison emblem (handed over through the orchestrator
  on 2026-11-12) in the brand gradient, on the light set's `surface` in a rounded square. The gradient's stops are
  the theme tokens `brand-light`, `brand` and `brand-deep`; the asset file keeps its raw values, as an SVG must. The
  build makes the 64, 192 and 512 icons, a maskable 512 (the emblem inside the safe zone, padded on `surface`, so a
  round or squircle mask cuts only ground), the 180 Apple touch icon and the favicon. The build fails if the icon
  uses any color other than `surface` and the three brand tokens.
- **Head.** `theme-color`, `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `apple-mobile-web-app-title`
  (`app.name`), and `apple-mobile-web-app-status-bar-style` `default`: the status bar keeps its own strip, so no
  content runs under it, and `viewport-fit=cover` with the bottom bar's `bottom-safe` keeps the home indicator
  clear. In the workspace, `theme-color` follows the soldier's appearance (D-181), so a dark board has a dark bar.
**Why:** reservists open Sagol from the phone's home screen far more than from a bookmark. Reading the name and the
colors from `i18n` and the theme keeps one source for each, and the build check keeps the icon's colors honest.

## D-183 — The service worker caches the app shell only, and a new version waits for the soldier
2026-11-12 · accepted · refines D-201, D-210 · V18 · decided under the owner's autonomy instruction of 2026-11-11
- **What it caches.** Workbox's generated worker precaches the build's own files (scripts, styles, `index.html`,
  fonts, icons), and a navigation inside the scope gets the precached `index.html`. There is no runtime caching at
  all: the command gateway (`REMOTE.commandsPath`) and Supabase Auth (`REMOTE.authPath`) are on the backend's origin
  and always go to the network, and both paths are on the navigation fallback's denylist too. No read and no command
  is ever answered from a cache, so every check of D-201 runs on every request (rule 4).
- **Where it runs.** Production builds only. `app` registers it through `workbox-window` (7.4.1, pinned, the only
  runtime addition) before it reads the env; the dev server and the slice demos run without a worker.
- **A new version.** The new worker installs beside the old one and waits. The open app shows a polite toast,
  "גרסה חדשה זמינה", with "רענון": the worker takes over and the page reloads once it is active. Nothing in the
  workspace reloads by itself, so a form being filled is never lost: when "רענון" in one tab activates the new
  worker, the other tabs show the toast instead of reloading. Before the workspace opens (loading, offline, a failed
  start) there is no form to lose, so a waiting version takes over at once, and a broken deploy never traps an
  installed app on its failure screen. The app asks for an update when it opens and every hour (`PWA.updateCheckMs`).
- **The install offer** is used once: whether the soldier accepts, refuses, or the browser rejects the prompt, the
  menu item goes (D-076).
- **The port.** `logic` reads the worker and the install offer (D-184) through a `shell` port that `app` provides,
  beside `data`, `auth` and `time`, so `ui` never touches the browser's worker API and its tests use a fake.
**Why:** the shell is the same for everyone and changes only on a deploy, so caching it makes the installed app open
at once; the data is per soldier and per permission, and a cached answer would be a bypass. A waiting worker with a
toast is the one update flow that neither serves an old shell forever nor reloads under the soldier's hands.

## D-184 — The install offer in the user menu, and sign-in in the installed app
2026-11-12 · accepted · refines D-207 · V18 · decided under the owner's autonomy instruction of 2026-11-11
- **Where.** The user menu, in its own section above sign-out, and only when there is something to do (D-076):
  - the browser fired `beforeinstallprompt` (Chrome, Edge, Android): "התקנת האפליקציה" shows the browser's own
    install dialog, and the item goes once it was used or the app was installed;
  - iOS outside the installed app, where Safari has no such event: the same item opens a short hint, Share and then
    "Add to Home Screen";
  - otherwise, and always inside the installed app: no item.
- **Sign-in.** Google's OAuth stays a full-page redirect in the same window (D-207), back to the origin, which is the
  manifest's scope. The return is a navigation: the worker answers it with `index.html`, and the code exchange goes
  to Supabase Auth over the network. Nothing in the flow opens a popup or a second window.
**Why:** the menu is where the soldier's own device settings live (D-181), and a menu item that shows only when it can
act is the one install control that is never dead. An iPhone cannot install from a button, so it gets the words.

## D-185 — Offline: the shell opens, a remote build waits for the network
2026-11-12 · accepted · refines D-074 · V18 · decided under the owner's autonomy instruction of 2026-11-11
- **Local mode** keeps its data on the device (D-006) and works offline as it is.
- **A remote build** that starts without a network shows the offline screen, "אין חיבור לרשת", with a retry, in
  place of the generic failure. It also shows when the start fails while the browser is offline. When the network
  returns, the app starts by itself.
- **Inside the workspace** a lost connection stays what it is today: each failed read or command shows its own
  `unavailable` notice. There is no offline queue of commands: a command decided on stale data would skip D-201's
  checks of the moment it is applied (OI-116).
**Why:** a cached shell with no data is a blank board that looks broken; one screen that says why, and recovers
by itself, is honest. Offline writes would need conflict rules the product does not have.

## D-207 — Google sign-in through Supabase Auth, loaded only in production modes
2026-11-12 · accepted · refines D-005, D-204 · supersedes D-086 (unsupported modes) · OI-020 · decided under D-170
- **Client.** `@supabase/auth-js` 2.118.0, pinned (D-037): Supabase's own auth client, with only `tslib` beneath it; the
  full `supabase-js` would bring the Data API, Realtime and Storage clients, which nothing uses (D-203). The data layer
  loads it with a dynamic import, so it is a chunk of its own that a local build never fetches.
- **Contract.** `GoogleAuthProvider.signIn()` answers `AsyncResult<null>`: it only starts the OAuth redirect, and the
  identity arrives through `current()` and `subscribe()` once the browser comes back (approved by the orchestrator for
  the shared contracts). `signOut()` ends the session on this device (`scope: 'local'`).
- **Flow.** PKCE; the redirect returns to the page's own origin. `app` awaits the provider before it mounts, so the
  client has exchanged the code and cleaned the URL before the router reads it. The client keeps its session in
  `localStorage` under its own key and refreshes the token; the remote adapter takes each request's access token from
  the same client (`accessToken`, OI-020). The identity is read from the session's user exactly as the server reads it
  (`identityOfSupabaseUser`): a user that is not a Google identity, or has no email, is signed out.
- **Pairs.** The env accepts two pairs only: `local` auth with the `local` adapter (development, D-006) and `google`
  auth with the `remote` adapter. Any other pair is an env issue (`unpaired`) on the start screen, and the `not_built`
  start failure of D-086 goes: every valid env is built.
- **Screens.** In Google mode the sign-in screen holds one "Sign in with Google" button; the email form, the identity
  list and the menu's identity switcher exist only in local mode, as hooks of the local provider.
**Why:** OAuth is a full-page redirect, so a promise of an identity could never resolve in the page that asked. One
reading of the user on both sides means the client never shows an identity the server would refuse.

## D-208 — The bootstrap claimant is a data dependency: the owner email on the server
2026-11-12 · accepted · refines D-005, D-201
- The adapter core takes a `claimant`, the rule for who may claim an empty organization, besides the verified email
  that D-005 always requires. The server's gateway gets `bootstrapOwnerEmail` and lets only that address claim
  (trimmed, case-insensitive); the function refuses to start without its secret `BOOTSTRAP_OWNER_EMAIL`. The local
  adapter lets any verified identity claim (D-086).
- The same rule answers `bootstrap_available`, so nobody else learns that the organization is empty.
- Tests: the shared contract suite signs in as `CONTRACT_OWNER_EMAIL`, which the server harness names as its owner; the
  server harness also checks that another verified email is refused and that case does not matter.
**Why:** before this the server let any verified Google account claim an empty project, which D-005 forbids. The rule is
the deployment's, so it enters as a dependency and the command code stays one.

## D-209 — Environments, the Vercel deploy and the function bundle
2026-11-12 · accepted · extends D-200 · refines D-201 · OI-150, OI-045
- **Environments.** Development: `.env.development` (local, local), `npm run dev`. Staging: Vercel's Preview
  deployments (every pushed branch). Production: Vercel's Production deployment of `main`. Preview and Production run
  `google` with `remote`; their four `VITE_` values are Vercel environment variables, scoped per environment, and
  `.env.example` lists the names only. A production build refuses local auth (D-006), so a preview cannot run the dev
  mode.
- **Staging backend.** Preview should use a second Supabase project on the free plan (two active projects are free).
  Until one exists, Preview points at the production project: sign-in and every rule are the same there, so a preview
  shows real data only to the people who already see it (OI-152).
- **Vercel.** `vercel.json` sets the framework (Vite), `npm run build`, the `dist` output and one rewrite of every path to
  `index.html` (the router owns paths). Node comes from `engines` (24).
- **The function's origins.** `APP_ORIGINS` (function secret) lists origins, comma-separated; an entry may hold one `*`,
  which stands for one or more of `a-z`, `0-9` and `-` (one DNS label part). That admits Vercel's preview origins
  (`https://sagol-*-<team>.vercel.app`) without admitting any other site.
- **The function bundle (OI-150).** The function imports `src` through `deno.json` aliases, which a deploy that uploads
  only the function's folder cannot follow. `npm run build:function` bundles it with Rolldown (already Vite's) into
  `dist/functions/commands/index.ts`: the layers' code inlined, and every npm package left as the `npm:` specifier
  `deno.json` pins. The bundle is built at deploy time and never committed; CI builds it and runs `deno check` on it.
**Why:** each environment is a Vercel scope with its own values, so no file holds a deployment's identity (rule 2), and
the one function source stays the one the tests run.

## D-210 — Code splitting: the env's adapter pair and libraries in chunks of their own
2026-11-12 · accepted · OI-045
- **Measured.** Before 8.4 the production build was one 1.68 MB script (491 kB gzip): both adapter pairs, Dexie
  included, and every library.
- **Adapter pairs.** `@data` exports the adapters only through `loadLocalData()` and `loadRemoteData()`, each a dynamic
  import; its other exports are types. The composition loads the pair the env names, so a Google build never downloads
  Dexie and a local build never downloads the remote adapter or Supabase's auth client (D-207).
- **Libraries.** `vite.config.ts` puts React, the react-aria family (with `@internationalized`), TanStack, Motion and
  zod in chunks of their own. They change only on an upgrade, so a deploy of the app's code leaves them cached. No chunk
  passes Vite's 500 kB warning (the largest, react-aria, is 400 kB, 121 kB gzip); the warning limit stays as it is.
- **Not now: route-level splitting.** Every screen is one app the user stays in, and the first load of a Google build is
  about 470 kB gzip. Splitting the modules by route is for when a measured first load is slow, not before.
**Why:** a build should download only what its env runs, and the libraries' bytes should outlive a deploy.

## D-186 — Who creates or changes an entity reads its property definitions
2026-11-12 · accepted · refines D-176, D-065 · OI-113 · decided in audit A5+A6 under D-170
- **Reads.** A property definition of an entity type (`soldier`, `unit`, `leave`) is readable by whoever holds
  `properties:view` at `organization`, as before, and also by whoever holds `create` or `update` of that entity's
  resource (`soldiers`, `units`, `leaves`) on any target. Such a reader gets the definitions of that entity type only,
  live and archived alike, so a form shows every required field and keeps archived values as stored (D-176). The
  `properties` module stays for `properties:*` holders only.
- **The check stays.** `propertyValueIssues` still runs on every create and change, for every actor (rule 4): a required
  property is required of whoever creates the entity. What changes is that the form can show it.
- **Why not skip the check.** A required property is the organization's rule about the entity, not about the actor;
  skipping it for whoever cannot read the definitions would let a self-service leave request, or a soldier added by a
  commander without `properties:view`, store an entity the organization declared incomplete.
**Why:** OI-113: a soldier role with `leaves:create` and no `properties:view` (the normal shape of one) was refused with
`property_required` on a field its form could not show. A definition is the organization's form layout, not a person's
data, so reading it reveals nothing D-046 protects.

## D-187 — A preference save that fails says so, and the menu shows the stored row
2026-11-12 · accepted · refines D-181, D-173 · OI-115 · decided in audit A5+A6 under D-170
- The preference setters in `logic` (`togglePin`, `setRulesRow`, `setAppearance`, and the menu's "approve my leaves")
  return the command's `Result` instead of dropping it. A failure invalidates the stored preferences, so the menu, the
  panel and the appearance read the row as stored again.
- The user menu and the navigation panel show a failed save as the app's error message (the `AppError` code's text, as
  every other command does, D-046). `stale_version` reads as "changed on another device"; the soldier chooses again over
  the fresh row. No silent retry: a choice made elsewhere is not overwritten without the soldier seeing it.
**Why:** OI-115: a save refused with `stale_version` left the choice on screen as if it had been saved, and no command
in the app fails without saying so.

## D-188 — Postgres extensions live in the `extensions` schema
2026-11-12 · accepted · refines D-201, D-203 · decided in audit A5+A6 under D-170
- `btree_gist` (the exclusion constraints on date ranges) is created `WITH SCHEMA extensions`, as Supabase recommends,
  in `schema.sql` and its migration; a new migration moves the live one with `ALTER EXTENSION btree_gist SET SCHEMA
  extensions`. The gist operator classes are found by the constraints already built, so no constraint changes.
- Every later extension goes to `extensions` too. The public schema holds the app's own objects only, which D-203's
  revokes cover; extension functions are not the app's and keep the grants their extension gives.
**Why:** Supabase's security advisor reports `extension_in_public` (WARN) for `btree_gist`: in `public`, its 188
functions are executable by `anon` and `authenticated` and sit on the Data API's RPC surface. `supabase_admin` owns
them and granted that, so D-203's revokes, run as `postgres`, cannot take it back. They are harmless operator helpers,
but D-203's rule is that the API roles reach nothing in the app's schema; outside it, the rule holds without them.

## D-189 — Bars rebalance and declutter: a phone tab bar, icons with tooltips
2026-11-12 · accepted · supersedes D-173's bar layout; refines D-108, D-116, D-155, D-173 · decided under the owner's autonomy instruction of 2026-11-11
- **On a phone, three rows.** The top bar holds only the week with its navigation and, at the inline end, the user
  menu as an avatar. Under it a context row holds the scope label, the view switcher and the filter controls in one group,
  followed by the chips while a condition is set (what the filter controls hold is the filter bar's own, V19); it scrolls
  sideways and is always there, so the board starts under it (`under-bars-filtered` on a phone). The bottom bar is a
  tab bar of destinations, each an icon over a short name: the board (current while no panel is open; it closes the
  panel and returns to the week of today), my requests, the inbox with its count, the soldier's pins, and "תפריט",
  which opens the navigation panel and carries the count of what waits there. Every tab is permission-derived as
  before (D-076, D-173); there is no toggle or counter that is not a destination. The organization's name stays the
  page's `h1`, read aloud only on a phone.
- **On desktop, two bars as before** (D-108): the menu button, the name, scope, view and filters on the inline start;
  the week, "today", the destinations and the avatar on the inline end. The destinations, "today", the view switcher,
  "סינון", the presence count and the avatar are icons; the name of each is its accessible name and a tooltip
  (`NameTooltip`, `TOOLTIP` in config: 500 ms in, 200 ms out). "רק מי שחסר" keeps its label, because a switch's
  state needs its words.
- **Every `IconButton` has a tooltip** with its name, on every screen, so an icon is never a guess.
- **Declutter.** The avatar shows no name: the tooltip and the accessible name carry it.
- **The rotation is never on the bars.** Requests (my requests, the inbox) become a destination only while a rotation
  exists, once the rotation model lands (V19); until then they follow the permissions alone.
**Why:** the phone's bottom bar mixed destinations with filters, switches and counters, scrolled sideways, and put the
avatar where a tab bar keeps its last destination. A standard tab bar is what a phone's owner already reads; the
range and the account are global, so they stay at the top. On desktop the labels made the two bars crowd the name
again at 1280 px (OI-110), and icons with tooltips keep them short without losing a name.

## D-190 — A phone on its side keeps the phone's bars, and a wide phone folds the context row into the top
2026-11-12 · accepted · extends D-189 · decided under the owner's autonomy instruction of 2026-11-11
- **The desktop layout needs height too.** `md` (the theme variant) and `useIsDesktop` (`DESKTOP_MEDIA_QUERY`) both
  require at least 768 px of width and 512 px of height (`DESKTOP_MIN_HEIGHT_PX`). A phone on its side is 360–430 px
  tall, so it keeps the phone's structure: the same bars and the same tab bar as upright, never a desktop squeezed
  into a strip.
- **A wide phone folds the context row into the top bar.** From `sm` (640 px, `WIDE_PHONE_MEDIA_QUERY`) the scope,
  view and filter controls sit at the inline start of the top row and the range and the avatar at its inline end;
  the chips row shows only while a condition is set. The board keeps at least half of the screen's height between
  the top bars and the tabs.
- **Nothing clips, wraps or scrolls the page.** A bar's label never takes a second line and the page never scrolls
  sideways; a bar that holds more than fits scrolls inside itself.
**Why:** the owner's phone, turned on its side, got the desktop bars in about 400 px of height, which left no room
for the board and wrapped labels. One structure for both orientations is what a phone's owner expects; folding the
context row is what keeps the room.

## D-191 — Edge to edge: the canvas under the cutouts, what can be pressed inside the safe area
2026-11-12 · accepted · extends D-189 · decided under the owner's autonomy instruction of 2026-11-11
- The viewport is `viewport-fit=cover`, and the workspace's canvas paints every edge, under the notch and the home
  indicator. Bars, the board, the new-leave button, drawers and the navigation panel sit inside a frame padded by the
  safe-area insets, through theme tokens (`--safe-top`, `--safe-bottom`, `--safe-inline`) and the `inset-safe`,
  `frame-safe`, `px-safe` and `top-safe` utilities; no component reads `env()` itself.
- The inline inset is symmetric: the larger of the left and right insets on both sides, because the side of the
  cutout changes as the phone turns, and a logical start or end cannot name it.
- The raw-values check exempts `env(safe-area-inset-left|right)`: it names what the device reports, not a side the
  layout picks.
**Why:** on the owner's phone the bars sat under the notch in landscape, and the canvas stopped short of the edges.

## D-192 — The board's corner and name column are one opaque surface
2026-11-12 · accepted · decided under the owner's autonomy instruction of 2026-11-11
- The timeline's sticky corner and its name column share one opaque `surface` token, and the day header strip is
  flat: no glass, blur, shadow or rounded end where it meets the corner. The days scroll under the column with no
  fade and no seam.
**Why:** the glass header showed the days through the corner as they scrolled, which read as a fade over the names.
## D-211 — The range picker: day, week, month or a whole rotation
2026-11-12 · accepted · refines D-103 · V19 · decided under D-170
- **URL.** `range` holds the kind (`day`, `week`, `month`, `rotation`); absent means a week (`DEFAULT_RANGE_KIND`).
  `from` is the anchor: the window is the day, the week or the month that holds it. Without `from`, a day, week or
  month holds today and follows the clock (D-107). `rotation` holds the rotation's id with `range=rotation`.
- **Older links.** A `from`..`to` pair with no `range` is still a free window (`custom`), as D-103 had it. A one-sided,
  inverted or too long pair is the week of its anchor, so a link never breaks the workspace.
- **Cap and density.** A window holds at most `DATE_WINDOW.maxDays` = 186 days (about six months). A longer rotation,
  or one with no end yet, shows its first 186 days. The timeline's least day width depends on the length:
  `TIMELINE_DENSITY` bands of 64 px up to a week, 32 px up to a month, 24 px beyond; the weekday name hides below 44 px,
  the date stays. Every engine reads the same window, so every engine honors the range.
- **Navigation.** The arrows step by the kind: a day, a week or a month; a rotation steps to the scope's previous or next
  rotation, and an arrow with nowhere to go is disabled. "Today" keeps the kind on today; from a rotation it opens the
  rotation running today, else this week (also when the rotation shown runs today past its capped days). Changing the
  kind keeps the window's middle day, so a week across two months becomes the month most of it lies in. It shows only while the window does not hold today (D-076). An unknown or
  unreadable rotation falls back to the week, so a link never breaks.
- **Picker.** The window label opens a menu: the kinds, then the scope's rotations (the selected unit's, its ancestors'
  and descendants'; all of them for the whole organization) that are running or still to come, with their dates. With
  none, it offers "סבב חדש" only to whoever may create a deployment in a live unit, opening the deployment form; to
  anyone else the section is absent (D-076). Nothing persists: it is URL state, so D-082 has nothing to port.
**Why:** the owner plans by rotations and months as well as weeks. 186 days covers the longest rotation the owner
described with room, and keeps the timeline's rows a size the browser lays out quickly; the density bands keep a
month and a rotation on screen without a horizontal scroll that hides the point of the range.

## D-212 — "סבב" in the interface; `deployment` in code
2026-11-12 · accepted · refines D-179 · V19 · decided under D-170
- Every Hebrew string that said פריסה / פריסות says סבב / סבבים. Code, contracts, the schema and the URL keep
  `deployment`; only `i18n` changes.
- The setup wizard gains a "first rotation" step (`SETUP_STEPS`), shown by `deployments:create` and done once a live
  deployment exists (D-180).
**Why:** סבב is the word the units use. Renaming the model would touch the schema, the backend and every layer for a
word only the screen shows.

## D-213 — "Only who is missing" is a filter condition
2026-11-12 · accepted · refines D-133, D-173 · V19 · decided under D-170
- The bar's switch is gone. "Only who is missing" is one of the conditions in the filter control's dialog; on, it
  shows as a chip in the filter row like any condition, and the chip's remove and "clear all" turn it off. Off, nothing
  shows (D-173). The search param stays `missing`, and D-133's meaning is unchanged.
**Why:** a switch that is always in the bar is clutter for a choice most screens do not make; as a condition it sits
where the other narrowing choices are and is seen only while it acts.

## D-214 — The board's sort
2026-11-12 · accepted · refines D-105, D-174 · V19 · decided under D-170
- **Keys.** Name, command rank, seniority (effective, with overrides, D-179), unit and days absent in the window
  (approved `unavailable` leave, D-133's meaning). Ascending or descending. In the URL as `sort` and `order`; the default,
  seniority descending, writes neither.
- **Order.** Rows stay grouped by unit (D-105). The unit key orders the groups by the unit tree, reversed when
  descending, and inside a group keeps the default. Other keys order the rows inside each group. A row with no value
  (no rank) comes last either way; the name breaks ties.
- **The table** shares the state: its soldier column is `name` and its unit column `unit`, both in the board's own row order, and its own
  leave columns (`type`, `from`, `to`, `days`, `status`) write the same params. A board key with no table column keeps
  the board's order. A control in the bar ("מיון"), next to the filter, holds both lists.
**Why:** commanders look for the most senior, the most absent or a name; grouping stays because the unit is the
board's frame. One state for the board and the table means a link reopens the same order in either.

## D-215 — Data and controls, not prose
2026-11-12 · accepted · refines D-076 · V19 · decided under D-170
- A screen shows data and the controls that act on it. Explanatory hints are removed; the presence and seniority hints
  stay because they say what a number means.
- An empty state is a title and its action. A body shows only when there is no action, to say why.
- An icon-only button carries an accessible name and a tooltip with the same words. Touch targets stay 44 px; axe
  stays clean. An i18n key no screen uses is deleted.
**Why:** the owner asked for a calmer screen. Hints repeated what the controls already say, and on a phone they pushed
the data below the fold.

## D-193 — The day report (דוח 1): who is present, absent, leaving and returning
2026-11-12 · accepted · supersedes D-134 in part (the panel) · V22 · decided under the owner's autonomy instruction of 2026-11-11
- **What it is.** D-134's present and absent lists grow into the day report, and its drawer panel gives way to a
  centered dialog over the board. The URL keeps `panel=presence` and `day`; a span adds `until`, the last day. The
  presence button opens it on today, as before.
- **Entry.** In the engines that show days, a day's header (the timeline's day column, the calendar's day cell) is a
  button that opens that day's report; keyboard and screen readers reach it by its whole date. The table and the list
  show no days, so they reach it through the presence button. Arrows in the dialog step a day back or forward.
- **Population.** As D-134: who the board's soldier filter selects on the day, among the soldiers whose leaves the
  viewer may read (D-161). Approved leaves only (D-133). The model has no planned strength, so the report shows none
  (D-076): the total is the population.
- **Categories.** Present and absent partition the population (D-032, D-070). Leaving and returning are part of absent
  and read the absence, not the leaves: a soldier **leaves** on a day they are absent and were present the day before,
  and **returns** on a day they are absent and are present the day after (`end_date` is inclusive, so the last day
  away is the return day). A one-day absence both leaves and returns. Back-to-back or overlapping leaves count one
  departure and one return. A marker, a pending, rejected or cancelled leave, or an override to available never moves
  anyone (`dayMovements` in `domain`).
- **Breakdown.** The counts first (present, absent, leaving, returning, out of the total), then one section per unit in
  the tree order of the board (D-105), each with its own counts and collapsible name lists.
- **Rotations (D-211).** The dialog names the scope's rotations that run on the day. When the scope has rotations, a
  day none of them runs on is not reportable: its header is not a button, and the arrows skip past it. A scope with no
  rotation reports every day, so a unit that does not plan by rotations still has the report.
- **Span.** "כמה ימים" opens a "עד יום" date field: the report runs from the day to that last day, its reportable
  days only, at most `DAY_REPORT.maxSpanDays` calendar days. A last day on or before the day is ignored; "יום אחד"
  returns to one day. Each day is its own section, in order, under its own date.
**Why:** the owner's "דוח 1": the morning question of a command post is who is here, who is out, who leaves and who is
back today. The presence panel already answered half of it; one place is calmer than two (D-215). Reading the
absence rather than the leaves means a soldier who swaps one leave for another the next day is not reported as coming
back and leaving again.

## D-194 — Reasons in the day report: off by default, remembered per device, only what the viewer may read
2026-11-12 · accepted · refines D-193 · V22 · decided under the owner's autonomy instruction of 2026-11-11
- A switch "סיבות" shows, beside each absent soldier, the type of the leave that makes them absent and its reason text.
- Off by default. The choice is a convenience of the device, kept per signed-in soldier in the device store (D-197),
  never in `soldier_preferences`: a commander who shows reasons on their own phone does not show them on the screen of
  the command post.
- The switch shows only when the viewer may read a reason for someone in the report: a leave type readable to the
  viewer or a reason text on a leave they read. It reads what the viewer already may read, through the same
  checks; nothing is fetched or shown that the leave's own sheet would not show them (no bypass). With nothing to
  show, the switch is absent (D-076).
- The text copy and the image carry the reasons only while the switch is on.
**Why:** reasons are personal and the report is often shown or sent to others, so the safe default is off, and the
choice belongs to the screen it is made on.

## D-195 — The day report as text for a messaging app
2026-11-12 · accepted · refines D-193 · V22 · decided under the owner's autonomy instruction of 2026-11-11
- "העתקה" copies plain text and a toast confirms it. Its order: a `*bold*` header with the date and the scope, the
  counts, then one section per unit with a `*bold*` name and one line per soldier under absent, leaving and returning.
  A span has one such block per day. Present names are left out: the counts carry them, and the message stays short.
- RTL-safe: every line starts with a right-to-left mark, so a line that starts with a number or a Latin name stays
  aligned. No other markup.
- The order of the parts lives in `config` (`DAY_REPORT.text.sections`), the words in `i18n`, and the text is built in
  `logic`. Sending inside Sagol or to an app is not built (D-076).
**Why:** the report's daily use is a message to a group. `*bold*` is what WhatsApp and Telegram render; anything more
shows as noise elsewhere.

## D-196 — The day report as an image: drawn on a canvas in the light tokens
2026-11-12 · accepted · refines D-193 · V22 · decided under the owner's autonomy instruction of 2026-11-11
- "תמונה" makes a PNG of the report: the same lines as the text copy (D-195), the reasons only while on, drawn with the canvas API from the report itself. No library: an HTML-to-image library rasterizes
  the DOM through SVG `foreignObject`, which loses web fonts and backdrop blur on Safari, and adds a dependency for
  one screen.
- The image always uses the light tokens, whatever the theme: it is read in a chat, on someone else's screen.
- A span is one tall image, one section per day: one file to send.
- Where the browser can share a file (`navigator.canShare({ files })`), the button opens the share sheet; elsewhere
  it downloads the file. Only the path that works is offered.
**Why:** the image is for a group chat where text formatting is lost; a canvas drawing is the same on every browser
and is tested by its pixels and size.

## D-197 — A device store for conveniences
2026-11-12 · accepted · refines D-021, D-074 · V22 · decided under the owner's autonomy instruction of 2026-11-11
- A `DeviceStore` port in `logic`, implemented by `data` over `localStorage` (and `sessionStorage` for what lasts the
  session), under keys in `config` (`DEVICE_KEYS`), scoped to the signed-in soldier. It holds conveniences of one
  screen only: never data, never a permission, never what another device needs. A value that does not read back as
  its type reads as the default.
- `scripts/guardrails.config.ts` allows web storage in `src/data/device/` beside the local identity.
**Why:** D-194 and focus mode (V23) remember a choice per device. Rows in `soldier_preferences` follow the soldier to
every device, which is wrong for these.

## D-216 — Every request belongs to a rotation
2026-11-12 · accepted · refines D-012, D-179 · V19 · decided under D-170
- **Model.** `leaves.deployment_id` (NOT NULL, FK to `deployments`). The leave's soldier is a member of that deployment
  (`deployment_members`), and its dates fall within the member's dates; a NULL member side means the deployment's own,
  and a deployment with no end bounds nothing at the end.
- **Commands.** `createLeave` names the rotation; `createLeaveBatch` names one rotation for all its leaves; a copy of
  `duplicateLeave` stays in the source's rotation. The rotation is live (`reference_archived` otherwise), the soldier is
  its member (`not_a_member`) and the dates fit (`outside_rotation`). `updateLeave` never moves a leave to another
  rotation; new dates must still fit. Changing a member's dates, removing a member or changing a rotation's dates is
  refused with `leaves_outside_rotation` when it would strand a live request (pending or approved); cancelled and
  rejected requests do not hold a rotation in place.
- **Server.** The gateway runs the same checks (D-201). Constraint triggers, deferred to commit, re-check every live
  leave of a changed pair (`20261112000200_leave_deployment.sql`), so a write that skipped the commands fails as
  `internal`. RLS is unchanged: a leave is read and written as before, by its soldier's unit (D-082).
- **Migration.** Non-destructive and applied by the orchestrator: the column is added, filled where exactly one live
  rotation fits, and set NOT NULL. A leave no rotation fits stops the migration, which rolls back; the file holds the
  query that counts them first.
- **Export.** `EXPORT_FORMAT_VERSION` 2: leaves carry `deployment_id`. The loader accepts 2 only.
**Why:** the owner runs the unit by rotations: a request outside a rotation has no commander to answer it and no board
to show on. The database guarantees it because the dates and the membership change in other commands than the leave's.

## D-217 — The workspace is scoped to the active or upcoming rotation, silently
2026-11-12 · accepted · refines D-211, D-103 · V19 · decided under D-170
- **Default.** With no range in the URL, the workspace opens on the rotation in scope (D-211's scope) that runs today,
  else the next one to start; its window is the whole rotation (`rotation` kind). The day, week and month kinds work
  inside it as before.
- **No control, no label.** The bars gain no rotation control, and no label names the rotation: the dates say it.
  Past and upcoming rotations are reached only from the range picker's "whole rotation" choice; with more than one
  rotation in scope it opens a short list of them, by start.
- **Editing** rotations stays in the navigation panel's deployments module and in the empty state (D-218).
- **Helpers** for other slices: `rotationOn(rotations, date)` says which rotation holds a date, and `scopeRotation`
  picks the active or upcoming one; both in `logic/view-state`, with the window model they feed.
**Why:** the owner asked for a workspace that is about the rotation without spending bar space on it. The range picker
already holds rotations, so it is the one place to switch.

## D-218 — No request surface without a rotation in scope; one empty state
2026-11-12 · accepted · refines D-076, D-215 · V19 · decided under D-170
- With no rotation running or to come in scope, the request surfaces do not exist (D-076): the inbox, "my requests",
  the new-request button and the request filters. Permanent modules (soldiers, units, settings and the rest) stay.
- A soldier sees the request surfaces only for rotations they are a member of; a manager sees them for the rotations in
  their scope.
- The viewport shows one empty state, "אין סבב פעיל". Whoever may create a deployment gets "פתיחת סבב", which opens the
  deployment form; anyone else gets one line saying their commander opens it. Before any unit exists, whoever may
  found the tree gets "הגדרת מבנה היחידות" instead, since a rotation belongs to a unit.
**Why:** a request needs a rotation (D-216); a button that cannot lead anywhere is a dead control.

## D-219 — The setup wizard ends by opening the first rotation
2026-11-12 · accepted · refines D-180, D-212 · V19 · decided under D-170
- The "first rotation" step is the wizard's last. It asks for the dates and the unit, and its members default to all
  of the unit's soldiers (the unit and its sub-units, placed on the start date); the form's member list can narrow it.
- Done once a live deployment exists, as before.
**Why:** after D-216 nothing can be requested before a rotation exists, so the wizard leaves the organization ready to
work.

## D-220 — Rotation membership in practice: references, reads and the form
2026-11-12 · accepted · refines D-216, D-217, D-218, D-219 · V19 · decided under D-170
- **References.** A leave names a rotation of its own organization. An archived rotation keeps its leaves and takes no
  new ones; a transition back to a live status (pending or approved) checks the rotation, membership and dates again.
- **Reads.** A soldier reads the rotations they serve in and their own membership rows (server rules), so the form and
  the request surfaces work without `deployments` view. The server's helper functions are revoked from `public` and
  granted only where a policy needs them.
- **The form picks the rotation.** The new-request and collective forms offer the rotations in scope that hold the
  chosen soldier on the chosen dates, preselect the one in view, and send its id; the logic layer never guesses it.
- **Request surfaces count a rotation** only when one of its members is visible to the actor (D-218).
- **URL.** A bare URL opens on the rotation (D-217); an explicit kind (day, week, month) is written to the URL so a
  shared link keeps it. With no rotation, the dates, the view switcher and the filter controls are hidden with the board.
- **Range menu.** "Whole rotation" is a single item with one rotation in scope and a list, by start, with more.
  D-211's "סבב חדש" item goes: with no rotation the picker itself is hidden, and the empty state opens one.
- **Members.** A new rotation's members default to its unit (D-219) only while it has no stored members; once saved,
  the editor shows what is stored. Creating a rotation opens its members editor at once.
**Why:** these are the edges D-216..D-219 left open; each one follows the rule that a request belongs to a rotation its
soldier serves in, without a second place that decides it.

## D-221 — Rotation as a mode in practice: guards, the whole unit, tag scopes and the format
2026-11-12 · accepted · refines D-257, D-258, D-259, D-260 · V26 · decided under D-170
- **One at a time.** The domain answers `rotation_overlap` on `start_date` when a create, an edit of the dates or a
  reopen would overlap another live rotation; the database holds it with `deployments_one_at_a_time`. The migration
  stops, naming the pairs, when live rotations already overlap.
- **Close and reopen** are their own commands on `deployments`, allowed to the rotation's `created_by` or to
  `deployments:update` on its unit (the "manage" of D-258). Closing an open-ended rotation sets its end to today, so one that has not started, like one that ends
  after today, answers `rotation_not_ended`. A closed rotation answers `rotation_closed` to an edit of its dates, unit or name, to its
  members, to its rotation tags and to its requests (create, edit, transition); archive still works. The database
  guards only the closed row itself (`deployments_closed_unchanged`): the children are guarded by the commands, since a
  child or deferred guard would refuse `load_organization_export`, which writes a closed rotation with its history.
- **The whole unit** (no member rows) holds a soldier on the days of any of their memberships, primary or attached, in
  the rotation's unit or below it. A request outside those days is `not_a_member`; outside the rotation's dates it is
  `outside_rotation`, as with a list. The database trigger checks the same with the soldier's memberships in the
  unit's subtree. A move or an end of a membership re-checks that soldier's live requests in whole-unit rotations, in
  the command and by a deferred trigger on `unit_memberships`, and is refused with `leaves_outside_rotation` when one
  would be stranded; a new membership only widens the days. Moving a unit under another parent is not re-checked.
- **Tag scopes.** A soldier's tag set is replaced one scope at a time: the persistent set, or one rotation's.
  `single` holds within each scope; in the effective set of a rotation (persistent plus that rotation's), a rotation
  tag of a `single` category replaces the persistent tag of that category. "כמו בסבב הקודם" sets the rotation scope
  to the soldier's tags of the previous rotation (by start date).
- **Format 3.** `soldier_tags` gains `id` and `deployment_id`, `tag_categories` gains `default_lifetime` and
  `deployments` gains `closed_at` and `closed_by`: the export format moves to 3. The local database moves the tags of a
  soldier through a temporary table, since IndexedDB cannot change a primary key, and fills the new columns of the
  stored rows (persistent, open).
- **`preferences.pinned_modules` is dropped** in V27, after V25 removed the pins and their control (OI-203): the
  contract no longer names it, and a stored row that still holds it parses, the key dropped on read. No migration
  rewrites the stored rows; the next save of the preferences writes them without it.
**Why:** these are the edges D-257..D-260 left to the implementation; each one keeps a single place that decides, and
the database's guards hold what can be held without refusing a faithful restore.

## D-222 — Rotation as a mode on screen: routine, the form's close and members, tag lifetimes, whose tags count
2026-11-12 · accepted · refines D-221, D-257, D-258, D-259, D-260 · V26 · decided under D-170
- **The mode** is derived from the live rotations in scope that are not closed: the one holding today, else the next
  to start, else the latest ended. A closed rotation is never the mode, even on the last day its close gave it.
- **Routine** keeps the board, under a band that names it (its action opens a rotation for who may create one); the
  requests hub and "דוח 1" do not show. A rotation the actor sees no member rows of holds the whole unit (D-259), so
  the screen offers it to a request and the command answers `not_a_member`; closed rotations are not offered.
- **The rotation form** chooses "כל היחידה" or "רשימה"; a list starts from the previous rotation's list for all the new
  days when it had one, else from the soldiers placed in the unit on the first day (D-219). The overlap of D-221 is
  shown on the start date before saving. "סגירת הסבב" shows once the planned end has come, or from the start while the end is open;
  "פתיחה מחדש" on a closed one. Both are row actions, with no confirmation, since each undoes the other.
- **Tag lifetimes** are chosen per category in the soldier's tags dialog, pre-selected from the category's
  `default_lifetime`; the category form sets that default. Rotation tags are copied per soldier with "כמו בסבב הקודם"
  on the card (D-221), not in bulk when a rotation is created: the copy of OI-217 is this action and the member list's
  start, both ordinary commands. A save that changes both lifetimes sends two `setTags` calls, the persistent scope
  first: `setTags` replaces one scope at a time (D-221), so a failure on the second keeps the first, the dialog says
  so, and saving again sends the rest.
- **Whose tags count.** The board, the filters and the heat row read the effective tags of the mode's rotation. A
  leave's live warning and the data its rules read use the leave's own rotation, so a request for another rotation is
  judged by that rotation's tags; a candidate with no rotation is NULL, since its fields already refuse it (D-216).
**Why:** each surface reads one rotation, named where it is read, so the mode and a request for another rotation never
mix their tags; a close the screen offers only when the command would take it.

## D-223 — The first sign-in in practice: the root from the claim, the setup it opens, quick entry and bulk approval
2026-11-12 · accepted · refines D-251, D-262, D-282, D-283 · V27 · decided under D-170
- **The claim** creates the root unit, named after the organization, with the claimer as its first soldier, and the
  time zone chosen in the claim form. The root's form edits the time zone on its own: saving it changes nothing else.
  One root only (D-251): neither the units module nor "move to" offers the top level once it exists, and the
  permissions read the same rule, so no control leads to a refusal.
- **The setup opens over the board** once the claim lands. While the root is fresh it shows the template wizard
  (pick, adjust, "סיום"); "אחר כך" hands over to the checklist. "סיום" closes it on the board in routine. A refused step
  stops the run, keeps what ran, and the stop shows above the checklist, which finishes the rest. The checklist shows
  only while something is unfinished; its units step counts units under the root, since the root always exists.
- **Template details.** Squads are named by their position ("כיתה 1"...), and rules keep a null description. The
  staging data is not migrated by this slice: organizations claimed before it have no root, and get one the first time
  the owner creates a unit, as before.
- **Quick entry** is offered only for units where the actor may place a soldier and set the private fields, since every
  row carries them. A pasted header is recognized by the column labels as the screen shows them. Rows are independent:
  each is checked and saved on its own, a refusal stays on its row, and the rest are saved.
- **Bulk approval** shows only with more than one pending request. A request is linked only when exactly one live
  soldier matches its personal number; the candidates are re-read for each request at the time it runs, so a soldier
  linked by an earlier request of the same run is not offered again. Every other request is named for its own review.
- **e2e:** the helpers `enterAsOwner` (which sets the opened setup aside with `closeSetup`) and `addUnit` (a unit under
  the root through the row's actions) follow the claim; tests that built a top unit build it under the root.
**Why:** journey (a) of Design.md runs end to end with no dead end, and every bulk path is the single path repeated, so
no check is skipped.

## D-250 — Two vocabularies: everyday words, and the words of managing a unit
2026-11-12 · accepted · refines D-212, D-215 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- **Everyday words** are the only domain words on the board, the bars, the requests hub, the day report and the
  profile: יחידה, חייל, סבב, בקשה (the act of asking), היעדרות (a soldier's absence, as the board shows it) and דוח 1.
  A soldier who never manages anything meets no other domain word.
- **Management words** show only inside "ניהול יחידה" (D-254). Every module there carries one plain line under its
  name that says what it is for, and that line is data-screen text, not a hint (D-215 allows it the way it allows
  presence and seniority).
- **The term map** in `docs/Design.md` ("Simplification: information architecture") is the source for every rename:
  each current term is kept, renamed, hidden or merged there, and V25 applies it in `i18n` only. Code, contracts, the
  schema and URL keys keep their English names (as D-212 did for `deployment`).
- **Fixed choices of the map:** חופשה leaves the interface (a leave is an היעדרות, its kind a סוג היעדרות);
  תפקיד (a role) → רמת הרשאה; דרגה (a command rank) → דרג פיקודי; דרג (a unit level) → סוג יחידה; מאפיינים
  (properties) → פרטים נוספים; בכירות → ותק; a tag category stays קטגוריה, and קבוצה names only a group of absence
  types, inside that module; a link request is a בקשת הצטרפות, so בקשה alone always means an absence asked for;
  סטטוס is a leave's state and מצב a mode of the screen (שגרה, סבב, מיקוד).
**Why:** the owner counted thirteen domain words on the main screens, several with two or four meanings. Two
vocabularies keep the daily screens to six words, and a word that stays has one meaning.

## D-251 — "ארגון" never shows; the user manages "היחידה שלי", the root unit
2026-11-12 · accepted · refines D-005, D-104, D-175, D-180 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- No string on any screen says ארגון. Where the interface meant the organization it names the root unit: the scope's
  "whole organization" choice reads the root unit's name, a rule's global target reads "כל היחידה", the setup is
  "הקמת היחידה", and errors and empty states say יחידה.
- **One root unit per organization.** The claim (D-005) creates the organization and its root unit together, with the
  same name from one field; a unit is created under a parent from then on, so the unit form has no "no parent" choice.
  `organizations.name` stays the tenant's label in code and in the schema, and the screen never reads it; renaming the
  root unit is how the user renames "the unit". V27 builds the claim's root unit; an organization that already has
  several roots keeps them, and the scope picker shows them as before.
- **The organization stays the tenant** in code, contracts, the schema, RLS and the backend (D-011). Linking several
  organizations under one command is future infrastructure, with no decision yet and nothing on screen (D-076).
**Why:** users run one unit and never chose an "organization"; two names for the same root made every screen ask
which one they meant. Keeping the tenant in the model costs nothing and leaves room for linked units later.

## D-252 — One navigation model: a context strip at the top, a destination strip at the bottom
2026-11-12 · accepted · supersedes D-189's bars and D-190's folded top row; refines D-108, D-116, D-155, D-173, D-191 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- **Two floating pills, the same on every screen size and orientation.** Each is a `glass-bar` pill that hugs its
  content and centers on its edge, inside the safe area, never full width; a phone on its side shows the same two.
  The strips scroll sideways inside themselves only when their content cannot fit, and the page never does.
- **The top strip is context, never a destination:** the unit in scope, the time (the current rotation's name or
  "שגרה", then the range and its arrows, D-211), the view, the filter and the sort, and the avatar at its inline end.
  The chips row stays under it while a condition is set (D-213).
- **The bottom strip holds the daily destinations,** each an icon over its short name: לוח, בקשות (with the count
  of what waits for the viewer's approval) and, once V22 lands, דוח 1 (today's report, D-193); then "ניהול" for whoever
  may manage anything (D-254). A destination shows only when the viewer may use it; a soldier with no management
  permission sees לוח and בקשות.
- **One primary quick action per role sits in the bottom strip,** at its inline end, set apart from the destinations
  as a filled round button with its name read aloud (on desktop a tooltip as well): "בקשה חדשה" for whoever may
  request, in a rotation's mode; "פתיחת סבב" in routine for whoever may create a rotation (D-257). A viewer with
  neither has no quick action (D-076): a soldier in routine gets no "פתיחת סבב". The action is chosen per role first and
  per mode second; which role gets which action in each mode (a routine-mode request too, if routine absences come)
  is settled by the per-role journeys matrix (D-263, pending). It is an action, not a destination: it opens the form
  over the current screen.
- **Focus mode (V23) hides both strips and the chips row** and leaves one restore button; nothing else on the board
  floats, so the strips are the whole chrome V23 has to hide.
- The page's `h1` is the root unit's name in scope (D-175), read aloud only.
**Why:** the phone had a full-width top bar, a context row and a full-width tab bar, and the desktop two different
pills; the owner could not tell where a thing lives. One model on every screen means one thing to learn, and pills
that hug their content leave the board visible at both edges.

## D-253 — The profile is personal only
2026-11-12 · accepted · supersedes D-121's place of the "approve now" default; refines D-173 (the "תצוגה" section), D-181, D-184 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- The avatar's menu holds what is about the person and this device: the name, appearance (light or dark, D-181; where
  the rules row sits, from the navigation panel's "תצוגה", D-173), install (D-184), the identity switch in a local
  build, and sign-out. Nothing about the unit or its work is there.
- The "approve now" default moves to the requests hub (D-255); its stored row (`soldier_preferences`) is unchanged.
**Why:** the owner looked for the approval preference among the requests and found it in the profile. A menu of
the person's own settings is easy to predict when it holds nothing else.

## D-254 — One entry for managing the unit: "ניהול יחידה"
2026-11-12 · accepted · supersedes D-173's pins and the navigation panel's sections; refines D-178, D-180 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- "ניהול" in the bottom strip opens the panel "ניהול יחידה" (the navigation panel, renamed and regrouped). Its groups
  and modules, each with its name and its one plain line (D-250):
  - **היחידה:** מבנה היחידה (units, with סוגי יחידה as its section), חיילים (with דרג פיקודי as its section), סבבים.
  - **נוכחות:** סוגי היעדרות (with their groups), כללי נוכחות.
  - **פרטי חיילים:** תגיות (with קטגוריות), פרטים נוספים.
  - **הרשאות:** רמות הרשאה (with "לפי דרג פיקודי"), הרשאות אישיות, בקשות הצטרפות.
  - **נתונים:** ייבוא וייצוא.
  - "הקמת היחידה" sits above the groups while the setup is not done (D-262), and leaves once it is.
- **Pins are removed.** A module is one press away inside the panel, and a pin was a second place for the same thing.
  The stored pin preference is no longer read; V25 removes it with its control.
- The deep links (`panel`, `entity`) and the waiting counts are unchanged; the "ניהול" destination carries the sum of
  the counts, as the menu button did.
**Why:** the owner found management split between a grouped hamburger, pins on the bar and buttons on the empty board.
One entry, grouped by what the commander is doing, with a line that says what each module is for, replaces all three.

## D-255 — One requests hub: mine, awaiting me, and a new request
2026-11-12 · accepted · supersedes D-115's floating "+", D-167's own tab and D-120's separate destination; refines D-119, D-121, D-145 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- **"בקשות"** is one destination. Its sheet holds, for whoever may approve someone, "ממתינות לאישורי" with its count
  first, then "הבקשות שלי" (D-167's open and history),
  then the closed requests the viewer approved or rejected (D-120's closed section). A soldier who approves no one
  sees "הבקשות שלי" only.
- **"בקשה חדשה" is the bottom strip's primary quick action (D-252),** not a button inside the hub and not a separate
  floating button: the main journey keeps one press to start a request from any screen.
- **The approve-now default** (D-121) is a switch in the hub's header, "לאשר מיד בקשות שאני יוצר", shown only to who
  may approve their own requests; the form's switch still starts from it.
- **Removed:** the floating "+" as a separate button (its action moves into the strip) and the second requests tab.
  A drag on the timeline still creates a request (D-143), because it is the board's own gesture, not another entry.
- The panel keys (`my_leaves`, `leave_inbox`, `leaves`) stay as the hub's sections, so old links still land.
**Why:** a request could start from three places and be followed from two, and its preference lived in a third. One
hub holds the whole life of a request for both sides.

## D-256 — One path for each action
2026-11-12 · accepted · refines D-173, D-180, D-189, D-211, D-252 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- **The rule: one entry per destination, plus one primary quick action per role (D-252).** Shortcuts are not banned;
  a second entry to the same destination is.
- The empty board shows one action: "הקמת היחידה" for who may, otherwise its title alone; the second "soldiers"
  button goes.
- A rotation is created in "ניהול יחידה → סבבים", and, in routine mode, from the strip's quick action "פתיחת סבב"
  (D-252, D-257), which opens the same form; the routine notice names the mode and holds no button of its own, and the
  range menu lists rotations to view and offers no "סבב חדש".
- "היום" is the range's own control; the לוח destination returns to the board and does not move the dates.
- The presence count in the bar goes; דוח 1 is the destination, and a day's heading still opens that day (D-193).
- The setup's steps open the modules themselves, not copies of their forms (D-180 as before).
**Why:** each duplicate made the owner ask whether the two did the same thing. An action that lives in one place
is found once and trusted.

## D-257 — A rotation is a mode of the system: one at a time, and routine without one
2026-11-12 · accepted · refines D-179, D-189, D-211, D-212 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- **One rotation at a time per organization, by dates.** No two live (not archived) deployments of an organization
  overlap in dates. The rule is about dates, not about being open: an ended rotation that is not closed yet may stand
  beside a future one. V26 enforces it in the database with an exclusion constraint over `organization_id` and the date range (an
  open end is unbounded), with `btree_gist` from `extensions` (D-188), and in the domain with the same rule and its
  own error, so the form says it before the command fails.
- **The mode is derived from today and the rotations:** the rotation whose dates hold today, else the nearest
  upcoming one, else the most recently ended one that is still open (not closed, D-258), else routine (שגרה). Nothing
  stores the mode.
- **Routine is a real mode, not an empty state.** Every feature declares its context: rotation, routine or both
  (the slice cards in `FEATURE_MAP.md` carry it). Routine's own features come in later slices and join the same strips
  as their destinations and its quick action; nothing in the strips assumes a rotation exists.
- **In a rotation's mode** the range opens on that rotation (D-211), the top strip names it, the requests hub and
  דוח 1 are destinations, and a new request's dates default inside it.
- **In routine** the board shows the roster with the persistent tags and a routine notice; for who may create a
  rotation the strip's quick action is "פתיחת סבב" (D-252). The requests hub and דוח 1 are not destinations (D-189's rule, now with the
  model behind it); existing leaves stay valid data and stay on the board.
- A rotation keeps its `unit_id`; the form defaults it to the root unit (D-251).
**Why:** a reserve unit lives from call-up to call-up; between them there is nothing to request or report. One
rotation at a time makes "the current rotation" a fact the whole screen can lean on, and a derived mode cannot go
stale.

## D-258 — A rotation's life: dates, plus one stored fact for its close
2026-11-12 · accepted · refines D-019, D-179 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- **Stages, derived:** upcoming (before `start_date`), running (from `start_date` to `end_date`, or open-ended), ended
  (after `end_date`, not closed) and closed.
- **A rotation never closes on its end date.** Work after the last day is normal (requests to settle, the report), so
  it stays open until it is closed explicitly.
- **The one stored fact is the close:** `deployments.closed_at TIMESTAMPTZ NULL` with `closed_by`, set by an explicit
  "סגירת סבב" command (V26) that only the rotation's creator (`created_by`) or whoever holds the permission to manage
  rotations may run. Closing needs an end date on or before today; a rotation without one gets today's date in the
  same command.
- **Closing is not deletion.** A closed rotation stays readable, with its dates, members, rotation tags and leaves as
  its history, and none of them change while it is closed. **"פתיחה מחדש"** (the same actors) clears `closed_at` and
  `closed_by`, so an extension is an ordinary edit of the dates; the no-overlap rule (D-257) still holds.
- **"סבב חדש מסבב קודם":** a new rotation may start from a previous one. It copies, as ordinary commands, the member
  list when the previous one had a list (D-259) and its rotation tags (posts and duties, D-260) to the new rotation;
  the dates and the name are new. Nothing links the two after the copy.
- Nothing else is stored: not "active", not "ended", not the mode (D-019).
**Why:** the end of a rotation in the calendar is not the end of its work: commanders settle requests and the report
after the last day, and extensions happen. Only the moment they say "done" is a fact the dates cannot give, and it must
be reversible. Amended on 2026-11-12 with the owner's lifecycle (explicit close, reopen, a new rotation from a previous
one).

## D-259 — Who is in a rotation: the whole unit by default, a list when chosen
2026-11-12 · accepted · refines D-179 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- A rotation with no `deployment_members` rows holds every soldier of its unit for its days, derived from the unit's
  memberships; nothing is copied.
- Member rows make it an explicit list, as D-179 built. The first use is "command staff first": a rotation opens with
  a list of the command ranks the commander picks, and turning it to "the whole unit" removes the rows. The form shows
  the choice as "כל היחידה" or "רשימה", with the list's editor only for the second.
- A member's own dates still narrow the rotation's (D-179).
**Why:** in a call-up the whole unit comes; asking the commander to tick every name repeats what the unit already
says, and a stored copy would drift when the unit changes.

## D-260 — Tags have two lifetimes: persistent, or for one rotation
2026-11-12 · accepted · refines D-015, D-130 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- **The lifetime belongs to the assignment, not the category:** the same tag can be persistent for one soldier and
  for one rotation for another. "מ\"כ" is persistent for the squad's leader and this rotation only for a soldier filling
  in; "מפעיל רחפן" is a qualification for one soldier and this rotation's assignment for another.
- **A rotation tag is held for one rotation:** `soldier_tags.deployment_id UUID NULL REFERENCES deployments`, allowed
  for every category: NULL is persistent, set is that rotation only. The key becomes an `id`, with at most one row per
  soldier and tag where `deployment_id` is NULL and one per soldier, tag and rotation where it is set.
- **The category keeps a default only:** `tag_categories.default_lifetime` (`persistent` or `rotation`) pre-selects the
  choice when a tag is assigned; it never constrains a row, and changing it changes no existing row.
- The board and the filters read persistent tags and the current rotation's tags; a closed rotation's tags stay as its
  history and are read only inside it. Nothing copies tags silently: a rotation started "מסבב קודם" copies them once
  (D-258), and the soldier's card offers "כמו בסבב הקודם" as one command that adds the same rows for one soldier.
- V26 makes the change in `schema.sql`, `DECISIONS.md` and `contracts` together, first in the slice (rule 5).
**Why:** a driver is a driver in every rotation, and the kitchen duty of this rotation is not; but whether a tag lasts
depends on who holds it and why, so the row says it. The category's default keeps the common case one tap, and the
rotation reference makes "this rotation's tags" a query.

## D-261 — Templates: a starter unit in config, names in i18n, applied through the commands
2026-11-12 · accepted · refines D-022, D-033 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- A template is structure in `config` (ids and relations only) with every name in `i18n`. The first and only one in
  V27 is **"פלוגה"**: the company as the root unit with מפל"ג and three platoons of three squads; unit types (פלוגה,
  מחלקה, כיתה); command levels (מ"פ, סמ"פ, מ"מ, סמל, מ"כ, לוחם) bound to permission levels; qualification tags
  (persistent by default) with colors; absence types in their groups; and rule defaults sized to a company.
- **Applying a template is a sequence of the ordinary commands** the actor may run, through the same validation and
  permission checks (rule 4); there is no import path or bulk insert for it. A failure stops at the step that failed
  and says which, and what was created stays and shows in the setup.
- A template is not data and is never stored: once applied, the unit is ordinary rows the commander can change.
**Why:** an empty form for every module is thirty clicks before the first request. A starter that the commander adjusts
is faster and teaches the shape of the unit, and running it through the commands keeps every guarantee.

## D-262 — The setup: pick, adjust, done
2026-11-12 · accepted · refines D-033, D-180 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- **The claim** asks for the unit's name and the commander's name; the time zone is the device's, shown and changeable
  in the same form. It creates the organization, its root unit (D-251), the owner and the owner's access.
- **Then three steps in one sheet:** pick a template ("פלוגה", or "ריקה"); adjust it (the number of platoons and
  squads, their names, which absence types and tags to keep, all as ready choices with the template's values filled
  in); done, which applies it (D-261) and lands on the board in routine mode with "פתיחת סבב" (D-257).
- The checklist of D-180 stays as the unfinished-setup view inside "ניהול יחידה" for who skipped a step; a step is done
  when its data exists, as before.
**Why:** the owner found the setup long and empty. Ready choices let a commander finish in a minute and change
anything later in the modules where it lives.

## D-263 — Five journeys are the acceptance tests of V25, V26 and V27
2026-11-12 · accepted · refines D-154 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- **Pending:** the journeys are being characterized per role (soldier, mid-level commander, company headquarters and
  clerk, company commander) and per tier (daily, weekly, per rotation, once) with the owner. The agreed matrix will
  replace the draft below and decide the home screen per role; until then the draft stands.
- `docs/Design.md` writes five journeys step by step: the first sign-in to a running unit, a rotation from call-up to
  its close, a soldier's request, a commander's approval, and the daily report. Each slice that touches one makes its
  e2e walk the journey's steps as written, and updates the steps in the same commit when it changes them.
**Why:** the owner judged the product by its journeys, not its modules. A journey written as steps is a test the next
slices can fail.

## D-264 — Order of the simplification slices
2026-11-12 · accepted · refines D-154 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- Track A: V24 (this map) → V22 (the daily report, its entry fitted to D-252) → V25 (navigation and words) → V23 (focus
  mode, on V25's strips). Track B: V26 (rotation as a mode, the schema change) → V27 (templates and setup) → V21 after V27.
- V25 changes `i18n`, `config` and `ui` only; V26 owns every schema and contract change of D-257 to D-260; V27 owns
  D-251's claim change and D-261, D-262.
**Why:** words and bars do not wait for the model, and the model must land before templates that create rotations
and tags. Splitting by layer keeps the two tracks off each other's files.

## D-265 — Home follows permissions: the board, or "שלי"
2026-11-12 · accepted · supersedes D-255's "הבקשות שלי" section; refines D-252, D-263 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- **The roles, in plain words** (the system stays permission-driven, never title-driven): a soldier and a squad leader
  care about themselves, and open the app to add or follow a request, or when asked to. A platoon commander or
  sergeant is the first real manager: approves the unit's requests, their own included, and may delegate. A company
  commander plans, with a wide view and control, and rarely approves (company HQ's requests, mostly a formality).
  מפל"ג (company HQ) is soldiers with dedicated roles directly under the company commander: in the template it is a unit
  under the company next to the platoons, with no model change.
- **Home is derived from permissions.** Whoever approves or manages someone else lands on the board, scoped to their
  widest scope. Everyone else lands on "שלי". The two are one press apart in the bottom strip, and the last one chosen
  is remembered on the device; a link that names a panel or a view still wins.
- **"Manages someone else", in permissions:** may approve or read the leaves of a soldier other than oneself, or may
  create in a module across the organization. Viewing a module is no sign of it, since a view of one's own record opens
  one too, and approving only one's own leaves is not either. A choice made before every answer has arrived is not
  kept, and "שלי" is landed on only while it is a destination (D-218); what the soldier opened meanwhile stays open.
  Refined in V28 after the review of V25, under the owner's autonomy instruction of 2026-11-11.
- **"שלי" is a destination for whoever has a soldier record:** my next days, in or out; my requests and their status
  (D-167's open and history); the quick action. The "בקשות" destination is the approval inbox, for whoever may approve
  someone: "ממתינות לאישורי" with its count, then the closed requests, with the approve-now switch in its header (D-255).
- The panel keys stay: `my_leaves` lands on "שלי", `leave_inbox` and `leaves` on the inbox.
**Why:** the owner described a soldier who only follows their own requests and a commander who works the board. One
home for both made each look for their thing in the other's screen.

## D-266 — The quick action follows the role, then the mode
2026-11-12 · accepted · refines D-252, D-255, D-257 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- "בקשה חדשה" for whoever may request while a rotation is current or upcoming: requests are collected before a
  rotation, so a planned one counts. "פתיחת סבב" only for whoever may create a rotation, in routine. Otherwise none
  (D-076): a soldier in routine has no quick action.
- **Requests come from the soldiers.** A commander should not need to enter them; entering one for a soldier stays a
  secondary path (the form's requester, a drag on the board, D-143), never a quick action.
- Until the mode is derived (V26, OI-211), "בקשה חדשה" follows the creation permission alone; fitting it to the mode,
  with "פתיחת סבב", comes after V26 (OI-219).
**Why:** a quick action that does nothing useful in routine is a dead control, and the commander's main journey is
approving, not typing other people's requests.

## D-267 — Several requests at once
2026-11-12 · accepted · refines D-115, D-179 · V28 · decided under the owner's autonomy instruction of 2026-11-11
- **One sheet of rows:** dates, type and reason per row; "add a row"; and a recurring row, a pattern that expands into
  separate leaves when the sheet is sent. The pattern is an input helper and is not stored.
- **Sent atomically;** each row becomes its own leave, approved, rejected and edited on its own. No grouping is stored:
  the requests of one soldier are derivable (D-019).
- **A new command, `createLeaves`,** for one soldier and several leaves, atomic (D-049). `createLeaveBatch` is not
  reused, because it stores a `leave_batches` row, which is the grouping this rules out. The command is a contracts
  change of V28.
**Why:** a soldier with several days off in a rotation sent them one form at a time; the commander still decides on
each day separately.

## D-268 — The board's visual language: presence is quiet, absence is a hole
2026-11-12 · accepted · refines D-108, D-174, D-179 · V29 · decided under the owner's autonomy instruction of 2026-11-11
- **Presence is the quiet default; absence reads as a hole,** dimmed or hatched, with the type's color as an accent
  edge or icon, never a solid fill. Green never means away. Pending stays distinguishable from approved.
- **Planned rounds and requests are two layers.** A round (the routine rhythm commanders plan, such as 8 days in and 6
  home) renders as a background layer; soldiers' requests render on top. The kind is derived, not stored (D-019): a
  leave in a batch (collective leave, D-179, or V31's planner) is a round, any other is a request.
- Recorded in V24, built in V29.
**Why:** a filled green block marked who is away and read as "present", and a collective leave painted half the
company; the board said the opposite of what it meant.

## D-269 — דוח 1 as a workflow: each unit confirms, one owner sends it up
2026-11-12 · accepted · extends D-193 · V30 · decided under the owner's autonomy instruction of 2026-11-11
- **Each platoon commander confirms the unit's list for a date:** whoever holds that permission on that day. The
  live list is always visible, confirmed or not.
- **The report owner** is set per rotation (typically someone in מפל"ג) and sees the consolidated report: each unit
  confirmed, not yet confirmed, or changed since its confirmation; one consolidated message copies upward (to the
  battalion). In routine, without a rotation, whoever may read the root unit's report sees it.
- **Stored:** the confirmation fact only (unit, date, who, when) and the rotation's report owner. "Changed since" is
  derived from leave changes after the confirmation time. Both are a schema change of V30, after V22 lands as it is.
**Why:** the daily report is a chain, not a screen: platoons confirm, HQ consolidates, the battalion receives one
message.

## D-270 — The leave-round planner
2026-11-12 · accepted · refines D-179, D-268 · V31 · decided under the owner's autonomy instruction of 2026-11-11
- Inside a rotation, a commander generates the routine rhythm (for example 8 days in and 6 home) for groups of
  soldiers. The planner creates ordinary leaves in a batch, so they read as rounds on the board (D-268).
**Why:** commanders build the same rhythm by hand every rotation; it is a pattern, and the leaves it makes are
ordinary ones.

## D-271 — Order of the slices after the journeys matrix
2026-11-12 · accepted · amends D-264 · V24 · decided under the owner's autonomy instruction of 2026-11-11
- Track A: V24 → V22 → V25 → V28 → V29 → V30 → V23. Track B: V26 → V27 → V31 → V21.
- V28 owns the `createLeaves` contract, V30 the confirmation table and the rotation's report owner; each asks before
  its model commit, as every schema change does.
**Why:** the matrix adds three requests-and-report slices to the track that holds the requests, and the planner to
the track that holds rotations.

## D-272 — The spreadsheet review: refinements of existing slices, no new ones
2026-11-12 · accepted · refines D-174, D-211, D-268 · V29 · reviewed with the owner on 2026-11-12
- The owner's two company spreadsheets (a hand-drawn leave grid per platoon, and a commander's generated board) show
  how rotations were planned before Sagol. They are a picture of the pains, not a specification: a single wide
  timeline drawn by hand, no single source of truth, soldiers asking verbally, coverage checked by fragile formulas,
  and mid-rotation changes breaking the sheet.
- Each pain is already answered by a built or planned slice: one board on the unit tree, self-service requests
  (V28, "שלי"), availability rules with soft acknowledgment (D-014, D-047, D-071 … D-073), several views on one model
  (D-174) with ranges up to a rotation (D-211), and the planner (D-270, unchanged). Nothing in them adds an entity.
- Two refinements go to V29: the board opens on the view that fits the device when no link or remembered choice
  names one (OI-220), and a rule's breach shows in every view, not only the timeline's heat row (OI-221). A sheet's
  summary row is not copied; the same derived figures show where the commander already looks.
- A situation picture (days in base per soldier and unit, fairness, rules over the rotation; derived, never stored)
  is a new module that needs joint design with the owner first (OI-222).
**Why:** the owner asked that the review deepen the understanding of the problem without duplicating features,
adding complexity or working around what is built.

## D-273 — A phone's top strip: the sort in the view menu, the unit as an icon
2026-11-12 · accepted · refines D-252, D-214 · V25 · decided under the owner's autonomy instruction of 2026-11-11
- D-252's one top strip holds seven touch-sized controls and the range on a phone, wider than an upright phone's
  screen. It fits without scrolling: on a phone (below the desktop query, upright or on its side) the sort has no
  button of its own, and its two sections, the key and the direction, follow the view's in the view menu ("תצוגה").
- On a phone the unit picker is its icon, touch-sized, with the unit in scope read aloud as its value; its list is
  unchanged. A single unit in sight, with nothing to choose, is not shown there (D-076); the board's rows name it.
- On a desktop nothing changes: the unit's name, down to its floor, and the sort's own button.
- Every function stays one press away; the range keeps its arrows, the most used control on a phone.
**Why:** a strip that scrolls hides the avatar at its inline end, and stepping through the days is what a phone does
most; the sort is set rarely and belongs with how the board is shown.

## D-274 — The install offer also comes once, on its own, after sign-in
2026-11-12 · accepted · refines D-184 · V28 · OI-223 · decided under D-170
- **What.** The owner asked that opening Sagol in a browser offer the app. D-184's menu item stays. In addition, the
  first time a signed-in session runs in a browser tab where the install can act, a small offer appears once at the
  bottom: "התקנת האפליקציה" and "לא עכשיו". It acts exactly as the menu item:
  - where the browser fired `beforeinstallprompt`, the browser's own dialog;
  - on iOS Safari, the Share and "Add to Home Screen" hint.
- **When not.** Never on the sign-in screen, never inside the installed app, never where the install cannot act (D-076).
  After an install or "לא עכשיו", it does not come back on that device: the choice is a device preference, like the
  remembered home (D-265). The menu item still offers the install.
- **Not "open in the app".** A web page cannot tell reliably that the app is installed, and it cannot open it. The
  browser owns that path: Chrome on Android shows its own "open in app". So Sagol offers only the install.
- **As built (V28).** The card sits above the bottom bar, clear of the top bar and its menu, for a signed-in, linked
  soldier: "אפשר להתקין את סגול במכשיר הזה", with "התקנה" and "לא עכשיו". The answer is the device flag
  `DEVICE_KEYS.installAnswered`, scoped to the linked soldier as other device preferences are.
**Why:** a soldier who lands from a link should learn once that the app exists, without a banner that returns on every
visit, and without a control that cannot act.

## D-275 — Several requests at once: the sheet, the recurring row, `leaves.createMany`
2026-11-12 · accepted · refines D-267, D-115, D-143 · V28 · decided under the owner's autonomy instruction of 2026-11-11
- **The request form is the sheet.** One soldier, then rows; a new request starts with one row, so one leave is still
  the plain case. A row holds its type, its two dates and its reason; "add a row" adds one, and a row is removed while
  there is more than one. A drag on the board fills the soldier and the first row (D-143). The custom properties,
  "approve now" and the rules' warning are the sheet's, over every leave it would create.
- **A recurring row** repeats its days every so many days, until a last date: "every 14 days until ..." turns an
  8-in, 6-home rhythm into its leaves. It expands in logic when the sheet is sent and when the warning is computed;
  only the leaves are stored (D-019). A row whose repetition yields no leave beyond the first is still one leave.
- **`createLeaves` is `leaves.createMany`,** as `createLeaveBatch` is `leaves.createBatch`: one soldier, one to many
  leaves, each with its own rotation, since a sheet may reach past one (D-216, D-220), atomic, with no batch row.
  Each leave is checked on its own path (`leaves.<n>`), the rules judge them all at once (D-073), and each gets its own
  `created` event. No schema change.
- An issue of an expanded leave lands on the row it came from.
- **The repetition's bounds.** Every so many days is a whole number, at least the leave's own length, so repetitions
  of one row never cover each other (leaves of a soldier may still overlap, D-012), and at most a year; the last date
  is on or after the first day. One sheet creates at most `LEAVE_SHEET.maxLeaves` leaves (`config`); the row that
  reaches past it says so on its last date, and `leaves.createMany` refuses more on `leaves` before it reads any row.
**Why:** D-267 asks for one sheet sent at once; a sheet beside the single form would be two paths to one action
(D-255), and a recurring row is the rhythm soldiers actually ask for.

## D-276 — Staging: a second free Supabase project, updated from main after every green CI

Refines D-209 and resolves OI-152. Track: docs. Amended 2026-11-12 (the orchestrator, about 16:04Z): the guard reads
the one project, not the account's project list, and the access token is repository-level (D-280).

- **A separate environment, never real data.** Staging is its own Supabase project, `sagol-staging`, on the free plan,
  with its own database, auth users and `commands` function. Nothing is copied from production: every unit, soldier
  and personal number in it is made up by whoever tries things there. Production's data, its claim (D-262) and its
  organization are untouched, so the commander still sets up the real organization from an empty production.
- **Updated by the pipeline, never by hand.** `.github/workflows/staging.yml` runs after CI succeeds on a push to
  `main` (and on manual dispatch): it pushes `main`'s pending migrations with `supabase db push`, sets the function's
  secrets, deploys the D-209 bundle of `commands`, and puts on the `staging` branch a commit with main's tree whose only
  parent is main's commit (D-292). Vercel builds that branch as a Preview, so staging lives at a stable address:
  `sagol-git-staging-yuval-dons-projects.vercel.app`.
- **A guard before every write.** The workflow refuses to run unless the target project's name ends in `-staging`, so a
  wrong project ref can never migrate production. `scripts/supabase-project-guard.sh` reads that one project
  (`GET /v1/projects/{ref}`), which a token scoped to the project may do; listing the account's projects would need the
  account-wide `projects_read`. Before the name check it tries, read-only, the calls the later steps make (functions,
  secrets, the pooler config the database URL comes from; D-289), so a single run names every permission the token
  lacks.
  Production follows by its own workflow (D-280).
- **Identities in the environment (D-209).** The project ref and the allowed origins are GitHub variables of the
  `staging` environment; the database password and the bootstrap owner's email are its secrets. The access token is
  the repository-level one Production uses too (D-280).
  Vercel's Preview target holds staging's `VITE_REMOTE_URL` and `VITE_REMOTE_ANON_KEY`; Production keeps its own.
- **Every Preview runs on staging.** The only Preview is the `staging` branch's (D-295): a pull request gets none, and a
  slice is tried locally (`npm run dev`, the local adapter) and by CI's e2e.

**Why:** the owner wants to try units, soldiers and flows freely, without touching real personal numbers, without
slowing development, and without using up the real organization's first setup. A second project that follows `main`
automatically is the usual staging practice and stays inside the free plan.

## D-278 — A floating surface fits its content
2026-11-12 · accepted · refines D-092, D-173, D-254 · panels fix · decided under the owner's autonomy instruction of 2026-11-11
- A floating surface (the side panel, the drawer and its bottom sheet, a dialog, a popover) is as tall as its
  content, up to the height its frame leaves it, and scrolls inside past that. No surface reserves height its content
  does not fill: "ניהול יחידה" is no longer the full height, and the drawer on `md` and up is no longer either.
- Its size comes from the layout and the tokens only: `max-h-full` of the frame, or `max-h-sheet-height` for the
  bottom sheet. The header stays in place and the body is what scrolls.
- `check-raw-values` guards it (rule `floating-surface`): a `Modal`, `MotionModal` or `Popover` with a reserved-height
  utility (`h-*` or `size-*` but `fit`, `auto`, `min`, `max`; a `min-h-*` but `min-h-none`; `inset-y-*`, `flex-1`,
  `flex-auto`, `grow`, `basis-full`, `self-stretch`) fails the check, and so does a row-flex or grid `ModalOverlay`
  that does not align its surface at every width, or stretches it at any. The rule reads every string in a
  `className`, and the string consts it names, the file's own or imported from beside it.
**Why:** empty glass under the last row reads as something missing or still loading, and the owner asked for no
dead space on any surface; a rule in the check keeps the next surface from bringing it back.

## D-280 — Production delivery: automatic after staging, guarded
2026-11-12 · accepted · extends D-209 · OI-230 · approved by the owner on 2026-11-12; amended the same day: the owner
approved the automatic run in the owner's own words ("אוטומטית"), relayed by the orchestrator session at about 15:40Z;
at about 15:55Z the owner chose repository-level values over a `production` environment, and the comparison with
`STAGING_PROJECT_REF` was dropped (the orchestrator, about 15:59Z); at about 16:04Z the guard moved from the account's
project list to reading the one project, so the scoped token needs no `projects_read` (the orchestrator)
- **What runs.** `.github/workflows/production.yml` brings the production Supabase project to `main`: `db push` of the
  pending migrations (its plan printed first, `--dry-run`) and the D-209 bundle of `commands`, with `--no-verify-jwt`,
  the same steps as staging (D-276). It never deletes, resets or sets secrets: production's function secrets stay as
  the owner set them.
- **When it runs.** On its own after every successful Staging run on `main` (`workflow_run`), for the commit Staging
  delivered, so production gets only what staging took first. The owner may also start it by hand
  (`workflow_dispatch`, on `main`, owner as actor and triggering actor), typing the production ref as the input. Either
  way it refuses a commit whose CI did not pass or that is not on `main`.
- **The guard.** The run stops unless `PRODUCTION_PROJECT_REF` is set, the token can read that one project
  (`scripts/supabase-project-guard.sh`, as in D-276, with the same read-only tries of the later steps' calls), and
  its name does not end in `-staging`; on a manual run the typed ref must equal it too. The ref lives in a variable, not in the file (rule 2).
- **Destructive migrations.** After the `--dry-run` plan and before the push, every pending migration the plan names is
  scanned, comments stripped, statement by statement: `DROP TABLE`, `DROP COLUMN`, `TRUNCATE`, or `DELETE FROM` with no
  `WHERE` stops the run. A migration that means it carries the line `-- production: destructive change approved`,
  which its review then sees.
- **A failing migration.** `db push` applies each file and its history row in one transaction and stops at the first
  failure with a non-zero exit (checked with CLI 2.122.0 on a local database: the failing file left no table and no
  history row, the next file was not applied). The step fails, so the function deploy after it never runs; the
  project stays on the last migration that succeeded.
- **No environment.** The job uses no GitHub environment: `SUPABASE_ACCESS_TOKEN` (one scoped token covering the
  production and staging projects, which Staging reads as well), `PRODUCTION_DB_PASSWORD` and the variable
  `PRODUCTION_PROJECT_REF` are repository-level (OI-230), so the owner keeps one copy of each.
  The main-only rule is the job's own checks (`workflow_run` on `main` from this repository, or a dispatch on `main` by
  the owner, then the commit must be on `main`). `STAGING_PROJECT_REF` stays in the `staging` environment,
  out of this job's reach, so the guard does not compare against it: an explicit `PRODUCTION_PROJECT_REF` and the
  `-staging` name check cover a staging ref set by mistake. No
  required-reviewer gate: GitHub offers it in private repositories only on paid plans, and anything paid is out
  (D-200); the owner's approval of the automatic run replaces it.
**Why:** a change reaches production by the same steps staging proved a moment earlier, from `main`'s green commit,
with no laptop or session deploying by hand, and the one class of change that loses real data needs an explicit,
reviewed marker.
**Amended 2026-11-13 by D-340: the release is manual.** The `workflow_run` trigger is gone; production runs only when
the owner starts it after approving a release, and it also moves the `production` branch that Vercel builds. "When it
runs" above no longer holds; the guard, the destructive-migration scan and the failing-migration behaviour do.

## D-281 — Staging is seeded with made-up data by a guarded, re-runnable script

Extends D-276. Track: tooling.

- **One script, outside the app.** `scripts/seed-staging.sql` holds the data; `npm run seed:staging` (`scripts/seed-staging.ts`)
  sends it to the project named by `STAGING_PROJECT_REF` through the Supabase Management API. Nothing in `src` knows it
  exists, and no test reads it (rule 3: it is data for a person to try the app with, not mock data for code).
- **Only staging.** The runner refuses any project whose name does not end in `-staging` (the D-276 guard). The SQL itself
  refuses unless the database holds exactly one organization, the one the owner's first sign-in created (D-005), so it
  never runs on an empty project or on one with several organizations.
- **On top of the owner's bootstrap.** It adds to that organization and changes none of its rows: three unit levels, a
  company with a headquarters, three platoons and three squads each; six command ranks; skill and shift tags; leave
  groups and types; a past and a current rotation; 60 soldiers with Hebrew names and made-up personal numbers (`99000NN`,
  outside any real range); their memberships, rank bindings, a commander and a soldier role; two soft availability rules;
  and about 320 leaves with their events, reviewers and some comments, consistent with every trigger and constraint.
- **Re-runnable.** Every id is derived from the organization id and a fixed key (`md5(org || ':seed:' || key)`), every insert
  is `ON CONFLICT DO NOTHING`, and leave events are added only to a leave that has none. A second run adds nothing and
  changes nothing; data someone added by hand in staging is left alone. Dates are relative to the week the organization
  was created, so the current rotation is current when the seed runs.

**Why:** trying the app on staging needs a believable unit, and typing one in by hand after every reset is slow. A
re-runnable script that cannot reach production gives that without real personal numbers and without the app carrying
seed code.

## D-282 — Quick entry of several soldiers: a grid that runs the soldier's own command per row
2026-11-12 · accepted · refines D-022, D-050, D-171 · V27 · decided under D-170
- **Where.** "הוספה מהירה" sits beside "חייל חדש" in the soldiers module, which is daily work (D-285), for who may
  create a soldier there (D-076). It opens a grid of editable rows with the columns of the soldiers CSV (D-171): first
  name, last name, nickname, personal number, phone and invite email. One unit above the grid places every row,
  from today, the way the soldier's form places one; it may stay empty, and the soldiers are then unplaced.
- **Paste.** Pasting several lines into a cell fills rows from there: a line is a row, its cells split by tabs (what a
  spreadsheet copies) or else by commas (the CSV form, quotes as D-171 reads them). A first line that names the
  columns as the CSV does decides their order; without one, the columns are in the grid's order. Empty lines are
  skipped, and new rows are added as needed.
- **Preview before saving.** Every row is checked as it is typed, on the form of `create_soldier` (the same check the
  import runs on each operation before anything runs), and two rows of the grid with the same personal number are
  both marked. A row with a problem shows it under its cells; "שמירה" names how many rows are ready.
- **Save.** Each ready row runs `soldiers.create` on its own, in order: the same command the soldier's form and the
  import's `create_soldier` run, with every validation and permission check (rule 4), and no batch command beside
  it. A saved row leaves the grid; a refused row stays with the command's reason in its own words (a personal number
  taken, a unit the actor may not place in), and the commander fixes it or removes it. Nothing is all or nothing:
  the import's all-or-nothing batch (D-171) is for a file that must arrive whole, and needs `data_transfer`, which a
  commander adding soldiers does not hold.
**Why:** the owner's commanders add a platoon at a time from a list they already have; a form per soldier is thirty
openings, and the import asks for a file and a permission they do not have. Running the soldier's own command per row
keeps one path for creating a soldier and its guarantees, and keeps a refused row in front of who can fix it.

## D-283 — Approving several join requests: each one linked by its own review
2026-11-12 · accepted · refines D-149, D-150, D-163 · V27 · decided under D-170
- **Where.** The join requests list (work, D-285) gains a check box on each request and "אישור הנבחרות" once one is
  chosen, for who may review the requests (D-163). Opening a request for its full review stays as it is.
- **What approval means in bulk.** A request is approved by linking it to its soldier, and in bulk only when that
  soldier is certain: exactly one candidate, matched by personal number (D-066). Each such request runs the same
  review command a single link runs (`accounts.reviewLink`, kind `link`), one after the other; there is no bulk
  command. A request without that single match (no candidate, a match by name only, several candidates) is not run:
  its row says that it needs its own review, which is where a new soldier is created or the right one is chosen.
- **Per-row result.** Each chosen row shows its outcome: linked (it leaves the list), refused with the command's
  reason, or left for its own review. Rejecting stays one request at a time, since a rejection is a judgment.
**Why:** after a quick entry the soldiers sign in and ask to join, each one matching a soldier by personal number;
approving them one by one is a page per soldier. Linking only the certain matches keeps the bulk action safe, and
running the single review command keeps one path and its checks.

## D-284 — Launch order: V32 before V28, then the audit
2026-11-12 · accepted · amends D-271, D-078 · V32 · decided under the owner's autonomy instruction of 2026-11-11
- Before launch: track B runs V26 → V27; track A runs V32 (its docs first, then the screens) → V28. Then A7 on main,
  once both V27 and V28 are in. A7 no longer waits for the rest of M6 (D-078).
- After launch, in this order: V29, V30, V31, V21, V23.
- V32's docs land first, on their own, because V27's setup builds on them. V32 owns the navigation and setup surface
  (`NAVIGATION_SECTIONS`, `SETUP_STEPS`, the setup panel and its checklist); V27 owns the claim, the templates and the
  pick, adjust, done sheet, which opens from the checklist in "הגדרות היחידה". The slice that merges second merges
  main first and follows the other's surface.
- V28's PR, already open, merges after V32.
**Why:** the owner found the management screen mixing daily work with one-time configuration; the first units should
meet the split, not learn the mixed screen and then lose it. The audit reads the product as it launches.

## D-285 — Work and unit setup: two places, a definition apart from its use
2026-11-12 · accepted · refines D-015, D-130, D-256 · amends D-180, D-254, D-262 · V32 · decided under the owner's autonomy instruction of 2026-11-11
- **Two places.** "ניהול יחידה" holds the work that recurs: soldiers (and on a soldier, their tags, their extra
  details and their access), join requests, personal access, rotations, presence rules. "הגדרות היחידה" holds what is
  defined once and rarely changed: the unit's structure and unit types, command levels, permission levels and their
  bindings to command levels, absence types and their groups, the tag catalog, the fields of extra details ("שדות
  נוספים", the definitions; "פרטים נוספים" stays the name of the values on a card), and import and export. Setup is reached from one quiet row at the foot of "ניהול יחידה", never mixed into its groups.
  Requests stay in the bottom strip (D-252).
- **A definition apart from its use.** Each concept is split by its nature: the definition lives in setup, its use on
  the object at work. An extra detail is defined in setup and filled on the soldier's card; a permission level is
  defined in setup and granted from the person (the soldier's card, or "הרשאות אישיות"); a tag is defined in setup and
  put on a soldier from the card; an absence type is defined in setup and chosen in a request. Granting from the
  person is a use on the object, not a second destination (D-256): it opens the same grant form as "הרשאות אישיות".
- **No dead ends.** When an action needs a definition that does not exist yet, the field offers to create it in place,
  for who may create it: a unit type, a command level, a tag, an absence type, a tag category. It opens the module's
  own form in a popover, the same component and command, so there is still one form per entity (D-180), and the new
  item is chosen on save. A rich definition (a permission level) is a link to its form that returns to the action. For who may not create it, the field says that it is missing and
  who sets it up. Never "first create X" with nothing to press.
- **The setup checklist (D-180)** leaves "ניהול יחידה" (D-254, D-262) and becomes the first section of setup while
  unfinished; "ניהול יחידה" shows its progress as a callout above the groups that opens it. The first step not done is marked as the next one. The tags step opens the
  tags, not the categories.
- **Tag categories are advanced.** Adding a tag never asks for a category first: the form chooses the first live
  category, and the choice can be changed. A unit with no category yet gets the in-place creation in the category
  field, its name filled with "כללי" and its color and lifetime the form's defaults; it is saved first, as its own
  command, and the tag after it. No command composes the two. New units start with categories from their template
  (D-262; the empty template too). The tags module has no categories tab; categories are edited under "מתקדם" in setup.
  The model is unchanged: a tag still has its category (D-130), and a category keeps its selection mode (D-015) and
  its default lifetime (D-260).
- **Visibility.** Each section and row shows only what the viewer's access allows (the module's `isAllowed`); with
  nothing allowed, a place and its row are absent. The owner sees everything because the bootstrap owner role holds
  every permission (D-079), not by a special case.
**Why:** the owner's review: the management screen mixed daily work with one-time configuration, "פרטים נוספים"
read as unclear because its definition and its values shared one name (now "שדות נוספים" and "פרטים נוספים"), and most users should never think about tag
categories. Splitting by nature keeps each daily screen short, and offering the missing definition in place leads a
new unit by the hand without a second form or code path.

## D-289 — CI skips e2e and db on a draft pull request

2026-11-12 · accepted · asked by the orchestrator at about 16:09Z. Track: tooling.

- **The limit.** The repository is private, so GitHub Actions has 2,000 free minutes a month, and paid use is
  forbidden. On 2026-11-12 the cycle stood at 1,801 (it resets on 2026-12-01). `e2e` and `db` are most of each run.
- **What changes.** In `.github/workflows/ci.yml`, `e2e` and `db` run only on a push to `main` or on a pull request that
  is not a draft (`github.event_name == 'push' || !github.event.pull_request.draft`). `check` (typecheck, lint, layers,
  raw values, i18n, unit tests, build) still runs on every pull request, draft or not.
- **Marking ready runs them.** `pull_request` also listens to `ready_for_review`, so the moment a draft is marked ready
  the full CI runs on its head. Without that type, the default triggers would not run CI again until the next push.
- **No test is skipped before a merge.** Pull requests merge on a green, full CI of a ready head, and every push to
  `main` runs the full CI that Staging and Production wait for (D-276, D-280). Locally, `npm run check` and the
  relevant e2e still run before a push.

**Why:** a draft is pushed to often while work is in progress; running the two slowest jobs on each of those pushes
spent the month's free minutes. Running them once the work is ready, and on `main`, keeps the same guarantee at a
fraction of the cost.

**Amended 2026-11-12 (the orchestrator, about 16:18Z): the repository is public.** The owner made `Yuvaldon/sagol`
public, so GitHub Actions minutes on standard runners are free and unlimited, and the limit above no longer applies.
Before the change the orchestrator scanned the history and found no secrets; none are kept in files or commits, and the
workflows read them from GitHub secrets only. The draft skip stays: it costs nothing to a ready pull request and keeps
draft runs short. With outside pull requests now possible, Staging also runs only for a `main` push of this repository
(`head_branch == 'main'` and `head_repository.full_name == github.repository`), as Production already did (D-280).

**Amended 2026-11-12 (the orchestrator, about 16:44Z): no `supabase link` in CD.** The first Staging run on `main`
(1887bd2) stopped at `supabase link`: CLI 2.122.0 reads `GET /v1/projects/{ref}/api-keys?reveal=true`, which needs
`api_gateway_keys_secret_read`. That permission reveals the `service_role` key, more than CD needs, so the token does
not get it. Staging and Production no longer link:
- **Migrations** run `supabase db push --db-url` (the Production plan with `--dry-run` too). `scripts/supabase-db-url.sh`
  builds the URL from `GET /v1/projects/{ref}/config/database/pooler` (the primary database's pooler host, user and
  name) and the environment's database password, percent-encoded, on port 5432: the pooler's session mode, not
  transaction mode. The direct `db.<ref>` host is IPv6 only, which the runners lack. The step masks the URL.
- **The function** keeps `supabase functions deploy commands --project-ref`, which needs no link.
- **The guard** probes only what the steps use: functions, the pooler config, and on Staging the secrets. The
  `/api-keys`, `/postgrest` and `/config/auth` probes are gone; they served `link` only.

Checked against CLI 2.122.0: its permission tables list `api_gateway_keys_*` for `link` only (`db push`: none with
`--db-url`; `functions deploy`: `edge_functions_write`; `secrets set`: `edge_functions_secrets_write`). A `--debug`
trace against a nonexistent ref shows `functions deploy --use-api` calling `POST /functions/deploy` and
`GET /v1/projects/{ref}` only, and `db push --db-url` making no Management API call.

## D-290 — The board's visual language as built: a hatched hole, rounds as bands, the view by device

2026-11-12 · accepted · refines D-268, D-272, D-174 · V29 · decided under the owner's autonomy instruction of 2026-11-11

- **Absence is a hole.** On the timeline an approved leave is hatched (`hatch-absence`, drawn from `currentColor`),
  with a faint fill of the type's tone and its edge. A pending one is a dashed edge over the surface. The caption is
  always the body text, so it reads in both themes. The list's and the calendar's chips already were quiet (D-174).
- **Green never means away.** A leave type is not offered green or lime (`NOT_FOR_LEAVES`, config); the local adapter
  refuses a new one, as the color field does. A type stored green before is painted in the uniform tone, so the data
  stays and the board still never says "present" for someone away. An import (D-171) brings a type stored green in
  as gray (`IMPORTED_LEAVE_TYPE_STAND_IN`, config), so an old export still loads. A marker leave keeps the marker tone
  when its type has no color it may take.
- **Rounds under requests.** A leave in a batch is a round (`layerOf`, derived, D-019). On the timeline it is a band of
  the row's full height under the request bars, outside the lanes, and resizes like a bar. In the list and the calendar,
  which have no lanes, it stays a chip.
- **The opening view by device (OI-220).** With no view in the link, desktop opens on the timeline and a phone on the
  list (`DEFAULT_VIEW_BY_DEVICE`, config). Until a view is chosen the link stays bare; a chosen view, the device's
  default included, is written to the link. Nothing is remembered: a chosen view lives in the URL (D-103), so a link
  shared from a phone opens on what it names, on any device.
- **Overlapping rounds** share the band's place; the one beneath is reached from the list view (OI-246). Changed by
  D-317: overlapping rounds stack in the row.
- **A breach in every view (OI-221).** The same evaluation as the heat row (D-141): a calendar day that breaks a rule
  shows a count beside its heading, and the list shows the window's broken days above its rows. Each one opens the rules
  of its day, in the heat row's tones.

**Why:** D-268 set the direction; these are the choices it left open, each one the smallest that keeps one meaning
across the views.

## D-292 — Staging's branch gets a new commit with main's tree, so Vercel builds it

2026-11-12 · accepted · asked by the orchestrator at about 18:09Z. Track: tooling. Extends D-276.

- **The gap.** Vercel's GitHub integration does not build a push that brings no new commits. Staging moved the
  `staging` branch to main's commit, which Vercel had already built for `main`, so the branch got no Preview. Checked on
  2026-11-12: the project has no ignored-build command and no disabled deployments, and every push with new commits was
  built within seconds. The Staging push of 1319efc left no deployment and no Vercel event. A branch the owner's account
  pushed at the same commit got none either, so the pusher (`GITHUB_TOKEN`) is not the cause.
- **The fix.** After the migrations and the function, Staging creates a commit with `git commit-tree`: main's tree, main's
  commit as its only parent, the message `staging: deploy <sha>`. It pushes that commit to `staging` with
  `--force-with-lease` on the branch's current head. The commit is new, so Vercel builds it like any other push.
- **The invariant.** `staging` no longer equals `main`. Instead, staging's tree equals main's tree, and its only parent
  is main's commit, so the Preview runs exactly main's code. The workflow checks both on the pushed branch and fails if
  either does not hold.
- **Rejected.** A Vercel Deploy Hook: its URL is a secret only the owner can create and store, and the owner wants no
  manual steps. A Vercel account token in GitHub: wider than one branch's build. A deployment made by hand after each
  run: not automatic.

**Why:** every Staging run must end with a Preview of main's code, on its own and without an owner step. A commit with
the same tree on top of main is the smallest change Vercel's integration builds.

## D-293 — The daily report workflow: confirmations per unit and date, a rotation's report owner
2026-11-12 · accepted · refines D-269 · V30 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- **Stored:** `report_confirmations` (`unit_id`, `report_date`, `confirmed_by`, `confirmed_at`), unique by unit and
  date. A new confirmation of a confirmed unit and date moves that row to the actor; rows are never deleted.
  `deployments.report_owner_id` (NULL = none named) names who reads the rotation's consolidated report. Nothing else.
- **Changed since is derived, never stored:** a confirmed unit's report reads "changed since" when a leave of any status
  of a soldier in its section, touching the day before through the day after (the day's leaving and returning, D-193),
  was written (`updated_at`) after `confirmed_at`. A leave moved wholly off those days, and a soldier moved between
  units, are not caught yet (OI-254).
- **A confirmation holds from what the confirmer saw:** the command takes `seen_at`, the latest `updated_at` among the
  leaves the client read for the report's days (the server's stamps, never the client's clock; the earliest instant
  when it read none), and stores `confirmed_at` = the earlier of now and `seen_at`. A leave written after the
  confirmer's read, and before the confirm, still shows as a change. A leave whose older `updated_at` commits on the
  server after the read is not caught yet (OI-255).
- **Read on the whole unit section:** the status, "changed since" and the summary read every soldier of the unit's
  section, whatever the view's filter hides. While a filter hides some of a section's soldiers, the section offers no
  confirm button; a line says that confirming needs the full list, so the filter is cleared first.
- **Permission:** the resource `day_reports` with the action `confirm`, checked on the section's unit. The migration
  grants it to every role that holds `leaves:approve`, as the commanders who approve confirm; the local upgrade does the
  same.
- **When a report may be confirmed:** a live rotation over the unit (its own unit or one above it) runs on the date
  (`not_reportable` otherwise) and is open (`rotation_closed` otherwise). D-269's routine case, with no rotation, keeps
  the live report and has no confirmations: there is no owner to send it up to. A section no rotation of the day
  covers shows no status and does not count in the summary, unless a confirmation of it stands or the actor may
  confirm it. An id another unit and date already hold
  answers `already_exists`, also when the unit and date already have a row of another id.
- **Which reports the actor may confirm is the data layer's answer:** `report_confirmations.confirmable` takes units and
  a window and returns the unit and date pairs the actor may confirm now (the permission and an open live rotation over
  the unit), read on the whole unit tree. A confirmer who does not see a level between their unit and the rotation's
  unit is offered the button all the same; the client never walks a tree it cannot see. A rotation write refreshes
  the answer.
- **Who reads the confirmations:** who views the unit (`units:view`), who may confirm it, or the report owner of a live
  rotation over it on that date. A unit the actor may not see answers `reference_not_found`.
- **The report dialog:** each unit section shows its status, and a "confirm" (not yet) or "confirm again" (changed
  since) button to whoever may confirm it now. A section with no unit (D-106) has no status. The summary line ("N of M
  confirmed, K changed", over the day's unit sections) shows to the report owner, or, with none named, to whoever may
  confirm the rotation's unit. The copied text stays one consolidated message.
- **The rotation form** takes an optional report owner: the active soldiers, plus the current owner. A newly named
  owner must be an active soldier on both sides (`soldier_inactive`); an unchanged one is left alone. Changing the
  owner refreshes the confirmations read, as it changes who reads them.
- **Export format 4:** the export holds the confirmations and the rotations' owner, so `EXPORT_FORMAT_VERSION` and
  `load_organization_export` move to 4, as the rotation model did (D-257 .. D-260).
**Why:** D-269 fixed the chain; this fixes what is stored and who may act. One row per unit and day keeps the history
small and makes "confirm again" the same act as the first; deriving "changed since" means it can never go stale.

## D-295 — Vercel builds only `main` and `staging`; other branches get no preview

2026-11-12 · accepted · asked by the orchestrator at about 18:14Z. Track: tooling. Extends D-209 and D-276.

- **The gap.** The Hobby plan allows 100 deployments a day. Every push to every branch was built as a Preview, and on
  2026-11-12 at about 18:13Z Vercel refused builds for a day (`api-deployments-free-per-day`). That blocked the
  production frontend and the staging Preview with them. Nobody uses the pull request previews: CI's e2e covers the
  branches.
- **The rule.** `vercel.json` sets `git.deploymentEnabled` to `{ "**": false, "main": true, "staging": true }`. Vercel
  reads it from the pushed commit, and a branch that matches a `true` rule is built even when it also matches a
  `false` one. So `main` (Production) and `staging` (D-276, D-292) build. Every other branch does not, including names
  with `/`, which `**` matches. `staging` holds main's tree, so it carries the same file.
- **Until it merges.** A branch is skipped only once its own commit has the file, so a branch that has not merged
  `main` yet still builds.
- **Rejected.** A paid plan, because only free plans are allowed. An ignored-build command: Vercel still creates a
  deployment for each push and then cancels it, and the command lives in the project's settings, not in the
  repository.

**Why:** the daily budget goes to the two deployments someone uses, Production and staging. A single line in the
repository, reviewed like the rest, does that.

## D-291 — `NavigationModule` goes; the work sections are typed by panel id

2026-11-12 · accepted · refines D-173, D-221 · A7 fixes (OI-244) · decided under the owner's autonomy instruction of 2026-11-11

- **What is gone.** `NavigationModule` (contracts) named the modules a soldier could pin to the bar (D-173). The pins
  are gone (D-254, D-285), and the enum outlived them: only the five work modules of "ניהול יחידה" used it, as a type.
  It is removed, with no stub (D-076).
- **Where the placement lives.** Config already holds it: `WORK_SECTIONS` lists each work module by its panel id
  (`PanelId`), and `WorkModule` is derived from that list. The shell's work entries are keyed by it.
- **Old preferences still parse.** A stored `pinned_modules` key in `soldier_preferences.preferences` is still dropped
  on read (D-221): an old preference loads, and nothing writes the key. No migration exists or is needed, since the key
  lives inside the JSON and never had a column.
**Why:** an enum in contracts promises a vocabulary the product shares; this one described a feature that no longer
exists. The placement is configuration, so it is typed where it is configured.

## D-296 — Routine's quick action is "פתיחת סבב" in the strip; the routine band only states the mode

2026-11-12 · accepted · amends D-222 · refines D-266 · A7 fixes (OI-219) · decided under the owner's autonomy instruction of 2026-11-11

- **One place for the quick action.** The bottom strip holds the quick action in every mode (D-256: one path for each
  action). In routine it is "פתיחת סבב", for who may create a rotation; the routine band above the board loses its
  button.
- **The band states the mode, quietly.** "שגרה" in the band is information, not a problem: a neutral tone, no error or
  warning color, and no action.
- **"בקשה חדשה" by mode and by role** (D-266): while a rotation is current or upcoming, for who may request leave for
  themselves (`useMyLeavesAccess().create`). Not in an ended rotation that is not closed: requests are collected before
  and during a rotation, not after it. Not for who may only enter leaves for others: that stays the secondary path
  (the form's requester, a drag on the board).
- **Before the first unit**, in routine, the strip's quick action is "הגדרת מבנה היחידות" for who may found units: a
  rotation needs units to schedule.
- Otherwise the strip has no quick action (D-076).
**Why:** D-222 put the routine action on the band before the strip's quick action followed the mode; two places for
one action is what D-256 rules out, and the strip is where Design.md journeys (a)5 and (b)1 start.

## D-297 — The setup checklist lives only in "הגדרות היחידה"; the setup drawer holds only the template wizard

2026-11-12 · accepted · refines D-180, D-285 · A7 fixes (OI-250) · decided under the owner's autonomy instruction of 2026-11-11

- **One checklist.** The unfinished setup steps show once, at the head of "הגדרות היחידה" (D-285). The setup drawer no
  longer repeats them.
- **The drawer is the template wizard.** It opens on first run, for who may set the organization up, until a template
  is applied or "אחר כך" is chosen; "אחר כך" stops it from opening by itself. Its other openers (the empty board, the
  onboarding screen) go to "הגדרות היחידה" instead, where the checklist is.
- **As built:** the onboarding screen's first open is the first run, so it still opens the wizard. "אחר כך", a template
  with nothing to offer, and a stop part way each hand over to "הגדרות היחידה" (the navigation panel's setup view); the
  empty board's button opens it directly; a template that runs to the end closes the drawer on the board.
**Why:** two surfaces with the same list drift apart and leave the user unsure which one is the setup (D-256, D-223).

## D-298 — Quick entry of soldiers as built: the unit is required, paste goes in its own box

2026-11-12 · accepted · refines D-282 · A7 fixes · decided under the owner's autonomy instruction of 2026-11-11

- **The unit is required.** D-282 let the grid's unit stay empty; as built, a unit must be chosen before saving, since
  a commander adds soldiers to a unit they command and an unplaced soldier is out of every commander's sight.
- **Paste has its own box.** Lines are pasted into a box above the grid, not into a cell, and fill rows from it by the
  rules of D-282 (tabs, else commas; an optional header line).
**Why:** records what V27 shipped, so the decision and the screen agree.

## D-299 — "בקשות" for who approves another soldier; "אשר עכשיו" for who approves their own requests

2026-11-12 · accepted · refines D-255, D-265 · A7 fixes · decided under the owner's autonomy instruction of 2026-11-11

- **The requests inbox** ("בקשות") shows only to someone who may approve the requests of at least one other soldier.
  Approving only one's own requests is not a queue to work through.
- **"אשר עכשיו"**, the switch that creates one's own request as approved (D-121), shows to someone who may approve their
  own requests, whether or not they approve others: in the inbox's header for who has an inbox, otherwise in the
  header of "הבקשות שלי".
**Why:** the inbox and the switch read the same permission today, which includes oneself, so a soldier allowed to
approve only their own leave saw an empty inbox, and the switch's meaning is about oneself, not about others.

## D-300 — The staging deploy is marked: a black band, its own title, a black installed icon

2026-11-12 · accepted · asked by the owner through the orchestrator at about 21:13Z. Track: tooling. Extends D-182,
D-191 and D-276.

- **The gap.** Staging and Production look the same, in the browser and as an app on the home screen. The owner uses
  both and must always know which one he is in.
- **The identity.** It comes from the environment, not from code (rule 2). `VITE_APP_ENV=staging` is set on Vercel as
  a Preview variable scoped to the `staging` branch, and no other deploy has it. `config` names the variable and its
  one value and reads it with `isStaging`. That is apart from `parseEnv`, so even the startup failure screen is marked.
  `parseEnv` still refuses any other value, so a typo stops the app instead of hiding the mark.
- **The band.** A black band with "אתר בדיקות" sits on top of every screen, 24px under the notch. It is part of the top
  safe inset: `--safe-top` grows by the band's height when the root element carries `data-stage="staging"`. So the
  workspace, its floating rows, the centered sheets and the loading screen all start below it. Full-screen overlays
  (dialogs, the drawer, the navigation panel) use `inset-screen`, which leaves the band's height free. The band covers
  no control on a phone or a desktop. Its colors are the theme tokens `stage` and `on-stage`, and the tab title becomes
  "סגול · בדיקות".
- **The installed app.** When the variable is set, the build derives the icon from the same source: the brand stops
  become the `stage` token, which is black. The favicon, the apple-touch-icon and the manifest icons are generated from
  it, and the manifest name, `short_name` and the Apple title are "סגול · בדיקות". The derived file is written to the
  build cache, never to the repository. Production builds from the source icon and keeps "סגול".
- **Rejected.** Telling the deploys apart by hostname in code, which would hardcode an identity. A chip in a corner,
  which would cover a control on a phone. A second icon file drawn by hand, which would drift from the source.

**Why:** the mark comes from the same place that makes a deploy staging. It shows on every screen, and in the icon,
before anything is touched. Production gains nothing and loses nothing.

## D-301 — Focus mode
2026-11-12 · accepted · refines D-197, D-252, D-311 · V23 · decided under the owner's autonomy instruction of 2026-11-11
- **"מצב מיקוד"** is the last control of the view sheet (D-311), under the board's other view controls, so it exists
  only while a board is drawn (D-218); the strips gain no extra control. It and the key Alt+Shift+F hide both
  strips and the chips row. A key with modifiers, not one letter, so typing never triggers it (WCAG 2.1.4); the same
  key and Escape restore them. Inside a text field, or over an open dialog or menu, the key is theirs; an Escape that
  another control claims, as a drag's cancel does, stays with it.
- **One restore button** stays, a round glass button at the bottom corner on the inline end, clear of the name
  column; it is touch-sized and named "יציאה ממצב מיקוד".
- **Focus follows the change:** entering moves focus to the restore button, and leaving returns it to the board's
  tab, which opens the view sheet, so the control pressed never vanishes under the keyboard. Escape inside an open dialog, menu or popover closes that
  first.
- **The board takes the top's room;** the room above the bottom stays, so the restore button never covers the last
  row. A day still opens its report, and every module and dialog opens as before.
- **It lasts the browser session on the device** (D-197, `sessionStorage`): a reload keeps it, a new session starts
  with both strips.

**Why:** a commander reading the board on a phone wants every row the screen can hold; one way in and one way out,
both by touch and by keyboard, keep the hidden strips one step away.

## D-302 — A leave batch, a set of copies and a report's window are bounded by config, checked in the command
2026-11-13 · accepted · extends D-275 · refines D-293, D-316 · A8 fixes · decided under the owner's autonomy instruction of 2026-11-11
- **The bounds are config values,** as D-275's sheet is: `LEAVE_BATCH.maxLeaves` (500) for one collective leave or one
  set of copies, and `DAY_REPORT.maxSpanDays` for the window of the confirmable reports and of the section count
  (D-303). The planner's `LEAVE_ROUNDS.maxLeaves` stays within the batch's, and a unit test holds it there.
- **The command checks them,** before it reads a row, as `createMany` does: contracts cannot read config, so the
  contract keeps only its shape. A batch or copies past the bound fail validation with `too_big` on `leaves` or
  `copies`; a window past the span, with `too_big` on `window.end_date`. The server runs the same commands (8.1), so
  no path skips the bound (rule 4).
- **The forms say it first:** the collective and copy forms show `too_big` on the soldiers before anything is sent.
**Why:** an unbounded batch or window lets one request write or read without limit; the sheet already had its bound,
and the same rule now holds for every way leaves are created and every report window read (OI-265, OI-269).

## D-303 — A rotation report's summary counts the sections outside the owner's view, without naming them
2026-11-13 · accepted · refines D-293 · A8 fixes · decided under the owner's autonomy instruction of 2026-11-11
- **The count.** `report_confirmations.sections` answers, per date, how many unit sections the rotations' reports hold
  on the whole tree: the units whose active soldiers have them as their primary unit on the date, under a rotation that
  runs that day. Only rotations whose summary the actor reads count: the named report owner, or with none named, who
  may confirm the rotation's unit's report (D-293). Its window is bounded (D-302).
- **Unseen, counted on the server.** Each date also says how many of those sections the actor's own report does not
  head: the actor does not view the unit, or no soldier of it is one the report lists (`soldiers:view`,
  `memberships:view` and `leaves:view` on the soldier, D-161), as the report builds its sections. The view filter
  does not change it: it counts what the permissions hide, not what the actor chose to filter out. The client cannot count this: its tree holds live units only, a hidden middle level
  breaks its ancestry, and it does not know which rotations the actor reads.
- **A count only.** The answer names no unit and no soldier, so nothing outside the actor's view is revealed beyond
  how many sections there are.
- **The summary** keeps "N of M confirmed" on the sections the actor sees, and adds "יחידות מחוץ לתצוגה שלך: K", the
  unseen count, when it is above zero.
**Why:** an owner who does not view every unit under the rotation read a partial count with no sign that units were
missing (OI-257). Naming the hidden units would widen the view past the permissions; the count alone tells the owner
to ask who sees them.

## D-310 — The heat row always sits above the soldiers; the preference is gone
2026-11-12 · accepted · supersedes D-173's `rules_row_placement` and D-253's "where the rules row sits" · V33 · decided under D-170
- The rules heat row is always the first row of the board, above the soldier rows, and it sticks with the day headers
  while the rows scroll, so a day's load is read against the days in every scroll position.
- The choice of above or below is removed everywhere: the profile's item, its setter, the stored
  `preferences.rules_row_placement`, its contract (`RulesRowPlacement`), its strings and the `schema.sql` comment.
- A value already stored is ignored: preferences are parsed with defaults that drop unknown keys, as with
  `pinned_modules` (D-173, removed in V27). No data migration.
**Why:** one row the eye always finds in the same place beats a setting nobody looks for; the profile holds only what
is about the person (D-253).

## D-311 — The view picker is a sheet of cards, opened from the board's tab
2026-11-12 · accepted · refines D-189, D-253, D-273 · V33 · decided under D-170
- **Cards.** The view picker is a sheet with one card per view the device offers (D-290): its icon and its name
  (ציר זמן, לוח שנה, רשימה, טבלה). The current view is marked as selected. Under the cards one small secondary control
  sets the bars' colors (לפי סוג, צבע אחיד).
- **The board's tab is the switch.** The "לוח" tab in the destination strip shows the current view's icon. From any
  other destination it returns to the board; on the board it opens the cards sheet. The view switcher leaves the top
  strip, on a phone and on a desktop alike.
- **No sort in it.** The sort leaves the view menu (D-273's phone placement) and the desktop's own sort button: it lives
  in "סינון ומיון" (D-313).
**Why:** the view is chosen where the board is reached, with a picture of each view, and the top strip keeps only the
scope, the window and the filter.

## D-312 — Filtering is a rule builder
2026-11-12 · accepted · refines D-131, D-177, D-213 · V33 · decided under D-170
- **Rules.** "סינון ומיון" opens a builder. Each filter row is property · operator · value, with "+ הוספת סינון", and a
  toggle sets whether the soldier rules all hold (וגם) or any one holds (או).
- **Properties and operators.** A tag category: has any of, has none of. Command rank: is any of, is none of. Soldier
  status: is, is not. A soldier property (D-176): select and multi-select take is any of, is none of, is empty,
  is not empty; yes/no takes is. A property may have several rules.
- **In the URL.** The soldier rules are written into the `filter` expression (D-103): `and(unit, ...rules)` for וגם,
  `and(unit, or(...rules))` for או; "none of" is `not` over "any of". No contract change.
- **Board conditions.** The leave conditions (status, type, D-132) and "only who is missing" (D-213) stay conditions of
  the board and always hold in addition, one of each. "רק מי שחסר" is offered in the builder as a quick suggestion.
- **Chips.** Each active rule is a chip under the strip; pressing it opens its rule in the builder; "ניקוי הכול" clears
  every rule and condition and keeps the unit. A rule still without a value lives only in the open builder.
**Why:** one familiar pattern (property, operator, value) covers every filter, the ones that exclude too, without a
control per case.

## D-313 — Several sorts, in order
2026-11-12 · accepted · supersedes D-214's single key in the URL; refines D-214 · V33 · decided under D-170
- **Rules.** The builder's sort section lists property · direction rows, with "+ הוספת מיון", in order, and each row
  moves up or down. The first row decides; the next ones break its ties; the name breaks the rest.
- **Keys.** D-214's keys (name, command rank, seniority, unit, days absent) and a soldier property of type text, number,
  date, yes/no or select (by the options' order). Unit anywhere in the list sets the order of the groups.
- **In the URL.** `sorts`, an ordered list of `{key, order}` or `{property, order}`. Absent, the default is seniority,
  descending (D-214). The table's leave columns keep `sort` and `order`; its soldier and unit headers write `sorts`.
**Why:** "by unit, then by rank" is the common question, and one key could not ask it.

## D-314 — A filter chip's remove is a plain ×
2026-11-12 · accepted · refines D-131 · V33 · decided under D-170
- A chip's remove control is a bare × icon with the touch-sized hit area of D-115: no filled circle, no shadow, its
  colors from the theme's tokens only. Hover and focus show the theme's usual states.
**Why:** a circle inside a pill doubled the chip's edges; the × alone reads as remove.

## D-315 — Every organization has a root unit; no "ללא יחידה" under it
2026-11-12 · accepted · refines D-251, D-262 · V33 · schema change (data only) · decided under D-170
- **Backfill.** An additive, idempotent migration creates a root unit (the organization's name, standing, no parent)
  for each organization without a live root, and gives each of that organization's non-archived soldiers without a
  current primary membership one in the new root, from today in the organization's time zone, open-ended. An
  organization that already has a root is not touched. Constraints and row-level security are unchanged.
- **Grouping.** When the organization has one live root, a soldier with no unit in the window is shown in the root's
  group, not in a "ללא יחידה" group.
- Organizations claimed since V27 already have their root (D-262); this covers the ones created before.
**Why:** a group named for an absence reads as an error; every soldier belongs at least to the whole unit.

## D-316 — The leave-round planner as built: groups take turns, one collective leave, bounded by config
2026-11-12 · accepted · refines D-179, D-268, D-270 · V31 · decided under D-170
- **Where.** A third way to ask in the leaves module, beside one leave and a collective leave: "סבבי יציאות". It is
  offered when there is more than one soldier to choose from and an open rotation in scope (closed ones are history,
  D-258); the rotation in scope is chosen first.
- **The plan.** A name, the rotation, the plan's days (from today or the rotation's start, whichever is later, to its
  end), the rhythm (days in, days home; `LEAVE_ROUNDS` in config starts it at 8 and 6) and groups of the rotation's
  members. Each group has its own first day home, and a new group's is proposed right after the last group's, so the
  groups take turns and the unit is never empty at once.
- **The rounds.** For each soldier, the rhythm from the group's first day home, cut to the plan's days and to the days
  the soldier serves in the rotation (a member's own dates, else the rotation's). Each group shows its rounds before
  anything is sent.
- **One command.** The plan is sent as one collective leave (D-179): a leave per soldier and round, all of them or none,
  through the same validation, permission and rule checks as any leave; only the leaves are stored (D-019). "כמאושר"
  is offered only to who may approve every soldier planned (D-013).
- **Bounds in config:** each part of the rhythm is 1 to `maxDays` days, and a plan creates at most `maxLeaves` leaves.
**Why:** commanders build the same turns by hand every rotation; the planner only writes what they would, as ordinary
leaves of one batch, so the board, the requests and the rules need nothing new.

## D-317 — Rounds that overlap stack on the timeline; a rotation's creator sees close and reopen; rotation copies stay per soldier
2026-11-12 · accepted · amends D-290 · refines D-222, D-258, D-260 · V31 · decided under D-170
- **Stacked rounds (OI-246).** A soldier's rounds that overlap are given lanes; the row's band area is split between
  the lanes, so each round is seen and pressed. Rounds that do not overlap keep the full height.
- **Close and reopen (OI-249).** The screen offers "סגירת סבב" and "פתיחה מחדש" to the rotation's creator as well as to
  who may update rotations, exactly as the command allows (D-258).
- **"סבב חדש מסבב קודם" (OI-256).** Already met by D-222's choice: a new rotation's list starts from the previous
  rotation's list, and rotation tags are copied per soldier with "כמו בסבב הקודם" on the card; nothing copies tags in
  bulk when a rotation is created. Design (b)1 says so.
**Why:** a hidden band is a hidden leave; an action the command allows must be on screen for who may run it; and the
per-soldier copy was already decided, so building a bulk copy would contradict it.

## D-318 — The unit tree reads as a list or as a chart, remembered per device; the chart takes the drawer's whole width
2026-11-12 · accepted · refines D-092, D-197 · V21 · decided under D-170
- **The switch.** Above the tree, when there are units and no form is open: "רשימה" and "תרשים", a segmented control
  (one always pressed, arrow keys between them). The list stays the default.
- **Remembered per device.** The choice is a device flag (`unitsChart`, D-197): a convenience of one screen, never data.
- **The width.** While the chart shows, the drawer is as wide as the screen from `md`; below `md` the sheet already is.
  A form, the levels section or the empty state bring the drawer back to its usual width.
**Why:** a deep tree reads as indentation in a list but as a shape in a chart; commanders draw their unit as a chart,
and a chart in a form-wide drawer would show two nodes at a time.

## D-319 — The chart's layout and its pan and zoom
2026-11-12 · accepted · V21 · decided under D-170
- **Layout (logic).** Top-down, tidy: leaves take columns in tree order, a parent is centered over its first and last
  child, each depth is a row. Lengths come from the theme's chart tokens; the chart is placed from the inline start, so
  it reads right to left.
- **Pan.** The canvas scrolls: a finger or the wheel pans it natively, and a mouse also pans by dragging the canvas's
  background; a node keeps its own presses. The canvas takes focus and scrolls by keyboard.
- **Zoom.** Buttons ("הגדלה", "הקטנה", "התאמה למסך"), Ctrl+wheel (a trackpad's pinch) and a two-finger pinch, between
  `UNIT_CHART_ZOOM.min` and `max`. A zoom keeps the point under the pointer, or the center for the buttons, still. The
  chart opens fitted, never larger than its natural size, its top in sight.
- **CSS `zoom`**, not a transform: the scroll area follows the zoomed size, so scrolling and right to left need no
  arithmetic of their own.
**Why:** native scroll gives momentum, scrollbars and keyboard for free; only pinch and Ctrl+wheel need listeners of
their own, to keep the page's zoom out of it.

## D-320 — Editing on the chart: the list's actions and permissions, no drag
2026-11-12 · accepted · refines D-092 · V21 · decided under D-170
- A node is the list's row: the name opens the unit's form for who may update it, and its menu holds the same actions
  under the same permissions (add a unit under it, up, down, move to, archive), through the same commands. Both views
  share one component for the actions and their dialogs.
- **No drag on the chart.** Moving is "move to" from the menu, or a drag in the list; a drag on the canvas pans.
- A soldier who may only read sees the chart with names and no actions (D-076).
**Why:** one set of actions in two shapes keeps the rules in one place; a drag on a pannable canvas would fight the pan,
and the list already offers it.

## D-321 — One root per organization on the server and on the device, with each soldier's days before their first unit in it
2026-11-13 · accepted · refines D-315 · A8 fixes · decided under D-170
- **The migration** (`20261113000000_single_root.sql`). An organization whose live top-level units are not exactly one
  gets a root: its own name, standing, first in order; every other live top-level unit moves under it. An archived
  top-level unit stays where it is. Each soldier gets a primary membership in the root from the day they were created
  (in the organization's time zone) to the day before their first primary membership; a live soldier with none gets one
  from that day, open. Ranges end before the first one starts, so one primary per day holds. A second run finds
  nothing to do.
- **The guard (D-280).** The move is an `UPDATE` of `parent_id`; the guard flags dropped tables and columns and
  destructive statements, not an update, so no marker and no change to the guard. The closure trigger keeps
  `unit_closure`.
- **On the device.** The local store's version 8 runs the same steps on upgrade, rather than a step added to version 7:
  a new version reaches stores already at version 7 too (D-021 parity).
**Why:** D-315's backfill added a root only where there was none and started the memberships on its own day, so an
organization with several top-level units kept them, against D-251, and earlier days showed soldiers without a unit.

## D-322 — A yes / no property filters by is, is empty and is not empty
2026-11-13 · accepted · refines D-312 · A8 fixes · decided under D-170
- A yes / no property takes "is" (yes or no), "is empty" and "is not empty", as select properties do. "Is no" stays
  `equals false`: a soldier never asked is in neither "is yes" nor "is no", and "is empty" finds them.
**Why:** "no" and "not answered" are different facts; folding one into the other would hide who still has to answer.

## D-323 — A soldier with no unit joins the root the actor sees; no wider tree is read
2026-11-13 · accepted · refines D-315 · A8 fixes · decided under D-170
- With D-321 the organization holds at most one live top-level unit, so a top-level unit among the units the actor
  sees is that root. A soldier with no unit in the window is grouped under it; the rule needs no tree beyond the
  actor's reads.
**Why:** the case OI-262 raised (other roots the actor does not see) no longer exists after D-321.

## D-324 — A link from before D-313 is read as the sort rules
2026-11-13 · accepted · extends D-313 · A8 fixes · decided under D-170
- A board key in `sort` (name, command rank, seniority, unit, days absent) from an older link is read as the board's
  one sort rule when the link names no `sorts`. Writing the sort rules drops a leftover leave column's `sort`, so the
  table's header arrow follows the newest choice.
- A "none of" or "is not" whose every value matches nobody keeps everyone, and its chip says so.
**Why:** saved and shared links keep their order; the newest choice decides, as it does in the headers.

## D-325 — The chart holds the view on a card when its width changes
2026-11-13 · accepted · refines D-319 · A8 fixes · decided under D-170
- When the chart changes width (a unit added, moved or archived), the view is held on the card in focus or under the
  last press, where it stood in the viewport; on its parent's card when that card itself moved or left.
**Why:** right to left the browser holds the scroll against the start edge and a narrow chart recenters, so the cards
in view jumped.

## D-326 — One filter model: the builder's rules; the D-131 conditions are retired
2026-11-13 · accepted · supersedes D-131's model · A8 fixes · decided under D-170
- The rules (`FilterRule`, `readRules`, `writeRules`, D-312) are the one model over the `filter` expression; the D-131
  `SoldierConditions`, `readFilter` and `writeFilter` are gone. The availability rule's population reads the rules:
  a tag category's "any of" per category and the rank's "any of"; anything else is a filter the form does not read.
**Why:** two models over one expression drift apart; the builder already covers everything the bar did.

## D-330 — A board that loads says it loads; "no board" is only for who has none
2026-11-13 · accepted · ref D-151, D-160 · A8 fixes · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- The viewport's notice "הלוח לא זמין" shows only when `useNoBoard` holds: the soldier may not view the organization
  and reads no soldier (D-151, D-160). A date window that is not there yet, while the rotations a bare link or a
  rotation link opens on still load (D-222), shows the loading notice instead.
**Why:** on the remote adapter that read can take seconds (a cold function, a deploy), and the owner of a staging
organization read "no access yet" on a board that was only loading. A wait is never a refusal.

## D-331 — Each remote call names itself in its URL, for the request logs
2026-11-13 · accepted · ref D-201, D-204 · A8 fixes · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- The remote adapter posts each call to `commands?call=<kind>.<group>.<method>` (`REMOTE.callParam`), for example
  `?call=repositories.leaves.list`. The name is all it adds: no argument, identity or token goes in the URL, and the
  server reads only the body, as before.
**Why:** the server's request logs keep the path and query but no body, so a burst of calls on staging (OI-290) could
not say which calls it made. With the name in the URL, the logs answer that without logging any data.

## D-332 — The back button leaves the current state; only an open overlay adds a history entry
2026-11-13 · accepted · amends D-023, D-092 · A8 fixes · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- **Overlays.** Opening a panel where none is open adds one history entry, marked in its state (`OVERLAY_HISTORY_KEY`).
  The back button consumes it by closing the panel. Closing it by its own button takes the entry back
  (`history.back()`), so nothing is left to replay. A panel opened by a link has no entry of its own and closes in place.
  The navigation panel, which lives outside the URL, holds an entry the same way (`useOverlayEntry`). A module chosen in
  it opens on that entry, so one back press closes the module; a choice that opens no panel takes the entry back. A
  panel that hands over to the navigation panel (`handOver`) leaves it its entry. An entry is told apart by its position
  (`__TSR_index`), which a replace keeps, and a second close before the history answers does not go back again.
- **Everything else replaces.** A change of view, window, range, filter, sort or colors replaces the entry it happens on
  (`useChangeSearch`). So does a change on an open panel's entry: switching the panel or its row, or moving the window
  under it. When the back button leaves an overlay's entry, the workspace keeps what changed there and drops only the
  panel's params (`useOverlayHistory`).
- **Leaving.** On the main screen with nothing open, the back button leaves the app.
- This changes D-023's "the back button works" for view state, and D-092's back button for panels, to the above.
  Deep links are unchanged. Menus and dialogs that live inside a component (popovers, confirmations) take part as
  D-337 sets out.
**Why:** the owner's report from the installed app on an Android phone: Back replayed every action, so a menu opened
and closed came back. A probe walked the cause: every search change pushed an entry (four week moves and a panel
opened and closed made six), and Back walked them one by one. The probe also made no remote call on any of 8 back
presses, so this is not the source of the staging bursts (OI-290).

## D-333 — UI freeze: no visual or UI change unless a fix strictly needs it
2026-11-13 · accepted · owner instruction of 2026-11-13
- Until the owner lifts it, no change to what a screen shows or how it looks: no new screens, controls, layout, copy or
  styling. A fix may touch `ui` only when the defect cannot be fixed in the layer that owns it otherwise, and then
  changes only what the fix needs.
**Why:** the owner's instruction: the product's look is settled for now, and fixes go first.
- Amended 2026-11-13, owner clarification: the freeze is on the existing screens. Nothing that exists is moved,
  restyled or reworked, so work is not redone. A feature may add the new UI components it needs (a screen, a
  module, a control, a primitive), and may make small adjustments to an existing screen where needed to fit the new
  feature in. The fix rule above is unchanged.

## D-334 — A refused read is not asked again because another view of it mounts
2026-11-13 · accepted · ref D-201, D-204 · OI-290 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- The query cache sets `retryOnMount: false` beside `retry: false`. A read that failed and holds no data stays failed
  when another component that reads it mounts; a change (`invalidateChanged`) or a command still refreshes it.
- A change drops the refused reads it touches that no view shows (TanStack loads none of them on mount, stale or
  not), so the next view reads them afresh under the change; shown ones are asked again as before.
**Why:** OI-290. TanStack Query refetches, on mount, a query that failed with no data, and that refetch puts it back to
`pending`. A view that hides a pending read's part and shows a part that reads it again once it failed therefore
mounts, refetches, hides and fails again at network speed: staging logged thousands of 82-byte answers (a refusal) at
about five a second from one owner session. The adapter's answer is final (D-204); a mount is not new information.

## D-335 — The server logs each call's name and answer code; the URL tag goes
2026-11-13 · accepted · supersedes D-331 · ref D-201 · OI-290 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- The command handler logs one line per call: `<kind>.<group>.<method>` and the answer's code (`ok` or the error
  code), as JSON. No argument, identity or token is logged. The remote adapter no longer adds `?call=` to the URL, and
  `REMOTE.callParam` is removed.
**Why:** D-331 assumed the request logs keep the query string; they do not (`function_edge_logs` records
`request.url` without it), so the tag named nothing anywhere. The function's own log does reach the logs, and it can
also say what each call answered, which is what OI-290 lacked.

## D-336 — Who serves in a rotation, and on which days, is one domain function
2026-11-13 · accepted · ref D-259, D-221 · OI-292 · spec P-3 (`docs/specs/situation-picture.md`) · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- `createRotationMembership({ units, unit_memberships, deployment_members })` in `domain` answers, for a rotation and
  a soldier, the days they serve (`daysOf`: sorted, merged spans within the rotation's dates), whether they serve on a
  day (`servesOn`) and whether the rotation lists its members (`isListed`). A listed rotation reads only its rows,
  narrowed by the member's dates (D-179); one with no rows holds the soldier's memberships, of any type, in its unit or
  below it (D-259, D-221).
- The availability rules (`inDeployment`), the command's whole-unit check (`wholeUnitSpans`), the leave-round planner
  (`rotationSoldiers`, `plannedRounds`, which cuts rounds to each stretch of membership) and the request form's
  rotation (`requestRotation`) all read it. The planner's `RoundContext.members` is the membership itself.
- A request in a whole-unit rotation answers `not_a_member` on days the soldier's memberships do not cover, as the
  command does; the form shows the command's answer, not its own.
**Why:** three copies disagreed: the client held every soldier for every day of a whole-unit rotation, so a soldier
outside its unit, or outside their membership days, was offered and passed the form, and only the submit refused the
whole plan (OI-292). One function makes the screen and the command agree, and the situation picture (P-3) reads the
same one.

## D-337 — Local menus, pickers, sheets and dialogs hold a history entry; Back closes the top one
2026-11-13 · accepted · amends D-332 · OI-291 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- **Where.** The `ui` primitives `Popover` and `ModalOverlay` wrap the react-aria overlays, unchanged on screen, and
  call `useOverlayLayer` (`logic/view-state/layers.ts`) with their open state and a close. Every menu, picker, sheet
  and confirmation dialog built on them takes part; none adds its own code. A drawer whose state lives in the URL
  (`inUrl`) adds no entry: its panel entry (D-332) is already the one Back consumes.
- **Nesting.** Each open layer pushes an overlay entry over the one it opened on, so Back closes the innermost layer
  first, one press each; after the last layer Back goes to the previous screen and then leaves the app (D-332).
- **Closing any other way** (an item, a click outside, Escape, a button) takes the layer's entry back, so nothing is
  left to replay. The take-back waits for the end of the turn: a layer that opens as another closes (a menu item that
  opens a dialog) takes over the closing layer's entry instead of going back and forth. A layer that opens while an
  entry is being left waits for the history to answer, then pushes its own.
- **Panels.** A panel opened from a layer over the main screen takes the layer's entry. A panel that closes leaves the
  entries of the layers open over it with its own (`layersAbove`, `takeLayerEntry`), and the navigation panel's entry
  stays its floor.
- **A close while the history is still answering** asks for no less: a panel closed (Escape) while the dialog over it
  is still leaving its entry leaves its own entry once the history answers. A repeat of the same close is dropped.
- **What is kept.** Leaving a layer's entry never changes what the screen shows: a change made on it (a window chosen
  in a menu, a panel's row switched) is kept on the entry below.
- **Only a popover on screen holds an entry.** A react-aria collection renders a hidden copy of its children to learn
  its items; that copy can sit under another overlay's open state (a select inside an open drawer) and shows no
  popover. `Popover` registers only once its element is attached.
**Why:** OI-291. On Android the back button went past menus and dialogs that live inside a component, out of the
screen under them. One place for every overlay keeps the rule in the layer that owns history and leaves the screens
as they are (D-333).

## D-338 — The Later features: the owner's order and conditions
2026-11-13 · accepted · ref D-272, D-333 · OI-222 · specs `docs/specs/` · owner feedback, recorded as decided (D-170)
- Order: the board calendar fix first, above every new feature (a fix, no spec); then saved views, notifications,
  rotation templates, the dashboard, missions / operations, attached memberships. Hour-level leaves stay frozen.
- Saved views ship only quiet by default: no new persistent control in the top strip, the tab bar or the chips row;
  reached only from inside the existing view sheet; nothing of it shows until a view is saved, except one save
  action in that sheet (`saved-views.md` P-6).
- The situation picture is renamed **dashboard** ("דשבורד", `docs/specs/dashboard.md`, formerly
  `situation-picture.md`, the path D-336 cites): key figures and charts, led by a fairness heat map of who is mostly
  on base and who is mostly at home; all derived, never stored, within the free tier, every figure over the rows the
  actor may read. It replaces OI-222's joint design.
- Temporary task units are renamed **missions / operations** ("משימות / מבצעים", UI word "משימה",
  `docs/specs/missions.md`): beyond the MVP, after the dashboard. Because they now precede attached memberships,
  the missions slice builds the attachment core limited to temporary hosts; the attached-memberships slice later
  opens it to standing hosts.
**Why:** the owner's review of the specs: the calendar is used daily and comes first; saved views sit in a central
place but are niche, so they must not complicate simple use; a commander reads fairness from a picture, not one
number; missions matter more than attaching to standing units.

## D-339 — The phone calendar is a month grid; another range from and to; the day report shows its breaches
2026-11-13 · accepted · refines D-174, D-211, D-193, D-194, D-268, D-296 · OI-295 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- **Calendar.** Seven columns at every width; the one-day-per-line phone list goes. From `md` a day is as before:
  heading, count and a chip per leave. Below `md` a day is one cell: its weekday letter, its number, today's pill, how
  many are out and the heat row's tone of its worst breach (D-290). No "near breach" tone: the rules have none. At
  360 px the page does not scroll sideways.
- **A plain tap on a day opens its day report** (the owner asked for a long press; a tap is what a phone's day already
  means, and a press-and-hold has no keyboard or screen reader equivalent). The cell's name is "דוח 1 של" and the full
  date; who is out and its breaches are its description. A day outside the scope's rotations is plain text (D-222).
- **Range picker.** The rotations list the latest first; the arrows still step in time. "טווח אחר" opens a dialog with
  a from and a to date, at most `DATE_WINDOW.maxDays` = 186 days, written as the `custom` window D-211 kept for older
  links (`range` absent, `from` and `to`). An empty, inverted or too long pair is refused in the dialog, not clamped.
- **Day report.** Each day shows the rules it breaks, from the same evaluation as the heat row and the calendar
  (`useDayViolations`), under its counts. The copy stays one tap away above the days and the confirmation is D-293's.
  Reasons stay behind the switch and the viewer's reads (D-194, D-102): the model has no "regular" leave type that
  would let a reason show only for the others (OI-295).
- **The table** has a one-line caption: a row is one leave in the window. **Routine** keeps no report (D-222); its band
  says that leave requests and דוח 1 open with a rotation.
**Why:** the owner's review on a phone: the calendar was a list, no whole rotation or free range could be picked, the
table did not say what it held, and the report was never seen because routine has none and nothing said so.

## D-340 — The production release is manual: the owner starts it after approving; Vercel builds `production`
2026-11-13 · accepted · amends D-280 and D-295 · OI-294 · the owner's decision of 2026-11-13 at about 08:05Z, in the
owner's own words ("ותבצע את ההתאמות ושחרר ידנית באישור שלי"), relayed by the orchestrator. Track: tooling.
- **Staging stays automatic.** Staging (D-276, D-292) still runs after every green CI on `main`.
- **Production runs only by hand.** `.github/workflows/production.yml` has no `workflow_run` trigger. It runs only on
  `workflow_dispatch` on `main`, with the owner as actor and triggering actor, after the owner approves a release. The
  owner types the production ref (`confirm_ref`) as before.
- **What it releases.** The optional input `sha` names the commit of `main` to release; empty means main's head at
  dispatch. It must be a full 40-character SHA. The run refuses it unless CI passed on it (a push run), Staging
  succeeded for it (a Staging run on `main` with that head SHA), it is on `main`, and it contains the commit production
  already holds (the branch's commit itself when it is on `main`, else its only parent): migrations only go forward,
  so a release never takes the frontend back behind the database. Its tree's `vercel.json` must enable `production`,
  since the branch's commit carries that tree. The project guard and the destructive-migration scan of D-280 are
  unchanged.
- **The frontend follows the backend.** After the db push and the function deploy succeed, the run moves the
  `production` branch the way Staging moves `staging` (D-292): `git commit-tree` with the release's tree and the release
  as its only parent, message `production: release <sha>`, pushed with `--force-with-lease` on the branch's head, then
  checked (same tree, only parent). A failed migration or function deploy stops the job before the branch moves, so
  the frontend is never ahead of the backend.
- **Vercel.** `vercel.json` sets `git.deploymentEnabled` to `{ "**": false, "main": false, "staging": true,
  "production": true }`: a merge to `main` no longer builds anything on Vercel, `staging` builds its Preview, and
  `production` builds. Vercel's Production branch must be `production` (Project Settings → Environments → Production →
  Branch Tracking); only the owner can change it (OI-294). The owner made that change on 2026-11-13 at about 08:16Z
  (confirmed by the orchestrator).
- **Permissions.** The job gets `contents: write` to push the branch; `GITHUB_TOKEN` cannot start other workflows, and
  Vercel's GitHub integration builds the push like any other.
- **Rejected.** Keeping `main` as Vercel's Production branch: every merge would ship the frontend before the owner
  approves, and before the backend it needs. A GitHub environment with required reviewers: paid for private
  repositories, and the owner chose repository-level values (D-280); the owner starting the run is the approval.
**Why:** the owner approves each production release. One manual run releases the backend and then the frontend of the
same commit that staging already ran.

## D-341 — The staging seed writes RFC UUIDs, and a db test parses every seeded row
2026-11-13 · accepted · ref D-281 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- A seeded id is `pg_temp.seed_id(org || ':seed:' || key)`: the key's md5 with the version nibble set to 4 and the
  variant nibble to 8, an RFC 9562 version-4 UUID. It stays derived from the key, so a re-run adds nothing (D-281).
- `src/data/server/seed.dbtest.ts` bootstraps an owner through the gateway, runs `scripts/seed-staging.sql` and parses
  every row of every table with the contracts. It checks the script; it does not use the seed's rows as data for
  other tests (no mock data outside tests).
- A database seeded before this decision holds ids the contracts reject. Its rows cannot be rewritten in place (the
  foreign keys are not deferrable and `leave_events` is append-only), so the seed refuses it: staging is reset, the
  owner signs in once, and the seed runs again.
- Production is not affected: migrations create ids only with `gen_random_uuid()`.
**Why:** a bare `md5(...)::uuid` carries arbitrary version and variant bits, so about seven in eight seeded ids failed
`z.uuid()`. Every read of a seeded table threw while parsing, and the call answered `internal`, so every staging
screen showed the generic error. D-281 said no test reads the seed; this one does, because only a parse catches it.

## D-342 — Version 1.0: what it is, how it is reached, and who decides to deploy it
2026-11-13 · accepted · ref D-170, D-333, D-338, D-340 · ROADMAP M7 · the owner's choices in the planning review, recorded as decided
- **Definition.** Version 1.0 is the first version that is technically ready for real use in place of the company's
  spreadsheet. Whether it is deployed as it is and improved while in use, or held for one more update, is the owner's
  decision once it is ready; reaching 1.0 does not deploy it.
- **Target user.** A company commander who is not technical understands the system at once and leaves the
  spreadsheet; the platoon commanders run it day to day (D-343).
- **Seven stages** (ROADMAP M7): defining 1.0; sorting what is left; closing the gaps; design rounds; building the
  design; acceptance testing; the release decision. The UI update is part of 1.0, and it is designed before it is
  built: D-333's freeze holds until the design rounds approve a concept.
- **The dashboard** (OI-222, `docs/specs/dashboard.md`) is a Should: the aim is to have it before real deployment, but
  1.0 does not wait for it. The design rounds already decide where it sits in the new interface concept.
- **Who maintains the system after handover** is decided at handover; acceptance testing holds that decision point.
  It needs no model change: administration is a grant (D-004) and every permission is data (D-003).
- **Release.** After acceptance testing, a go / no-go point; production is released only by the owner (D-340).
**Why:** the owner's planning review: 1.0 is a technical readiness bar, not a deployment date; the owner keeps the
choice of when the company moves to it.

## D-343 — Who operates 1.0: the platoon commanders run it, the company commander plans and controls
2026-11-13 · accepted · refines D-265, D-263 · ref D-003, D-013, D-299 · the owner's persona answers in the planning review
- **Company commander (מ"פ):** sees everything, plans and controls, and steps in only to coordinate between platoons.
  Needs the information available for planning and control (the dashboard, D-342).
- **Platoon commanders (מ"מים):** the default operators. They approve the requests of their soldiers and their own,
  coordinate, and control their platoon; they will need the dashboard too.
- **Fallback when a platoon commander is away:** the sergeant, then another acting deputy.
- **Checked against the model, no gap:** a platoon commander approving their own request is D-013 (a creator holding
  `leaves:approve` over the subject approves in one step, re-checked on the server), D-265 and D-299. An acting
  commander without standing permissions is a time-bounded access grant with `valid_from` / `valid_to` (D-003),
  managed in the grants module (V10). The design rounds make that path easy to find; no model change.
**Why:** D-265 described the roles in general; the owner placed daily operation with the platoon commanders, and
the company commander's need is a picture for planning, not approving.

## D-344 — The 1.0 sort: what 1.0 must, should and could have, and what waits
2026-11-13 · accepted · ref D-338, D-342 · the owner's picks in the planning review; where the owner made no pick, the orchestrator's recommendation stands
| Item | Priority | Note |
|------|----------|------|
| OI-117 sign-in on a real phone | Must | Android verified by the owner; the iPhone is checked in acceptance testing (the owner has none) |
| OI-230 production settings | Must | Done: the owner replaced the token; closed |
| OI-293 merges that go undeployed | Must | |
| OI-295 routine leave types | Must | D-345 |
| OI-222 dashboard | Should | D-342 |
| OI-296 the failing table in the log | Should | |
| OI-151 live changes from other devices | Should | The owner's pick |
| Notifications (Later) | Should | The owner's pick |
| OI-104 restore an archived row | Could | Archiving is protected in the design (OI-297). Built under D-370: D-371; roles, bindings and deployments: OI-320 |
| OI-111 spans other than a week | Could | The range picker is reviewed in the design rounds |
| OI-112 more filter conditions | Could | |
| OI-254, OI-255 "changed since" misses | Could | OI-254: only the mark is missed; the copy is right. Built under D-370 |
| Saved views (Later) | Could | |
| OI-102 invite links | Won't (1.0) | |
| OI-116 offline queue | Won't (1.0) | |
| Rotation templates for leave batches (Later) | Won't (1.0) | The owner's pick |
| Attached memberships, missions, simulations (Later) | Won't (1.0) | |
| Hour-level leaves (Later) | Won't (1.0) | Frozen |
- "Won't (1.0)" keeps an item open after 1.0; nothing is dropped. D-338's order still holds among the Later features.
- **Inputs to the design rounds:** whether the board stays the main screen is an open question for the concept;
  archiving must not happen by accident (OI-297); the range picker is reviewed (OI-111); the dashboard's place in the
  concept (D-342).
**Why:** the owner's sort of everything left, so that stage 3 closes only what 1.0 needs.

## D-345 — "יציאת סבב": a rotation's routine home leave, and the built-in "סבב יציאות" group
2026-11-13 · accepted · refines D-339 · ref D-102, D-112, D-194 · OI-295 · the owner's review in the planning
- **The term.** "יציאת סבב" is the soldiers' ordinary home leave in the rotation's cycle (for example 8 days on base
  and 6 at home). Nobody requests it and it needs no reason or form; a soldier may still ask to change it. It goes in
  the glossary of terms.
- **The model (the owner's).** It sits on the existing leave types and groups. Every organization has one built-in
  group, "סבב יציאות", created with the organization (with or without a setup template) and added to existing ones.
  It cannot be archived, and it always holds at least one type: its last type cannot be archived either.
- **Its types.** By default it holds one type, shown as "סבב יציאה" with no number. A platoon commander, or anyone with
  the same permission, who wants to split the routine leaves into groups of soldiers adds another type there with no
  form: it gets the next number ("סבב יציאה 1", "סבב יציאה 2", ...) and its own color. There is no upper limit.
- **Every other type** is a leave that comes from a request or a specific reason, and stays as it is today: free to
  define, group, mark and color.
- **What it changes (1.0, Must).** A leave whose type is in the built-in group never asks for a reason, and the day
  report shows reasons only for the other leaves, still within the viewer's reads and the reasons switch (D-102,
  D-194). The board draws it calmly, not as an alert, and the soldier still counts as absent.
- **No architecture change.** One marker on the group, its creation with the organization (and a data migration for
  existing ones, through the manual production workflow), two archive guards, and the "add" shortcut. The column,
  its name, whether the numbered name is stored or derived, and the contracts are decided in OI-295's slice, with
  `schema.sql` first (rule 5).
**Why:** the routine leave is the rotation itself, not an absence someone asked for; the day report and the board must
tell it apart from requested leaves without anyone defining anything. The owner named the concept and the model.

## D-346 — A row the contracts reject: the call's log line names its table and issue paths
2026-11-13 · accepted · extends D-335 · ref D-341 · OI-296 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- `parsedRow` (`src/data/local/failure.ts`) parses with `safeParse`; a failure throws `RowRejected` with the table and
  the zod issue paths (dot-joined, deduplicated). Values and issue messages are never kept: a message can quote a value.
- `asResult` still answers `{ code: 'internal' }`; the caller's contract is unchanged. The rejection is kept in a
  module `WeakMap` keyed by that error object and read with `rowRejectionOf`, so it follows the answer through a
  nested `fail(result.error)` and is gone with it. Nothing serializes it.
- The gateway puts it on `GatewayResponse.rejection`, the handler adds `table` and `paths` to the call's log line
  (`{call, code, table, paths}`), and the reply carries only `result` and `changes`.
- The local adapter keeps the rejection too, but nothing logs it in the browser: the server log is where a stored row
  is found (staging and production).
**Why:** D-341's failure showed only `internal` on every screen and a log line with the call's name, so the table and
field were found only by reproducing the call. A field on `AppError` would have sent server internals to every client
and changed the contracts for a log; a weak map beside the answer keeps the contract and loses nothing.

## D-347 — The built-in "סבב יציאות" group: a marker, stored names, fixed absences in calm colors
2026-11-13 · accepted · refines D-345 · ref D-005, D-032, D-102, D-111, D-112, D-113, D-180, D-194, D-251, D-261, D-262 · OI-295
- **The marker.** `leave_type_groups.is_rotation_leave` (false by default), with at most one per organization (a
  unique partial index). No input sets it: the group is created only with the organization, by `bootstrapOwner`, and
  by the migration for existing ones (`20261114000000_rotation_leave.sql`, and the device store's version 9).
- **The names are stored, not derived.** The group's and its types' names are user data, like the owner role's
  (D-005): the UI proposes them from the dictionary ("סבב יציאות", "סבב יציאה", "סבב יציאה 1", ...) and the owner may
  rename them like any other. Only the proposal is derived, once, when the type is added: the number is how many types
  the group already holds, archived ones too, so it never repeats. A name kept apart from its proposal would also need
  every screen, the export and the server to rebuild it; a stored name keeps one meaning for `name` everywhere.
- **The guards, in the command core (both modes, no bypass).** The built-in group is never archived (`group_builtin`).
  Its last type that is not archived is not archived (`last_rotation_type`). Its types are absences with no reason:
  `availability_effect` stays `unavailable` and `requires_reason` false, and a type neither moves into it nor out of
  it (`fixed_by_group`). A type is added to it by `createLeaveType` with its group id, as any other.
- **Calm colors.** Its types take colors from `ROTATION_LEAVE_PALETTE_KEYS` in config (blue, cyan, teal, indigo,
  purple, gray), with no alert hue (red, orange, amber, pink); the command core refuses another key. The "add" shortcut
  gives a new type the first of them no live type of the group holds, and cycles once they are all held: there is no
  upper limit on types, so "its own color" holds up to six. The first type is blue.
- **Where it shows.** The leave forms hide the reason field for such a type; the day report leaves out the reasons of
  leaves whose type is in the group (the type still shows, within the viewer's reads and the reasons switch). The board
  draws them in their calm color, and the soldier counts as absent as before. The ordinary type form offers every
  group but the built-in one; the types screen gives the built-in group an "add" button with no form.
- **Setup.** The built-in group's types come with the claim, like the root (D-251): a setup is still fresh for a
  template with only them (D-180), and the checklist's leave-types step is done once an ordinary type exists (D-262).
  The new-leave panel and the types screen no longer have a "no types yet" state: a live type always exists (D-076).
- **Export format 5:** the groups carry `is_rotation_leave`, so `EXPORT_FORMAT_VERSION` and `load_organization_export`
  move to 5, as D-257 .. D-260 did; an older file is refused by its version, not by a missing column. The migration
  puts the built-in group first and moves the groups from before down one place.
**Why:** one marker and stored names keep the model and every reader of `name` as they are (D-345: no architecture
change), while the guards keep the group whole in every mode.

## D-348 — Live changes: a committed write is broadcast on its organization's private Realtime topic
2026-11-13 · accepted · refines D-204, D-203 · OI-151 · decided under D-170
- **What is sent.** When a call succeeds, the gateway sends one Supabase Realtime broadcast per organization the call
  wrote (`realtime.send`, private, event `REMOTE.liveEvent`), on the topic named by the organization's id. The payload is
  `{origin, tables}`: the names of the tables the call changed and the calling adapter's origin id, never a row, an id
  or a person's detail. It is sent inside the request's transaction, so Realtime delivers it only on commit: a refused
  call, a read, a rollback or a retried race sends nothing. The store records which organizations each insert and
  delete touched (`RETURNING` the owner column), and forgets them when a savepoint rolls back.
- **Who hears.** A client joins the topic as a private channel; Realtime admits it only through one SELECT policy on
  `realtime.messages`: the caller's identity holds a live (not revoked) soldier account in that organization, the same
  rule as a linked session (D-008). The check is `live.hears(topic)`, a SECURITY DEFINER function in schema `live`,
  outside `public`, that answers a boolean; no table is opened to the API roles, so D-203 holds. There is no INSERT
  policy: no client sends on a topic. A revoked account stops hearing at its next join (a reconnect or a new session),
  and anything it heard named only tables it was entitled to read anyway.
- **The client.** The remote adapter follows the session it answers: linked, it listens on its organization's topic;
  otherwise it stops. Each adapter has a random origin id, sent on every call in `REMOTE.originHeader`; the gateway
  passes a well-formed one on and drops a malformed one. A message from another origin is published to the change
  feed as `{table, ids: []}` per table, so the UI invalidates exactly as for its own writes; its own message is
  skipped (its changes already came in the answer). The writer's other tabs may refresh twice; that is accepted.
  After a lost connection Realtime rejoins, and the adapter re-reads every table, since messages sent meanwhile are
  gone. A failure of the socket is silent: live changes are a convenience, reads stay correct.
- **Cost (free plan).** One message per successful write call per organization, one socket per open tab, no
  database change replication (`postgres_changes` is not used). That stays far under the free plan's 200 concurrent
  connections, 2 million messages a month and 100 messages a second. Nothing is set in the dashboard: private
  channels are authorized by the migration's policy.
- **The client library.** `@supabase/realtime-js` (exact version), loaded with a dynamic import, so it is its own
  chunk and never in the function bundle. Its `accessToken` callback is the auth provider's, refreshed on each
  heartbeat.
- **Tests.** `live.dbtest.ts` runs the migration on Postgres with a local stand-in for Supabase's `auth.uid()` and
  `realtime` schema (`scripts/db-reset.ts`, created only when missing): a write announces its tables and origin, a
  refused call and a read announce nothing, and the policy admits only a live member of the topic's organization.
  `adapter.test.ts` covers the origin header, following the session, skipping its own and malformed messages, and the
  re-read on resume. No e2e test: the e2e runs have no Realtime server.
- **Left open.** A requester whose link is still pending is not a member, so their approval shows after their next read
  (OI-299).
**Why:** a write on another device must show without a refresh, on the free plan. A broadcast of table names from the
gateway's own transaction costs one message per write, reuses the change feed the UI already invalidates by, and
needs no table, row or policy reachable by a client; replicating row changes would need RLS policies on the tables,
which D-203 rules out.
## D-349 — The command dashboard: a fixed catalogue of modules, three templates, a stored layout per person
2026-11-13 · accepted · refines D-338, D-272 · ref D-019, D-023, D-041, D-076, D-141, D-293, D-336, D-343 · OI-222 · the owner's direction of 2026-11-13; details decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- **Shape (the owner's).** The commanders' "דשבורד" is a board of modules from a fixed catalogue: big numbers, the
  fairness heat map, a presence trend against the rules' minimum, plan against actual, fairness across sub-units,
  presence per sub-unit, a distribution, home days by type, who leaves and returns soon, what waits for me, and the
  daily report's status. A commander picks one of the templates or composes a board of their own; nobody configures
  a board per commander. The heat map leads for platoon commanders; plan against actual, fairness across platoons and
  presence against required lead for the company commander.
- **Catalogue and metrics** are contracts vocabularies (`DASHBOARD_MODULE_IDS`, `DASHBOARD_METRIC_IDS`); each module's
  derivation, inputs and empty states are in `docs/specs/dashboard.md`. A module the actor cannot read, or with
  nothing to show for the scope, is not drawn and not offered (D-076).
- **Templates** are config (`DASHBOARD_TEMPLATES`: "ניהול יציאות", "תכנון ובקרה", "דוח יומי"), not data. The default
  is derived from the scope: "תכנון ובקרה" when the unit has two or more direct sub-units with readable rows, else
  "ניהול יציאות".
- **Stored:** only the choice, per person, in `soldier_preferences.preferences.dashboard`: `null` (the default), a
  template, or a custom list of at most 20 unique modules. Unknown or repeated items are dropped on read and refused
  on write. The scope (unit, span, "כולל מתוכנן") lives in the URL (D-023). Every figure is derived (D-019).
- **Editing** in place: move up, move down, remove, add, drag on desktop; each change saves at once; "חזרה לתבנית"
  resets.
- **Plan against actual:** the plan is the leaves as they stood at the start of the span's first day, rebuilt from
  `leave_events` (`leaveAsOf`); `leave_events.list` gains a span query under the thread's read policy, loaded only
  for the plan modules.
- **Permissions:** every aggregate is over the rows the actor may read; no module reveals a hidden soldier. Charts are
  CSS and inline SVG on theme tokens, no chart library; free tier, all on the client.
**Why:** the owner asked for charts for the platoon commanders, the company commander and the report owner, without
configuration per person. A fixed catalogue keeps every module defined and tested; templates give a ready board; a
stored choice, not stored figures, keeps D-019.

## D-350 — "הסבב שלי": a fixed personal board on top of "שלי" for every soldier
2026-11-13 · accepted · refines D-265 · ref D-253, D-336, D-345 · OI-222 · the owner's direction of 2026-11-13; details decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- Every soldier, commanders included, sees at the top of "שלי" (not the profile, D-253) their current rotation: base
  days and home days so far, each against the planned total with a completion rate and the rotation's total days;
  open requests and the share of decided requests approved; the next leave; the served days left.
- **Definitions:** served days are `daysOf` (D-336); planned home days are served days under an approved
  `unavailable` leave, future included; a request is a leave the soldier created, outside the built-in "סבב יציאות"
  group (D-345); cancelled requests are left out of the rate. A rotation with an open end shows "so far" only.
- Fixed and derived: nothing configured, nothing stored. No comparison with other soldiers. Without a rotation, or
  without reading one's own memberships, the section is not drawn.
**Why:** the owner asked for a small personal picture for every soldier. Keeping it fixed and self-only needs no
settings and leaks nothing.

## D-351 — Phone notifications are Web Push with VAPID; browser installs are rows of `push_subscriptions`
2026-11-13 · accepted · refines D-044, D-076, D-203 · decided under D-170 (spec P-1, P-4)
- **The channel.** Phone notifications are Web Push (RFC 8030) with VAPID (RFC 8292) and encrypted payloads
  (RFC 8291), sent by the `commands` function. Browsers deliver through their own push services at no cost, and those
  services see no content. No email, SMS or paid service. The server encrypts with `@negrel/webpush` (JSR, WebCrypto
  only, exact version), so the function bundle needs no Node polyfills.
- **The table.** `push_subscriptions` holds one row per browser install that agreed: `endpoint` (https only, at most
  2048), the browser's `p256dh` key and `auth` secret (base64url), the soldier, `created_at`. The endpoint is unique:
  it is the browser's own key for the install. The row's id is generated by the server, an exception to D-044,
  because the caller never reads a row back or names one: every command names the endpoint.
- **The endpoint.** `PushEndpoint` accepts an https URL on a push service the browsers use, and nothing else:
  `fcm.googleapis.com` (Chrome, Android, Opera, Samsung), `updates.push.services.mozilla.com` (Firefox), any host
  under `push.apple.com` (Safari) and any host under `notify.windows.com` (Edge on Windows), the contract's vocabulary
  `PUSH_SERVICE_HOSTS`, exact hosts and parent domains apart. The server posts to the stored endpoint with its VAPID
  signature, so an endpoint the caller chooses would let any linked soldier make the server call any https address
  (server-side request forgery); the command refuses it with `invalid_input`. A browser that answers with another
  host is offered no switch: the app takes the subscription back (D-356). A new push service is one line in the
  vocabulary.
- **Device data.** The rows are not organization data: there is no repository, they are never exported or imported,
  and they are deleted, not archived (D-017 does not apply). RLS is on with no policy and no privilege for the API
  roles (D-203): only the gateway reads and writes them.
- **Commands.** `notifications.subscribe` upserts by endpoint for the signed-in soldier; an endpoint stored for
  another soldier moves to the caller (a shared device changed hands). `notifications.unsubscribe` is idempotent: a
  missing row is success, another soldier's endpoint answers `not_found` (D-046). Both need a linked, active
  account and no permission resource, as `updateMyPreferences`. They publish no change: nothing on screen reads the
  rows.
- **The local adapter** stores the rows under the same contract tests and sends nothing (D-076): nothing on screen
  depends on a push arriving.
- **Keys.** The VAPID public key reaches the client as `VITE_PUSH_PUBLIC_KEY`; the private key and the subject (the
  app's own https URL, no email) are the function secrets `PUSH_VAPID_PRIVATE_KEY` and `PUSH_VAPID_SUBJECT`.
  Without the public key the profile shows no notification control; without the secrets the server sends nothing
  and logs it once per instance (D-354).
**Why:** a soldier must learn an answer without opening the app, on free plans only. Web Push is the one channel
every phone browser has, free and encrypted end to end; the endpoint is the only stable name an install has.

## D-352 — In-app updates on "שלי" are derived from the events and the shared comments; only the seen time is stored
2026-11-13 · accepted · refines D-019, D-252, D-121 · decided under D-170 (spec P-2)
- **What is news.** An update is a `leave_events` row on one of my leaves, by someone else, of type `created`,
  `updated`, `rescheduled`, `approved`, `rejected`, `cancelled` or `reopened`; or a shared comment by someone else on
  one of my leaves, not archived. Internal comments never are. The domain's `updatesFor` decides it.
- **The window.** Updates of the last `NOTIFICATIONS.updatesDays` days (30), newest first.
- **Unread** is `created_at > updates_seen_at`; NULL reads as "everything in the window is unread". Opening the
  section sets `updates_seen_at` to the newest shown update's `created_at`, never to "now", so an update that
  arrives meanwhile stays unread. The time is a key of `soldier_preferences.preferences` (default NULL), written by
  `updateMyPreferences` with its version check, so no new command exists.
- **The read.** `LeaveFeedQuery {soldier_id, since}` on the `leave_events` and `leave_comments` repositories: the
  soldier's leaves the actor can see, then their threads, filtered by time, newest first. The policy filters it as
  any read. The store port answers only equality lookups, so the threads are read per leave by the `leave_id`
  index; a soldier holds tens of leaves, which is cheap. Nothing is stored: not the list, not the count.
- **The count.** One badge on the שלי destination: the unread updates. Commanders get no second count: בקשות
  already shows what awaits them (D-252, D-255). Unread lines are bold; there is no "new" label.
**Why:** the events already say what happened, by whom and when; storing a list or a count would duplicate them
(D-019). The seen time is the one fact that is the soldier's own.

## D-353 — The service worker is built with `injectManifest` in `app`, and holds the push handlers
2026-11-13 · accepted · refines D-183 · decided under D-170 (spec P-3)
- The worker moves from `generateSW` to `injectManifest`. Its source lives in `src/app/`, so its texts come from
  `@i18n` and its payload schema from `@contracts`. The precache list, `navigateFallback`, the network-only paths
  and the update flow of D-183 are kept as they were: a new version still waits for the soldier.
- `push` parses `PushPayload` and shows one notification: the title is the app's name, the body the `i18n` text of
  its kind, the `tag` the leave id (or `awaiting_me`), so a newer notification replaces an older one about the same
  thing. A payload that does not parse shows nothing.
- `notificationclick` focuses an open window of the app and navigates it, or opens one, at the leave details URL; an
  `awaiting_me` with a count above 1 opens בקשות instead. Signed out, the app's sign-in comes first, then that URL.
- The worker posts no message to the windows: live changes (D-348) already refresh an open app.
**Why:** a push can only be shown by the worker, and its words must come from the one Hebrew table; the update flow
the soldiers know stays as it is.

## D-354 — Push dispatch runs after the commit, best effort, from the gateway only
2026-11-13 · accepted · refines D-201 · decided under D-170 (spec P-5)
- **The seam.** The gateway takes an optional `afterCommit({ identity, changes })`: who called, and what the call wrote. It runs only when the call succeeded, after the
  transaction committed and outside the retry loop, inside `EdgeRuntime.waitUntil` where it exists, so the answer is
  not delayed and a push failure never changes a result. A refused or rolled back call sends nothing.
- **The work.** Dispatch re-reads, in one read, the leave events and comments the changes name, asks the domain who
  gets what (D-355), reads those soldiers' preferences and subscriptions, and sends through a `PushSender` port. The
  function wires `@negrel/webpush` behind it; tests use a fake.
- **Limits.** At most `NOTIFICATIONS.maxPushesPerCommand` (150) pushes per call, to stay inside the free plan's CPU
  per invocation; recipients beyond it are skipped and logged, and still see the in-app count. A 404 or 410 from a
  push service deletes that row in its own short transaction; other errors are logged and ignored. No outbox and no
  retry: a missed push is covered by the in-app count.
- **Missing secrets** mean no dispatch, logged once per instance; commands are unaffected.
**Why:** a push must never slow or fail a command, and the free plan has no queue. After the commit, the recipients
read the data the command actually wrote.

## D-355 — Who gets a push: one push per recipient per command, decided by the policy at send time
2026-11-13 · accepted · refines D-012, D-013 · decided under D-170 (spec P-6)
- `awaiting_me`: a leave created `pending` (create, createMany, createBatch, duplicate) goes to every soldier with a
  live account who holds `leaves:approve` over its soldier today, by the same policy the inbox uses.
- `my_request`: to the leave's soldier, for a leave created `approved` by someone else, a transition to approved,
  rejected or cancelled, a reopen, a reschedule, and a shared comment added. A details-only `updated` event sends
  nothing, and neither does an edited comment.
- Never the actor, and `awaiting_me` never to the leave's own soldier. A recipient gets a kind only when their
  preference for it is on (D-358) and they have a subscription.
- Several leaves for one recipient in one call collapse into one push with a count; the payload describes the
  first. The domain's `pushRecipients` decides it, pure; the policy gains `holdersOf(context, permission, target)`,
  which `accessManagers` now uses, so there is one model of who holds what.
**Why:** a commander sent thirty requests at once wants one notification, and nobody may be told about a leave they
cannot open; the policy that guards the reads is the only source of who can.

## D-356 — The screens: "עדכונים" on שלי with its badge, and the "התראות" group in the profile
2026-11-13 · accepted · refines D-253, D-076, D-184 · decided under D-170
- **שלי** opens with the "עדכונים" section above the soldier's own requests: one line per update (who, what, the
  dates, a relative time), tapping opens the leave details. Empty, "אין עדכונים חדשים". Opening the section marks
  the updates seen (D-352). The destination shows the unread count with the same badge as בקשות.
- **The profile's "התראות" group** exists only where the browser has `PushManager` and the build has the public key
  (D-076). A switch "התראות במכשיר הזה": on asks the browser's permission, then subscribes; off unsubscribes the
  browser, then the server. While it is on, the kinds as checkboxes; "בקשות שממתינות לאישור שלי" only for who holds
  `leaves:approve` anywhere. A permission the browser denied disables the switch with the hint. On iOS outside the
  installed app the switch is replaced by the install hint and the existing install action (D-184).
- "Subscribed on this device" is asked of the browser's `PushManager.getSubscription()` each time, never stored.
**Why:** a soldier looks for news on their own page, and for device settings in their own menu (D-253).

## D-357 — A push payload carries facts only: no leave type, reason, comment or personal id
2026-11-13 · accepted · decided under D-170 (spec P-7)
- `PushPayload` (contracts, parsed on both sides): `kind`, `leave_id`, `count`, `start_date`, `end_date`, and
  `outcome` for `my_request` (`created`, `approved`, `rejected`, `cancelled`, `rescheduled`, `reopened`, `comment`)
  or `soldier_name` for `awaiting_me`, which only the soldier's approver gets.
- The payload holds no words: the worker turns it into Hebrew from `i18n`. A lock screen is public, so nothing a
  passer-by should not read is ever in it.
**Why:** the push services see only ciphertext, but the phone's lock screen does not; facts and a name the recipient
already sees are enough to decide whether to open the app.

## D-358 — Notifications are on per device and chosen per person; sign-out, revoke and archive end them
2026-11-13 · accepted · refines D-121, D-181, D-163 · decided under D-170 (spec P-8)
- A device is subscribed only after its soldier turned the switch on there; never by default.
- Which kinds the soldier wants is `preferences.notifications {my_request, awaiting_me}`, both on by default, for
  every device they subscribed.
- Sign-out unsubscribes this device first (best effort), then signs out.
- `accounts.revokeLink` and archiving a soldier delete every subscription of that soldier in the same transaction.
**Why:** a shared tablet must be able to stay silent, and a soldier who lost the account must stop getting pushes
at once, on every device.

## D-359 — The app's own service worker shows the notifications, and `app` and `i18n` may share a commit
2026-11-13 · accepted · extends D-183, D-356, D-357; extends D-025, D-075 · decided under D-170
- The service worker is `src/app/worker/sw.ts`, built by vite-plugin-pwa's `injectManifest`. It keeps D-183's work
  (precache, the navigation fallback with the network-only paths, `SKIP_WAITING` for the update prompt) and adds
  `push` and `notificationclick`.
- A push becomes a notification in the worker, from `i18n` and the payload only (D-357). The title is the app's
  name (the staging name on staging). The body is the outcome and the leave's days, absolute (`8–14 בנוב׳`), never
  relative: a notification may be read days later. Several leaves of one command read `<count> <words>`, about the
  first leave for `my_request`, and send who approves to the inbox under the one tag `awaiting_me`.
- One tag per leave, so a newer push about it replaces the older one. A tap closes it, brings an open window of
  the app forward and opens the leave there, or opens a new window.
- A payload the contract refuses shows nothing. The open app gets no message from the worker: live changes
  already refresh it (D-354).
- The worker cannot import `ui` (it loads CSS), so it formats days itself with `@config`'s `DATE_FORMATS`, like
  `ui/patterns/dates.ts`.
- `app` and `i18n` may share one commit, like `i18n` and `ui`: the worker is the first `app` code with texts of
  its own, and the i18n check refuses keys that nothing reads.
**Why:** the notification must say what happened without opening the app, in the app's language, and the worker
is the only code running when it arrives.

## D-360 — The dashboard is built now, for 1.0, as an R3 item under OI-222
2026-11-13 · accepted · amends D-344, D-342 · ref D-338, D-349, D-350 · OI-222 · the owner's approval of 2026-11-13 ("מבחינתי לגמרי ללכת על זה")
- D-344 sorted the dashboard (OI-222) as a Should for 1.0 and left when to build it to the owner; the owner approved
  building it now. It is built in stage R3 ("Closing the gaps"), as the other Should items are, under OI-222, with no
  V-number of its own, from `docs/specs/dashboard.md` (D-349, D-350).
- D-342 leaves the dashboard's place in the new interface to the design rounds (R4). It is built where the spec puts
  it, a work module in the presence group and "הסבב שלי" on top of "שלי"; R4 may still move it, and the move is a
  design-round change, not a rebuild.
**Why:** the owner asked for it before the design rounds, and the spec is complete, so nothing waits for R4 but the
dashboard's place on screen.

## D-361 — The stored board reads leniently and writes strictly; the plan reads its own leaves' events
2026-11-13 · accepted · refines D-349 · ref D-041, D-076, D-373 · OI-222 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- `SoldierPreferences.dashboard` has two schemas. The read one drops a custom list's unknown and repeated items and
  keeps the first 20; a layout that no longer parses at all (a removed template) reads as `null`, so the default
  applies and the rest of the preferences still parse. The write one, `StrictSoldierPreferences`, which
  `updateMyPreferences` takes, refuses the same items instead of repairing them.
- The plan modules replay the events of the rotation's leaves of the board's rows that the actor reads, through
  D-373's `LeaveEventsQuery { leave_ids, after_seq: 0 }`, listing those leaves' ids; no rotation-specific query.
  With no such leaves there is no read and nothing to replay.
**Why:** a vocabulary change must never lock a person out of their preferences (D-041), while a write that names
what does not exist is a client bug to refuse. The board already holds the leaves it counts, so listing their ids
reuses the one event query and its read policy instead of adding a second shape.

## D-362 — The dashboard's build choices: CSS charts with hidden tables, who opens it, what each card counts, and what waits
2026-11-14 · accepted · refines D-349, D-350 · ref D-076, D-195, D-196, D-360, D-361 · OI-222 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- **Charts.** No chart library: the bars, the histogram and the trend are CSS on theme tokens (`ui/primitives/charts.tsx`),
  and each chart carries its figures as a visually hidden table, so a screen reader and axe read numbers, not shapes.
  The heat map's steps are one blue, light to dark, by the share of a week at home, and each step also has a dotted
  pattern, sparse to dense, so the steps read without color. The histogram's bins are whole days, so a narrow spread
  draws fewer than six bins.
- **Who opens it.** The dashboard opens for whoever holds `leaves:view` over at least one unit, at unit or organization
  scope (the new `some_unit` policy target); a scope of one soldier, the holder or a named one, is not a unit. Any unit
  scope opens it, as the spec says. The unit picker shows only with more than one unit, and lists only units the actor
  reads whole: a unit is offered when no soldier of it in the span is known to the actor but unreadable.
- **The screen.** It is the first item of the presence group in "ניהול יחידה", and a rotation's row in "סבבים" has
  "דשבורד" in its actions, which opens it on that rotation. The span picker is the board's `WindowNavigator`. The span
  line names the rotation and its dates, or the routine range. In edit mode, modules that the scope hides still show,
  marked, so they can be removed. Leaving the actor's own list, by a template or by "חזרה לתבנית", asks first.
- **What the cards do.** The heat map copies as text and as an image with the day report's `CopyActions`; the image
  takes its file name from `DAY_REPORT.image`. A trend bar opens דוח 1 on its day only where that day can be reported.
  "סטטוס דוח 1" is one button that opens the report, plus the list of units and their state. The stat card's metric is
  chosen from a submenu of "הוספת רכיב". "תכנון מול ביצוע" counts the changes from the leaves' history and says how many
  requests in the span have no history to compare ("בקשות ללא היסטוריה"), rather than guessing their plan.
- **"הסבב שלי".** The requests card is pressable only while there are open requests, and brings them into view.
- **What waits.** Reordering by dragging on a desktop (OI-310), opening a soldier or a week from the heat map (OI-311),
  and the report status showing tomorrow after the cut-over hour (OI-312). The arrows keep the order changeable meanwhile.
**Why:** CSS bars on the theme keep the charts in the design system, in both themes and in RTL, with no library to
learn or ship; the hidden tables make them readable. Opening by unit scope keeps a commander's module from a soldier who
reads only themself. A note on what cannot be counted is more honest than a figure that pretends.

## D-370 — The 1.0 Could items are built while the owner is away
2026-11-13 · accepted · ref D-170, D-344 · the owner's instruction of 2026-11-13
- While the owner is unavailable, the Could items of D-344 are built without waiting for a review: each as its own
  pull request, green in CI and left unmerged for the orchestrator. The choices they need are decided and recorded
  under D-170.
- D-344's rows for the items built this way say so and name their decisions.
**Why:** the owner asked that the remaining 1.0 work not wait on them; recording it keeps the trail of who decided what.

## D-371 — Restoring an archived row: one `restore` command per reference entity, checked like a write
2026-11-13 · accepted · refines D-098 · ref D-012, D-046, D-076, D-088, D-095, D-152, D-251 · OI-104 · decided under the owner's autonomy instruction (D-370, D-170)
- **What is restorable.** Unit levels, units, command ranks, soldiers, tag categories, tags, leave type groups, leave
  types, property definitions and availability rules each get `restore`, input `{id, expected_version}`. Roles, rank
  role bindings and deployments are not restorable yet (OI-320): each needs its own rules about what it gives back.
- **Same checks as a write.** The permission is the entity's `delete` on the row's target, as for archive. A live row
  is refused with `not_archived`; a version mismatch is `stale_version`; the version and `updated_*` are bumped (D-012).
  Every reference the row holds must be live and visible again: a unit's parent and level, and only one live root
  (D-251); a soldier's rank, the units of current and future placements, and the pairs of the soldier's active grants
  of live roles, which the actor must hold (D-156), and after the write the actor still passes D-157 on the soldier;
  a tag's category, and its name free among live tags (`uq_tags_name`); a leave type's group; a rule's scope, level,
  category and rotation. A reference that is archived refuses with `reference_archived` on its field; the actor
  restores it first.
- **The personal id.** An archived soldier keeps their number (D-098, D-152), so restoring gives it back. The unique
  check still runs, defensively: a clash refuses with `already_exists` on `personal_id`.
- **Position.** `sort_order` is kept: a restored row comes back where it was among its siblings. A gap or a tie with a
  row added meanwhile is ordered by id (`bySortOrder`) and settled by the next reorder.
- **The UI is quiet.** At the end of each list, a collapsed "בארכיון (N)" disclosure, drawn only when N > 0 and the
  actor may restore (D-076). Archived rows are dimmed, each with a small "החזרה" action and a confirmation that names
  the row. The archive entry points themselves are unchanged (OI-297). A refused restore says why in the dialog:
  an archived reference ("restore it first"), a missing one, a taken name or number, or a second root; anything else
  shows the common failure text.
- **The archive confirmations** no longer say there is no way back. A soldier's still says the personal id stays
  taken until the soldier is restored. D-098 stands otherwise.
- No schema change: `archived_at` back to NULL is the whole state change.
**Why:** OI-104. A mistaken archive was permanent, and an archived soldier's number could not be used again. A restore
that runs every check of a write cannot bring back a row into a state a write would refuse.

## D-373 — "Changed since" by a commit-ordered change number: leave events, memberships and `seen_seq`

2026-11-14 · accepted · refines D-293 · closes OI-254 and OI-255 · decided under the owner's autonomy instruction (D-170)

- **The gaps.** D-293 compared `leaves.updated_at` with `confirmed_at`. It missed a leave moved wholly off the day ±1
  (its current dates no longer touch the day), a soldier moved into or out of the unit (no leave changes), and a leave
  transaction that began before the confirmer's read and committed after it (its `updated_at` is older than what the
  client saw).
- **A change number per organization.** `change_counters` holds one row per organization, `last_seq`, the last number
  handed out. Every leave write (each `leave_events` row) and every membership write takes the next number inside its
  own transaction, by reading and writing that row, and stamps it: `leave_events.change_seq`, and
  `unit_memberships.change_seq` (the number of its last write). Writers of one organization all write that one row,
  so under the gateway's SERIALIZABLE transaction (D-201) two of them never interleave: the later one waits or fails
  with 40001 and is retried, as any conflict is. A number is therefore visible to a reader only once every smaller one
  is: the order of the numbers is the order of the commits. IndexedDB serializes its `rw` transactions by itself.
  A Postgres sequence was not used: it hands numbers out in start order, not commit order, which is OI-255 again.
- **The counter is not data a reader derives.** It is a serialization point, so it is stored. It is not exported;
  the loader sets it to the largest number it loads. Any member reads it (`change_counters.current`): it says how many
  changes there were, nothing about them.
- **A confirmation holds from a number.** The client reads the counter first, then the confirmations, the leave events
  after the smallest `seen_seq` among them, the leaves of those events, and the memberships. The confirm command takes
  `seen_seq`, the counter read before the report's leaves; `confirmed_at` is now. Every change numbered at or below it
  had committed before that read, so the report shown already holds it. A change between the reads shows as changed
  until the next read: a false positive, never a false negative. The command refuses a `seen_seq` above the
  organization's counter (`seen_seq`, `too_big`): no read could have seen it.
- **Changed since.** A confirmed section reads "changed since" when, after its `seen_seq`:
  - a leave event of a soldier in the section was written, for a leave whose dates touched the day before through the
    day after (D-193) in any state since: its current dates, and each earlier pair read back through the events'
    `changes` before-values of `start_date` and `end_date`. A leave with writes newer than the events read counts as
    changed until the next read; or
  - a membership in the section's unit was written that starts on or before the day. A membership corrected in the
    past also counts: the rule leans to a false positive.
- **Existing rows.** The migration and the local upgrade number the existing events per organization by
  (`created_at`, `id`) from 1, with the append-only trigger (D-202) set aside for that one update; events have no
  `version`, so D-012 does not apply. Memberships start at 0 by the column default, with no write and no `version`
  bump: D-293 never caught a membership change, so none is lost. A confirmation's `seen_seq` is the largest event
  number of its organization created at or before its `confirmed_at`, which is the D-293 answer, as a leave's
  `updated_at` is the time of its last event. The counter starts at the largest event number, or 0.
- **The reads.** `leave_events.list` takes `LeaveEventsQuery` `{ leave_ids, after_seq }`: the events numbered after
  `after_seq` of the visible leaves, of the listed ones or (NULL) of every one, ordered by number. A listed leave the
  actor may not see answers `not_found` (D-046), as the thread did; the thread reads `{ leave_ids: [id], after_seq: 0 }`.
  `LeaveQuery` takes `ids` (NULL = any), so the client reads the current state of the changed leaves.
- **Export format 6.** Events and memberships carry `change_seq`, confirmations `seen_seq`. The loader takes format 5
  too, and numbers its rows as the migration does.
**Why:** a number the database orders by commit is the only stamp a reader can compare with what it read; times
cannot be, and a leave's current dates cannot say where it was.

## D-380 — Typed filter conditions: text, number, date and reference properties
2026-11-13 · accepted · refines D-177 · extends D-312 · OI-112 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- The rule builder offers every soldier property, not only select and yes / no ones. Operators by data type:
  - **text:** "מכיל", "הוא", "אינו", "ריק", "לא ריק".
  - **number:** "הוא", "אינו", greater / at least / less / at most, "ריק", "לא ריק".
  - **date:** "הוא", "אינו", "לפני", "עד", "אחרי", "החל מ", "ריק", "לא ריק".
  - **select, multi-select, soldier and unit references:** "אחד מ", "אף אחד מ", "ריק", "לא ריק", over the live
    options, soldiers (by full name) or units (by name). A field with no choices is not offered.
- A typed value is a `compare` rule: `equals`, `not_equals`, `contains` or an ordering operator over one value.
  Dates are compared as calendar dates; "לפני" is `less_than`, "עד" `less_or_equal`, and so on. A rule without a
  value writes nothing and lives only in the open builder (D-312).
- Text and numbers are written when the field is left, Enter is pressed or the builder closes, not on every
  keystroke: no debounce constant, no history step per letter. A number is a plain decimal (`-2.5`, not `1e3` or
  `0x1A`); other text is marked invalid and writes nothing. A date is written when it changes.
- A rule the builder would not write back unchanged (a hand-written link's `equals true` on a text property, a number
  compared with a string), or one over the other entity's property, is a kept "other" row: editing another row never
  changes it. A soldier or unit reference outside the live lists still names a stored value, so a "none of" over it
  never reads as keeping everyone (OI-264).
- A unit property is offered beside the soldier ones, its name followed by "(של היחידה)", and reads as D-381 says.
**Why:** OI-112. One operator set per data type keeps the builder predictable; writing on leave keeps the URL and
the history clean.

## D-381 — A unit property condition reads the soldier's primary unit that day
2026-11-13 · accepted · refines D-067 · OI-112 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- A filter's property node over a unit definition reads the property of the soldier's primary unit on the evaluated
  day; a soldier with no unit that day has no value (so "ריק" holds). Validation accepts soldier and unit
  definitions; a leave definition, or a missing one, is still an issue and matches nobody.
- The same evaluation serves the board filter and availability-rule populations (D-031). Nothing relied on the old
  "a unit property matches nobody" behavior beyond its own test and the validation.
**Why:** a unit's properties (D-016) describe its soldiers' place; reading them through the day's membership keeps
filters dated as everything else in them is (D-029).

## D-382 — Leave property conditions are leave conditions
2026-11-13 · accepted · extends D-132 · refines D-326 · OI-112 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- A leave property condition selects the leaves the board draws, beside the status and type conditions (D-132); it
  selects no soldier. It lives in the `leaves` search param as `properties`: property nodes, each alone or under
  `not` for "none of", all of which must hold ("וגם" only). The operators are D-380's.
- In the builder its rows come after the leave status and type rows. Choosing a leave property in a soldier row
  moves the row among the leave conditions. Each condition is a chip; one the builder does not read shows as "other"
  and can only be removed.
- Like the status and type conditions, it changes what is drawn, not availability (D-133).
**Why:** D-326 keeps one soldier rule model; a leave's properties describe leaves, so they extend the leave
conditions rather than the soldier rules.

## D-383 — The range picker offers two and four weeks
2026-11-13 · accepted · extends D-211 · OI-111 · decided under the owner's autonomy instruction of 2026-11-11 (D-170)
- `range` gains `two_weeks` and `four_weeks`, between the week and the month. Like a week, each starts on the week of
  its anchor (`FIRST_DAY_OF_WEEK`) and holds whole weeks: `WEEK_SPANS` in config gives 1, 2 and 4 weeks of
  `DATE_WINDOW.days`. The arrows step by the span's own length; "Today" and a change of kind behave as for a week.
- The picker lists them as "שבועיים" and "ארבעה שבועות"; the arrows say "השבועיים הבאים", "ארבעת השבועות הבאים" and
  their past forms. Nothing else in the picker changes: its redesign stays with the design rounds (R4).
**Why:** OI-111 asked for two and four weeks for the list and the table. Whole weeks keep every span aligned with the
week the board already shows, and one table of spans keeps the step and the span the same number.

## D-384 — Saved views: personal, in the preferences, each kept param as the URL holds it
2026-11-13 · accepted · refines D-023, D-041 · docs/specs/saved-views.md P-1, P-2, P-5 · approved by the owner on 2026-11-13; details decided under D-170
- A saved view is the soldier's own: `soldier_preferences.preferences.saved_views` (id, name, query), so it follows
  them to every device. No table, no column, no permission resource. Shared unit views would be a later feature.
- It keeps `view`, `filter`, `sorts`, `sort` and `order` (only while the view is the table), `leaves`, `missing`,
  `colors` and `range` (the kind, without its anchor). Never `from`, `to`, `rotation`, `day`, `until`, `panel`,
  `entity`, `parent` or `draft`: a view is relative to the day it opens.
- **Stored form:** each kept param's value as the router holds it, serialized as JSON, so applying a view goes
  through the same URL parsers as a link (D-023) and nothing else parses it.
- **Limits:** at most 12 views, a name of 1–40 characters, unique per soldier (`duplicate_item` on the second, path
  `saved_views[i].name`), each value at most 4000 characters. A param name the contract does not keep is dropped on
  read. The limits and the param list live in `contracts` beside the row's schema, not in `config` as the spec
  proposed: they are the stored row's contract, and `contracts` imports nothing (D-020). `logic` maps the list to
  `SEARCH_PARAMS`.
**Why:** personal views need no permission and no new storage; storing the URL's own values keeps one parser.

## D-385 — Applying a saved view replaces the board's state; what no longer parses is dropped and reported
2026-11-13 · accepted · refines D-332 · spec P-3, P-4
- Applying sets exactly the view's params and clears every other view-state param (`from`, `rotation`, ...), in
  the current history entry (replace, D-332); the sheet then closes, which pops its own overlay entry.
- A stored value that `WorkspaceSearch` no longer reads is **dropped** and the soldier is told so, with "עדכון
  התצוגה", which saves the view without it. A value that parses but names something archived or out of reach is
  not dropped: the board shows it as it shows the same link (an unavailable chip, D-326), so a view and a link
  never differ.
- A view the device does not offer (the table on a phone, D-290) falls back to the device's default without a
  notice: it is the device, not the view.
- **Current view:** the board shows a saved view when its captured params equal the view's, compared as parsed
  values, so param order and `from` never matter. It is marked only inside the sheet (D-387).
**Why:** a view behaves exactly like a link; a soldier learns about a broken part instead of meeting a failure.

## D-386 — The start view: a bare open of the board starts on it; a link with params wins
2026-11-13 · accepted · refines D-265 · spec P-3
- One saved view may be the start view (`start_view_id`). A start view no longer saved reads as NULL, never a
  failure; deleting it clears it.
- It applies once, on an open of `/` with no view-state param, after home chose the board (D-265 still decides the
  board or "שלי"), and only once the preferences are read; it replaces the URL. A link with any view-state param
  always wins. A soldier landing on "שלי" never meets it.
- A part of it that no longer reads is left out without a notice (unlike opening it in the sheet, D-385): the
  board opens before the soldier asked anything, and the sheet tells them when they next open the view there.
**Why:** "my morning view" in one open, without changing what a link means.

## D-387 — Saved views live only inside the view sheet, quiet until the first save
2026-11-13 · accepted · extends D-311 · spec P-6 (the owner's condition of 2026-11-13)
- Nothing on the board, the top strip, the tab bar or the chips row. In the view sheet, beside focus mode, one
  action row "שמירת התצוגה הנוכחית", shown while the board matches no saved view; at 12 views it says so and opens
  the manage list instead.
- Once a view is saved, the sheet's first row "התצוגות שלי" holds one card per view (name, the view's icon, the range
  kind and the condition count), the start view marked "פתיחה", the current one selected; and "ניהול התצוגות":
  rename, move up and down, delete (confirmed), and the start view (with "ללא" first).
- The spec's "שמירת השינויים" (overwrite the view left by a change) is not built yet (OI-331).
- Shown only to who has the board (D-076, D-265).
- The save dialog suggests "view · range kind" as the name; no "saved" toast: the new card, selected as current,
  is the feedback. The manage list replaces the sheet's body, with "חזרה לתצוגות" above it. A view whose stored
  part no longer reads opens without it, and a workspace toast says so and offers to save it cleaned.
**Why:** the owner approved the feature on the condition that it never burdens simple everyday use.

## D-388 — A preference change from a function of the stored row, retried once over another device's save
2026-11-13 · accepted · refines D-187
- `useUpdateMyPreferences` also takes a function of the stored preferences. A change given that way is computed
  over the row as stored; on `stale_version` the row is read again and the change computed once more, so an edit on
  another device survives (two saves from two devices both land). A plain value keeps D-187: the choice is shown
  over the stored row and made again.
- The notification switches and the updates' seen time (D-358, D-352) are such functions too, so they get the retry.
- Saved views show their change at once, over the stored row it was made on only: once the row moves on (the save
  landed, or another device saved), the stored row is shown, so a change never shows twice. They roll it back when
  the save fails; the failure is shown as every
  preference failure is (D-187).
**Why:** a list edited from two devices must merge; a single choice is better made again.

## D-400 — What was built under D-370 is recorded in the roadmap, as row R3·C
2026-11-14 · accepted · ref D-344, D-370 · decided under D-170
- D-370 built the Could items while the owner was away, but the roadmap still listed some as R4 or "Later". The
  roadmap gains row R3·C, done, naming what was built: restore (D-371), the change number (D-373), typed filter
  conditions (D-380 … D-382), the range picker's two and four weeks (OI-111, D-383) and saved views (D-384 … D-388).
- R4 keeps only the range picker's redesign; "Later" no longer lists saved views.
- D-344's body is not edited: the sort stands as it was made, and the roadmap records what changed since.
**Why:** audit A9a found the roadmap disagreeing with main; the roadmap is where the owner reads the state.

## D-401 — Access managers stay permanent and organization-wide
2026-11-14 · accepted · supersedes D-355 (the line on `accessManagers`) · decided under D-170
- D-355 said `accessManagers` moves to `holdersOf`. It did not, and it stays as it is: an access manager is a
  soldier holding the access-management permissions at organization scope, with no expiry and no rank constraint,
  read by `isAccessManager` (`src/domain/policy/invariants.ts`, D-059, D-158). The last-manager guard depends on
  exactly that reading.
- `holdersOf` serves the push recipients only. No code change.
**Why:** the guard that keeps one access manager must not depend on spans or units; two models, each for its use.

## D-402 — A confirmation's `seen_seq` is read before the report's leaves, in the same query
2026-11-14 · accepted · refines D-373 · decided under D-170
- The report reads the organization's change number first and its leaves second, in one query (`useCountedLeaves`),
  and a confirmation sends the number read with the report shown, not one read later.
- A change committed between the two reads is in the leaves but above the number, so it shows as changed until the
  next read; it is never taken as seen. A change after both reads is missed by both. A test proves the order.
- Memberships are read in their own query, not ordered with the number: OI-342.
**Why:** a number read after the leaves could cover a change the commander never saw.

## D-403 — The dashboard offers a unit only when the actor reads that unit's leaves whole: the `whole_unit` target
2026-11-14 · accepted · refines D-362 · decided under D-170
- D-362 offered a unit when no soldier known to the actor in the span was unreadable. Soldiers the actor cannot see
  are not known at all, so a company holding unseen soldiers passed, and the board showed a platoon's figures under
  the company's name.
- The policy gains a target `whole_unit` (`{ kind: 'whole_unit', unit_id }`): an organization scope covers it, and a
  unit scope covering that unit; a soldier scope never does. Leaves accept it. The picker offers a unit only when the
  actor holds `leaves:view` on its `whole_unit`, and keeps D-362's check of the known soldiers.
**Why:** a figure under a unit's name must count the whole unit; only the policy knows what the actor cannot see.

## D-404 — A board before the first counted day: only the past-day cards wait; "no units" offers the template back
2026-11-14 · accepted · refines D-349, D-362 · decided under D-170
- Before the span's first counted day (a rotation not begun yet), the cards that count past days (the heat map, the
  trends, plan against actual, fairness, the home figures and the past-day metrics) are hidden, and the board says
  so once above the rest. The upcoming leaves, the outstanding requests and "כולל מתוכנן" still work
  (`docs/specs/dashboard.md`).
- When no card applies to the unit and span, the notice offers the way back to the template when the actor's list
  differs from it, asking first as leaving a custom list always does.
**Why:** a rotation about to begin is when the commander plans; the board must not go blank then.

## D-405 — One module key, in contracts; the board's module limit is the catalogue's size
2026-11-14 · accepted · refines D-361, D-362 · decided under D-170
- A module's identity (its kind, and its metric for a statistic) is defined once, `dashboardModuleKey` in contracts,
  and the domain, logic and ui use it.
- `DASHBOARD_MAX_MODULES` was 20 while the catalogue holds 19 distinct modules, so the limit was never reached. The
  limit is the catalogue's size, and a test writes the full catalogue strictly.
**Why:** three definitions of one identity drift; a limit no list can reach checks nothing.

## D-410 — Schema and function compatibility during a deploy: the server store writes only the row's columns
2026-11-14 · accepted · refines D-201 · audit A9b (F2)
- The server `Store` (`postgresStore`) inserts and upserts with an explicit column list: the row's own keys that the
  table has in the catalog, in the table's order. A column the row leaves out gets its `DEFAULT`, not NULL; an upsert
  updates only the columns the row carries. Rows of different shapes in one batch are written one shape at a time.
- So a function built before a column was added keeps writing after the migration that adds it, as long as the new
  column is `NOT NULL DEFAULT …` or nullable. Until now `jsonb_populate_recordset` turned every missing key into NULL,
  and a `NOT NULL DEFAULT` column (`change_seq`, D-373) refused the write with 23502.
- Not chosen: (b) nullable-first migrations (add the column nullable, make it `NOT NULL` in a later release). It cannot
  apply to `change_seq`: `20261114001500_change_seq.sql` already ran on staging, and a migration that ran is never edited.
- What remains: the production workflow (`.github/workflows/production.yml`) runs `supabase db push` before
  `supabase functions deploy`, so for a few minutes the old function runs on the new schema. With this store that is
  safe for an added defaulted column; the release that first ships this store still runs the old one in that window,
  which writes NULL into `change_seq` and is refused. Release that one at a quiet hour.
**Why:** the pattern is fixed in the layer that owns it (rule 7), once for every future column, instead of a rule
every migration must remember.
- Locks of `20261114001500_change_seq.sql` (assessed in audit A9a; the migration is not edited): `ADD COLUMN … DEFAULT 0`
  takes ACCESS EXCLUSIVE on `leave_events`, `unit_memberships` and `report_confirmations` (a constant default, so no
  rewrite); the plain `CREATE INDEX` takes SHARE; `DISABLE`/`ENABLE TRIGGER leave_events_append_only` takes SHARE ROW
  EXCLUSIVE. The Supabase CLI applies a migration file in one transaction, so every lock is held until commit and no
  other session ever sees the append-only trigger disabled: DDL is transactional, and they wait on the ACCESS EXCLUSIVE
  lock anyway. The cost is that reads and writes of those three tables wait for the migration (small tables, seconds).
  Run statement by statement outside a transaction, a window would open with the trigger off; only the gateway writes
  and it never updates an event, and a rerun is idempotent and enables the trigger again. A later migration that
  disables a guard trigger keeps it in the same transaction as the enable.

## D-411 — A push endpoint is https on its default port with no credentials; push TTL and urgency are config
2026-11-14 · accepted · refines D-351 · audit A9a
- `PushEndpoint` (contracts) accepts only an `https:` URL on its default port, with no user name or password, on a
  known push service host. A port of its own or credentials in the URL are refused at the boundary, so the server
  posts to the push service itself and nowhere else.
- The time a push service keeps an undelivered push (`NOTIFICATIONS.pushTtlSeconds`, one day) and its RFC 8030 urgency
  (`NOTIFICATIONS.pushUrgency`, `high`) come from `config`, not from the library's defaults (four weeks, `normal`): a
  day-old update is already in the app, and a leave update is shown to the soldier, so the phone wakes for it.
- Redirects: `@negrel/webpush` posts with the global `fetch` and its default `redirect: 'follow'`, and keeps its
  encryption helpers private, so not following redirects means owning the request (OI-354). Until then the risk is
  bounded: the endpoint is on a known push host, Deno drops `Authorization` on a redirect to another origin, and the
  body is encrypted to the browser's key.
**Why:** a stored URL the server posts to is checked as narrowly as its purpose, and every tuning value is config (rule 2).

## D-412 — Audit A9a: route targets, the owner's reach and the export loader need no change
2026-11-14 · accepted · refines D-203 · audit A9a
- `some_unit` has no counterpart in Postgres and needs none: there is no `has_permission()` and no row policy (D-203).
  It is a route gate only (`dashboard` in `src/logic/permissions/hooks.ts`), deciding whether a screen is shown. Every
  row still reaches the client through the gateway, which runs the domain policy per row. The comment in
  `20261111000000_schema.sql` that promises `has_permission()` predates D-203; a migration that ran is never edited.
- The gateway connects as the role that ran the migrations, which owns every table; row level security is on with no
  policy and never forced, so the owner passes it, `change_counters` included. A database test holds both (no table
  forced, every table owned by the connecting role).
- `load_organization_export` is called only by the owner from the SQL editor (D-206) and by the database tests; the
  API roles hold no execute on it (`load.dbtest.ts`).
**Why:** an audit finding that turns out safe is recorded with its reason, so the next audit does not reopen it.

## D-430 — A built-in group leave's reason is refused in the command core
2026-11-14 · accepted · refines D-347, D-117 · OI-298 · decided under D-170
- `rotationLeaveReasonIssues` (domain) refuses a reason that is not blank on a leave whose type is in the built-in
  group, with `fixed_by_group` on `reason`. The command core checks it with `leaveReasonIssues` in one place
  (`leaveReasonCheck`, `src/data/local/leaves.ts`), on create, update and reschedule, so the local adapter and the
  gateway answer the same; the forms keep hiding the field.
- A blank reason passes: the forms send NULL, and a blank one is no reason. A stored row that already holds a reason is
  not rewritten; its next edit must clear it.
**Why:** a rule only a form keeps is not kept (rule 4); the core is the one path every mode takes.

## D-431 — The local adapter starts an organization's change counter in one function
2026-11-14 · accepted · refines D-373 · OI-341 · audit A9a
- `changeCounterStart(organizationId, lastSeq = 0)` in `src/data/local/changeCounters.ts` builds the counter row; the
  organization's creation, the database upgrade and the import call it. The server starts its counter in its
  migration and its load, as before.
**Why:** three copies of one row's shape drift.

## D-432 — The report's memberships are read in the counted query, after the change number
2026-11-14 · accepted · refines D-402 · OI-342 · decided under D-170
- `useCountedLeaves` reads the change number, then the span's leaves, then every membership, in one query, and the
  report uses those memberships. A membership committed between the number and its read is above the number, so it
  shows as changed until the next read; one committed after both reads is missed by both. Tests prove the order.
**Why:** D-402's guarantee must hold for every input the confirmation covers, not only the leaves.

## D-433 — Sign-out waits a bounded time for the device's unsubscribe
2026-11-14 · accepted · refines D-358 · OI-302 · decided under D-170
- Sign-out waits for the device's unsubscribe at most `NOTIFICATIONS.signOutUnsubscribeTimeoutMs` (4 seconds), then
  signs out. A push service that hangs leaves the server row, which ends on its next 404 or 410, or on revoke.
**Why:** sign-out must never depend on a third party answering; the leftover row is harmless and ends on its own.

## D-434 — The app sends the browser's current push install again once per linked sign-in
2026-11-14 · accepted · refines D-358, D-351 · OI-301 · decided under D-170
- A browser may renew or drop its push subscription on its own (`pushsubscriptionchange`). Once per linked sign-in
  (the session read from the cache, wherever it came from), the app reads the install the browser holds now,
  asking nothing (`PushPort.installed`: NULL without a subscription or a granted permission), and sends it with
  `notifications.subscribe`. The server stores by endpoint, so an unchanged install is a no-op and a renewed one is
  stored. Best effort: a failure waits for the next start.
- Not chosen: resubscribing in the service worker's `pushsubscriptionchange`. The worker has no session to call the
  gateway with, and the event is not fired by every browser. A dropped or replaced endpoint ends on its next 404 or 410
  (D-358).
**Why:** the app's start is the one place that holds both the browser's install and a session to send it with.

## D-435 — The Web Push request is owned: Web Crypto encryption and VAPID, never a followed redirect
2026-11-14 · accepted · refines D-411, D-354, D-351 · OI-354 · audit A9a
- `src/data/server/webPush.ts` implements the `PushSender` port with standard Web Crypto only: the payload is encrypted
  for the install (RFC 8291 over RFC 8188 `aes128gcm`, a fresh key pair and salt per push), the request carries a VAPID
  token (RFC 8292, ES256, valid `NOTIFICATIONS.pushVapidTokenSeconds`, one hour), and it is posted with
  `redirect: 'manual'`. 2xx is `sent`, 404 and 410 are `gone`, and anything else, a redirect or the opaque answer a
  browser gives one included, is a `PushDeliveryError` carrying the status only, never the endpoint (D-335).
- `@negrel/webpush` is removed: it posted with the global `fetch`'s default `redirect: 'follow'` and kept its
  encryption helpers private. The key stays `PUSH_VAPID_PRIVATE_KEY`, a P-256 private JWK.
- Unit tests play the browser (decrypting what is posted) and the push service (each status), and verify the token.
**Why:** the only way not to follow a redirect is to own the request, and the protocol is small enough to own.

## D-436 — Every migration is tested over a database that already holds rows
2026-11-14 · accepted · refines D-012 · OI-300 · decided under D-170
- `src/data/server/history.dbtest.ts` builds a database of its own (`<db>_history`) and applies the migrations one by
  one; after the migration that brings a table, `SEEDS` writes sample rows for it, so every later migration meets the
  rows a hosted database holds. It then checks the columns match the database `test:db` builds and that the moved rows
  are consistent (a moved row is a new version, D-012). A new migration joins by being in the folder; one that adds a
  table adds its rows to `SEEDS`. The API roles and the Supabase stand-in are `scripts/db-shim.sql`, shared with
  `db-reset`.
- Leaves are seeded after `20261112000200_leave_deployment.sql`: that migration fills `deployment_id` without raising
  the version, so it cannot run over leaves. It ran on every hosted database before any leave existed, and a migration
  that ran is never edited.
**Why:** a migration that changes rows failed on staging after passing on an empty database; the test must meet rows.

## D-437 — An identity's own live topic: a pending requester hears their request's answer
2026-11-14 · accepted · refines D-348, D-203 · OI-299 · decided under D-170
- Besides the organization's topic, the gateway announces on the private topic `identity:<auth user id>`
  (`REMOTE.identityTopicPrefix`, repeated in the migration) the tables of the rows it wrote that carry that
  `auth_user_id`: `account_link_requests` and `soldier_accounts`. The payload is `{origin, tables}` as on the
  organization's topic: table names only. The store records each written row's identity (`RETURNING auth_user_id`) as
  it records the organization, and forgets it on a savepoint rollback.
- `live.hears(topic)` (`20261114002000_live_identity.sql`) also admits the caller to `identity:` followed by their own
  `auth.uid()`; no other identity's topic, and still no table opened to the API roles.
- The remote adapter listens on its identity's topic while the session is `unlinked`, and on the organization's once
  linked. The waiting screen already re-reads on a change of `account_link_requests` or `soldier_accounts`, so an
  approval or a rejection shows at once. A db test covers the request, its review and the policy; an adapter test the
  switch of topics.
**Why:** a requester has no organization to hear, and their own rows are the only thing their answer changes.

## D-438 — Sign-out sends the server's and the browser's unsubscribe together
2026-11-14 · accepted · refines D-433, D-435 · review of fix/r3-rest-a · decided under D-170
- On sign-out the endpoint is read from the browser's install (`PushPort.installed`), then the browser's unsubscribe
  and the server's (`notifications.unsubscribe`) leave at once, while the session still holds; the bounded wait (D-433)
  covers both. A browser that never answers no longer keeps the server's row, which would go on delivering the
  signed-out soldier's notifications to a shared device: that endpoint stays valid, so no 404 or 410 would end it.
  Nothing is sent after the limit, when the session may be gone. The switch "התראות במכשיר הזה" keeps its order:
  browser first, then the server (D-356).
- The resend on start (D-434) is not serialised with the switch: a resend that lands after a switch-off re-records an
  endpoint the browser has already dropped, and the push service's next 410 ends it (D-358). Accepted.
- The push encryption is pinned to RFC 8291 Appendix A: the test sets the RFC's keys and salt and expects its exact body.
**Why:** a review found that the bounded wait let a hung browser leave a live subscription behind a sign-out.

## D-440 — A URL write goes over the search as the router holds it when it is written
2026-11-14 · accepted · refines D-332 · R3 · OI-330
- `useChangeSearch` reads `router.latestLocation.search` when it writes, never the search that the render read. Two
  changes in one gesture (a leave property value typed, then "only who is missing" pressed) both land.
- A change may be a function of the search as it is at that moment (`SearchChange`). `useLeaveConditions` writes each
  part this way, over the conditions the URL holds then, so a second part keeps the first.
- The history rule of D-332 is unchanged: only opening a panel where none is open adds an entry.
**Why:** a write made from a render's snapshot loses whatever another write put in the URL since that render. The
router's own latest location is the one value both writes agree on, and it costs nothing to read.

## D-441 — The filter builder's operator vocabulary lives in contracts
2026-11-14 · accepted · refines D-312, D-380 · R3 · OI-340
- `src/contracts/filters/operators.ts` holds the row operators (`FilterOperator`), the kinds of field
  (`FilterFieldKind`), which operators each kind offers in order (`FILTER_OPERATORS_OF`, the first being a new row's),
  and the valueless, plain and negating sets. `COMPARE_OPERATORS`, the stored operator each comparison is written
  with, sits beside the rule in `contracts/filters/index.ts`.
- `logic` reads them to read and write a builder row, and `ui` reads them for its menus and chips. Neither defines an
  operator list of its own.
**Why:** a vocabulary is a contract (rule 2). It was in `ui`, so `logic` could not check a row against it without
reaching up a layer.

## D-442 — "שמירת השינויים": the board keeps the saved view it was put in, and saves a change over it
2026-11-14 · accepted · extends D-384, D-387 · R3 · OI-331
- **The param.** `saved` (`SEARCH_PARAMS.saved`) holds the id of the saved view the board was last put in. It is
  written when a view's save lands (a failed save leaves the view the board left), applied from its card, or opened
  as the start view. It travels with the rest of the
  view state, and a value that is not one of the soldier's views is ignored. A board matched by hand, without the
  sheet, is not recorded: there was no "put in", and writing it from an effect would add params to a bare link and
  undo the start view's bare-open check (D-386).
- **Left.** While no card matches the board and `saved` names a view the soldier still holds, the sheet offers
  "שמירת השינויים" beside the save action. It shows the view's name. It saves the board over that view, under the
  same name, with the same start mark and place, and the card is current again. A deleted view, or a board that
  matches a card again, offers nothing (D-076).
- The new save stays as it was, so a change can still become a second view.
**Why:** the spec asked for an overwrite, and the only honest source of "the view it left" is the last gesture that
put the board in a view. The URL is where view state lives (D-023), so a reload or a shared link keeps it.

## D-443 — "סטטוס דוח 1" adds tomorrow's report from a config cut-over hour in the organization's time zone
2026-11-14 · accepted · refines D-362 · R3 · OI-312
- **The hour.** `DAY_REPORT.nextDayFromHour` (18) in config. From that hour on in the organization's time zone, until
  midnight, the card shows tomorrow's report under today's, with the same rows, totals and press (it opens the day
  report on that day). `startOfHour` in `domain` turns the hour into an instant. `usePastHour` in `logic` arms one
  timer to the hour, and again to midnight, so the card turns with the screen open.
- **Only a reportable day.** Tomorrow is shown only when the scope reports on it: a rotation that ends today shows
  no second day (D-193).
- **What stays on today.** The `unconfirmed_units` stat ("n out of m") stays on today's report. Tomorrow is added
  information, not a replacement.
- The spec says "the organization's cut-over hour". There is no such setting today, and adding one is a model
  change outside this item. One config hour serves every organization until R5 decides the setting (OI-380).
**Why:** a commander in the evening confirms tomorrow's report. The day report already allows that, so the card
should show it then. A fixed hour is the smallest honest rule; a per-organization setting needs its own decision.

## D-444 — The D-183 update flow is walked in a browser by changing the built worker on disk
2026-11-14 · accepted · refines D-183 · R3 · OI-303
- The `installable` project runs against `vite preview` of a production build. The test rewrites `dist/sw.js` with
  one more comment line, which is what a deploy on the same origin does, and puts it back in a `finally`. The
  browser's own update check (`registration.update()`, which the app's hourly tick calls) finds a new worker.
- The build has no env, so the page is the startup failure screen. There is no form to lose there, so the page takes
  the waiting worker at once (D-183): it posts `SKIP_WAITING`, the worker activates, and the page reloads once. The
  test checks the reload, a controlled page with no waiting worker, and the new script served.
- Not walked in a browser: the toast "גרסה חדשה זמינה" and "רענון" on an open workspace. A production build refuses
  the local identity (D-006), so no browser test reaches the workspace in one. That part stays unit tested
  (`UpdateToast.test.tsx`, `logic/shell/hooks.test.tsx`), and so does the worker's message handler
  (`app/worker/handlers.test.ts`). The shell's `applyUpdate` is the same function in both paths.
**Why:** Playwright cannot route a worker script's update fetch, but it does not need to: the preview serves the file
from disk, so changing the file is a real new version. Everything up to the toast runs for real; the toast itself is
the one part that needs a workspace, and a test would need a bypass of D-006 to reach it.

## D-445 — Join linking auto-links on either detail: the invite email, or the personal id with a close name
2026-11-19 · accepted · supersedes the "both" rule of D-005, D-030, D-066, D-148 · R3·J · `docs/specs/join-linking.md`
- A sign-in with a verified email links without review when the request's assessment (D-447) is `ready` and its one
  candidate was found by a **strong** detail: the soldier's `invite_email` equals the verified email, or the soldier's
  `personal_id` equals the claimed one and the name is close (D-446). A `ready` request found by name only never
  links by itself. An email the provider did not verify never links (D-005).
- Every contradiction D-447 names keeps the request pending: email and personal id on different soldiers, the
  personal-id soldier's invite email differing from the verified one, the email soldier holding another personal id,
  more than one soldier either way, a personal id whose soldier's name is not close.
- Auto-link and the reviewer's readiness are one domain function, so what links by itself and what a commander sees
  as `ready` cannot drift.
- **Accepted risk (the owner's explicit choice):** a personal id plus a close name links with no human in the loop,
  which is weaker than a verified email. The name guards against a mistyped personal id; a wrong link is undone by
  unlinking (D-163).
**Why:** the commander should need only the soldier's name; every extra detail they enter saves a manual approval.

## D-446 — Names compare leniently: light typos per name part
2026-11-19 · accepted · refines D-066 · R3·J
- Two names are close when, after `normalizeName` (D-066), the first and last names match in order or swapped, each
  part equal or within `NAME_MATCH.max_edits` edits (Levenshtein) of the other. A part shorter than
  `NAME_MATCH.min_typo_length` letters must be equal, so short names that differ by a letter ("דן", "רן") stay
  different people. Both constants live in `config`; `domain` takes them as an argument (rule 2; domain imports
  contracts only).
- The same comparison feeds auto-link (D-445), the reviewer's candidates and the readiness (D-447).
**Why:** a commander typing a name from memory makes typos; a typo is a normal match, not a contradiction.

## D-447 — Every pending join request carries a derived readiness and, when it needs review, the reason
2026-11-19 · accepted · refines D-030, D-149 · R3·J
- **Candidates**, each linkable soldier (D-163) once under its strongest match, best first: personal id with a close
  name, then invite email (`match: 'email'`, new), then a personal id whose name is not close, then close name only.
  Ties follow `data.soldiers`.
- **Readiness**, judged over every linkable soldier, in this order:
  1. more than one soldier by invite email or by personal id → `needs_review`, `several_candidates`;
  2. one by email and another by personal id → `needs_review`, `email_and_id_differ`;
  3. one soldier by email or personal id: its invite email differs from the request's email →
     `invite_email_differs`; it holds a personal id other than the claimed one → `personal_id_differs`; found by
     personal id with a name that is not close → `name_differs` (added by the builder: a mistyped personal id
     must not pass as `ready`); otherwise `ready`. Soldiers matching by name only are not counted beside it, the
     same as auto-link (D-445);
  4. otherwise by name only: none → `no_match`; more than one → `several_candidates`; one → the same invite-email
     and personal-id checks, otherwise `ready`.
- Read through `account_link_requests.assessment(id)`: the candidates the reviewer may name (D-149) with the
  readiness. Vocabularies `LinkReadiness`, `LinkReviewReason` in `contracts`. No column (D-019).
**Why:** the new join-requests screen sorts requests into "מוכנה", "דורשת בדיקה" and "אין התאמה"; the reason tells
the commander what to check.

## D-448 — Bulk approval links every `ready` request
2026-11-19 · accepted · supersedes D-283's "single personal-id match only" · R3·J
- `useBulkLinkApproval` reads each chosen request's assessment at the run and links every `ready` one, name-only
  included, each through its own `accounts.reviewLink` kind `link` (permissions and validation stay, rule 4). Any
  other request is not run; its answer is `{ kind: 'needs_review', reason }`, with `reason` NULL for `no_match`.
- The current screen keeps its generic "needs its own review" text; the reason is there for the new screen.
**Why:** the readiness already says which requests are safe; bulk approval follows it.

## D-449 — Approval fills the soldier's missing invite email too
2026-11-19 · accepted · extends D-149 · R3·J
- `linkEnrichment` fills what the linked soldier lacks: the claimed `personal_id` (as before) and the requester's
  email, normalized, as `invite_email`. A soldier created from the request gets both the same way. A value is never overwritten, and names never change. A value another soldier of the
  organization already holds is skipped, not refused, for each field on its own (D-149's duplicate rule).
**Why:** the next sign-in of that person, on a new device, links at once by email (D-445).

## D-450 — The reviewer of a join request is who approves over its best candidate; platoon commanders review
2026-11-19 · accepted · refines D-149 · R3·J
- A request is read and reviewed by who holds `accounts:approve` over its **best** candidate (D-447's order); a
  request with no candidate goes to organization scope. Before, any candidate sufficed. The data layer still shows
  only the candidates the reviewer approves over.
- The `platoon_command` template gains `accounts: ['view', 'approve']`, anchored on its home unit with its
  descendants (D-265). This reaches organizations created from now on; an existing organization, production
  included, grants it in its permissions screen. Creating a new soldier from a request still needs `soldiers:create`,
  which a platoon commander lacks: they link, they do not create.
**Why:** the platoon commander knows their soldiers by name; the company commander gets the requests nobody matches.

## D-451 — Join linking hardened: a verified email to ask, no automatic return to an unlinked soldier, details held elsewhere
2026-11-19 · accepted · refines D-148, D-445, D-447, D-449, D-450 · R3·J · from the slice's own review
- **Asking needs a verified email.** `requestLink` refuses an identity whose email the provider did not verify
  (`forbidden`, nothing written). A request's email feeds the readiness, bulk approval and the invite email filled on
  approval, so only a verified one is recorded. Google always verifies, so production sign-ins are unchanged.
- **No automatic return.** A soldier this identity was unlinked from (a revoked account, D-163) is `needs_review`,
  reason `previously_unlinked` (added to `LinkReviewReason`): it never links by itself or in bulk again, even though
  approval had filled that soldier's invite email or personal id. A person decides.
- **Details held elsewhere.** The claimed personal id, or the request's email, held by another soldier who cannot be
  linked (archived, or with a live link) contradicts a candidate: `personal_id_differs` or `invite_email_differs`.
- **Accepted, recorded:** the readiness is judged over every linkable soldier (D-447) while a reviewer sees only the
  candidates they approve over, so a reason can tell a platoon commander that some soldier beyond their scope holds
  the claimed id or email, never which one. A platoon commander also learns that their own candidate's personal id or
  invite email matches the request (`match`), without `soldier_private:view`. With `accounts:approve`
  (D-450) a platoon commander may also unlink their soldiers (D-163).
**Why:** the review of R3·J: an unverified email was trusted at review time, and a wrong approval followed by an unlink
would link the same person back with no one in the loop.

## D-452 — The board's grouping is a view option: none, unit, command rank or a single-selection tag category
2026-11-26 · accepted · refines D-105, D-313, D-384 · requested by the owner; details decided under D-170
- **A view option.** The URL's `group` holds the board's grouping, as `sorts` holds its sort (D-023): `{key: none}`,
  `{key: unit}`, `{key: rank}` or `{category: <tag category id>}`. A saved view keeps it (`group`, D-384). Absent, the
  default holds; a value the URL parser does not read counts as absent.
- **The default** is no grouping when the board covers one unit, and by unit when it covers several. The board
  covers one unit when its scope holds a single live unit the actor sees: the filter's unit has no live sub-unit, or,
  with no unit in the filter, the actor sees one live unit. The structure decides, not who happens to be in view, so
  the default does not change while the window moves.
- **By unit** is D-105 unchanged: a row's unit on the reference day, the headers in tree order, then the states of
  D-106, the `unit` sort rule ordering the groups (D-313).
- **By command rank:** one group per rank (an archived rank a soldier holds included), the most senior first, then
  "ללא דרג פיקודי". A `rank` sort rule orders the groups, as the `unit` rule orders units.
- **By tag category:** only a live category of `single` selection, so a soldier sits in one group. The board reads
  the tags of its rotation, where a rotation's tag of a `single` category replaces the persistent one (D-221), so the
  two scopes never place a soldier twice. A group per tag in the category's order, then "ללא <category>". A
  category that is archived, no longer `single` or unknown is held but not applied: the board groups by the default
  and the selector names the held value "לא זמין", as a sort target does (D-326).
- **The `unit` sort rule without unit grouping** sorts the rows by their unit's place in the tree on the reference
  day; no unit, another unit and unknown come after, in D-106's order.
- **The table's unit column** reads the row's own unit, never the header above it, so it says the same in every
  grouping.
**Why:** the owner: grouping by unit was fixed, and a board of one unit gained nothing from it. Tag grouping is
limited to `single` categories so the count of each group adds up to the rows.

## D-453 — The new interface is adopted: היום, לוח, ניהול, אני; the UI freeze ends
2026-11-26 · accepted · supersedes D-333, D-077, D-252 as each screen is rebuilt (D-464) · the owner's concept
- **The concept.** The owner's handoff package in `design/handoff/` is the approved design of roadmap row R4. The
  product has four main screens: "היום" (what needs me now), "לוח" (the force over time: calendar, timeline,
  movements), "ניהול" (the unit's tools) and "אני" (my details, rotation and requests). The board is no longer the
  first screen; "היום" is.
- **Authority inside the package:** `03-board-spec.md`, then `02-design-decisions.md`, then
  `01-handoff-package.md`, then the images. Text wins over an image. `docs/Design.md` ("The new interface") says how
  the package lands in the product and holds what the package leaves to us.
- **The freeze of D-333 ends** for the screens R5 rebuilds. The visual direction of D-077 (Stone 3) and the two
  strips of D-252 are replaced by the package's language and its tab bar, screen by screen.
- **What does not change:** the layers, the model, permissions, the URL as the home of view state (D-023), Heebo
  self-hosted, RTL, the appearance choice (D-181), the installed app (D-182 … D-185). Hour-level leave stays out.
**Why:** the owner designed and handed over the concept; R4 was the wait for it.

## D-454 — The new language's tokens: one value per step, a caption step, a derived dark set, no leave-type color
2026-11-26 · accepted · supersedes D-077's palette and D-112 · decided under D-170
- **Names.** A token that exists keeps its name and takes the package's value (`canvas`, `surface`, `line`, `text`,
  `text-muted`, `inner`, `action-solid`, `on-action`); new roles get new tokens (`surface-subtle`, `text-faint`,
  `past`, `divider`, `divider-strong`, `action-soft`, `on-action-soft`, `toggle-off`, `line-dashed`, the
  `status-pending/ok/rejected/error` set, the `time-*` set). The table is in `docs/Design.md`.
- **Type:** 48 / 28 / 17 / 15 / 13 and a 12 caption step, which the package invites; the mockups' 14 and 11 map to
  the nearest step. Inputs stay 16.
- **One value per range:** radius card 20, control 16, chip 12, small 4; glass shapes are full.
- **Dark.** The package is light only and the soldier's appearance choice exists (D-181), so a dark set is derived
  by role and recorded in `docs/Design.md` when the foundation batch sets it.
- **No leave-type color on time components.** A bar is on base, leave round, approved request or pending request;
  the type is an icon and a name in the leave card. The palette of leave types (D-074) stays in the model and in
  the leave-type settings, and the timeline's "uniform color" mode (D-112, `colors` in the URL) is removed with
  the old timeline.
**Why:** the package's rule "color is meaning": amber already means waiting or below the threshold, and a second
color code on the same bars would compete with it.

## D-455 — Tabs, the action circle and every door follow permissions
2026-11-26 · accepted · refines D-265, D-266 · decided under D-170
- "היום" and "אני": every signed-in, linked soldier.
- "לוח": who reads leaves of soldiers other than themself (the test of "manages someone else", D-265).
- "ניהול": who is permitted at least one of its rows; a row appears by its own module access (D-091).
- The action circle on "היום": who may create a leave for themself. It replaces the quick action of D-266.
- No screen reads a role's name. The package's "soldier", "platoon commander" and "company commander" are
  shorthand for permission sets.
**Why:** project rule; roles are editable per organization (D-165).

## D-456 — Tools the package does not design keep their current screens, under "ניהול"
2026-11-26 · accepted · amends D-254, D-285 · decided under D-170 (the package's open question 1)
- "ניהול" lists the designed tools first (חיילים, בקשות הצטרפות, כללי נוכחות). After a gap come the tools that exist
  and have no new design: the unit tree, leave-round planning and collective leave, deployments and rotations, the
  dashboard "דשבורד", and "הגדרות" (roles and access, leave types, tags, properties, command ranks, unit levels,
  the organization).
- Each opens its current module inside the new frame, in the new tokens and type. Its layout is not redesigned in
  R5; that waits for the owner's design of it.
- The dashboard is no longer a main screen: "היום" carries what a commander needs at a glance. Its modules and
  templates stay as built (D-362).
**Why:** dropping them would remove capabilities units use daily (planning a leave round, opening a rotation).
Rule 6 forbids dead controls, not working ones.

## D-457 — "איתך היום" shows to who already reads their unit's leaves and has no "לוח"
2026-11-26 · accepted · decided under D-170 (the package's open question 2)
- The card lists who of the actor's unit is on base today. It appears when the actor may read the leaves of their
  own unit and does not have the "לוח" tab (who has it sees the same in the commander block).
- No permission is added for it. An organization whose soldiers do not read their unit's leaves does not show the
  card. A presence-only permission is recorded as OI-384 for the owner.
**Why:** presence is derived from leaves (rule 3), so showing it to someone who may not read them would bypass a
permission (rule 4).

## D-458 — Every gesture has a tap path; a phone's timeline bar is not dragged
2026-11-26 · accepted · amends D-143 · decided under D-170 (the package's "Open" rows and open question 3)
- Multi-select: "בחירה" in the page's options menu. Saved views: in the options menu. Days and months: arrows
  beside the date or the month's name. Range on the timeline: "טווח" in the options menu. A day range on the
  calendar: "בחירת טווח" in the day's tray. The unit tree: "⋯" → "העברה", "הזזה למעלה", "הזזה למטה". A drawer:
  "כרטיס מלא", ✕.
- On a phone a timeline bar is not dragged: it opens its leave card, where the dates are edited. On a desktop
  dragging stays as D-143 built it, with the card as the other path.
**Why:** the project's accessibility rule, and a horizontal drag on a phone timeline competes with its scroll.

## D-459 — "היום"'s cards: a fixed order, an empty card is absent, no maximum
2026-11-26 · accepted · decided under D-170 (the package's three card decisions)
- **Order**, after the open block: "בקשות לאישור", "בקשות הצטרפות", "הבקשה שלי", "דוח 1 · פלוגה", "איתך היום",
  "הסטטוס שלי", "סבב יציאות · תכנון". What waits for the actor's action comes first.
- **Empty:** a card with nothing to show is absent. "הסטטוס שלי" always shows for who has no open block of their
  own status.
- **No maximum:** permissions already bound the list; a card shows at most three rows and a door to the rest.
- "בקשות לאישור" approves in place (✓ ✗ on a row, or the row's card) and its title opens a page of all pending
  requests, which replaces "awaiting me" of D-255.
**Why:** a fixed order is learnable; an empty card is noise.

## D-460 — The desktop is derived from the phone
2026-11-26 · accepted · decided under D-170 (the package's desktop rules and its open row)
From the `desktop` breakpoint: a side rail instead of the tab bar; a side panel instead of a drawer; "היום" and
"אני" as one centered column; "ניהול" as a list beside the open page; people lists as tables; the unit tree as a
hierarchy diagram; "לוח" as a wide timeline with a side panel.
**Why:** the package's own rules, with its recommendation for the open row.

## D-461 — Archiving: behind "⋯", confirmed by name, undoable from the toast
2026-11-26 · accepted · refines D-344, D-371 · closes the decision of OI-297; built in R5
- Archive is never a visible button. It sits in a row's or a card's "⋯" menu, last, in `status-error` text.
- The confirmation names the thing and says what archiving hides ("לארכב את <name>? …"). Its confirm button is not
  the primary color.
- After it, a toast says what was archived and offers "ביטול", which restores (D-371). The archive of each tool
  stays reachable from its page's options menu.
- Availability rules: archive and restore exist in code and the designed archive page is built. No reorder
  command exists, so a rule's priority stays a number in the form's "עוד" section and there is no "move to top".
**Why:** OI-297: an archive must not happen by accident, and an accident must be one tap to undo.

## D-462 — A saved view equal to an existing one is refused, naming it
2026-11-26 · accepted · amends D-384, D-442 · closes the decision of OI-381; built in R5
Saving a new view, or saving changes over a view, whose kept params equal another saved view's is refused: the
form names the existing view and offers to open it. Two saved views are never equal, so the board always knows
which one it is in.
**Why:** a merge would silently delete a name the soldier chose; allowing both leaves the mark ambiguous.

## D-463 — Small product choices of the new interface
2026-11-26 · accepted · amends D-133, D-074 (the default view), D-443 · decided under D-170
- **"Only missing" is removed** (`missing` in the URL, in saved views and in the filter): the calendar's amber
  cells and the unit drawer answer the same question. A saved view that kept it loses that param.
- **A phone's default board view is the calendar** (`DEFAULT_VIEW_BY_DEVICE`). "תנועות" is a third view of the
  board. The list and the table stay for the desktop.
- **Editing my own record.** The pencil on "אני" appears only for who may update a soldier that is themself. No
  template grants that today, so a soldier sees their details and asks a commander to change them.
- **The unit drawer on any day,** future included: presence is computed for any date.
- **The rules warning.** A commander whose scope is a platoon sees threshold cells and day breaches computed over
  what they read. The live warning in the leave form stays for who reads the whole organization (D-162); for
  others the server's answer on send says it.
- **The day report's cut-over hour stays one config value** (`DAY_REPORT.nextDayFromHour`), not an organization
  setting (OI-380).
- The package's "possible code changes" are not part of R5.
**Why:** each follows the package's text or closes one of its open questions with the smallest change.

## D-464 — R5 is built in place, in batches that each reach staging
2026-11-26 · accepted · refines D-154 · decided under D-170
- One pull request per batch, merged to main on green CI, which moves staging: the foundation and the shell;
  "היום"; "לוח"; "ניהול" and its pages; "אני" and its pages; the desktop pass. A shared drawer is built with the
  first screen that opens it.
- The new shell opens every module not yet rebuilt as it is, so nothing is unreachable between batches. Old and
  new components do not coexist on one screen.
- Each batch updates the e2e specs of the screens it replaces, removes the code it replaces, and rewrites that
  screen's section in `docs/Design.md`.
**Why:** the owner tests on staging; small batches keep main shippable.

## D-465 — The shell's destination and page live in the URL; an address that names the board opens it
2026-11-26 · accepted · supersedes D-265 (where the app opens) · refines D-455, D-386, D-175 · decided under D-170
- The destination is the search param `tab` (`today`, `board`, `manage`, `me`) and the page over it is `page`
  (`requests` on "היום", `settings` on "ניהול"). A page shows only on the destination it belongs to. Both replace
  the history entry, as every view change does (D-332): the back button leaves the screen, it does not walk tabs.
- An address that names no destination shows "היום". When it names something of the board (its view, range,
  rotation, sort, grouping, filter, colors, leave conditions or saved view) it shows "לוח", so every link to a
  board made before the tabs still opens that board. "היום" is then written explicitly (`tab=today`).
- A destination the actor does not have shows "היום". Nothing is remembered per device: the home flag of D-265
  (`DEVICE_KEYS.homeAway`, `useHome`) is removed.
- The start view (D-386) applies the first time the board is opened in a session on an address that names
  nothing of it.
- A press on the tab in sight returns the destination to its first screen at its top; on the board, to today.
- Signing out from "אני" first returns the address to "היום", because the address keeps its search through
  sign-in (D-092) and the next person should not start on someone's "אני".
- The page's one heading for readers stays the organization's name on "היום" and on the board (D-175); "ניהול",
  "אני" and each page name themselves.
**Why:** a URL is the only place view state lives (D-023); old links must keep working; a per-device home has no
meaning once "היום" is everyone's first screen.

## D-466 — "לוח" is for who reads another soldier's leaves, or holds that over a unit
2026-11-26 · accepted · refines D-455 · decided under D-170
- The tab shows when the actor may view the leaves of at least one soldier they see other than themself, or holds
  `leaves: view` over some unit (the `some_unit` target of D-362, the dashboard's own test).
- The second half exists for an organization with one soldier: its owner manages it before anyone else is added,
  and the empty board is where the setup is offered.
- The open block of "היום" follows the same test: who has "לוח" sees the unit's block, anyone else their own
  status. Who sees the unit's block and has a soldier record gets "הסטטוס שלי" as a card (D-459).
**Why:** D-455's test read literally hides the board from a new owner, who has nobody else yet.

## D-467 — "בקשות לאישור": the card and its page approve in place; the requests drawer stays for the closed ones
2026-11-26 · accepted · amends D-255 · refines D-459, D-120 · decided under D-170
- The card on "היום" and the page behind its title (`page=requests`) list what waits for the actor, each row with
  ✗ and ✓. The row opens the request. Rejecting asks first, with the optional note (D-119).
- After a step a toast says what happened. It carries "ביטול" only when the actor may take the step back: an
  approval by who approves, a rejection by who may reopen the request (D-063). "ביטול" reopens the request.
- The page also holds the "approve now" default (D-121) and a door to the closed requests.
- The requests drawer (`leave_inbox`, `leave_closed`) is kept as built. It is a row of "ניהול", "בקשות", for who
  approves others while a rotation takes requests (D-218). Reason: the card is absent when nothing waits, and the
  closed requests, which the board does not draw, must stay reachable; phone notifications and the dashboard also
  link to it. OI-392 retires its pending list.
**Why:** rule 6 (nothing unreachable), and D-459's absent empty card.

## D-468 — "ניהול" is a page of rows, and "הגדרות" a page behind its last row
2026-11-26 · accepted · amends D-254, D-285 · refines D-456 · decided under D-170
- The navigation panel is removed. "ניהול" is a page: its title, the organization's name, then thin rows, each a
  tool's name, what it holds now, and a chevron. A row is named by its tool alone; its value describes it.
- Order: חיילים (how many the actor sees), בקשות הצטרפות (how many wait), כללי נוכחות; a gap; בקשות (D-467, how
  many wait), מבנה היחידה (how many units), סבבים (the rotation in scope), דשבורד, הגדרות (the setup's progress
  while steps are open).
- "הגדרות" (`page=settings`) holds the setup's checklist while a step is open, then the modules of
  `SETUP_SECTIONS` by section, each with its one line (D-250). Personal grants sit under "הרשאות" with the roles.
  The unit tree is a row of the index, so it is not repeated there.
- A row exists only for who may open its module (D-091). "ניהול" is a destination when at least one row is.
- What waits behind "ניהול" shows as a dot on its tab, and is read with the tab's name.
**Why:** the package draws "ניהול" as an index (D-453); the two places of D-285 stay two, as two pages.

## D-469 — Routine's "פתיחת סבב" sits in the routine notice, on "היום" and on the board
2026-11-26 · accepted · supersedes D-296, D-266 (the quick action) · refines D-455, D-459 · decided under D-170
- The tab bar has no quick action of the role; the action circle is only "בקשה חדשה" for oneself (D-455).
- In routine (D-257) the board's band, and a notice card first on "היום", name the mode and what opens it. Who may
  open a rotation gets the button "פתיחת סבב" there. `useQuickAction` still decides it.
- The notice is not one of D-459's cards: it is the mode of the whole product, and it explains why the request
  cards and "דוח 1" are absent.
**Why:** opening a rotation is the one step out of routine; hiding it two taps deep under "ניהול" would cost the
commander the direct path D-296 gave.

## D-470 — "אני" holds what the user menu held, until its own batch
2026-11-26 · accepted · refines D-253, D-455 · decided under D-170
- The user menu is removed. "אני" shows the name and the email, a row to the soldier's own requests (the
  `my_leaves` drawer, as built), the appearance (D-181), the notifications card (D-356), installing the app where
  the device offers it (D-184), sign-out and the dev identity switcher (D-006).
- The corner glass circle on "היום", "ניהול" and "אני" opens the same drawer, where the updates are, and counts
  the unread ones. It exists for who has their own requests while a rotation takes them (D-218).
- The profile, "הסבב שלי", "כל הבקשות", "העדפות" and the notifications drawer are R5·5.
**Why:** D-464: every capability stays reachable between batches.

## D-471 — What the shell and "היום" batch left for the next batches
2026-11-26 · accepted · refines D-464, D-459 · decided under D-170
- Built: the shell, the shared components (glass circle and capsule, card, badge, fraction, person row, 14-day
  strip, month, toast, tray, the drawer with stops), "היום" with both open blocks, the request cards and page, the
  unit's drawer, "ניהול" and "אני" as real pages.
- Not built, each an open item: the options menu, which has no user before the board (OI-386); "דוח 1" in the
  new drawer with its sent state, and the card "דוח 1 · פלוגה" (OI-387); the new-leave form and the leave card in
  the new drawer (OI-388); the card "סבב יציאות · תכנון" and its row of "ניהול" (OI-389); the strip's difference
  between a leave round and another absence (OI-390); the notifications drawer behind the corner circle
  (OI-391); the requests drawer's pending list (OI-392); "איתך היום" (OI-393).
- A component with no user is not built ahead (rule 6).
**Why:** one batch, honest about its edge.

## D-472 — "דוח 1" keeps its reach: a card on "היום" for who has no unit block
2026-11-27 · accepted · refines D-459, D-471 · decided under D-170
- "דוח 1" is offered to who reads the unit's soldiers while a rotation is in scope (D-222), as before the tabs,
  when it was a destination of the bottom strip for all of them.
- Who has the unit's block opens it from the block's button, which shows with the block and does not wait for the
  counts. Anyone else with that reach gets the card "דוח 1" on "היום", in D-459's place for it (after "הבקשה
  שלי"): the rotation's name, the day, and "לדוח של היום".
- The card is the door only. The report's own drawer, its sent state on the button and the card's content are
  OI-387.
**Why:** the first build tied the report to the unit's block, which took it from who reads soldiers but not other
soldiers' leaves. Rule 6: nothing a role could do becomes unreachable.

## D-473 — The keyboard and the toast in the new shell
2026-11-27 · accepted · refines D-465, D-467 · decided under D-170
- A page that opens over a destination (`page`) takes the keyboard on its heading. When it closes, the control
  that opened it takes the keyboard back; if that control is gone, the screen's heading does.
- After a request is answered its row is gone: the row now in its place takes the keyboard, else the one before
  it, else the page's heading. The keyboard is never left on nothing, and no control is disabled while it holds
  the keyboard (the month's "previous" arrow and a day that cannot be chosen say they are unavailable and stay in
  reach).
- Answering a request belongs to the screen, not to the row: the rule question, the rejection's note, a refusal
  and the toast live above the lists, so they show also when the answered request was the last one.
- The toast region is always in the page (a live region), inside the safe area, and before the page in the
  document, so its action is one step back from the heading. A toast's time stops while the pointer or the
  keyboard is on it and while its own question is open, and starts over at every key press. A refusal has no
  time: it stays until "סגירה".
- The month is a grid where days are chosen: one day takes Tab, the arrows move by a day and a week and on to the
  next month, Home and End reach the week's ends, Page Up and Page Down change the month, Enter and Space mark
  the day. Where days are not chosen it is a table.
- The tab bar's icons, the action circle and the corner circle show their names as tooltips (D-215).
- `page=requests` shows only to who the card is for; for anyone else the address is put right. The shell waits
  for the answers behind the rows of "ניהול" before it shows a destination, so a reload on one never shows another
  first.
**Why:** the review of the batch (accessibility and lost state).

## D-474 — What waits for approval is listed once, on the page of requests
2026-11-27 · accepted · amends D-467, D-120 · closes OI-392 · decided under D-170
- The requests that wait for the actor are listed on the page of requests (`page=requests`) and, three at a time, on
  its card of "היום". The requests drawer's first tab is removed, and with it the panel `leave_inbox`.
- The drawer that is left holds the requests that closed (`leave_closed`), behind the page's door "בקשות שנסגרו".
- The row "בקשות" of "ניהול" opens the page, with how many wait: the card is absent when nothing waits, and the page
  with its door must stay reachable.
- The phone notification "requests await you" opens the page. The dashboard's "and N more" gives way to the page.
- A link to `panel=leave_inbox` made before this names no panel any more, and opens "היום", where the card is.
**Why:** one list is one truth; rule 6 keeps the closed requests reachable.

## D-475 — "דוח 1" in the drawer: "שליחה", "נשלח", and "✓ HH:MM" on its button
2026-11-27 · accepted · refines D-293, D-472 · closes OI-387 · decided under D-170
- The report opens in the drawer with stops, at its full stop. Everything it did stays: the day and its arrows, a
  span of days, the counts, a section per unit with its names, the reasons switch, the text copy and the image to
  share or download, and each unit's confirmation.
- The words follow the package: the action is "שליחה" (again: "שליחה מחדש"), a section stands "נשלח", "טרם נשלח"
  or "השתנה מאז השליחה". In the code it is still the confirmation of the day report (D-293).
- A report is sent, as the actor sees it, once every section they see stands confirmed. The button that opens
  today's report then reads "✓ HH:MM", the time of the latest confirmation, in the organization's time zone, and is
  read aloud as "דוח 1 נשלח HH:MM". It still opens the report. A change after that returns it to "דוח 1".
- The same button is the commander's, in the unit's block, and the card's, for who has no block (D-472).
**Why:** the package's Report 1 drawer; a commander should see at a glance that today's report is done.

## D-476 — New leave and the leave card in the drawer of the new interface
2026-11-27 · accepted · refines D-275, D-119 · closes OI-388, OI-390 · decided under D-170
- The panel `leaves` opens in the drawer with stops (`LeaveDrawer`), not in the modules' drawer. "יציאה חדשה" opens
  at its full stop; the leave card opens at half and grows for its history. Both keep their place in the URL.
- New leave keeps every capability of the request sheet (D-275): the soldier, several rows, a row that repeats,
  the reason, extra fields, "לאשר מיד" for who may, the rule warning and the rule question, a collective leave and
  the leave-round plan behind their buttons. What changed is its face: the type is a row of chips; each row shows
  how many days it holds; the days are also picked on a month ("בחירת הימים בלוח": one tap a day, a second a range,
  no day that has passed), beside the two date fields, which stay for typing.
- The leave card: the drawer is named by the leave's type; a white card holds the days large, the type and the
  number of days, the badge, the soldier, the reason and who handled it. The actions have equal weight, two in a
  row; approving alone is filled. Edit, cancel, approve, reject, reopen and copy show by permission, as before.
- A status is written as the badge everywhere a leave is listed: "ממתינה", "אושרה", "נדחתה", "בוטלה". The board's
  marks keep their own words in their names.
- The strip tells the leave round (an approved leave of a batch, D-268) from another absence: quiet for the round,
  filled for the other. The month does not draw the round (`03` §1.10). Both are days away for "בבית".
- Not built here: the move out of the leave round (OI-394), and the type's name on a waiting request's segment
  (OI-395).
**Why:** the package's "New leave" and "Leave card", without losing what units use.

## D-477 — Corrections to the drawers of "היום": old links, the sent state, the dates month, the keyboard
2026-11-27 · accepted · amends D-474, D-475, D-476 · refines D-465, D-473 · decided under D-170
- **Old links (amends D-474).** A link to `panel=leave_inbox` is read as `page=requests`: it opens the page of
  requests for who the page is for, and "היום" for anyone else. It no longer just names nothing.
- **A page names its destination (refines D-465).** An address with `page` and no `tab` opens the page's own
  destination, also when it names a view of the board.
- **Sent (amends D-475).** For who reads the report's summary (its owner, or a confirmer where no owner is named), a
  report is not sent while a unit outside their view is not confirmed (D-303). Anyone else answers for the sections
  they see.
- **The dates month (amends D-476).** The range being built is the month's own: a first tap is always one day,
  whatever the two dates held, and the second tap makes the range. The month opens on the month of the first date
  and follows it when it is typed. Its days are read as dates only; it says nothing of where anyone is.
- **The drawer with stops (refines D-473).** It recovers the keyboard when the control that held it is gone, as the
  modules' drawer does, so Escape still closes it after an answer. Its title is a level-2 heading. A form (edit,
  copy) and the comment field ask it for its full stop.
- **The dashboard's "עוד N".** It shows to who the page of requests is for, by the same answer; pressing it names
  the page and closes the dashboard's drawer the regular way, so Back does not return to the dashboard.
**Why:** the review of the batch.

## D-478 — "איתך היום": a presence-only permission, `presence:view`, answered by name on the server
2026-11-27 · accepted · supersedes D-457 · extends D-040 · refines D-459 · decided by the owner (OI-393, OI-384); the
details under D-170
- **The permission.** A resource `presence` with one action, `view`, checked on the holder themself (a soldier
  target). It is a pair like any other: given by a role, through a rank binding, a grant or the baseline, and listed in
  the roles editor as "מי בבסיס איתי".
- **What it answers.** `soldiers.presentWithMe()`: the organization's today and, for each soldier on base, their id,
  first name and last name. On base: an active, not archived soldier whose primary unit today is the holder's own
  primary unit or a unit under it, other than the holder, and not away by an approved leave of a type that makes them
  unavailable (a request that waits counts for nothing, D-134). NULL when the holder has no unit today. It answers no
  leave, no type, no reason, no other day, and nothing of anyone outside that unit, also of soldiers whose records the
  holder may not read. Without the permission it answers `forbidden`.
- **The reach.** The holder's own unit and the units under it, never the units above it: the narrowest reach that
  answers "who is here with me". The handoff's field notes speak of the platoon for a soldier of a squad; a reach set
  by level is OI-396.
- **On the server.** The data layer computes the answer inside the command gateway (D-201), over the rows it reads in
  the request's transaction, and returns only the names. No table, view or policy is added, and the API roles still
  reach no table (D-203). The leaves never travel to the client for it.
- **Who holds it.** The migration `20261127000000_presence_permission.sql` adds `presence` to the vocabulary and gives
  `presence:view` to every role that holds `leaves:view`, in every organization, as D-293 gave `day_reports`; the
  device store does the same at version 12. A role keeps its own scope, so the pair answers only for a holder whose scope
  covers themself. The owner's role at bootstrap holds every pair, and the unit template's four roles hold it. Who
  read their unit's leaves already saw more; who read only their own (a plain soldier) gains the names of their unit
  on base today and nothing else.
- **The card (supersedes D-457).** "איתך היום" shows to who holds `presence:view` on themself and has no "לוח"
  (D-466); who has "לוח" sees the same in the unit's block. Its title carries the count, and its body the names, by
  name order (D-094), in one wrapped list. It opens nothing: the unit drawer of the handoff reads leaves, so a door
  there would be a door to nothing for its holder (rule 6). It shows whether or not the holder is on base today, and is
  absent when nobody else is (D-459). Its place stays D-459's: after "דוח 1", before "הסטטוס שלי".
**Why:** the owner's decision of 2026-11-27: a plain soldier sees who is on base with them, names only, with no leave
details and no board. Computing it on the server keeps rule 4: the names are all that leaves the gateway.

## D-479 — "איתך היום" after review: the own unit only, the rank constraint on oneself, a narrow read, export format 7
2026-11-27 · accepted · supersedes D-478 (its reach) · refines D-478 · decided under D-170 (the security review of the
batch)
- **The reach (supersedes D-478's).** `soldiers.presentWithMe()` names the soldiers whose primary unit today is the
  holder's own primary unit, and no other: not the units under it, nor those above it. A soldier placed at the root
  (a clerk, a medic, headquarters) sees only the others placed at the root; a squad soldier sees their squad. The unit is
  the one the policy reads (D-054), so an attached membership places nobody there. Until OI-396 sets a reach by level,
  the role's scope only decides whether the holder may ask, never how far the answer reaches, so the answer must not
  reach beyond the one unit a scope on oneself always covers.
- **The rank constraint on oneself.** `presence` is asked about the holder themself, so a source's
  `subject_rank_constraint`, which ranks other soldiers against the holder, does not narrow it on the holder's own record
  (`RANK_FREE_ON_SELF` in `domain/policy`). On any other soldier it applies as before. Without this, a pair given
  through a `junior` source, or to a holder without seniority, answered `forbidden` while the roles editor showed it.
- **The read.** The server reads the soldiers placed in the unit and only their leaves, keeps the approved ones that
  cover today, and reads only the types those name; not the organization's leaves. The day, the actor and the unit are
  the server's: any argument a caller sends is ignored. The screen asks again 30 seconds after the first change to
  leaves or leave types (`TODAY.withMeRefreshMs`), so a burst of changes costs one read per open card.
- **The day.** The screen shows an answer only when its day is the screen's today; a screen that counts days in the
  device's zone (D-160) shows nothing while the two differ.
- **No access.** A holder whose answer exists (they have a unit today) gets "היום" even when they read no organization
  and no soldier, instead of the no-access notice (D-151, D-160).
- **Export format 7.** `EXPORT_FORMAT_VERSION` is 7. `load_organization_export` (migration
  `20261127000100_export_format_7.sql`) reads 5, 6 and 7, and gives a role of format 5 or 6 that holds `leaves:view`
  the pair `presence:view`, as the migration of D-478 gave it to the stored roles. Format 5 is still numbered as D-373
  says.
**Why:** the review found that D-478's reach followed the unit tree beyond what the decision meant, that a constrained
source refused the holder their own answer, that the read cost the whole organization's leaves on each change, and that
an older export would lose the pair.

## D-480 — The board of the new interface: one frame, the selected day, a range per view, the options menu
2026-11-27 · accepted · builds D-463 ("only missing", the phone's calendar) and D-462 · supersedes D-339 (the phone
calendar), D-301 (where focus mode is kept and what it hides) and the old strip of D-456 for the board · amends D-193
(the board's day headers on a phone), D-217 (a phone's timeline) · refines D-458 · decided under D-170 (R5·3)
- **The frame.** Every view sits under one head in the flow: the month as the title (an `h2`; the organization stays the
  page's `h1` for readers, D-175), two arrows beside it (the tap path of a swipe, D-458), "היום" once the view has left
  today, and a glass capsule with the view switcher (the fan) and the options. The handoff's title that shrinks into a
  centered capsule on scroll is not built: the head stays, and the content scrolls below it.
- **The selected day** is the URL's `day`, the same param the day report and the rules panel read (D-134, D-141).
  Choosing a day drops `from`, so a day, week or month window follows it (`dateWindowOf` anchors on `from`, then `day`,
  then today); a rotation and a free range keep their own days. Today leaves `day` out.
- **A range per view.** The calendar shows the weeks of the selected day's month. The movements read 14 days before
  the selected day and 42 after, and 28 more at either end as the scroll nears it, up to `DATE_WINDOW.maxDays`; they open
  on the selected day, which is today unless one was chosen (the handoff's "always opens on today" yields to §2's one
  selected day). A phone's timeline shows the selected day's week until a range is chosen (D-217 stays on a wide
  screen). "טווח" in the options offers week, month, each rotation and another range; two and four weeks are no longer
  offered, and old links to them still read.
- **The views.** `view=list` is the movements on every width; the old person list is removed, and the timeline sorted
  by days away replaces it. The new calendar is every width's. A phone's timeline draws the person bars of the handoff;
  a wide screen keeps the timeline grid that drags, with its leave colors and heat row, until R5·6 (OI-397). The table
  is a wide screen's only (`DESKTOP_ONLY_VIEWS`).
- **The options menu** (`kit/OptionsMenu`, OI-386): rows "יחידה" (only with more than one unit to choose), "טווח"
  (timeline and table), "מיון" (seniority, name, days away, and "מיון מתקדם" into the builder for several rules or a
  property), "קיבוץ" (D-452), "סינון" (the set conditions, each opening its rule in the builder, "הוספת תנאי" and
  "ניקוי הסינון"), and "צבעים" where the old bars still draw; after the divider, "תצוגות שמורות" and "מיקוד". A sort,
  grouping or filter other than the default puts the dot on its icon; the unit and the range are scope, not options.
  The filter row under the strip is removed: a single condition is removed in the builder.
- **Saved views** open from holding the view switcher, or from the options (D-458); the view sheet is removed. A save
  equal to a saved view is refused in a dialog that names it and opens it (D-462).
- **Focus mode** hides the head and the tab bar and leaves a centered capsule with the month or the range, which ends
  it, as the key and Escape do. It is kept on the device, not the browser session; a phone turned on its side (a coarse
  pointer in landscape) enters it.
- **Calendar.** A cell names its requests (approved or pending, never the leave round), three and then "+N", and is soft
  amber when the heat row breaks a rule that day (D-141). A tap selects; a second tap opens the drawer to the middle; a day
  of another month moves the board there. Holding a day starts a range, and "בחירת טווח" in the drawer does it by tap;
  the tray "יציאה לחיילים · N ימים" opens the new-leave form on the days with no soldier named (a draft's soldier is
  now optional). A swipe sideways moves the month, up and down the drawer's stop; the handle moves one stop on, and from
  the full stop back to the edge. The drawer is part of the board, not a modal: the day, its fraction (which opens the
  unit's drawer on it), a band "מתחת לסף ביום הזה" on a day below a rule that opens the day's rules (D-141), and the
  day's leaves cut by day (§1.15). A request is drawn in each of its cells, not as one bar
  across them; a leave of the round that waits, as a move does, is named in its cells too (D-481). At the middle stop a
  week is 44 px high, not the handoff's 40, so each day stays a 44 px target. The drawer's stops hold no history entry:
  the drawer is part of the board, as a scroll is, and the back button leaves a screen and never replays a view change
  (D-332); it never covers the board, so there is nothing for "back" to close. Past days take `text-muted`, not the
  package's `past` gray, which is below 4.5:1 on the canvas.
- **Timeline on a phone.** A row is the person's name (the person card) and one bar of runs; a leave's run opens its
  card and is a 44 px target; the bar draws the first lane of requests and of the round, and a leave over another, or a
  marker, takes a lane below it (D-111); days on base tapped in a row make a range, and the tray "יציאה עבור X · N ימים" carries the
  impact line. Its rows and day headers are 44 px high; a day is as wide as the week's width allows (about 37 px on a
  phone), since the handoff fits the week to the screen, and a month narrows a day to 24 px (WCAG 2.5.8's minimum) and
  scrolls. Picking days in a row is the finger's path; the keyboard's and a reader's is the calendar's day and
  "בחירת טווח", whose tray opens the form where the soldier is chosen. A day's header selects it and opens the unit's
  drawer; on a phone the day report is reached from "דוח 1"
  of "היום". A month or a rotation scrolls sideways under the names.
- **Movements.** A leave leaves on its first day and returns on its last (D-193's convention); a leave of one day is
  listed once, as leaving, in the movements and in the calendar's drawer alike. A tap on a day's header selects it
  without moving the list. The leave round of a day
  and a direction is one row that opens to its names, a plain row for one person; requests are rows of their own. A run
  of days with no movement is one dashed line; today always shows.
- **The impact line** appears only where the rules answer the actor (D-162, D-463): in the timeline's tray, from a
  leave away on the days, and beside a pending request revealed by a swipe, from the request as approved. The calendar's
  range tray has none, since no soldier is chosen yet.
- **Answers on the board.** A swipe on a pending request reveals ✓ for who may approve and ✗ for who may reject;
  a closed row of the leave round says "ממתינה" while a leave of it waits; the row opens the leave
  card, which is the tap and keyboard path. The toast with "ביטול" follows as on "היום" (D-467).
- **"היום"'s block.** The fraction opens the unit's drawer on today; a day column opens the board on its day with the
  drawer at its middle stop (§1.13).
- **"Only who is missing"** is gone from the URL, the builder and saved views; a saved view that kept it drops it on read,
  as it drops any param no longer known (D-384).
**Why:** the handoff's board spec (`03`), followed in its order over `02` and `01`; where it is silent or leaves a gap
open, the smallest choice that keeps every capability reachable (D-464) and every gesture a tap path (D-458).

## D-481 — Moving a leave out of the leave round: "בקשת הזזה", "אישור ההזזה", "השארה במועד המקורי"
2026-11-27 · accepted · closes OI-394 · refines D-476 · decided under D-170
- A leave of the round (a leave with a batch) offers "בקשת הזזה" where any other offers "עריכה"; it is the same edit
  of its dates (D-123), so its status follows the reschedule policy (D-064).
- Once its dates differ from where the round put it, its card says "הוזזה מ־X ל־Y". X is read from its thread: the
  value before the first change of each date (`leaveMoveOf`); nothing is stored for it (D-019).
- Its approver sees "אישור ההזזה" and "השארה במועד המקורי", never "דחייה": the second edits the dates back and, when
  the leave still waits, approves it, each step through the rule gate.
- In a list, a pending leave of the round has no quick ✗, on "היום" and on the board: a row cannot know cheaply whether
  it was moved, and rejecting a round leave by a swipe would take the soldier's leave away. Its card decides.
- Not built: the original place drawn as a dashed gap on the timeline while a move waits (OI-398).
**Why:** the handoff's flow (`02`); the row's restraint protects the soldier's planned leave.


## D-482 — "ניהול" builds its designed pages: חיילים, הוספת חיילים, הצטרפות, כללי נוכחות
2026-11-27 · accepted · builds D-456's designed tools · refines D-465, D-468, D-461 · amends D-282, D-150 · decided under
D-170 (R5·4)
- **Pages.** A designed row of "ניהול" opens a page over it, in the URL as D-465's pages are: `page=soldiers`
  ("חיילים"), `page=joins` ("הצטרפות"), `page=rules` ("כללי נוכחות") and `page=add_soldiers` ("הוספת חיילים"). A page
  shows only to who may open its tool (D-455); an address that names one for anyone else is put right. Each page has
  the handoff's head: a round glass back button, the title at 28, the page's tools on one glass capsule, and one line of
  what it holds ("פלוגה ב׳ · 16 חיילים"). "הוספת חיילים" is a temporary full screen: no tab bar, ✕ instead of back, and
  closing it returns to "חיילים" (`PAGE_PARENTS`).
- **The rows' values.** "חיילים" the count the actor sees, "בקשות הצטרפות" what waits (amber), "תכנון סבב יציאות"
  (D-486) and "כללי נוכחות" how many are on ("2 פעילים").
- **The list's options live in the URL** (D-023), in one param `people`: the order (by command rank then name, the
  default, or by name), the grouping (none, unit, command rank or a single-selection tag category, as the board's,
  D-452; by unit by default when the list covers several units), the inactive (hidden by default), and the seven days
  (shown by default). Each holds only what differs from the default; leaving the page drops it. The search is the
  page's own state: a word typed is not a view.
- **The list** reuses the board's rows (`boardItems`) on today: one model orders and groups people everywhere. A row is
  the name, the command rank and the tags held now, and seven dots, today first and larger, filled on base and hollow
  at home; a soldier whose leaves the actor may not read has no dots, never dots it cannot know (rule 4). The list is
  not windowed: a unit's list is hundreds of rows at most (OI-403).
- **Drawers in the URL.** `panel=soldiers&entity=<id>` is the person card (D-483), `entity=archive` the soldiers'
  archive; `panel=rules&entity=<id|new|archive>` the rule's drawer and the rules' archive (D-485);
  `panel=account_links&entity=<id>` the request's "זה הוא?" (D-484). The modules' drawer keeps only the full form of one
  new soldier (`entity=new`) and the board's rules of a day (D-141).
- **Removed** (D-464): the soldiers' list module and its quick entry (`QuickEntry`), the account-links module and its
  bulk approval, and the rules list of the rules drawer. A link made before still works: `panel=soldiers` opens
  "חיילים", `entity=quick` "הוספת חיילים", `panel=account_links` "הצטרפות".
- **הוספת חיילים** (amends D-282): every row goes to one unit from today, chosen at the top among the units the actor may
  place a new soldier in. A row is a first and a last name, and, where the actor may set private details there, a
  personal number and an email; a nickname or a phone a list brought shows on its row. "הדבקת רשימה" and "ייבוא מקובץ"
  (a CSV read in the browser) fill the same rows; a list that holds a detail the actor may not add there is refused
  whole, naming the column, so nothing pasted is dropped unseen. "הוספת N חיילים" saves the ready rows one by one; a
  saved row leaves, a refused one stays with its reason. The toast says how many were added, with no "ביטול": the new
  soldiers' cards are where a mistake is fixed, and archiving is not the inverse of creating (it keeps the personal
  number). "חייל אחד בטופס המלא" opens the full form (rank, unit or none, a start date, custom properties), which
  replaces the screen and opens the new soldier's card once saved.
- **The toast** of "ניהול" is one region for the workspace (`NoticeScope`). A refusal of a step taken inside a drawer
  shows in the drawer, which stands over the toast.
**Why:** the handoff's Manage screens (`01` §2 and §4, `02` Screen), with everything the replaced modules did kept
reachable (D-464).

## D-483 — The person card and the multi-select of "חיילים"
2026-11-27 · accepted · refines D-482, D-461, D-458 · decided under D-170
- **One card, two heights** (`02` Person card). At half height: the name, the command rank and the unit, the tags held
  now, the personal number and the phone with a copy button each (for who reads them, D-018), and, for who reads the
  soldier's leaves, where they are and what comes next with the 14-day strip. "כרטיס מלא" grows it to the full card:
  every section of the soldier's page by its own permission (profile, tags, private fields, placement and transfer,
  seniority, access, history). It opens from any name, the board's included.
- **Days on the strip** are chosen as on the month for who may create a leave for the soldier: a tap starts a range, a
  second ends it, and "יציאה עבור X · N ימים" opens the new-leave form on them (`03` §1.2). No "יציאה עבורו" button.
- **"⋯"** holds the rare actions: "ניתוק" of the account, for a linked soldier whose link the actor may revoke (the linked
  accounts' list of the removed module lives here now), and, last, "העברה לארכיון" in `status-error` (D-461). The
  question names the soldier; the toast offers "ביטול", which restores. The archive is a drawer from the options,
  "ארכיון · N", for who may restore.
- **The pencil** and in-place editing of the card are R5·5's, with the profile of "אני", which is the same component
  (OI-401). Until then the full card's forms edit, and stay in the card after a save.
- **Multi-select.** Holding a row, or "בחירה" in the options (D-458), turns the rows into checkboxes and the tab bar into
  the tray "N נבחרו". Its actions are those every chosen soldier allows (D-076): "יציאה" for who may create a leave for
  each (one soldier: the new-leave form; several: one collective leave with them chosen, the draft's `soldier_ids`), and
  "העברה" for who may move each and place in a unit: one unit and one date for all, each soldier moved by their own
  command; the toast says how many moved, and a refusal is said for the first it stopped. "תגיות" waits for the tag
  picker of R5·5 (OI-400).
**Why:** the handoff's Person card and Soldiers, with the old soldier's page kept whole behind "כרטיס מלא".

## D-484 — "הצטרפות": the queue by readiness, "זה הוא?", and "אישור N"
2026-11-27 · accepted · supersedes D-150 (the module) · refines D-447, D-448, D-451 · closes OI-382 · decided under
D-170
- **The page** lists what waits, in three groups by the assessment (D-447): "מוכנות לאישור" (one candidate, no
  conflict), "דורשות בדיקה" with the reason on an amber chip ("מספר אישי שונה", "כמה מועמדים", "פרטים שונים", "דוא״ל
  שונה", "שם שונה", "נותק בעבר"), and "חיילים חדשים" (no candidate). A row is the name and the personal number asked
  with, never masked. The handoff's company commander sees one list without headers because all that reaches them is
  new soldiers; the groups follow the assessment, so who sees only new soldiers sees one group.
- **A new soldier's unit** is chosen on the row's "מחלקה" chip, among the units where the actor may create a soldier,
  approve and place (`useLinkPlacements`). The row is then counted in "אישור N".
- **"אישור N"** in the capsule links every ready request (D-448) and makes a new soldier of every placed one, in that
  unit from today, linked to the request; one after another, and a refusal does not stop the rest. The card of "היום"
  shows "N מוכנות · M לבדיקה", up to three rows that open their drawer, and "אישור N" for the ready ones.
- **"זה הוא?"** (the drawer): the requester and when they asked. One candidate: their row and, for a conflict, the amber
  block "{field} שונה מהכרטיס" with the request's value over the card's (the card's for who reads private details);
  "כן, לקשר" and "לא". Several: "מי מהם?" with the candidates as choices, "לקשר" and "אף אחד". None: "ליחידה" and
  "יצירה וקישור", and "עוד". "לא", "אף אחד" and "עוד" open "חייל אחר" (any soldier the actor sees, by name, linked after
  a confirmation) and "דחיית הבקשה", which asks first and has no "ביטול" (the requester is told, D-168).
- **A new soldier from a request** gets no command rank and starts today; both are set later on the card. The removed
  form's rank and date were rarely needed at the moment of approval, and the card holds them.
- **After a link** the toast says who was linked and offers "פתח כרטיס". It has no "ביטול": unlinking does not bring the
  request back (D-451), so it would not undo; unlinking stays on the card's "⋯".
- **No swipe on a row** (the handoff's ✓ ✗): each request is answered in its drawer, and the ready ones together from
  the capsule. "No per-row action buttons in lists" (`02`) leaves the tap path as the drawer (OI-402).
**Why:** OI-382: the old module called any candidate "by name" and said no reason; the handoff's screen replaces it.

## D-485 — "כללי נוכחות": "לא חל", the switch, the rule's drawer and the archive
2026-11-27 · accepted · builds D-461 for the rules · refines D-140, D-031 · decided under D-170
- **The list** groups the live rules by the unit they apply to, in priority order (higher first, D-140). A row is the
  name, the sentence (unit · who · bounds) and the switch "פעיל" for who may update the rule. A rule that is off is
  quiet. "soft", "hard" and "priority" never show on the list.
- **"לא חל"** marks a rule that a higher rule replaces on every day it would apply: both enabled and live, the same unit,
  scope, people (the canonical population, D-067) and grouping, the higher one's dates holding the lower one's, its
  rotation the lower one's or none (`overridingRule` in `domain`). It is read from the rules alone, so it shows before
  any day is evaluated; an override on some days only is still the heat row's (D-031). The marker opens the rule that
  wins; switching off or archiving that rule takes the marker away at once.
- **The rule's drawer** shows the rule as a sentence of chips (unit, who, bounds, dates) and, quietly, what else it does
  ("לא לאפשר חריגה", "בקשות ממתינות נספרות", off). The pencil opens the current form in the same drawer at full height
  (OI-385); "⋯" holds "העברה לארכיון", asked by name, undone from the toast (D-461). A new rule comes from "+" in the
  capsule and opens on the form.
- **The archive** is a drawer from the options, "ארכיון · N": an archived rule opens in the same drawer with
  "החזרה מהארכיון", and returns to its place.
- **The board's rules drawer** keeps the broken rules of a day (D-141) and the configuration conflicts of the board's
  days, with a door "כל כללי הנוכחות" to the page.
**Why:** the handoff's Availability rules (`01` §8, `02`), with no reorder command (D-461).

## D-486 — Leave-round planning has its own entry: a row of "ניהול" and a card of "היום"
2026-11-27 · accepted · refines D-459, D-471, D-476 · closes OI-389 · decided under D-170
- **The entry.** The planner opens in the drawer of the new interface at full height, `panel=leaves&entity=round`,
  titled "תכנון סבב יציאות". It is for who may create leaves for more than one soldier while an open rotation exists
  (D-316), as the new-leave form offered it; the form's "סבבי יציאות" button is removed, and its collective leave stays.
- **The row** "תכנון סבב יציאות" stands between "בקשות הצטרפות" and "כללי נוכחות", as the handoff draws it. Its value
  says who is left out: "N בלי סבב יציאות", or "מתוכנן" when nobody is.
- **Who is left out:** of the soldiers the actor may create leaves for who serve in the rotation a plan starts in (the
  one in view, else today's, else the first open one), those with no leave of a batch there, waiting or approved (a
  leave of a batch is the leave round, D-268). Derived on each read, never stored (rule 3).
- **The card** "סבב יציאות · תכנון" (D-459's last place) shows to the same actor while anyone is left out: the count, the
  rotation's name, and the title opens the planner. Once everyone has a round it is absent (D-459), which is the
  handoff's "at rotation start".
**Why:** OI-389; most leaves of a rotation come from its leave round, so its planning cannot hide inside another form.

## D-487 — "ניהול" after review: settled access, partial results, no unit, private details, targets and layers
2026-11-27 · accepted · amends D-482, D-483, D-484, D-485 · decided under D-170 (the review of R5·4)
- **A page waits for its answers** (amends D-482). A page of "ניהול" is closed as not the actor's only once the answers
  behind it are in: "הצטרפות" waits for the review permission and for the list of pending requests (a unit-scoped
  reviewer is allowed only by what they read), "הוספת חיילים" for where the actor may place a new soldier. Until then
  the page shows that it loads. A page once allowed stays while it is open: approving the last request leaves
  "הצטרפות" open and empty.
- **The full form for who may place nowhere** (amends D-482). Who may create a soldier only with no unit gets "+" and,
  on "הוספת חיילים", the door "חייל אחד בטופס המלא" beside the line that no unit takes rows.
- **No unit from a request** (amends D-484). Who may create a soldier with no unit may make one so from a join request:
  "ללא יחידה" is a choice of the drawer's "ליחידה" and of the row's "מחלקה" chip, as the removed form offered it.
- **A step on several says what it did** (amends D-483, D-484). "העברה" and "אישור N" end in one toast: how many it did,
  how many were left for their own review (a request whose assessment changed), and the first refusal, which keeps the
  toast until it is put away. The soldiers a move refused stay chosen, so the step can be taken again for them.
- **"אישור N" reads every request again at the run** (amends D-484): a placed new soldier's request too, so one that has a
  candidate by now is left for review and no second soldier is created. It asks no confirmation: a ready request has one
  candidate and no conflict, each is read again at the run, and the toast says what happened; a question on every
  approval would be the one a commander learns to skip.
- **Private details only where they may be set** (amends D-482). Where the chosen unit takes no private details, rows show
  none and the save sends none (D-096); a list that holds them is refused there, as before. Repeats in the grid compare
  personal numbers and invite emails in their normal forms (D-066), so a list pasted twice is marked.
- **Moving reads first.** "העברה" is for soldiers whose placements the actor reads and may change, as the soldier's own
  placement section was.
- **Targets.** A pill drawn small (the "מחלקה" chip, "לא חל") sits inside a 44 px target, as does the rule's switch; the
  14-day strip, where days are chosen, wraps into two weeks so each day is 44 px wide.
- **The rules' drawers are the rules module's** (amends D-485): a link to a rule, the archive or a new rule opens only for
  who may open that module, and a new rule only for who may create one somewhere.
- **History.** Choosing on "חיילים" is a layer: the back button ends it. A drawer that opens another in its place (the card's
  "יציאה עבור X", a rule's "לא חל" to the rule that wins, "פתח כרטיס" after a link) replaces it, as the old modules'
  rows did: the stack is one layer and the back button closes it. The archive's opened row and "כרטיס מלא" are states of
  one drawer, not layers; the archive's row has its own way back.
- **The search narrows the choice**: the tray counts and acts on the chosen rows in sight.
- **Linked accounts.** The list of every linked account is not carried over: unlinking is on the soldier's card. An
  account whose soldier the actor does not see cannot be unlinked from the screen now (OI-404).
- **The undo of an archive** says a refused restore in the restore's words. One toast shows at a time: a later one replaces
  it and its "ביטול" with it; the archive drawer still restores.
- **The dots wait** for the answers of whose leaves the actor reads, the first time the list shows.
**Why:** the review of R5·4 found pages closed before their answers, lost paths (the full form, "no unit"), partial results
said as all or nothing, a second soldier possible from a stale assessment, private details refused late, and targets under
44 px.

## D-488 — "אני" builds its designed screen: the profile, "הסבב שלי", "כל הבקשות", "העדפות", and the bell's drawer
2026-11-28 · accepted · supersedes D-470 · supersedes D-350 (its place and figures) · refines D-167, D-299, D-465 · closes
OI-391 · decided under D-170 (R5·5)
- **The screen.** "אני" is one screen for everyone (`01` §4, `02` Me): the open block is the profile, the soldier's own
  person card (D-489); then two fixed cards in a fixed order, "הסבב שלי" (where the soldier is, what comes next, and the
  14-day strip; its title opens the page) and "הבקשות שלי" (the open and coming requests, three of them, each with its
  badge, and the door "כל הבקשות"); then the thin row "העדפות". A soldier whose own record the actor may not read sees the
  account's name in its place (D-076).
- **Pages**, in the URL as D-465's are: `page=rotation`, `page=my_requests`, `page=preferences`, all of the tab `me`, with
  the head of `PageTop` (back circle, the title at 28). "הסבב שלי" and "כל הבקשות" are for who reads their own leaves;
  an address that names one for anyone else is put right once that answer is in (D-487's "a page waits for its answers").
- **"הסבב שלי"**: the rotation's name; three figures, days on base and days at home so far and the soldier's own requests
  approved (`approvedRequests` of `myRotationFigures`); the month (`kit/Month`), which goes back to past months; days
  chosen there make "בקשת יציאה · N ימים" for who may request now, as on "היום"; a legend of what the month draws (a day
  away, a request that waits; the board's month draws no leave round, `03` §1.10). The figures of D-350 the package does
  not draw (the approval rate, the next leave, the days left) leave: the next leave is the strip's line, the open
  requests are the card of "אני". The door "הסבב שלי" also ends "היום"'s month, and "הסטטוס שלי" opens the page.
- **"כל הבקשות"** (titled "הבקשות שלי", as drawn): "פתוחות" and "היסטוריה" as a segmented choice, rows of the type, the
  days and how many, and the badge; a row opens the leave card. The part shown is the page's own state and opens on
  "פתוחות", where what may still change is: a link to the history is not a view anyone shares.
- **"העדפות"**: "מראה" (D-181), "התראות" (this device and the kinds, D-356), "עבודה" for who approves their own requests
  (the "approve now" default, D-121, D-299; it also stays on the page of requests), "חשבון" (signed in as, installing the
  app where offered, D-184, and the dev identities, D-006), and "התנתקות" at the foot (the word of the package). Saved
  views stay in the board's options (D-480), where they are made and applied; "עבודה" does not repeat them.
- **The bell** on "היום", "ניהול" and "אני" opens the notifications drawer (`panel=notifications`): what others did on the
  soldier's own requests in the last days (D-352), newest first, unread bold, marked seen on opening; a line opens its
  leave card in the drawer's place. It is for every linked soldier who reads their own leaves, in routine too (an update
  of the last days still matters there), not only while a rotation takes requests (D-470's limit).
- **Removed** (D-464): the drawer "שלי" (`panel=my_leaves`), its next days, its "הסבב שלי" section and its updates
  section. A link made before opens "כל הבקשות" (`withOldMine` in the search). Signing out is on "העדפות".
**Why:** the package's Me (`01` §2 and §4, `02` Me), with every capability of the drawer and the user menu reachable.

## D-489 — The person card's edit in place and the tag picker, one component with the profile of "אני"
2026-11-28 · accepted · extends D-483 · refines D-463, D-130, D-476 · closes OI-395, OI-400, OI-401 · decided under D-170
- **One component.** The profile of "אני" and the person card render the same body (`ui/shell/person`): the tags held now,
  the personal number and the phone with copy (for who reads them, D-018), and, expanded on "אני" (the chevron), "פרטים"
  (the nickname, "ביחידה מאז" from the open placement for who reads placements, the invite email) and "שדות נוספים" (the
  custom fields, D-016, in their order).
- **The pencil** shows for who may change anything of the soldier: on "אני" beside the chevron, on the card beside "⋯".
  Editing turns the fields into inputs in place, each by its own permission: the name, the nickname, the command rank and
  the custom fields with `soldiers:update`; the personal number, the phone and the invite email with
  `soldier_private:update` (which needs reading them, D-096); the tags with `soldiers:update` (D-130). The unit is never
  edited here (a transfer is "⋯", D-483); the status and a tag's lifetime stay in the full card's forms. ✕ puts back,
  ✓ saves the profile, then the tags, then the private details, each by its own command and version (`useCardSave`); the
  first refusal stops there and says so. A save that changed something ends in the toast "הפרטים נשמרו" with "ביטול",
  which saves the values the edit opened on from the versions the save left. On the card the edit grows the drawer to its
  full stop. D-463 stands: a soldier with no permission over their own record has no pencil.
- **The tag picker** (`02` Tags on a soldier): in the edit each chip has ✕ and "+" ends the row; "+" opens a list attached
  to it, with a search, grouped by category, a ✓ beside what is held. A single-choice category keeps one (D-065). Who may
  create tags gets "הוסף: X" for a name no live tag has; with several categories it asks which one, with one it does not.
  Each category keeps the lifetime it holds now (D-222); choosing "for this rotation" stays in the full card.
- **"תגיות" in the tray of "חיילים"** (OI-400): for who may update every chosen soldier. The picker shows ✓ for a tag every
  chosen soldier holds and a dash for one some hold; a press sets it on all or off all. "שמירה" saves each soldier's sets
  by their own command, one after another (`useSetTagsOfMany`); the toast says how many were tagged and the first refusal,
  and the refused stay chosen (D-487).
- **The strip** (OI-395): the days of one leave are one segment across them, and a request that waits carries its type's
  name; a day on base stays its own. Each day still reads its own words, the type's name included. Days where days are
  chosen (the person card) keep a segment each, in their weeks.
**Why:** the package's "the profile is my person card" and its in-place edit, built once for both places; OI-400 and
OI-401 waited for these components.

## D-490 — "אני" after review: a save that stops halfway, a tag made in the edit, the bell's drawer, failed reads
2026-11-28 · accepted · amends D-488, D-489 · decided under D-170 (the review of R5·5)
- **A save that stops halfway** (amends D-489). The card's save still runs the profile, the tags, then the private details,
  and the first refusal still stops the rest; but what was saved before it stands as a result: the save answers the
  versions it left and the "ביטול" of what it saved, the edit stays open on those versions with the refusal said in it,
  and ✓ again sends only what is still to send, never a stale version.
- **"ביטול" of the tags** puts back the exact sets the soldier held when the edit opened (`restore`), not a choice per
  category: a tag made in the edit ("הוסף: X") is taken off again, and a single-choice category never ends with two.
- **A tag made in the edit** joins the card the edit opened on (`cardTagsWith`): into its category's group, or a new group
  when the category had no live tag, in the category's default lifetime. It is shown and saved like any other.
- **The tray's count** names only the soldiers whose sets changed: who already held the choice is sent nothing and is not
  counted as tagged.
- **The bell's drawer** (amends D-488) is for who has the bell: an address that names `panel=notifications` for anyone else
  is put right once the answer is in.
- **A failed read on "אני"** says so in its card ("הסבב שלי", "הבקשות שלי"), and the card's door stays; while it reads, the
  card shows that it loads. "הסבב שלי"'s month reads the organization's today, so its own failure shows too.
- **Each chip's ✕ names its tag** ("הסרת התגית נהג"); "הוסף: X" matches an existing name whatever its case, as the search
  does.
- **Not changed:** the pages of "אני" are not put right for an unlinked session: the workspace is never shown to one
  (the router sends it to onboarding), so that case cannot arise there.
**Why:** the review of R5·5 found a save that could not go on after a partial refusal, an undo that kept a tag made in the
edit, a made tag that vanished, a drawer open to anyone by address, failed reads that hid their cards, and unnamed ✕s.

## D-491 — The desktop pass: the side rail, the side panel, "ניהול" beside its page, the people table, the wide board
2026-11-28 · accepted · builds D-460 · supersedes D-480's wide-screen grid, D-112 (the color mode) and D-310 (the heat row
on the timeline) · amends D-143, D-482 · closes OI-397, OI-403 · decided under D-170 (R5·6)
- **The desktop** is the `md` breakpoint (768 × 512, D-190); a phone on its side keeps the phone's layout.
- **The side rail** stands on the inline start in place of the tab bar: each destination is its icon with its name under
  it, the one in sight on the lighter capsule, "ניהול" with its waiting dot; on "היום" the action circle comes first. The
  rail never slides away on scroll and stays while a tray is up (the tray has its own place at the foot of the content).
  Focus mode and a temporary full screen hide it, as they hide the bar.
- **The side panel.** Every drawer, the drawer with stops and the modules' drawer alike, is a side panel on the inline end,
  the screen's height, with no stops. It is not modal: nothing is dimmed, a press outside does not close it, and the
  content beside it narrows to make room, so the board, a list or a page stays in reach and a press on another row puts
  its own card in the panel. It takes the keyboard when it opens and gives it back when it closes; ✕, Escape and the back
  button close it. A question asked from it stays a modal dialog. A module that needs the room (the units chart, D-318)
  takes the whole content.
- **The centered column.** "היום" and "אני" stay the feed's column beside the rail, not stretched (the handoff's
  recommendation). A page that holds a table ("חיילים") is wider, at most 1040 px.
- **"ניהול" beside its page.** With a page open, the rows of "ניהול" stand in a column on the inline start, the open one
  marked, and the page beside them; with none, the index stands alone; "הוספת חיילים" stays a full screen. A row that
  opens a module opens it in the side panel. While a side panel is open the column steps aside, so the page and the panel
  keep their room.
- **Tables where a row has more than three facts.** "חיילים" is a table: the name, the command rank, the unit, the tags
  and the next seven days; a group's name is a row across the columns. Beside a side panel the rank, the unit and the
  tags give way before the name does. The name is the control (the card, or the
  checkbox while choosing); a press anywhere on the row does the same, and holding it starts choosing. "הצטרפות" and
  "כללי נוכחות" keep their rows: a row there has three facts or fewer.
- **A windowed list** (OI-403): the phone's rows and the table alike render only what is in sight, over the page's own
  scroll, with the groups' headers scrolling with the rows (the handoff: not sticky).
- **The wide board** (OI-397): the timeline draws the person bars of D-480 on every width. On the wide screen they are
  dragged (D-143): a bar moves, its ends move its days, a marker moves whole, and a drag across days on base marks a new
  leave; the drag's card says the new days, a return to pending and the rules it would break, and the rule gate answers
  the drop. A press that ended a drag opens and picks nothing. The mouse never swipes there; the arrows step the range.
  The name column is wider (176 px) for a name and its rank. A day's header selects the day and opens the unit's drawer,
  as on a phone; the day report is "דוח 1" of "היום". The side panel holds the person card and the leave card beside the
  timeline. The calendar, the movements and the table stay views of the fan on the wide screen.
- **Removed** (D-464): the old timeline grid, its lanes and geometry, its row model and drag overlay; the leave-type colors
  on the board and the "צבעים" option with the URL's `colors` (D-454): a saved view that kept it drops it on read (D-384),
  and an address that named only `colors` opens "היום"; the heat row on the timeline, since the handoff marks no
  threshold on the timeline (`03` §1.9): the calendar's amber days and its drawer's "מתחת לסף ביום הזה" open the rules
  of a day on every width; the old strips' tokens.
- **Found on the way** (amends D-487): "חיילים" and "כללי נוכחות" wait for their module's answer before an address
  that names them is put right, as "הצטרפות" already did; an address opened in a new tab closed them too early.
**Why:** the handoff's desktop rules (`01` §3, `02` "Phone first"), with its open row decided by its own recommendation;
the board's direction ("a wide timeline as the main view, with a side panel") built from the components the phone
already has, so the desktop is one interface and not a second one.

## D-492 — A moved leave's first place, the pinch, and the title that gives way on scroll
2026-11-28 · accepted · refines D-480, D-481 · closes OI-398, OI-399 · decided under D-170 (R5·6)
- **Where a moved leave was** (OI-398). While the move of a leave of the round waits, the person bar draws the days of its
  first place that it no longer covers as a gap with a dashed amber edge, and its new place as a waiting request (amber),
  on every width. Its bar reads "הוזזה מ־X". The first places are read in one read of the events of the round's waiting
  leaves on the board (`useRoundMoves`); nothing is stored (D-019).
- **The pinch** (OI-399): two fingers apart on a phone's timeline show fewer days (a rotation, a month, a week), together
  more; one pinch is one step. Another range starts from a month. The rotation is the one the view is on, or the one that
  holds its first day. The timeline keeps the browser from zooming the page under two fingers. "טווח" in the options stays
  the tap path (D-458).
- **The title** (OI-399): the timeline is a list that starts at the top (§1.5), so once it is scrolled its month gives way
  to a glass capsule in the middle of the head, and a press on the capsule returns the list to its top. The head keeps its
  height, so the list does not jump. The corner capsule keeps its size: the handoff's shrink of the top layer to 36 px is
  not built, since every control there keeps its 44 px target anyway. "חיילים" keeps its head (OI-405).
**Why:** the handoff's board spec (`03` §1.5, §3) and `02`'s move of a round leave; the narrowest build of each.

## D-493 — "הצטרפות": a swipe on a row, and the linked accounts
2026-11-28 · accepted · refines D-484, D-487 · closes OI-402, OI-404 · decided under D-170 (R5·6)
- **The swipe** (OI-402): sideways on a ready request reveals ✓ and ✗; on one to review, ✗ alone; a new soldier's row has
  its unit chip and no swipe. ✓ links the request to its one candidate and the toast offers "פתח כרטיס", as the drawer
  does. ✗ asks first, naming the requester, on a button that is not the primary color, and has no "ביטול" (D-484). The
  row still opens "זה הוא?", the tap and keyboard path to the same answers (D-458).
- **The linked accounts** (OI-404): a door on the capsule of "הצטרפות" (for who reads any live link) opens a drawer,
  `panel=account_links&entity=linked`, of every live link the actor reads: the soldier's name where the actor sees them,
  "חייל" where not, the address and when it was linked. "ניתוק" shows for who may review that soldier's links, never on
  the actor's own (D-163), also for a soldier the actor does not see: the server answers the hint. It asks by name and has
  no "ביטול" (D-451); the soldier's card keeps its own "ניתוק" (D-483).
**Why:** the handoff's join requests (`02`) and the overview the removed module gave (D-487's open question).

## D-494 — Archiving every definition: by name, in red, with "ביטול" where a restore exists
2026-11-28 · accepted · builds D-461 for the modules · refines D-371 · closes OI-297 · decided under D-170 (R5·6)
- Units, unit levels, command ranks, leave types and their groups, tags and tag categories, properties, rotations, roles
  and rank bindings archive as soldiers and rules do: "העברה לארכיון" last in the row's "⋯", in `status-error`; the
  question names the row and says what archiving hides; its button is the soft red, never the primary color (also for
  soldiers, rules, unlinking and a rejection).
- After it, a line in the module says what was archived and offers "ביטול", which restores it, where a restore exists
  (D-371). Rotations, roles and rank bindings have none (OI-320), so their line has no "ביטול". The line stands in the
  module, not in the workspace's toast, because on a phone the module's drawer stands over the toast. Each module's
  archive stays at the foot of its list.
**Why:** OI-297: no archive by accident, and an accident one tap from undone, the same in every tool.

## D-495 — The rule form after the other screens: the drawer's sentence, then "עוד"
2026-11-28 · accepted · refines D-485, D-461 · closes OI-385 · decided under D-170 (R5·6)
- The form keeps one field per part of the command, and orders them as the rule's drawer reads the rule: its name; "איפה"
  (the unit and how it counts there); "על מי" (the population and the rotation); "כמה" (the bounds and the metric);
  "מתי" (the dates).
- What is set rarely waits under "עוד": how it is enforced, the grouping, counting pending requests, the priority, the
  switch and the description. "עוד" is open on an edit, and opens when the command refuses, so no refused field hides.
- Not adopted: editing the sentence as chips in the form. The drawer shows the sentence; the form is where each part is
  chosen, and a chip per field would hide the same choices one tap deeper.
**Why:** OI-385: the handoff asked to revisit the form once the screens around it stood; the drawer's order is what the
commander already reads.

## D-496 — R5·6 after review: a pinch never steps the week, the wide head stays, the panel's Escape from anywhere
2026-11-28 · accepted · amends D-491, D-492, D-493, D-495 · decided under D-170 (the review of R5·6)
- **A pinch is never a swipe** (amends D-492): a second finger ends the swipe under way, so lifting it far from where the
  first went down does not also move the week.
- **The wide head stays** (amends D-492): only a phone's timeline gives its month to the centered capsule on scroll. A
  wide screen keeps its month, its arrows and "היום" in sight, since its mouse has no swipe to step the range.
- **The side panel's Escape** (amends D-491): Escape closes the newest open panel wherever the keyboard is, since the
  panel is not modal; a menu, a picker, a dialog, a tooltip or a drag that takes the key first keeps it.
- **A full screen with its destination** (amends D-491): a page counts as a full screen only on the destination that
  holds it, so an address naming one the actor cannot reach keeps the rail and the tab bar.
- **"עוד" opens on a refused field** (amends D-495): when the form itself refuses a field under "עוד", it opens, as it
  does for the command's refusal.
- **The linked accounts are the reviewers'** (amends D-493): `entity=linked` opens only for who reviews join requests and
  is put right for anyone else once that answer is in.
- **The keyboard is kept**: the tag picker keeps it after "הוסף: X" leaves, so Escape closes the picker; a focused row of
  "חיילים" stays in the page while it scrolls out of sight; a drawer's windowed list measures its place again when what
  stands above it changes.
- **Not changed:** choosing on "חיילים" swaps a row's button for its checkbox. Choosing starts from the options' "בחירה"
  or a held row, where the keyboard is not on the row, and the menu gives the keyboard back to its trigger.
**Why:** the independent review of R5·6.

## D-497 — A phone's board fits its screen: a cell's lines by its height, the page never scrolls
2026-11-29 · accepted · amends D-480 (a cell's "three then +N") · decided under D-170 (the owner's staging screenshots)
- **A month cell names what its height holds** (amends D-480): under the day's number, as many lines as fit, at most
  `BOARD.cellBars` (three). A line is a name or the count, one height for both; when more are away than lines, the last
  line is "+N" for all that are not named, so the count always has a line inside its own cell. A phone of 412×915 with
  the browser's bars and the staging band shows two lines (a name and "+N", or two names); a tall screen shows three.
  The cell clips what it holds, so nothing reaches the next week. At the middle stop the thin bars fit the same way (two
  in a 44 px week), under a number that stays at the top of its cell instead of moving with the bars. Why: the owner saw
  every "+N" on the next week's day number, and the grid as crowded; the cell's measured height, not a fixed count,
  decides how much a phone shows, and who is away is complete in the drawer and the reader's text.
- **The page never scrolls; a scroller holds what it scrolls.** A region that scrolls (the movements, the day drawer's
  leaves, a page of "היום", "ניהול" or "אני") is the containing block of what is placed in it, so a reader's hidden text
  never hangs below the screen and makes the document taller. The movements jump to a day by moving their own scroll
  only, never `scrollIntoView`, which also scrolls every box around the list, the page included. Why: on a phone the page
  scrolled by 624 px under the movements, taking the head's capsule off the top and leaving a dead band under the tab bar.
- **A pending row's pill reaches into its card's padding**, so its name starts where a plain row's does, in the
  movements and in the day drawer.
- **Checked in the browser** (`e2e/board-fit.spec.ts`): at 412×915 and 412×760, every cell's lines stay inside the cell;
  the document does not scroll on the calendar, its drawer, the movements, "היום" and "אני"; every floating button lies
  inside the screen; the end of the movements clears the tab bar.
- **Not changed:** the round button at the screen's side edge in the owner's screenshots is not the app's: no element of
  the app draws it, and it does not appear in a local build or in the tests. Its icon (a triangle and lines) and its
  place, half outside the edge, are the Vercel toolbar's, which Vercel adds to preview deployments, staging among them,
  for a signed-in member of the Vercel team. Users of production do not see it; the owner can hide it in the toolbar's
  own menu or turn it off for the project in Vercel's settings.
**Why:** the owner's screenshots of staging on a phone (412×915, dark).

## D-498 — One swipe row answers every request row: two squares under it, the row shrinks from its edge, keyboard and hover paths
2026-11-29 · accepted · amends D-467 (the circles of "בקשות לאישור"), D-480 ("Answers on the board"), D-493 (the join
swipe) · refines D-458, D-481 · decided under D-170 (the owner's artboard "החלקה לאישור ודחייה" in the Board design)
- **One component.** `ui/patterns/SwipeRow` is the only quick answer on a request row: the movements and the board's day
  drawer (`board/LeaveRows`), "בקשות לאישור" of "היום" and its page (`shell/today/Requests`), and the join requests of
  "הצטרפות" and of their card on "היום" (`shell/manage/joinRows`, `joinAnswers`). It replaces the fixed ✓ ✗ circles of
  "היום" and the two copies that revealed circles by a swipe (the board's and "הצטרפות"'s); `board/gestures`'s
  `useSwipe` stays for moving months and weeks only.
- **Structure and look (the artboard).** Under the row, on its inline end, two adjacent squares at the row's full height,
  56 px each, no corners of their own: ✓ nearer the row, ✕ at the edge, white icons at stroke 2.4. Theme tokens, light and
  dark: `swipe-approve` (#2E6B4A; dark #2F7550), `swipe-reject` (#8E2C22; dark #9A3328), `on-swipe`, `swipe-square`,
  `swipe-open`, the edge shadow `swipe-edge` and the 200 ms `swipe-motion` on the theme's one curve.
- **Motion.** The row does not slide: its inline end follows the finger and the row narrows, so the name stays put. Past
  `SWIPE_ROW.lockPx` (36) it locks open over the squares; earlier it springs back; an open row dragged back past the same
  36 closes. A drag starts once the finger moves `slopPx` (8) more sideways than up or down (`touch-action: pan-y`), so a
  vertical scroll stays a scroll. A row with one square opens to one square's width.
- **Text.** The name never truncates; what follows it (the type, the dates, "יוצא היום") gives way with "…". While the
  row is open the squares take the place of what marks it as waiting (the reader's "ממתינה", a join's reason chip), as iOS Mail and Gmail keep what identifies a row still.
- **Rules.** One row of the app is open at a time (one store for the app). A tap on the open row closes it and opens
  nothing; a press anywhere else closes it (the press still does what it does there). A scroll the person makes closes
  it: a wheel, a vertical drag that starts on the row, or a press elsewhere, which is how a finger's scroll starts. A
  list that moves its own scroll (the movements reaching a day, or keeping their place as days load) does not: closing
  on every `scroll` event closed a row the finger had just opened.
- **After an answer.** The row closes and the answer goes through the screen's `RequestsScope` as before: the same
  commands, the rule gate and the permission checks (D-467, D-063). The answered request leaves its list and the toast
  offers "ביטול" where the actor may take it back. A join's ✕ asks by name and has no "ביטול" (D-484); a join's ✓ keeps
  D-493's toast with "פתח כרטיס" and no "ביטול", since unlinking is its own confirmed step (D-451).
- **Which squares.** Each by the actor's own permission (`useLeaveActions`: approve, reject). A leave of the round has ✓
  alone, named "אישור ההזזה" ("השארה במועד המקורי" is in its card, D-481), now on "היום" too. A join request that is
  ready has ✓ and ✕, one to review ✕ alone, a new soldier none (its unit chip, "אישור N" and its drawer answer it). A row
  with no square is a plain row that opens its request.
- **A request that breaks a soft rule keeps its swipe** (deviation from the artboard's list of exceptions, which says
  "no swipe, a tap opens it in full"). The same artboard's fourth state draws a row open with both squares and the
  impact line, which only a request that breaks a rule has, so the two cannot both hold. Kept: the swipe and the
  impact line. The exception is still approved knowingly: ✓ sends the approval through the rule gate, whose dialog names
  the soft rule and asks "שמירה בכל זאת" (D-047, D-142), and a hard rule refuses in the same dialog. Knowing ahead of a
  swipe would also cost a rule evaluation for every row of every list.
- **The impact line** (§1.9) is mounted only while a board row is open: "יום ה׳ · 3/4", the weekday as the artboard
  writes it (the timeline's tray keeps "יום 12"), amber, a second line that grows the row. "היום" and its page have no
  impact line: they have no board days to count from (OI-408).
- **Accessibility.** Swipe is never the only way (D-458): the squares are real buttons after the row in the document
  and the keyboard's order, drawn under it, named "אישור X" / "דחייה X" ("אישור ההזזה X"; a join's "אישור X"). The
  keyboard reaching a square opens the row; leaving the row closes it; Escape closes it and gives the keyboard back to
  the row, ahead of a drawer's Escape (D-496). The row itself opens the full request, with every answer. Squares are 56
  px wide and the row's height (at least 44), so they are touch targets. Under reduced motion the row jumps. After an
  answer the keyboard goes to the next row's own button (it carries `data-request`), never to a square, so a finger's
  answer does not open the next row.
- **Desktop.** A mouse can drag the row as a finger does, but a pointer that hovers (`HOVER_MEDIA_QUERY`, a fine pointer
  that hovers) opens the row under it and leaving closes it, as Gmail's rows show their actions on hover. A click on a
  row the pointer opened opens the request; only a row a finger opened closes at a tap.
- **Checked:** `swipeRow.test.ts` (axis, offset, settle, the one open row), `SwipeRow.test.tsx` (keyboard, Escape, one
  open, permissions), `e2e/swipe-rows.spec.ts` (a touch swipe through the browser's touch input on a phone, hover and
  keyboard on a desktop, undo, rejection, one open at a time, a scroll, the impact line with a soft rule, the join
  cases on the card and the page). Not in the browser: a pending move of a round leave (✓ alone), which needs a planned
  round moved by a soldier whose edit waits; it is covered by the row's code path shared with "היום" and the board.
**Why:** the owner asked to replace the circles everywhere with the artboard's swipe component; their spec wins over
D-480 and D-493 where they differ (the circles revealed beside the row, an open row that did not shrink, a join ✓ named
"קישור").

## D-499 — A card whose title opens its page has no door at its foot

**Decision:** a card opens the page behind it from its title (the chevron beside it, D-454), and only from there. The
foot door that led to the same page is removed: "לכל הבקשות" on "בקשות לאישור" in "היום". The two cards of the
person's own requests ("הבקשה שלי" in "היום", "הבקשות שלי" in "אני") lose their foot door too, and their title opens
"כל הבקשות" instead, so every card reads the same way. A foot door stays only where it leads somewhere the title does
not (the rotation, the closed requests, the full person form, all the rules, the full add form).
- On "אני", a failed or loading read still leaves the way to all the requests: the title (amends D-490).
- The i18n keys `today.allRequests`, `today.allMine` and `me.allRequests` are removed.
**Why:** the owner saw the door back on staging and asked to remove it: it duplicates the title, which already opens the
page. Amends D-459 (a card shows at most three rows and a door to the rest) and D-490 (the door to all stays).

## D-500 — Motion and gestures: drawers drag from anywhere and slide out, the swipe row follows the finger, everything enters
2026-11-30 · accepted · amends D-498 (a tap elsewhere, a flick, the hidden squares), D-454 (the drawer is dragged from its
handle), D-092 (the sheet closes by its grip), OI-058's "nothing moves" (a crossfade) · extends D-454's motion tokens ·
decided under D-170 (the owner's ask and the artboard "מחוות ותנועה")
- **The spec.** The artboard and the handoff agree: 120 ms a press, 200 ms a menu, a row or a segmented control, 280 ms a
  drawer or a change of day; entering fast then slowing (`ease-standard`), leaving accelerating out (`ease-exit`,
  `cubic-bezier(.4,0,1,1)`, new), what a finger drags on a gentle spring; reduced motion keeps only a short crossfade
  (150 ms, new token `duration-reduced`). Script reads the same values from `config` `MOTION`; gesture thresholds are
  `config` `GESTURE` (slop 8 px, speed measured over the last 100 ms, a fling from 0.5 px/ms, 180 ms of coasting, a give
  of 0.55 past a limit).
- **A phone's sheet** (`patterns/BottomSheet`, `sheetGesture`; the modules' drawer and the drawer with stops) is dragged
  from anywhere on it, not only its grip. A finger on its content hands over to the content's scroll: down moves the
  sheet once the content is at its top; up grows it while a taller stop exists, then scrolls; sideways stays with what
  is under the finger (a swipe row, a month). The decision is taken on the first moves of a touch, the only ones the page
  can still hold from scrolling. The sheet follows the finger by `translate`, with `will-change` and pointer capture
  during the drag and no render per move; past its tallest stop it gives less and less. On release it lands by its
  speed: on the stop nearest to where it would coast, one stop on for a fling, or closed; it settles on a spring that
  starts at the finger's speed. A drag's release presses nothing under the finger. Inputs, sliders,
  `data-sheet-drag="off"` (`DOM.keepsFinger`) and whatever takes every touch itself (`touch-action: none`, such as the
  unit tree's drag handle) keep the finger.
- **Every close slides out**: ✕, the dim layer, Escape, a pull down and the back button (for what is not in the URL)
  close the drawer at once, exactly as before: the caller's state, the history and the keyboard change in the same
  moment. What the eye sees leave is a still copy of it (`patterns/pointer` `ghostOut`): the sheet with its dim layer
  sliding down while the layer fades, or the side panel sliding back to its inline end; the copy is inert, hidden from
  readers, has no ids, and is removed when its slide ends. Not chosen: keeping the real drawer mounted through its slide
  and closing after it. Tried first, it left a drawer on screen that was closed in intent: a menu opened during the
  slide lost its history entry to the drawer's late close, and a close answered again by the history went unheard. A
  drawer whose open state is in the URL and is closed by the browser's back button leaves without the copy (OI-410). A
  stop changed without a finger (the grip, "כרטיס מלא") slides up or shrinks on the drawer's curve.
- **The board's day drawer** (the calendar's three stops) moves by a finger from anywhere on it with the same hand-over
  to its list, gives under the finger, and moves one stop past `BOARD.swipePx` or on a flick; the month and the drawer
  slide between stops by the browser's view transition, and change at once under reduced motion.
- **The swipe row (amends D-498).** Root cause of "barely works" on a phone: (1) the release counted only distance, so a
  quick short flick of a thumb (20–35 px) sprang back below the 36 px lock; (2) every move set React state and
  re-rendered the row, which then re-laid its text, so the edge lagged the finger on a mid-range phone; (3) a finger that
  rested a beat before moving let Chrome on Android start a long press (text selection, the callout), which cancels the
  pointer. Now the edge is written to the row's layer on each move with no render, the release coasts by its speed (a
  fling opens or closes however short; a quick drag counts where it would coast), the row gives a little past its
  squares, and a row that swipes takes no long press for selection or the callout (`no-callout`, the context menu held
  during a press). The axis lock, `touch-action: pan-y`, pointer capture after the lock and the hand-over to a vertical
  scroll stay as D-498 built them; a drawer around the row never takes a sideways finger.
- **A tap elsewhere closes a row a finger opened and does only that** (amends D-498's "the press still does what it does
  there"), as phone lists do; a press that goes on to scroll or swipe still does. A row opened by hover or the keyboard
  keeps D-498's rule. The squares are unseen while the row covers them: their color bled as a hairline under a list's
  last row.
- **Enter and exit.** A popover (menus, pickers, the options menu) fades in a few pixels from its trigger's side on
  react-aria's entering moment, without scaling (react-aria places a popover by its measured box, and a box that grew
  while measured was placed again and again, so a menu never came to rest), and leaves at once: a menu kept on screen to shrink back could still be found and pressed, and reopening it
  during its exit raced its history entry (D-337). A dialog fades in and grows slightly; a toast rises and, in the last
  `exitMs` of its time, fades out downward; a sheet rises and a side panel comes from its edge on the drawer's time.
  Under reduced motion each is a crossfade: opacity, never a slide. Every menu, popover, picker, options menu and the
  view fan already closed on a tap outside and on Escape (react-aria, D-480); checked again, and locked by e2e for the
  options menu.
- **Not changed:** the look of every component (colors, sizes, shapes, type, layout). Press feedback (a button shrinking
  to 96%), the tab bar's sliding marker, the day change's slide, rolling digits, a handled row sliding aside and the fan
  collapsing into the chosen view are in the artboard but change components' look or behavior beyond this pass: OI-411.
- **Checked:** `gesture.test.ts` (speed, give, snap, who takes a finger), `swipeRow.test.ts` (the flick, the give),
  `config.test.ts`, `e2e/motion.spec.ts` (a drawer dragged closed from its body and grown by a push, a flick shorter than
  the lock opens a row through the browser's touch input, a tap elsewhere closes it and opens nothing, the options menu
  closed by a tap outside and by Escape, all again under reduced motion), and the existing swipe, sheet, calendar and
  back-button specs; `timeline.spec.ts` now asks that reduced motion only fades. The filters demo, 57 s before this pass
  against a 60 s budget, is marked slow. Real-phone confirmation stays with OI-409.
**Why:** the owner asked for smooth enter and exit, a drawer dragged from anywhere, swipes that work on their Android
phone, and a tap on empty space that closes what is open, without changing how the components look.

## D-501 — The calendar splits for its day as Samsung Calendar does; the timeline's pinch follows the fingers; a marker shares its row
2026-12-01 · accepted · amends D-480 (the calendar's drawer of three stops, its handle, its swipes up and down, "no history
entry"; a marker's lane; the pinch's step), D-497 (the cells at the middle stop), D-492 and D-496 (one pinch is one
step), D-500 (the board's day drawer and its view transition), the "מצב מפוצל" artboard's drawer and D-111 (a marker on
base takes a lane) · decided under D-170 (the owner's staging video of an Android phone in Chrome, and Samsung Calendar
as the motion they want)
- **No drawer under the month** (amends D-480, D-497). The month fills the room above the tab bar. Nothing is docked
  under it: the day and its fraction that the edge stop showed are on "היום" and in the cells already. Root cause of
  "the drawer takes a lot of space regardless": the edge stop was the calendar's resting state, about a fifth of the
  screen.
- **The split.** As in Samsung Calendar, a tap selects a day and a tap on the selected day splits the screen: the month
  shrinks while the day's panel grows in below it. The panel is not a drawer: no grip, no rounded floating top, no
  shadow, no full stop. It is the page's own surface under a hairline: the day's header (the date, "בחירת טווח", the
  fraction, which opens the unit's drawer, the day's full view), the band of a rule it breaks, and its leaves, which
  scroll in it. One stop when open (`BOARD.daySplit`, half the room under the head, never squeezing a week below a
  touch, so every week, the selected one included, stays in sight), and closed. With the split open, a tap on another
  day moves the selection and the panel's day fades in; a tap on the selected day, a pull down on the panel (once its
  list is at its top), Escape and the back button close it, the month growing back. The selected cell says
  `aria-expanded` and names the panel it controls; the panel is a region, "היום הנבחר". A day column of "היום" opens
  the board with the split open on its day (§1.13). A month's swipe up or down does nothing now: the tap is the path.
- **One motion of one number** (amends D-500's view transition). Root cause of "not smooth": the stop changed the
  month's layout at once (each week from a share of the height to 44 px, the names to thin bars) inside the browser's
  view transition, which cross-faded two snapshots of different heights, so the grid jumped to its compressed layout
  and only then did the drawer slide. Now the split's state is one number, the panel's height above the tab bar's room
  (`split.ts`, pure and tested): the month's height is the room less it, written to both elements on every frame with
  no render, on D-500's spring (280 ms open, 200 ms closed by a tap, as Samsung's frames time it), or one to one under
  the finger, with D-500's hand-over to the panel's list, and on release the spring at the finger's speed, landing open
  or closed by where it would coast. A cell renders again only when the lines its height holds change. Under reduced
  motion the split takes its place at once and the panel only fades. `patterns/stopDrag`, `moveStop` and the
  `vt-month` and `vt-day-sheet` view transitions are removed: nothing else used them.
- **The back button closes the split** (amends D-480's "no history entry"): the owner asked for Escape and back, and the
  split now hides the month's lower half as a layer does, so it holds a layer's entry (D-337) while open.
- **The fan holds only views** (the owner's 1). While the view fan is open, the options button leaves the capsule, since
  it read as one more view; folded, it is back. The fan's Escape is its own, so an open split under it stays.
- **The pinch follows the fingers** (the owner's 2; amends D-492, D-496). Root cause of "does not go smoothly at all":
  the pinch did nothing until the fingers passed 1.35 of their first span, then changed the range at once, so the days
  jumped from 37 px to 24, the list moved, and the month's leaves, not read yet, showed "טוען..." in place of the board.
  Now every width of the rows is made of one CSS variable, `--day`; two fingers scale it on each move, with no render,
  keeping the day between them under them (`zoom.ts`, pure and tested, right to left), between a month's 24 px and a
  week's width, giving past them. The scroller is held still while two fingers are down, so a pinch never scrolls, and
  a swipe under way is let go. On release the width settles on a spring to the range the pinch lands on, a step when
  the fingers ended 1.25 apart or together (`BOARD.pinchStep`), else back; only then does the range change, and its days
  open with the same day under the same place. A wide screen's ctrl+wheel is not built: its timeline has no pinch steps
  (D-496), and the range is in "טווח".
- **No blank "טוען..." between views or ranges.** Root cause: each view and each range reads its own window's leaves,
  and nothing had read them before the actor turned there. Now once a board is in, the windows of the other views and,
  on a phone, of a pinch's week, month and rotation are read ahead (`useBoardPrefetch`, `usePrefetchLeaves` in `logic`),
  and the timeline keeps its last board in sight while a new range is read, as the movements do (`keepLast`).
- **A marker shares its row** (the owner's 3; amends D-111, D-480). Root cause of a second row under a soldier with days
  on base: the bar drew leaves away only, so every marker (a leave that keeps the soldier available, staging's
  "תורנות") went to a lane below, whatever the days. Lane assignment itself was right (inclusive ends, a moved leave's
  first place is a gap, not an occupant). Now a marker that shares no day with a leave away is drawn on the bar, in the
  look its lane gave it; a lane below holds only what shares a day with another leave (a leave over another, a marker
  on a day of a leave away, wherever that leave is drawn).
- **Checked:** `split.test.ts`, `zoom.test.ts`, `bars.test.ts` (the owner's case: a leave and a duty on other days give
  one row), and `e2e/day-split.spec.ts` at 412×915, with and without reduced motion: no drawer at rest; a tap opens the
  split through heights in between, never growing on the way; another day moves the selection; the selected day, a
  pull down, Escape and back each close it to the full month; with the fan open the options are gone; two fingers
  narrow the days step by step without changing the range, and the release ends on the month at 24 px. The calendar,
  board-fit, "היום", views, rules and day-report specs ask for the split instead of the drawer that was always there
  (`openCalendarDay` in `e2e/support/board.ts`). Real-phone confirmation: OI-412.
**Why:** the owner's staging video and their ask for Samsung Calendar's motion, "not even a drawer there"; the
recommendation they accepted.

## D-502 — The pilot's scope: what is not part of the pilot is hidden by a setting, and nothing is deleted
2026-12-29 · accepted · amends D-053 (which question opens a module), D-167 (what "my requests" lists), D-285 (a tag's
category is chosen), D-293 (the report's confirmation) and D-482 (the planner's row), in the pilot's scope only except
where said · decided by the owner
- **One app, one code.** `VITE_PRODUCT_SCOPE` is `pilot` or `full`; unset means `pilot`, so a deploy shows the full app
  only when it says so. `HIDDEN_FEATURES` (`src/config/features/`) lists what each scope hides, `app` hands the list to
  `logic`, and `useFeature` answers it. Taking a name off the list brings that part back. No table, command, row or
  permission changes with the scope, and the server decides every command as before.
- **Hidden in the pilot, for everyone:** the dashboard, custom fields, the leave-round planner (its row, its card and its
  address), confirming the day report with its owner field (the report, its copy and its span stay), and the categories
  of tags (a new tag joins the first category; with none yet, the form still makes one).
- **Definitions are for who manages them.** In the pilot a definition (units, levels, ranks, leave types, tags, rules,
  roles, rotations) opens for who may create in it, where the full app asks `view`, and "חיילים" with "דוח 1" for who
  reads the soldiers and the leaves of a unit, where the full app also opens them for a soldier who reads only themself.
  A soldier has no "ניהול" to walk into, and an administrator loses nothing.
- **"הבקשות שלי" lists requests, in both scopes.** A routine leave of the round is planned for the soldier and shows in
  their days and in "הסבב שלי". It joins the requests only while it waits (a move they asked for) or when it was refused.
- **Checked by:** `config.test.ts`, `roster.test.tsx`, `workflow.test.tsx`, `e2e/pilot.spec.ts` and `e2e/load.pilot.spec.ts`
  (an invented platoon loaded through the import) on their own dev server with the pilot's scope; every other spec runs on the full scope, so the hidden parts stay tested.
**Why:** the owner opens the app to one platoon first, with the parts that are ready, and moves to the full app later
without a second code base and without losing data.

## D-503 — The action circle stays on every destination, so the tab bar never moves
2026-12-30 · accepted · amends D-455 (the circle on "היום" only) · decided by the owner
- The bar is centered together with its action circle, so on the destinations without the circle the whole bar jumped
  sideways. The circle now stands on every destination, on the phone's bar and the desktop's rail alike. It keeps its one
  meaning, "יציאה חדשה" for oneself, and still shows only to who may ask for one while a rotation takes requests.
- "חיילים" and "כללי נוכחות" keep the add icon of their own thing in the top capsule: another place, another shape and
  another name.
**Why:** a menu that moves between screens is pressed by mistake; the owner saw it on staging.

## D-504 — "דוח 1" is one plain list of names in four groups, of a unit chosen in it, copied as it shows
2026-12-30 · accepted · amends D-193 (the counts and the section per unit), D-194 (reasons off by default), D-195 and
D-196 (the copy's parts), D-293 and D-475 (where a unit's confirmation stands) and D-502 (the span) · decided by the owner
- **The list.** The title with the unit, the date, and the names in four groups in this order: "נוכחים", "בבית", "יצאו
  היום", "חזרו היום". A group with nobody is left out. A name stands alone: no rank and no path of units above it.
- **Each soldier once.** `reportGroups` splits D-193's lists: "בבית" is who is absent and neither left nor comes back on the
  day. The meaning of the two days is D-193's: left on the first day of the absence, back on its last (`end_date` is
  inclusive). A one-day absence is under "יצאו היום" and says "חזרה באותו יום".
- **Reasons** stand beside who left on the day and nobody else: the leave's reason text, or its type where it has none. A
  leave of the round has none (D-347), and a type the viewer may not read is left out. The switch is on by default, as the
  report is meant to be sent with them; turned off, it stays off on the device.
- **Its own unit.** The report no longer follows the board's unit and conditions: a condition left on the board would drop
  soldiers from a report that is sent. "מסגרת" chooses among the units in sight, the choice stays on the device (D-197),
  and without one the report opens on the actor's own unit, or on everyone where they have none.
- **One source.** `reportLines` makes the lines of the text copy and of the image, so the two are the same list.
- **Out of sight in the pilot:** several days at once (`report_span`). Where units confirm their report, a line per unit
  with its state and "שליחה" follows the list.
**Why:** the owner copies the report into a chat as it is. The section per unit, each under the whole chain of its parents,
hid the one thing it is for: who is here, who is home, who left and who came back.

## D-505 — Several soldiers are archived together from the multi-select, and a heading chooses its whole group
2026-12-30 · accepted · refines D-461 and D-482 · asked by the owner, who has 42 to archive
- While choosing, a group's heading is a checkbox over its rows. The tray offers "לארכיון" last, only when the actor may
  archive every chosen soldier, and one question says how many go and that nothing is deleted.
- There is no bulk command: each soldier is archived by `soldiers.archive` with their own version, one after another, as
  the move and the tags of many do (D-482, D-490). The refused stay chosen. Each comes back from the archive (D-371).
- The tray's actions take a line of their own where they do not fit beside the count, so a fourth one cuts none.
- D-124 stands: a request of an archived soldier can only be cancelled, and one that waits is still listed among the requests.
**Why:** one at a time, archiving a platoon takes four presses for each soldier.

## D-506 — Staging has no band: its title and its icon tell it apart
2026-12-30 · accepted · amends D-300 (the band) · asked by the owner
- The black band "אתר בדיקות" is gone, with the room it took from the top inset: `--safe-top` is the device's own inset,
  and a full-screen layer is the whole screen, as in production.
- What D-300 says of the title "סגול · בדיקות", of the black installed icon and of its name stands.
**Why:** the owner opens staging from its own icon and knows where he is. The band took a row of every screen, and made
staging a screen of another height than the one being tested.

## D-507 — Testing tools on staging: a floating button, and looking at the app as another soldier
2026-12-30 · accepted · ext D-300, D-348 · asked by the owner
- **What it is.** On a deploy marked staging, an administrator has one small floating button over every screen. It is
  dragged anywhere, stays where it was left (per device), stays inside the screen through a turn or a resize, and starts
  at the middle of the side where neither the bar nor the plus is. It opens a menu of actions; an action is one row of
  `TestingTools`. The first is "החלפת משתמש"; the menu's last line is the commit the app was built from.
- **Looking as.** The administrator picks an active soldier and the app is that soldier's: their screens, their
  permissions, their data. While it lasts the button is amber and says the name, and one press returns. Nothing about
  the administrator's own permissions, role or link changes, so nothing has to be put back.
- **The server decides.** The app sends the soldier's id beside its own session, in one header. The gateway takes it only
  where the function's `VIEW_AS` is `on`, which `staging.yml` sets and `production.yml` does not: anywhere else, a call
  with the header is refused, whoever sends it. It then takes it only from an administrator, a soldier who holds every
  permission over the whole organization with no limit: looking as anyone can add nothing to what they may already do. The
  viewed soldier must be active and of the same organization. From there the call runs through the same policy as theirs.
- **Acting is allowed**, not only reading: what is tested is asking for a leave and approving it. A write is stored as the
  soldier's, as if they had made it, and in the same transaction one row of `audit.viewed_acts` says which administrator
  made it, as whom, by which call, and the ids it changed. The table is outside `public`, like `live`: no API role
  reaches it.
- **What stays the administrator's own:** phone notifications, which belong to a device and a person. Their settings are
  refused and out of sight while looking as another.
- **How it ends:** by the one press, by signing out, or with the browser tab. There is no clock. A soldier who can no
  longer be looked as (archived since) is let go, and the app opens as the administrator.
- **A soldier with no account is read as if they had joined.** Test soldiers never sign in, and D-056 gives permissions
  only to a linked soldier. This holds for the viewed soldier's own policy inside such a call, and nowhere else.
- The gateway's function dropped the writer's `origin` on its way in, so a tab read back its own write (D-348). It is passed on now.
- In development (D-006) the local adapter offers the same, when `VITE_APP_ENV=staging`.
**Weighed against practice:** Pigment's and WorkOS's accounts of user impersonation agree on limits kept by the server, a
log that names both people, a sign that is always on screen, an end that comes by itself, and off by default for a few
people. These are kept. Two are not, because staging holds invented people only: Pigment starts read-only, and both end
a session by the clock. **Before this is ever offered over real people, it becomes read-only and gets a time limit, by a
decision of its own.**
**Why not a second account, or changing one's own role:** a second account needs another sign-in on every device, and a
changed role can lock the only administrator out.

## D-508 — A review starts from staging's own commit, and names it
2026-12-30 · accepted · ext D-006, D-292 · asked by the owner
- Whoever reviews the screens for the owner runs the exact commit that is on `staging` then, in development mode, with
  invented data. `CLAUDE.md` holds the steps, so no one has to be reminded of them.
- A finding or a picture names the commit it was seen on. The testing tools' menu shows the owner the same number (D-507).
- What the run cannot show is said each time: the Google sign-in, the server and its database, live updates, a real
  iPhone. The people and the requests are not the owner's either: his are kept on staging, a run starts empty.
**Why:** the owner was shown pictures of invented screens and could not tell whether they were of what he had open. An
account of the reviewer's own on staging was weighed and dropped: a person must sign it in with Google each time.

## D-509 — One pair of words for a soldier with the unit or not: נוכח, לא נוכח
2026-12-30 · accepted · ext D-250 · asked by the owner
- Who is with the unit is "נוכח", who is not is "לא נוכח"; a count says "נוכחים" and "לא נוכחים". They take the place of
  "בבסיס", "לא בבסיס" and "חסרים" in lists, counts, the day report, the rules and the words read aloud for a day.
- A movement is "יוצא" and "חוזר", without a place.
- **Left as they were, on purpose.** Every "בבית": the owner has not decided on it. The soldier's own line ("בבסיס" or
  "בבית", and "החזרה לבסיס"), which also stands on a person's card: he does not want a word of state before a soldier all
  day, and the new design decides what says it instead. "ימים בבסיס" beside "ימים בבית", which are one pair. "זמינים" in a
  broken rule, which counts for the rule and is not a state.
**Why:** a soldier can be out of the base on duty and still be with the unit. "בבסיס" says where, and the question is whether.

## D-510 — A decision is not written in the interface, and every merge is read for one
2026-12-30 · accepted · ext D-075 · asked by the owner
- What is decided about people, days, permissions, states and counts lives in `domain` or `logic` and is tested there.
  `ui` asks for the answer and draws it. What stays in `ui`: sizes, places, colors, motion, what is open on the screen,
  and putting words from `i18n` together.
- `check:layers` sees who imports whom, not a rule written inside a file of `ui`. So the diff of `src/ui` is read for one
  before every merge, by whoever merges, and the report says it was. `CLAUDE.md` holds this as rule 9.
- Read so on the day it was written, the testing tools (D-507) held three, moved here to `logic`: whom an administrator
  may look as, that they are themself again before they choose, and that phone notifications wait meanwhile. Where the
  next person starts moved with them.
**Why:** the owner asked that the separation of layers holds without his asking each time.

## D-511 — The owner's rules for a screen are written once and win; what a screen shows is decided with him first
2026-12-30 · accepted · amends D-170, D-453 · decided by the owner
- **The list.** What the owner decided about the interface stands in `docs/Design.md`, "The owner's rules for a screen", with
  what it replaced and what is still open. It comes before the handoff package (D-453), which was his too and is older,
  and before a decision of ours.
- **The check.** A pull request that changes a screen says for each rule it touches whether it is kept and how that was
  checked (`CLAUDE.md`, rule 10), beside the reading of its `ui` diff (D-510).
- **First talk, then do** (amends D-170). What a screen shows and how it behaves is decided together with him, and is built
  once it is decided. Everything that is not seen stays ours to decide, by the rules and the decisions, as D-170 says.
- **The older decisions** that a rule replaces are marked by the entry of the change that builds the screen, not here, so
  the log says at every moment what the app does.
**Why:** the owner's words of 2026-12-30: he feared that what was settled in the talks would be designed well and lost on the
way to the app, and asked that it be written down, that only what still holds be taken, and that things be done once they
are decided together.

## D-512 — A phone's timeline is the owner's gantt: whole days at every zoom, a bar for the days present, marks that open nothing
2026-12-30 · accepted · amends D-454, D-458, D-480, D-492, D-496, D-501 on a phone's timeline · decided by the owner
- **What it shows** (`docs/Design.md`, G1 to G10). The bar is the days a soldier is present; a turn at home is empty. A leave
  with a reason is a pale pill with its type's icon, if it has one; a request that waits is dashed, with a clock; a duty is
  an icon on the bar. What shares a day with another sign takes a line below. Leaves that touch are one absence.
- **Whole days.** Any number of days from a week to the most that fit, from any first day: the days fill the room between the
  names and the edge exactly, after a scroll, a pinch, a turn of the phone or another list of names. It opens on two weeks
  from Sunday. A swipe no longer steps a week and a pinch no longer steps between a week, a month and a rotation (D-492,
  D-496, D-501); a month is the calendar's.
- **A press.** A name or a date only marks its row or its column, and a second press clears; it no longer opens the person or
  the unit's drawer (D-480). A day with a leave opens it for whoever may act on it and marks the row for anyone else. A day
  present, from today on, starts a new leave. The end of a scroll or a pinch presses nothing. "+" fills the soldier and the
  day that are marked. The tray of picked days is not on this board.
- **The head.** The month, large, opens a small calendar to jump by; today and the options are always there, at one size. No
  arrow, no bell, no count. The way without a gesture (D-458) is that calendar and "שבוע / שבועיים" in the options.
- **Turned on its side** the board stands alone, as before, with its month beside the dates; turned back, the bars return.
- **Three heights of a row**, kept on the device; the names are whole and of one size. The densest row is 28 px high, under our
  44 and over the 24 of WCAG 2.5.8: the owner chose it, and the other two heights and "+" are the way out.
- **The board's order** opens by name, on every screen; by seniority is a choice. A saved view that named no order follows it.
- **Behind a setting.** The feature `phone_board` shows it in the pilot; hiding it there brings the board of before back. The
  full app keeps that board until its browser tests move to the new one (OI-414). A wide screen keeps its own.
**Why:** the owner found the old timeline hard to read: days cut at the edges, names cut, a gray bar for being at home as heavy as
the one for being present, and presses that opened what he did not ask for.

## D-513 — The frame keeps its place: a bar that only loses height, top controls of one size, the bell on "היום" alone, no legend
2026-12-30 · accepted · amends D-455, D-488, D-500, D-503 · decided by the owner
- **The bar at the bottom never leaves** (S8). While a page scrolls down it goes from 64 px to 52, around its own middle, and
  back when the page scrolls up, at the page's top, or when the keyboard reaches it. Nothing on it moves sideways: "+" keeps
  its room as it shrinks with the bar. The lighter capsule of the destination in sight slides to the next one.
- **The controls at the top are 52 px**, always (S9): the bell, the way back and ✕. An icon alone on the plain ground; glass
  comes only when the page passes under it, so the way back, which scrolls with its page, has none.
- **The bell stands on "היום" and nowhere else** (S14). It was also on "ניהול" and "אני".
- **No legend** (S2): the one under the month of "הסבב שלי" is gone.
- **One tempo** (S18): what crosses the screen takes 320 ms, a drawer, a day, the bar, a board that settles. A press and a menu
  keep their short ones.
**Why:** the owner found that things jumped and drifted as he scrolled, and that a bell and glass everywhere made every screen
as loud as the next.

## D-514 — Where a marked name and a marked date meet stands out
2026-12-30 · accepted · amends D-512 · decided by the owner
- **The crossing.** On a phone's timeline a marked name and a marked date are both faint. The day where they meet gets a light
  of its own and an edge, over a bar and over an empty day alike. Nothing opens and nothing else dims. All of its strength is
  in one place, `board-crossing`.
- **A date clears as a name does:** a second press always takes the mark off, and no press on a date moves the board.
- **What stays.** The names, the dates and the ground behind them keep their place over all the days, and the number of days
  asked for is the number seen beside the names. Browser tests hold these with a finger, on five widths of a phone.
**Why:** who marked both was looking for one day of one soldier.

## D-515 — A marked date says who is present and who is away
2026-12-30 · accepted · extends D-512 · decided by the owner
- **Two numbers and no words**, beside "היום" in the head of a phone's timeline, only while a date is marked: who is present in
  the color of the bar, who is away in the gray of every absence's pill. The mark goes, and they go with it.
- **Off until pressed.** Everyone is listed. A press shows only them, with all their other days; the same press again shows
  everyone, and a press on the other one switches. The chosen one has a ring and the other's color steps back.
- **By the marked date alone**, wherever the board is scrolled to. Who is away is who an approved leave takes away that day, as
  "היום" and דוח 1 count (D-133): a request that waits leaves its soldier present. The two add up to the listed soldiers.
- **Nothing else moves:** the days stay where they are and the names' column keeps its width.
- The choice is a part of the mark in the address (`only`), and all of it is decided in logic (`board/onDay.ts`).
**Why:** the owner looked for "who is with me that day". Full and empty pills looked like two states of one button, and words
would be cut on his phone.

## D-516 — The swipe goes to the right, only uncovers, and makes the row shorter
2026-12-30 · accepted · amends D-498, D-500 · decided by the owner
- **Its way:** to the right, the way the row's end is pushed on a right-to-left screen. The row gets shorter from that end by as
  much as the finger went, and nothing of it slides off the screen: the name stays where it is.
- **It only uncovers.** However far or fast it goes, it answers nothing; an answer is a press on ✓ or ✕.
- **Two circles of 44 px**, ✓ nearer the row and ✕ at the edge, in the colors of approved and rejected on a neutral ground, in
  place of two colored squares. The colors of the squares and the shadow at the row's edge are gone.
- **Its feel is in one place** (`SWIPE_ROW`): past half of the room, or a flick, keeps it open; a touch that starts at a side of
  the screen is the phone's own "back". The owner will tune the numbers by finger.
**Why:** the owner swipes by mistake often, so a swipe must do nothing by itself, and colored blocks under a sliding row looked
heavy to him.

## D-517 — One row for every leave and request, and one rule for a day
2026-12-30 · accepted · amends D-480, D-498 on a phone's new board · decided by the owner
- **The row** (`ui/board/day/LeaveRow`): name, reason, and a clock while it waits. A press opens it **in its place**, with its two
  dates and its actions side by side; what is under it moves down. One row of a list is open at a time. There is no drawer, and a
  row on which nothing may be done is no control at all.
- **What a row offers is one list, from logic** (`useRowActions`): who decides on another's request gets the answers; changing
  and cancelling are for its owner, or for an approved leave. The screen never asks who someone is or what the status is. A
  waiting move of the round is approved or refused as a move (D-481), never declined, and is not declined before it is known.
- **A day's events are one function** (`dayEvents`), read by the calendar and by the movements. Approved leaves that touch are one
  absence: it leaves on its first day, returns on its last, and where one ends and the next begins nobody moves. A request that
  waits stands in its own group and is **never** among who leaves. The ordinary leaves of a day are one event of "N soldiers";
  a leave with a reason, and any request, is always a row of its own.
**Why:** a drawer opened only to read; three screens each decided for themselves who leaves and who returns.
**Impact:** the leave card stays as it was where the old lists open it.

## D-518 — A phone's calendar is a month and a day that rises from it
2026-12-30 · accepted · amends D-480, D-497, D-501 on a phone's new board · decided by the owner
- **One number places everything** (`place`): 0 is the month, 1 half a screen of the day, 2 the whole day under its own week. A
  finger, a press and a row that opens move that number and nothing else, so no two parts can disagree.
- **The day is a part of the page**: the same ground, no card, no edge, no grip. A press on a day raises it, on another changes
  it, on the same one sends it back; its title does the same as a drag (D-458).
- **A row that opens raises the day with it** and comes to the top; closing it returns to where the reader was.
- **A cell names at most two** and counts the rest; they are who is away for a reason and what waits. Ordinary leaves are the
  regular state and are not drawn (D-480).
- **The month's name opens the year**: small months, each pressed whole. A swipe between months stays.
- Not on it: the count of who is present, the amber of a day below a rule, and picking a range by holding a day. Their code stays
  in the calendar of a wide screen and of a deploy without the new board.
**Why:** the day was a drawer over the month that showed what the month already said, and hid it.

## D-519 — A phone's movements, day after day
2026-12-30 · accepted · amends D-480 on a phone's new board · decided by the owner
- **Only days with something on them, and today always.** No line stands for the days between, and nothing opens a day: it is
  all there. A request that waits is listed once, on its first day; the calendar lists it on every day it covers (D-517).
- **The day and the group in sight stay above their rows**, each in its own place, and the next one pushes it. What passes under
  them fades, and only while something does.
- **A row opens in its place** (D-517); when its end would open behind the bar, the list comes up by just enough.
- It opens on the day another view was left on, or the next one with a movement, and leaves the board on the day in sight. More
  days are read as an end comes near, as many as a window may hold; the year goes anywhere beyond them.
**Why:** a row of tags and counts over every day hid the two things a commander looks for: who goes and who comes back.

## D-520 — Requests outside the board are the board's own rows
2026-12-30 · accepted · extends D-517 · amends D-459, D-488 where the new board of a phone is on · decided by the owner
- "בקשות לאישור" on "היום" and its page, "הבקשה שלי" on "היום", and "הבקשות שלי" with its history all draw `LeaveRow`
  (`LeaveRows`). A row opens in its place with its dates and what may be done; the leave card's drawer is no longer opened from
  a list. A drawer comes for a change, which is a form.
- Rows are cards on the plain page, so the card that held them has a title alone (`Card plain`).
- Among a person's own requests the reason stands in the name's place, and what became of each is said: a clock, a check, or
  the word for a declined or a cancelled one. On the boards an approved leave has no sign.
**Why:** the same request looked and opened in three ways, and a drawer came up only to read.
**Impact:** a leave's history and its comments are read from its card, which the gantt opens. How many requests a card shows and
their order did not change.

## D-521 — One drawer, and only for something to do
2026-12-30 · accepted · amends D-454, D-458, D-476, D-500, D-501 where the new board of a phone is on · decided by the owner
- **One shape** for every drawer of a phone, the new ones and the modules' (`BottomSheet`): it floats 8 px from the sides and the
  bottom, round as the screen, as tall as what it holds and never over 60 px from the top. The screen behind it is not dimmed.
  It has no stops and no grip. ✕, a press beside it, a pull down, Escape and back close it, and a press beside it does only that.
  On a wide screen it is the side panel (D-460), which covers nothing.
- **The leave a press on the gantt opens** says whose it is, its two dates, why, and what may be done: the actions of the rows
  (D-517), from the same rule. A change takes the same drawer. Any other action closes it first, so its question never stands
  over a drawer. The history and the comments are folded at its end.
- **A row the drawer would cover comes up above it** and goes back when it closes.
- **The unit's number on "היום"** opened a drawer that only told: it opens the board's calendar on that day.
- Not offered from this card any more: duplicating a leave, and returning an approved one to waiting. Their code stays, and
  "בטל" of the toast still takes an answer back.
**Why:** drawers of three shapes, some of which hid the screen only to tell something.

## D-522 — "היום" greets, and says when you leave
2026-12-30 · accepted · amends D-454, D-459, D-478 where the new board of a phone is on · decided by the owner
- **The head** is the greeting of the hour with the reader's first name, large, and under it one sentence: "יוצא בעוד 3 ימים, ביום
  שישי". Today, tomorrow, in so many days with the weekday, and from a week on the date, since the weekday would be today's
  again. On the day of a move it says the next one too: "יוצא היום, חוזר ביום ראשון". With nothing known ahead there is no
  sentence.
- **It is all decided in logic** (`nextMove`, `whenOf`, `dayPartOf`): an absence leaves on its first day and returns on its last, as
  on the boards (D-517), and only approved leaves move anyone. The old words said the first day back on base; the person card
  and "הסבב שלי" say this sentence now.
- **No strip of days, no month and no "בבסיס" on "היום"**: the board has the days, and "אני" the rotation. A request starts from "+".
- **Today's date** stands at the top across from the bell; as the page scrolls both keep their place and only gain their glass.
- **Then what waits**: the reader's own requests, with no title, and the requests for their approval.
- **A commander's screen is the same with more in it**: the unit's number and its days come under the greeting, and the card of
  their own status is gone, since the sentence says it.
**Why:** a large weekday read as today's, and a soldier opens the app to learn one thing.

## D-523 — The bell opens a page, and a notification leads to its request
2026-12-30 · accepted · amends D-487, D-488 where the new board of a phone is on · decided by the owner
- **On a phone** the bell opens the page "התראות", an inner page like the others. The bar stays, with "היום" active. **On a wide
  screen** it opens a small window under itself, which the bell, a press outside and Escape close.
- **A card**: what was done, then why the leave is and its dates, and when it was done at the end. A new one is bold with a dot,
  until the page or the window closes; opening marks it seen, as before (D-352).
- **A press leads to the request in its own list, with its row open**, and no drawer: "הבקשות שלי", in the part that holds it. A
  row that offers nothing only comes into sight. A routine leave of the round, which is no request (D-502), leads to "הסבב שלי".
  Going back from there returns to the notifications. The address names the leave (`request`); where it leads is decided in logic.
- An older address of the drawer (`panel=notifications`) opens the page.
- With none, one line: "אין התראות".
- In the dark appearance a menu, the main button and the marked tab wore the light edge of the light one: a shadow's class held its
  value inside it. What changes with the appearance has a name of its own now (`--shade-*`).
**Why:** the drawer only told, and hid the screen to do it; what can be done about a request is in its row.

## D-524 — One language on the other screens of the pilot
2026-12-30 · accepted · amends D-268, D-454, D-482, OI-395 · decided by the owner
- **A day is drawn one way everywhere** (`DAY_LOOKS`): full on base, empty at home by the round, pale for another absence, a dashed
  edge while a request waits. It was the boards' (D-511); the strip, the month of "הסבב שלי", the person card, the dots of
  "חיילים" and the boards of a wide screen had colors of their own.
- **The month of "הסבב שלי" now shows the round**: a day on base is full, so a day at home by the round is told by being empty. It
  was not told at all.
- **Days alike are one bar**, as in the gantt, and a run of one leave ends with it.
- The movements of a wide screen show only days with movements, and today, as a phone's do (D-519). A dashed box said there was
  nothing; dashed means waiting.
- **Amber is for a rule that breaks**, and for nothing that waits: counts, badges, the bell and the tab's dot are quiet or in the
  main color.
- **One head for an inner page** (`PageTop`): "בקשות לאישור" and "הגדרות" had their own.
- **A press shows on every control**, a light wash of its own ink, in one place of the theme.
- **Who may ask for themself alone is not asked who** (S16): the form has no field "חייל". Decided in logic (`selfOnly`); with one
  soldier who is someone else the field stays. The reasons to choose from wrap instead of running off the drawer.
- "ימים בבסיס" of the summary is "ימים נוכח" (D-509). "בבית" beside it stays an open point.
**Why:** a screen that draws the same day another way reads as another app.

## D-525 — One set of text sizes, and one motion for a page
2026-12-30 · accepted · amends D-464 · decided by the owner
- **The four sizes of the screens not yet rebuilt are the new ones**: a name and a control 15, a label 13, the smallest 12. Forms,
  modules and their drawers read as the rest of the app, and no text of a control is under 12.
- **A page that opens over another comes in from the end side** in the one tempo of the system, 320 ms, and going back brings the one
  under it from the other side. Moving between destinations has no motion, nor has a wide screen, or a device that asks for less.
- **A drawer that floats stands on the solid color of a card** (S10): on its glass the bar and the rows behind it could be read through
  it. Glass stays on what floats over content and holds no text to read.
- Two dates of a form stand one under the other on a narrow phone, where a date's icon left its box.
**Why:** a small, dense form behind a large, calm screen reads as another app; and a page that only appears does not say where back is.

## D-526 — Comments on a leave are out of sight in the pilot
2026-12-30 · accepted · amends D-118, D-119, D-352, D-502 · decided by the owner
- **A setting, not a removal** (`leaveComments`): the pilot shows no comment, no box to write one, no note beside a step and no
  notification of one. The full scope is as before. What was written stays stored, and the server's checks are the same.
- **The history stays**: who asked, approved, declined or changed, and when. Its title is "היסטוריה" alone.
- A decline therefore carries no words of its own: the note beside it was a comment, and one nobody can read must not be asked for.
- Decided in logic: `useLeaveThread`, `useLeaveActions` and `useMyUpdates` answer without comments, so no screen has a rule of its own.
**Why:** they load the drawer, and the reason of the request already shows.

## D-527 — The end of a phone's boards, and two numbers that keep their colors
2026-12-30 · accepted · amends D-515 · decided by the owner, after he tried it on his phone
- **The last row ends 16 above the bar**, on the timeline, the movements and a day of the calendar. The days of the timeline, their
  lines and the weekend's tint run on under it to the end of the screen, also when the rows are few.
- **The two numbers of a marked date never change color**: present is the bar's, away is the absence's. A ring alone says which
  one is chosen; the other no longer steps back.
**Why:** the board looked cut off above an empty strip, and a color that fades reads as another meaning.

## D-528 — A day in rows is one line with its signs on it, and a row that waits is an outline
2026-12-30 · accepted · amends D-517, D-519 · decided by the owner, after he tried it on his phone
- **One quiet line runs beside each day**, from the day to the end of its last row, and the signs of waiting, leaving and returning
  sit on it. No line for each group and none between them: a small space and a small quiet heading are enough. The same in the
  movements and in a day of the calendar.
- **The words of a day go with its last row.** They waited above an empty place until the next day pushed them out, and the day
  looked empty.
- **A row that waits has no ground**, only the dashed edge, and one clock: the sign on the line, not another in the row. Whatever
  else can be pressed stays a card. In a list of requests alone there is no line, so the row keeps its clock.
**Why:** nothing said where a day ends, and the owner took a day whose rows had passed for one with nobody in it.

## D-529 — An answer asks nothing first: it can be taken back for a few seconds, and is news only after them
2026-12-30 · accepted · amends D-119, D-352, D-354, D-467, D-498, D-521 · decided by the owner
- **An approval and a decline are stored at the press.** No "are you sure" and no dialog; a rule that breaks still asks (D-047).
- **Six seconds of "ביטול"** (`SHELL.toastMs`). A row of the phone's lists shows its answer in its own place, and the next row is
  answered at once. What the answer changes in the list comes when the seconds end. From a drawer, where there is no row, the
  toast says it over the board, as in the rows of a wide screen. A mouse or the keyboard on it holds its time.
- **Taking back is a step of its own** (`reopen`), through the same command and permissions. Who may decline and could not take it
  back (`leaves:create`, D-063) is asked first, as before: `rowActions` decides, and every role of the templates that declines can.
- **The soldier hears of it only once it stands**: a push waits `NOTIFICATIONS.answerHoldMs` on the server and the bell holds the
  same time, by one rule of the domain (`toldEvents`). An answer taken back in time is news to nobody, and neither is the taking back.
- Two things stay as they were: the soldier's own list shows the request as it is stored, and a leave created as approved is told at once.
- The history of the leave keeps every step, a taken back one too.
**Why:** a question before every answer slows whoever has ten of them, and a mistake costs one press to undo.

## D-530 — The tab bar folds to the place in sight as a page scrolls down, and the action circle goes with it
2026-12-30 · accepted · amends D-455, D-503, D-513 · decided by the owner
- **The bar stands at the inline start and "+" at the other end**, on every destination, in one height. "+" has the bar's own edge,
  depth, in the main color at its full strength.
- **A page scrolled down folds the bar where it stands to one circle** with the icon of the place in sight, and "+" goes too. A small
  scroll up (`SHELL.barScrollPx`), a press on the circle or the keyboard reaching it brings both back. The press leads nowhere.
  A page that does not scroll never folds the bar. The page itself does not move: the room under its last row is the same.
- "לוח" has the icon of a calendar; the lines stay for the timeline among the views. A place has no word on the bar, and its name is
  read aloud and shown as a tooltip as before.
- The floating button of the testing tools can no longer be dragged over the bar.
- Under reduced motion the bar folds with no movement.
**Why:** the bar took a strip of every screen that is read downward. One circle still says where the reader is, and gives the way back.

## D-531 — The days of a leave are written one way: `שישי 22.1 - שבת 23.1`
2026-12-30 · accepted · amends D-074, D-357 · decided by the owner
- **Every place that shows a leave's days writes them by weekday and date**, the first and the last with a hyphen between them, and one
  day once: rows, cards, notices, the drag's card, the name of a bar read aloud and the phone's notification.
- One function writes them (`daysSpanText`). The service worker cannot load `ui` and has the same words, and one test holds both.
- The days of a rotation and of a window of the board are no leave, and keep the short range of the locale.
**Why:** a soldier plans by the day of the week, and two ways to write the same days read as two different things.

## D-532 — "היום" of a soldier: every request by itself until its last day passes, and everyone who is with them by name
2026-12-30 · accepted · amends D-478, D-520, D-522 · decided by the owner
- **"הבקשות שלי"** holds every request of the reader, each by itself and never grouped: it stays until its last day passes, whatever
  the answer, and then it is only in "אני" (`myLeaveGroups().current`). A leave of the round is no request (D-502), and one that
  was cancelled is no longer asked for.
- **A request is called by why it was asked for**, and by its type where no reason was written (`requestName`). Its days are under it.
- **It has no card**: a line at its side is dashed while it waits, whole once approved and faint once declined, with the sign at the
  end of the row. A press opens it in its place (D-517) on what may be done: its days are already right above.
- **"איתך היום"** names everyone on base, one to a line, with nothing to open.
- **The title of a part** is one component (`SectionTitle`): a sign in a circle and bold words, and space in place of a divider. The groups
  of a day have the same one.
- This is the page of who has no board. A commander's is as it was, until it is talked through.
**Why:** a soldier opens the app to see what became of a request, or to ask for one, and should not have to look for it.

## D-533 — "אני" of a soldier is one page: the profile, the round as a calendar that takes a request, every request, and the preferences
2026-12-30 · accepted · amends D-350, D-458, D-488, D-490, D-521 · decided by the owner
- **One page for who has no board**: the name, the unit, the tags and the details, all open; "הסבב שלי"; "הבקשות שלי" with everything
  they ever asked for, what is ahead first; and under a line what was on "העדפות". The pages behind it keep their addresses, which
  a notification may still lead to. A commander's "אני" is as it was, until it is talked through.
- **Only what is known shows in the profile**: a detail that was never filled in is absent, and so is a unit its soldier may not read.
- **"הסבב שלי" speaks the language of the board** (`myRound`): days of presence are filled, a request is a pale shape, dashed while it
  waits, and days at home are empty. Today has a ring. No grid and no cells; days in a row that are one thing are one shape, which
  goes on straight over the end of a week.
- **Two whole weeks from the one of today**, and an arrow opens every month of the round in its place, one under the other. Of a
  round that has not begun, or is over, the weeks nearest to it; of one with no end, two months ahead.
- **A soldier marks days to ask for them**, and sets nothing: only days they are present, from today on (`mayMark`), the first and then the
  last. A press on a marked day clears (`markDay`). While days are marked the bar is folded, and "+" stays and widens with them; it opens
  the form with those days. A scroll changes none of it, and the folded place, or Escape, clears. A wide screen has the tray it had.
- **A press on a request opens its row** in the list under the calendar, and one on a day at home the leave of the round, where a move of
  it is asked for (D-481).
**Why:** three short pages behind three doors each held little. A soldier looks for one thing here, themselves.

## D-534 — Who declined a request may note to themself why; the server answers the note to its writer alone
2026-12-30 · accepted · amends D-119, D-526, D-529 · decided by the owner
- **`leave_notes`**: one row for one person and one leave, a table of its own and an addition only. It is not a comment (D-063): a
  comment is seen by whoever holds its pair, and no pair opens a note.
- **Its writer, and nobody else.** The server asks who is signed in and answers with their own row or with nothing: not the
  soldier, not another commander, not an administrator. Who looks at the app as another soldier (D-507) is refused, both to read
  and to write, and is not offered it on the screen.
- **It is written by who declined**, for as long as the request stands declined by them (`mayNote`). Reopened, the note stays with its
  writer and is not offered until they decline again. An emptied note is deleted.
- **It is told nowhere**: no event, comment, notice, push or live change, and it is in no export, so an export loaded elsewhere has none.
  Who may read the database itself can read it, as they can every row.
- **On the screen** a word beside "ביטול" opens it in the row that was just declined, and the seconds of the answer stand still while it is
  open. Later it is in the opened request, under what may be done.
**Why:** a commander who declined wants to remember what was agreed, and would not write it where the soldier may read it.

## D-535 — The brand's color is a deep purple, and presence is a quiet purple: tokens only
2026-12-31 · accepted · amends D-181, D-454, D-511 · decided by the owner
- **The action color is `#5F2B7B`**, lifted to `#CDABE3` on dark, in place of the night blue: the main action, the tab in sight, the day of
  today, focus. Its soft form, `action-soft`, is the ground of what is chosen.
- **A day of presence is a quiet purple**, `time-base` thinned over the canvas, under the ink of the page in both appearances. A request is a
  neutral gray, and a day at home is empty.
- **Only tokens change.** No screen names a color, so none is touched. Checked: words on every one of these grounds pass 4.5:1.
**Why:** the owner saw these colors on the platoon's page of leaves and asked for them; purple that means "here" and gray that means "asked" need
no legend.

## D-536 — The pilot in two screens: a calendar for everyone, and the people for who commands
2026-12-31 · accepted · amends D-455, D-479, D-502, D-511, D-518, D-520, D-522, D-530, D-532, D-533 · decided by the owner
- **One more scope, `screens`**, beside `pilot` and `full` (D-502): the same app and the same code, and what a deploy that names none shows. "היום", "אני", "ניהול" as a tab and the
  bell are hidden by it, not removed; every page behind them keeps its address, and another scope brings them back.
- **A soldier has one screen**, the calendar, about themself alone, with no bar. **Who commands has two**: the calendar and "אנשים". An
  administrator reaches every tool from the profile, where it is shown to who has one.
- **The head is the same in every view**: the month, which opens the year, and the options at the start; whose calendar it is in the middle,
  one's own or everyone's; and at the end the way back to today and the profile: the account, the appearance, notifications on this
  phone and the way out. A soldier has no options, and no choice of whose.
- **The calendar opens on the whole month**, and one vertical swipe leads to the month over half a screen and to the day under its own week
  (D-518). What a request says is written in its days and becomes a thin line as the day rises, green once approved and yellow while it
  waits, and gone where the day has the screen. Days of presence are a block at the height of the numbers. The chosen day has a soft
  ground in all three, and today stays the filled circle.
- **An event is a plain row**: a stripe and a sign for where it stands, never a color alone; it opens in its place, and a swipe uncovers the
  two answers (D-516). A declined one is struck through, on the calendar of its soldier and in no cell of everyone's.
- **The capsule asks for a leave on the chosen day**: it takes the reason and the days, and sends; the full form is one press away with all
  of it. What may be asked is decided in the logic (`useQuickRequest`). On everyone's calendar it opens the full form, for who it is for
  is asked there.
- **The bar is in the middle, under the capsule.** Read downward, or with a day raised, it shrinks to one circle at the start of the capsule's
  own row, with the place in sight (D-530).
- **"אנשים" has two titles**: everyone by name, each opening in their place with where they are, their tags, every request of theirs and
  the way to their calendar; and "בקשות", only what waits for the reader, those who ask to join first. The number is beside the title, and
  the bar has a dot alone.
- **דוח 1 is one component** (`ReportOfDay`), in the day of everyone's calendar and as an order of the people.
**Why:** the pilot is for people who open the app for one thing and leave: a soldier to ask and to see, a commander to answer and to know who is
here. Every screen that was between them and that was one more to learn.

## D-537 — One row for every event of a day, and one meaning for a color on every screen
2027-01-01 · accepted · amends D-454, D-511, D-517, D-518, D-524, D-528, D-532, D-536 · decided by the owner
- **Purple is present, yellow waits, green is settled.** A leave of the round and an approved request are settled alike, so both are
  green. It holds for a stripe, a bar, a cell and a line at a row's side, on a phone and on a wide screen; the gray dashes and the gray of an approved
  leave are gone. What a fill is made of is the theme's (`board-asked`, `board-approved`), with the ink that reads on it in both appearances.
- **One row** (`LeaveRow`, `told`) for the day of a calendar, the movements and the lists of the people: a stripe, the name, the reason under it, and the
  sign (a clock, a check, an ✕) across from them, which gives way as a swipe uncovers the answers. The movements have no cards; their
  headings and the line of a day stay. Several leaves of the round are one row with one green stripe, and its arrow stands where a sign would.
- **A declined request stays in the movements**, once, on the day it was to begin, after whoever moves (`useDeclined`, `dayEvents`). It is not
  counted and takes nobody away. Until its answer can no longer be taken back it stands where it waited (D-529). One its soldier took back is not shown, and
  the timeline and everyone's month never show a declined one.
- **No line through words**, on any screen: a declined request has its red stripe and sign, and its words are a little faded.
**Why:** the same thing looked one way in a calendar's day and another in the movements, and gray said both "waits" and "approved".

## D-538 — In the whole month a press chooses a day, and nothing but presence stands behind a number
2027-01-01 · accepted · amends D-536 · decided by the owner
- **A press on a day of the whole month chooses it and no more**: its soft ground, and the capsule's day. A second press on it, or a swipe up,
  raises it over half a screen (`dayPressed`). Over half a screen a press goes to another day, and on the chosen one back to the month, as before.
  A day that was raised is let go as the month comes back; one that was only chosen stays until another is, or until "today".
- **Behind the numbers of a soldier's own calendar there is presence alone.** The days of a request have no ground of their own: its line under the number says it.
  A request that waits takes nobody away, so its days are in the run of presence around them (`calendarDays`).
- Over everyone's calendar nobody's presence is drawn, the reader's own included.
**Why:** to ask for a day one chose it and was taken away from the month; and the gray behind a number said again what the line under it says.

## D-539 — The timeline of a phone: lower bars, capsules inside them, clean edges, and three days to two weeks
2027-01-01 · accepted · amends D-511, D-512, D-527 · decided by the owner
- **The bar of presence is about 70% of the height it had** (14, 16 and 18 px in the three rows). An approved leave with a reason is a green capsule of the same
  height in its place, with its type's icon; what waits is a yellow capsule 2 px lower on each side, so it stands inside the bar, with a clock. One that waits on
  a day at home stands on the empty row at the same size. A duty keeps its sign inside the bar. No dashes.
- **No edge fades.** The names, the dates and the end of the rows stop what passes under them in a clean cut, still or moving: the fade at the names hid a part of the
  first day. The names' column is never so wide that two weeks
  have no room on a screen of 360 px or more: a longer family name is shown by its first letter.
- **One thin line between every two days**, in every range and between the dates as well; each week's stays a little stronger.
- **Three days to two weeks** (`BOARD.phone`, four weeks with the phone on its side). Two fingers rest on any whole number between them, and the options name three days,
  a week and two weeks. A range chosen there keeps the first day in sight, but never drops the day the reader is on: then it starts from it.
**Why:** full bars made the board one field of purple, where a request was hard to find; and a press on the first day met a half hidden one.

## D-540 — What waits comes first, no groups until they are asked for, and a unit goes by its own name
2027-01-01 · accepted · amends D-452, D-504, D-536 · decided by the owner
- **"בקשות" is the first title of the people's screen and where it opens**, whichever list was in sight before; "אנשים" is second. Who answers nobody has "אנשים" alone.
- **One default for every list: no grouping**, on the board and among the people, however many units are in sight. The dot on the options counts a grouping only when one
  is added. A grouping somebody chose before is kept, and a category that can no longer group applies none.
- **A unit is called by its own name**, never by the chain above it. Where two units in sight go by the same name, each adds the unit above it, and goes on up only until
  they differ: "כיתה 1, מחלקה 2". The rule is the logic's (`unitNamesOf`), for the board, the table, the people and the day's report alike.
**Why:** the lists opened gathered under long chains nobody asked for, with a dot that said something was on; and a commander opens the screen to answer.

## D-541 — One row at the foot of both screens: the bar, and a capsule that adds or searches
2027-01-01 · accepted · amends D-530, D-536 · decided by the owner
- **The bar stands at the start and a capsule of the same height beside it**, in one row, in the same place on the calendar and on the lists. Nothing in the row folds or moves
  as a page is read or a day is raised.
- **Over the calendar the capsule adds**, with the chosen date, as before. **Over a list it is the search field**: "חיפוש בבקשות" or "חיפוש אנשים", by the title in
  sight. The magnifier at the top and the round plus of the lists are gone on a phone; a soldier is added from the options, by permission.
- **While one types** the row stands on the keyboard, the words stay as the title changes, and a cross takes them out. Today's report is a whole list and has no search.
- On a wide screen, which has the rail in place of the row, the search stays at the top. Who has the calendar alone has the capsule alone, in the middle.
**Why:** two rows at the foot hid the end of every page, a bar that folded had to be looked for, and a plus over a list did not say what it adds.

## D-542 — What a screen asks travels in one request, and the function runs beside its database
2027-01-02 · accepted · refines D-201, D-204
Measured on staging (the function's log, Jan 1, 2027, 23:46 UTC): opening the app was 48 requests over 8.3 seconds, each asked
after a permission request of the browser's own. Each request asked the auth server who calls, opened a transaction and read eleven tables to work out
what the caller may see, about 13 statements one after the other, from Zurich to a database in Frankfurt; two ran at a time and the others waited.
- **Reads asked together go out as one request** (`kind: 'reads'`, up to 64), gathered by the remote adapter at the end of the browser's task. Each is
  answered by the adapter's own code, in its place, with its own refusal. Commands and imports never travel with them, and none waits for another.
- **They share one transaction**, READ ONLY, **and what was read in it**: the store remembers its answers until it writes, since a serializable transaction
  sees one state. So the policy is read once for all of them, and also once per state within a command.
- **The function runs in the database's region** (`REMOTE.functionRegion`), asked for in the address. Both projects stand in `eu-central-1`.
- **The browser keeps its permission** to call the function for two hours (`access-control-max-age`).

No check is skipped: who calls, what they may see and every refusal are decided as before.
**Measured the same way before and after**, on the real app's start over the real handler and a local Postgres with staging's distances: 48 requests, 598 statements
and 5.4 seconds became 6 requests, 94 statements and 1.3 seconds.
**Why:** the owner: every screen and drawer took ages, and a loading screen was a state rather than an edge case.

## D-543 — The app opens on what the phone last knew
2027-01-02 · accepted · refines D-200, D-210, D-542
A phone opened the app on nothing each time: the screens waited for the sign-in to be renewed, then for the answers, and a drawer waited for its code.
- **The answers the screens were last drawn from are kept on the phone** (IndexedDB, one record) and the app opens on them. Each is asked again as a screen uses it
  and replaced when it arrives. Nothing is decided by them: every act is checked by the server as before.
- (What is kept changed in D-578: everything its person may see.) **What may be kept is a closed list** in `logic/queries/lastKnown.ts`: the lists the board and "היום" are drawn from. Private details (phone, personal number), notes,
  comments, the history, requests to join, and who holds which permission are never kept. Another soldier's reason for being away and the unit's own fields are blanked.
- **It is read only** by the same build, for the same signed-in user, for seven days. It is not read or kept while an administrator looks as another soldier, and it is
  deleted at sign-out, when the account is let go, and when another soldier is looked as.
- **The app knows whom it opens for from the session the device already keeps**; the token is renewed beside it. A call whose token cannot be renewed fails as
  `unavailable`, and never goes out as made by no one.
- **The code of the drawers is fetched while the app rests** after its first screen (`ui/patterns/deferred.tsx`), so a drawer opens with no loading word.

**Measured as in D-542:** opened again, the board is drawn after 0.15 seconds and everything is up to date after 0.3; the record is about 600 KB for 61 soldiers.
**Alternatives rejected:** keeping every answer (private details on the phone); a library for it (the list and the blanking are ours either way).
**Why:** the owner: every screen and drawer took ages, and a loading screen was a state rather than an edge case.

## D-544 — One request form, for one soldier or for many
2027-01-02 · accepted · refines D-012, D-275, D-502, D-536 · amends D-454
A soldier had a small form on the calendar and a full one behind it, and a commander had two full ones: for one soldier, and for several.
- **One request form**, small, for a soldier and for a commander, and for a change of a request: what it is in words, its kind, and its days as a line of text. A press on
  a day opens the month in the place of the kinds and the keyboard. Nothing opens over it.
- **The kinds are one line however many there are**: as many as fit whole, the most common first, and "עוד", which makes the same line scroll. "Most common" counts the
  leaves the reader sees (`commonFirst`).
- **Whom it is for is a line of text** above the words, for who may ask for others; a press lists the people in the form's place (`PeoplePicker`), with everyone at once.
- **A request for several soldiers is not a round.** `leaves.createForSoldiers` is a new command: several leaves, each with its soldier and its own rotation, all or none,
  and no batch row. `leaves.createBatch` stays for a round (D-012). Up to 60 times for a soldier and 500 in all.
- **It comes back** every week or every so many days. With no day chosen it is until the end of each soldier's own round, and no time is asked for that would end after it;
  with no round, a day is asked for. All of it is in `logic/leaves/request.ts`; what is stored is the leaves (D-019).
- **A turn at home is not asked for here.** Where the planner is hidden it is entered from its rotation, "יציאת סבב לכמה חיילים", in the form of before.

The forms of before stay for the full product (D-502).
**Alternatives rejected:** a batch row with a mark that it is no round (every reader of `batch_id` would have to know); one command per soldier (half a platoon could be left out).
**Why:** the owner: the request form is the first thing to get right, for the soldier and the commander alike, with no picker over a picker.

## D-545 — A drawer has one main action, at its foot
2027-01-02 · accepted · refines D-024, D-454, D-521
Drawers ended in two small buttons at a corner, some in a wide one, and a card could show two saves.
- **One main action**, as wide as the drawer, at its foot and always in sight, also over the phone's keyboard (`DrawerAction`). **✕ leaves the drawer**, and there is no
  "ביטול" beside the action. A form opened from a list inside a drawer has an arrow back to that list
  before its title, since ✕ and the phone's back both leave the whole drawer (D-332).
- **One frame** for what every drawer holds (`DrawerFrame`): its title, its tools beside ✕, the body that scrolls and the foot. The sheet of stops and the modules' drawer
  both draw it.
- A form opened in a drawer takes the drawer's title for as long as it is there, so nothing is named twice. Every field is a filled capsule with no line around it, its name
  small above it (`fieldLook`).
- A form that is a part of a long card keeps its own two buttons beside it: it is not the card's one action. So does a dialog that asks something. The request's form keeps its
  round button (D-544).

**Why:** the owner: the same place and the same look for the one thing a drawer is for.

## D-546 — A tag looks as its category, and may have an icon
2027-01-02 · accepted · refines D-015, D-130, D-502, D-536
A tag had a color of its own, picked from twelve, and showed as a dot beside plain words.
- **Look.** A tag's color is its category's: the category's color key gives one of two quiet looks, a cool one and a warm one (`tagLookOf`). `tags.color_key` stays as stored
  and shows nowhere.
- **Icon.** `tags.icon_key`, one added column, NULL for none. Each look has its own closed set of twenty (`TAG_ICONS`), and the gateway checks the key as it does a color's. No
  screen assumes an icon. lucide first; four are Tabler's (MIT), and the weapons are ours, since no set holds them.
- **Form.** Name, which category as a switch when there is more than one (the first by order to begin with), the icons all in sight, one action. A second press on an icon lets
  it go, and it goes with its category. The category is still set at creation only.
- **Switches.** Every switch between two or three things is drawn 36 high and pressed over 44 (`--spacing-switch`, `press-room`): mine and everyone's, events and report, how
  often a request comes back, a tag's category.
- An export stays format 7: a file without the key loads with no icon.

**Why:** the owner: a tag says what it is by its icon, and its color says only which kind it is, so a card with six of them is not a rainbow.

## D-547 — A soldier opens, and is edited, in their own row
2027-01-02 · accepted · refines D-483, D-489, D-536
A soldier opened among the people showed a part of them, and the rest in a drawer over the list.
- **In place, to the top.** A press on a name opens all there is about them in their own row, which comes up to the top of the page; the name stays there, and a press on it, or
  the phone's back, folds the row back to where it was. Another that opens closes the first (`useInPlace`). There is no full card in the pilot's two screens.
- **What it says.** One line of where they are (the mark says present or not, the words say when that changes, and the state is written only when nothing will), the tags,
  the phone that a press calls, the number that a press copies, the unit and the rank, the way to their calendar, and their requests. A closed row shows the rank and no tags.
- **Three dots.** An edit, another unit, and the archive; ending the link of an account stays there for who may.
- **Edit in the same place.** The heading becomes the two fields of the name, each tag gets a cross and a plus before them opens the tags of one category at a time, the rank is
  a row that opens in its place (`ChoiceRow`), and one ✓ saves it all. What the reader may not change stays words. The phone's back leaves the edit first.

**Why:** the owner: no drawer that only shows more, and no two saves for one person.

## D-548 — A first entry: the emblem, one question, and in
2027-01-02 · accepted · refines D-182, D-207, D-445, D-536
One who came to the app for the first time met two forms on a card: a sentence and a button, and then three fields and a send.
- **The emblem alone.** The bison comes into focus out of the dark and Google's button rises under it, in Google's own colors with its whole logo. Its gradient lives: two soft
  lights drift inside it, and one breathes behind it. All of it stands still under reduced motion.
- **One question.** After Google the emblem rises and the name is there to read and to correct: the account's own, where it is in Hebrew, as the unit writes its names. Then the
  personal number, which is a must here, in seven places; the last digit sends it. Nothing else is pressed.
- **The answer.** Who is linked (D-445) goes in as the emblem leaves out of focus over the app (`EntryVeil`). Anyone else sees that the commander has the request, now and each
  time they open the app, with a quiet way to withdraw it. A request that was turned down says so above the same question. ✕ is for another Google account, and Google asks which.
- **Invited ahead.** `OnboardingState.invited` says that the unit entered this verified address for one soldier, so nothing is asked and the request goes by itself. It speaks of
  the asker's own address only, never of a personal number.
- **The emblem's colors** are the app's purple, in the icon too (`brand-light`, `brand`, `brand-deep`), deeper at night where it stands on the entry's dark ground.
- **Loading** shows the emblem with a light passing through it, only after 400 ms.
- It is day or night as the phone is: nobody has chosen an appearance yet.
- All of it in the pilot's two screens; the forms of before stay for the rest.

**Why:** the owner: the first moment of a soldier in the app is an entry and not a form, and nobody waits for an approval that their own number can give.

## D-549 — A request to join is answered in its row
2027-01-02 · accepted · refines D-447, D-450, D-482, D-498, D-536
A request to join opened a drawer with a question, a block of values and four buttons, and a swipe could let someone in.
- **In place.** The row stands first among what waits, with a purple stripe and the sign of a person joining where the others have a clock. A press opens the question under it.
- **Only what does not match**, in words (`joinDifferences`): a personal number that differs, digit beside digit; an address or a name that differs; a list with no number, which
  the answer fills. Nothing is said of what agrees. What the list holds is never changed by an answer (D-451).
- **One main answer.** "זה איתי", or "להוסיף ל…" for one the unit does not know: the commander's own unit, else the one with the most people (`joinUnit`). Among several who may be
  the one, a person marks one first. "מישהו אחר" opens the names with no account, and a name chosen there takes the place of the question, which says again what does not match.
- **A refusal** is the row's swipe, and asks first. An approval is never a swipe.
- The drawer and the page of before stay for the rest of the app.

**Why:** the owner: a commander answers who this is, and does not compare two cards.

## D-550 — The emblem and the version at the foot of the profile
2027-01-02 · accepted · refines D-507, D-536
- The foot of the profile holds the company's emblem, small and quiet, and the version this phone runs, for everyone and on every deploy: what someone reports is then known to be
  of this version or of one before it. The testing tools show the same one.

**Why:** the owner: the emblem has a place in the app and not in its head, and a soldier who reports a fault can say where.

## D-551 — What the people's screen holds has no second door among the tools
2027-01-02 · accepted · amends D-456, D-482, D-536
In the pilot's two screens "ניהול" had rows for requests and for requests to join, and both lead to what the people's screen
holds itself (D-540, D-549).
- **One door.** The two rows are hidden there by a setting (`queueRows`); their pages, their addresses and the other scopes are as they were.
- **The linked accounts**, until now reached only from the page of requests to join, are a row of the settings, under access, for who reads any live link.
- The row of the soldiers stays: adding soldiers, the archive and acts on several at once are only there. Approving every ready request to join at once has no place in
  the new list: each is answered in its row.

**Why:** the owner: what already stands elsewhere comes off the tools.

## D-552 — The way back to today is there once today is not
2027-01-02 · accepted · amends D-513, D-536
The head of the board keeps its parts in one place in every view: the options first, at the start, and the month after them.
The way back to today is there only while today is out of sight, and its place stays empty otherwise, so nothing beside it
moves. Every view says which days it has in sight (`Reach`): the calendar the days of its month, without those it borrows from
its neighbours; the timeline the days between its two edges; the movements from the day at the top to the last one begun.
Whether today is among them is one rule, `isInSight`, in logic. A keyboard that stood on the button when it went goes on
from the head's first control. Only in the pilot's two screens; the head of before is as it was.

**Why:** the owner: the head holds only what is needed now, and nothing in it jumps.

## D-553 — The emblem stands for everyone, and the movements have their own icon
2027-01-02 · accepted · amends D-536
In the head's switch the company's emblem stands for everyone, and a person for oneself; the sign of people is left to one
thing, the people's screen. It is flat: the action color when chosen, the quiet ink when not, and is named to a screen
reader by what it does. The movements have an icon of their own, drawn on the same grid as the rest: two days on a line, a
row beside each, and a shorter line between them, from right to left, as the list itself is. The icon of a list it replaces
reads from left to right.

**Why:** the owner: one sign for one thing, and an icon that reads as the list does.

## D-554 — A Friday and a Saturday have an ink of their own
2027-01-02 · accepted
A Friday and a Saturday are told apart by the color of their letter and their number alone, a greyish purple as quiet as the
ink beside it, in the month and above the timeline. One that has passed is fainter and lighter, as every past day is; today and
a day of a neighbouring month look as they did, and so does a number on the block of the days one is present. The two colors
are tokens (`weekend`, `weekend-past`), at 4.5 to 1 or more on the grounds they stand on, in light and in dark, and where a
day's ink is chosen is one place, `dayInk.ts`. The timeline keeps its light strip behind the weekend.

**Why:** the owner: the weekend is seen at a glance and not by a ground behind it, as a phone's own calendar has it.

## D-555 — One takes back their own request while it waits
2027-01-02 · accepted · amends D-063, D-117 · refines D-517
A soldier whose role holds only the right to ask (`leaves:create`) could do nothing with a request of their own: taking it back needed `leaves:delete`, which would also let them
cancel what was approved.
- **Taking back one's own request while it waits needs `leaves:create` alone**: who may ask may take back what nobody answered yet. The state machine decides it
  (`isOwnWaitingRequest`), so the command and every row say the same, and no role changes.
- **All the rest is as it was.** Another's request, and one's own once it is approved, are cancelled by `leaves:delete`. So is a turn of the round, which was given and not
  asked for.
- On one's own request that was approved a soldier will ask for a change, a decision of its own.

**Alternatives rejected:** `leaves:delete` for soldiers (an approved leave would go without its commander); a rule in the row alone (the command would not hold it).
**Why:** the owner, looking as a soldier: a request that was sent and still waits could not be taken back.

## D-556 — The month follows a finger sideways
2027-01-02 · accepted · refines D-536, D-518
A swipe over the month only changed it once the finger had left, so nothing said where one was going.
- **The month follows the finger**, one to one, with the month that comes next beside it, already written. Let go, it goes on once a third of the next one is in, or with a quick
  finger however little it moved, and otherwise goes back (`sideLanding`). A finger that lands while a month is still on its way finds it there, so quick swipes each bring one.
- **One way at a time.** Whichever way the finger goes first, sideways over the months or up to the day, it goes until it lifts.
- **The months beside are drawn only under a finger.** Their leaves are read ahead, each month by itself and only once the one in sight is here (`useMonthsLeaves`), so going on finds
  them written and the month in sight never waits for them.
- Who asked the phone for less motion gets the next month in its place, with no movement.
- In the pilot's two screens; the other calendars are as they were.

**Why:** the owner: a flowing swipe between the months, as a phone's own calendar has it.

## D-557 — A soldier asks for other days on an approved leave
2027-01-02 · accepted · amends D-119, D-120, D-123

- A soldier asks for other days on a leave of their own that was approved, until its last day passes. It takes `leaves:create`, the right by which the leave itself was asked for; who holds `leaves:update` over it changes the leave itself and has nothing to ask for.
- The days asked for are kept beside the leave, in `leaves.asked_change` (`{start_date, end_date}`, NULL when nothing is asked). The leave stays approved on its own days until an answer, so every board, report and rule counts those. Asked again, the later days take the place of the first.
- An approver answers: approved, the leave moves to the days asked for, through the rules' gate, and the approver is its reviewer; declined, nothing of it changes. Its asker may take it back. Any step of the leave, and an edit that moves it or changes its type, ends what was asked.
- Commands `leaves.askChange` and `leaves.answerChange`; the plans are in `domain/leaves/change.ts`. Events keep their types: `updated` while it is asked, declined or taken back, `rescheduled` once approved, with `asked_change` among the changes; `changeStepOf` reads which.
- `LeaveQuery.waiting` is what waits for an answer: a pending request, or a change asked for. The list of requests, its count and the soldier's own waiting ones read it. Such a row is yellow with the clock, and says the days asked for under its own.
- A push: to who may approve, as for a request; to the soldier with the answer.
- Cancelling an approved leave altogether stays with `leaves:delete`.

**Why:** the days of an approved leave change for a soldier more often than the leave falls away, and a request that first loses its approval would take a soldier's place at home before anyone answered.

## D-558 — The options of a board as ready made choices
2027-01-02 · accepted · amends D-312, D-480, D-511

- The options of a board on the pilot's screens are ready made choices, as the grouping already is: a tag, who is present today, and a rank, in the calendar, the timeline and the movements; the order (by name or by rank) and the groups stay the timeline's alone.
- The builder of conditions and of several sorts is out of sight by the setting `rule_builder`, and nothing of it is removed: where it shows, the rows "סינון" and "מיון מתקדם" open it as before.
- A tag and a rank are written in the address's `filter` as the builder writes them, one of each; who is present is `presence` (`present` or `away`), judged on today by approved leaves, whatever days are in sight.
- What is chosen stands under the head as small capsules, and a press takes one out. One soldier's calendar has neither, since no condition hides them (D-536).

**Why:** the builder asks for a field, an operator and a value; a commander on a phone asks for the drivers, or for who is here.

## D-559 — The month and the day of the movements
2027-01-02 · accepted · amends D-518, D-519, D-536

- The month above the movements opens the small month of the timeline (`MonthJump`), and a day pressed there comes to the top of the list. The year (`YearJump`) is the calendar's alone.
- The capsule that adds a request follows the day the movements rest on, once the scroll rests; a day that has passed gives today, as on the calendar.

**Why:** the movements are read by days, so a way to another day is more use there than a way to another month.

## D-560 — A range marked on the calendar
2027-01-02 · accepted · amends D-536, D-538, D-544

- On the pilot's calendar a day that is held begins a range, with a line around it until the range has an end; the next day pressed, before it or after it and in another month too, ends it. The days between take the chosen day's ground. Another press after that, Escape or the phone's back lets go of it.
- A range writes nothing. The capsule says its days ("הוספה ל־12 עד 15 בינו׳"), from today on, and the form opens with them.
- On the timeline the capsule says the marked soldier and the marked day together, which the form already took.

**Why:** a request of several days began with one day and a second choice inside the form, while the days are right there to be marked.

## D-561 — One finger moves the timeline one way, and no farther than what is in sight
2027-01-02 · accepted · amends D-511

- One finger moves a phone's timeline one way: along the days or along the names, by how it began, until the board rests. From the names' column it moves the list alone.
- The days follow the finger and, let go, glide on by the browser's own movement, farther for a stronger swipe, to a whole day; never past as many days as are in sight, counted from where the swipe began.
- No setting and no paging: two fences stand on the two farthest days while a finger is down, where the browser's glide has to stop (`scroll-snap-stop`).

**Why:** the board felt loose: a swipe down also slid the days, one over the names moved them unasked, and a strong one went weeks away.

## D-562 — A row is as high as the days in sight ask for
2027-01-02 · accepted · amends D-111, D-511

- On a phone's timeline a row is as high as the days in sight ask for. A leave with a line of its own opens that line once the board rests with its days in sight, and closes it again when they are gone.

**Why:** the height was counted over every day that is read, so rows had an empty line for a day weeks away.

## D-563 — How many days the timeline shows, in a word
2027-01-02 · accepted · amends D-511, D-539

- Under the month of a phone's timeline a quiet word says how many days are in sight: a week, two weeks, or the number itself, also while two fingers change it.

**Why:** after a pinch nothing said whether the week in sight was a whole one.

## D-564 — The day under the timeline
2027-01-02 · accepted · amends D-511, D-538

- In the pilot's two screens a press on a date of the timeline marks it, a press on the marked date opens its day over the lower half, and one more closes it and lets go of the mark. Another date takes its place there.
- It is the day the calendar has: its requests, its turns and its report. The rows go on above it, and the last of them scroll clear of it. A pull down on it, Escape and the phone's back close it.

**Why:** the timeline showed who is away on a day and not why, and the way to it led through another view.

## D-565 — A phone on its side is all board
2027-01-02 · accepted · amends D-480, D-511, D-512, D-536

- A phone of the two screens that lies on its side shows the board alone over the calendar and the timeline: no head, no bar, and no focus mode with its way out. The month and the range stand in the names' corner.
- One circle at the foot of the names opens the destinations, a new request, the way back to today and the options.
- The calendar stands beside its chosen day, always; the timeline beside the day that was opened on it (D-564). It opens there on two weeks, as upright, and two fingers bring up to four.

**Why:** the head and the bar took half of a low screen, and once focus mode was left there was no way back to it.

## D-566 — The views over a held board tab
2027-01-02 · accepted · amends D-536, D-541

- A finger held on the board's tab opens the three views in a column just above it, from the thumb up: the calendar, the timeline, the movements, always in these places. Slid to one and lifted, it opens that one; lifted where it was held, it leaves them for a press. Lifted to a side, a press elsewhere, Escape and the phone's back close them.
- A sign and a name each, and nothing around them; the one in sight is bold in the main color, and under the finger there is one small light capsule. Behind them alone the board blurs a little, with no edge.
- It works over the people too. The timeline and the movements open on everyone; the calendar stays whose it was. The options of the board still hold the views, for who never holds a finger.

**Why:** going from one view to another took a menu at the far end of the screen from the thumb.

## D-567 — A request is called a request
2027-01-02 · accepted · amends D-536

- The capsule that adds on a day says "בקשה ל־" and the day, in place of "הוספה ל־", for a soldier and a commander alike and in every view. Nothing else that adds changes its word.

**Why:** on the page the soldiers used before, they did not know that they could ask for anything until they were told.

## D-568 — The quick answers come in with the finger
2027-01-02 · accepted · amends D-498, D-516, D-537

- A row that gives a quick answer is moved by one number, how many pixels of its end are uncovered: the row's end, its answers, its sign and the words that give way all follow it, under a finger and as it springs.
- An answer grows from the row's edge into the room that is its own, and never past what is uncovered, so a row with no ground of its own needs none. It can be pressed once the row stands open.
- The reason fades and closes as the finger goes on, and the days come into its place; nothing switches at the first touch. A finger that only passes a row does not light it.

**Why:** the answers lay whole under the row and only its fill hid them. Since the rows lost their cards they showed at once, with the clock over the ✕, and the words jumped.
## D-569 — A row with room opens where it stands
2027-01-02 · accepted · amends D-517, D-518, D-538

- A row that opens in half a screen moves nothing where all of it, with what it offers, can be seen above the row at the foot. One that would be cut raises the day, as before, and closing it goes back to where the reader was.
- It is measured by what the row will be once it is open, so there is one movement and it never changes its mind; the list is not scrolled in place of a rise. A row that a link opened keeps to the same.

**Why:** with one event on the day there was room to answer where it stood, and the screen moved for nothing.

## D-570 — The report takes the whole screen
2027-01-02 · accepted · amends D-536, D-553, D-564

- Between the events of a day and its report stands the small capsule of icons that the head has, a list and a clipboard, each with its name for a reader.
- The report raises the day to the whole screen, and the events bring it back to where it was. What the reader moves by hand in between decides, and nothing moves it again. Under the timeline the day rises up to the dates, by a finger too.

**Why:** the switch of two words was the heaviest thing on the day, and the report is read whole.

## D-571 — What awaits an answer is told by its day
2027-01-02 · accepted · amends D-355, D-358
- A request that awaits one's approval is told at once when it starts today or tomorrow (`NOTIFICATIONS.soonDays`), by the
  nearer of the days there are and the days asked for. Any other waits for the day's summary (D-572).
- It is the approver's to change, in one choice of three in the profile: every request, dynamic, which is how it comes, and off.
  Stored as the kind's switch and a pace beside it, so a preference saved before reads as dynamic and off keeps the pace.
- What a soldier hears of their own request is always told at once.
**Why:** a push for each request is how people come to turn all of them off; what cannot wait is the one thing worth a push.

## D-572 — One summary a day of what still waits
2027-01-02 · accepted · refines D-354
- At 20:00, in the organization's own time, who may approve and keeps the dynamic pace gets one push with how many requests
  still wait for an answer, whenever they were sent. Nobody gets one when nothing waits.
- A job of the project (`pg_cron` with `pg_net`, `scripts/hourly-knock.sql`, set by the Staging workflow) knocks on the function
  every hour. The function alone decides whether it is the hour, and a row of `push_summaries` lets each day's go once: a knock
  at any other time, by anyone, does nothing, so the job carries no secret.
- A summary that did not go out at its hour still goes at the next knock, within two hours.
**Why:** the rule stays in the domain with its tests, and the scheduler knows nothing but the time.

## D-573 — A turn of a rotation is no push as it is put in
2027-01-02 · accepted · amends D-355
- A leave of the built-in rotation group that is created approved tells its soldier nothing. A change of its days does.
**Why:** a rotation is put in turn by turn, and each soldier would get one push for every turn of it.

## D-574 — The app asks the server for its push key
2027-01-02 · accepted · amends D-351
- The function answers a plain GET with the public half of the key it signs pushes with, or with none where it sends none. The
  app asks once, only on a browser that could use it. `VITE_PUSH_PUBLIC_KEY` stays for a build with no server behind it.
- The Staging workflow gives its project a key pair of its own, once, and prints it nowhere (`scripts/ensure-push-keys.ts`).
**Why:** two halves of one key in two places are one more way to send nothing and not know why.

## D-575 — The invitation to notifications at entry
2027-01-02 · accepted · amends D-274, D-356
- In the two screens, once on each phone that can get them: one sentence, a yes and a "not now". The phone's own question comes
  only after a yes, since a phone asks once. The sentence speaks of the home screen to everyone but who
  opened the app from there. On Android a yes first offers the home screen where the browser can; on an iPhone outside the
  installed app it shows how to add it, and the installed app, which is another store, asks again.
- It stands over the two screens alone, and not over a tool's page.
- "Not now", and a phone that answered no, are told once that it stays in the profile. Who answers others is told how it comes
  (D-571).
- It takes the place of the install offer of D-274 there; the row in the profile stays.
**Why:** a soldier who knows the answer is on its way does not ask for it in another app.

## D-576 — A message to the people, read once
2027-01-02 · accepted · refines D-357, D-507
- An administrator writes a message to one soldier or to everyone, from "ניהול". It stands before the app at each one's next
  entry until they say they read it, one at a time, the oldest first, and then comes no more. Who sent it sees how many of how
  many read it, and may take it back from whoever did not.
- Only who is an administrator by D-507 may send, see what was sent and take it back: the server decides, and whoever is refused
  the list has no row for it.
- What was sent to everyone before a soldier joined is no news to them. To the phone goes only that there is a message and from
  whom: a lock screen is read by anyone.
- `announcements` and `announcement_reads`, never exported.
**Why:** what the whole unit should know is now sent in another app, where nobody knows who saw it.

## D-577 — What a screen was asked for stands in one row, and one press clears it
2027-01-02 · accepted · amends D-558, D-536, D-482

- Under the head of a screen that can be filtered, sorted or grouped stands one row of capsules, only while something is other
  than what the screen starts with: one capsule for each condition, order and grouping, and a press takes out that one. Before
  them all, and in its place also when they go on past the edge, an ✕ with no word takes out everything.
- It never touches the month, the view, the unit or whose calendar it is. What a screen starts with, and whether something is
  other than it, is decided in `logic` (`startOver`, `reset`, `changed`).
- One component (`ChosenRow`), fed by the same rows as the options menu: the board's views on a phone and on a wide screen, the
  people, and "חיילים" of "ניהול". Where the rule builder shows, a condition stays in the builder's own row.
**Why:** a filter that is on and not seen looks like missing soldiers, and putting a screen back took a visit to the menu for each choice.

## D-578 — With no connection the app opens on what the phone knows
2027-01-02 · accepted · amends D-185, D-543 · closes OI-116 (the line) · the owner, 2027-01-02

With no network the app opens on what the phone last knew and shows what its person may see, as it stood then.

- **Whether there is a connection is told by the calls themselves** (`data/device/connection.ts`): one that came back says there is, one that never did says there is
  none, and until one comes back the app asks the function itself, after two seconds and then after ever longer waits, up to a minute. The browser's word alone is not
  enough: a phone can hold a signal that carries nothing. A call given up by its own caller says nothing, and an answer that the server is down is no connection to
  it: the line then says "אין חיבור לשרת".
- **The phone holds the whole of it, not only what was opened.** Beside the screens' own lists, once the app has opened and then at most every ten minutes, it reads
  every leave, every soldier's details and what may be done about each, as far as the server lets this person see them (`logic/offline/whole.ts`). A list nobody
  opened yet is taken from them.
- **Nothing its person may see is blanked** any more: phones, personal numbers, reasons, notes and comments are kept with the rest. Left out are messages, requests to
  join and who holds which permission: none of them can be acted on without the server. As before, the record is this build's, this user's, seven days old at most, is
  never kept while an administrator looks as another, and is deleted at sign-out.
- **One quiet line** in the middle, right above the bottom row and the same on every screen: "אין חיבור לאינטרנט · עודכן ב־14:20", with its day when that was not
  today. It waits a moment before it shows and goes by itself.
- The offline screen (D-185) is now for a phone that knows nothing: before the first sign-in, or after a sign-out.

**Alternatives rejected:** caching the server's answers in the service worker (it knows neither who asked nor when they left); showing less offline than with a
connection (the owner: what I may see, I may see).
**Why:** the unit is often where there is no signal, and that is where the question "who is home" is asked.

## D-579 — A request and an answer wait on the phone for the connection
2027-01-02 · accepted · amends D-185 · closes OI-116 (the queue) · refines D-529 · the owner, 2027-01-02

A new request, an approval and a rejection work with no connection too: they show at once, wait on the phone, and go when it is back.

- **The server decides, as always.** An act carries the version of the leave its person saw (D-063), so what someone else changed meanwhile is refused and never written
  over. Acts go one at a time, in the order they were done, as the user who did them.
- **An act is kept before it is sent**, so an app that is closed in the middle loses nothing; it is tried again while the app is open, and one that was already tried is
  never taken back on the phone alone.
- **An answer that was lost on its way is no refusal.** An act that is refused is first looked for on the server: where it already landed, it is done.
- **What waits is marked softly:** the row's sign becomes a quiet crossed cloud, and the opened row, the answered row and the toast say "יישלח כשיחזור החיבור". Taking
  back an answer that was not sent forgets it.
- **A refusal is told in plain words and stays until it is read**, also when the app was closed in between: whose, which days and why.
- **A slow line is the same thing.** An act the server has not answered in four seconds stops holding the screen and waits like the others.
- **It is sent while the app is open**, on every phone: at once if it is, and otherwise when it is next opened. No background sync: an iPhone has none, and one way of
  working is easier to trust than two.
- **Not without a connection:** signing in and out, notifications, messages, requests to join, permissions, and every change of a soldier, a rotation or a setting. They
  say that there is no connection.
- Signing out while something waits asks first, because it deletes it.

**Alternatives rejected:** queueing every command (each needs its own answer to "what if it was refused", and these three are what is done in the field); merging two
people's answers (the one who is senior decides, and the first one stands).
**Why:** the owner: it should act at once, and go when it can, like a like on a picture.

## D-580 — A toast never covers a drawer
2027-01-02 · accepted · amends D-454, D-482
- On a phone, while a drawer or a dialog stands, the toast is at the top of the screen, in the strip that a drawer always leaves
  free (D-521); otherwise it is over the bar, as before. One place for all of them, in the theme (`toast-place`).
**Why:** it says what just happened, and what is being written or chosen now must stay in sight.

## D-581 — The app is light or dark as the device is, from the first moment
2027-01-02 · accepted · amends D-181, D-548 · decided by the owner
- **Until someone chooses, the app follows the device**: a missing `appearance` reads as `system`, where it read as light. Whoever chose
  light, dark or the device's keeps it.
- **A stored "light" stays light.** Every save wrote the whole row, its defaults with it, so a "light" that was chosen and one that was
  only the default are the same. No stored row is changed; one press on "לפי המכשיר" follows the device.
- **No wrong color on the way in.** The device keeps how the app was last shown (`DEVICE_KEYS.appearance`, the whole device's), and a
  few lines in the page itself (`paintFirst`) put the dark set on the root and the phone's bar before anything is drawn, also with no
  connection. Until the preferences arrive the app stands as it was last shown, not light.
- **What is seen before a soldier is known** (the emblem, the way in, the waiting screens) stands the same way, and signing out changes
  no color. Looking at the app as another soldier (D-507) keeps nothing.
- The picture an installed app on Android shows while it starts is the phone's, from the manifest, which has one color; it stays light.
**Alternatives rejected:** a migration of the stored rows (it would undo a choice that was made); `prefers-color-scheme` in the theme
alone (whoever chose the other look would see the wrong one first).
**Why:** the owner: as the phone.

## D-582 — A press shows in the shape of what is drawn
2027-01-02 · accepted · amends D-524
- The light of a press was painted on the whole control. Where what is drawn is smaller than what answers the finger, a day of the month
  first of all, a gray square with sharp corners stood behind the round cell. The drawn part is now marked (`data-press-shape`) and it
  alone is lit; a control with no shape of its own is lit in a round one.
- Everything that can be pressed shows it: switches, ticks, choices, tabs and plain links had none. One test presses every control
  on every main screen, in both sets, and fails on one that shows nothing or shows a square.
- The line that says there is no connection (D-578) stands on the glass of what floats, so a list that runs under it does not mix with its
  words.
**Why:** the owner: it looked like an old marking from behind the scenes, and not like something meant.

## D-583 — The canvas is a step darker, for Chrome's own loading line
2027-01-02 · accepted · amends D-182
- Chrome on Android draws a thin line of its own at the top while an installed app opens. It takes the app's bar color, unless that color is
  lighter than 0.94, and then the line is Chrome's blue. Our canvas was 0.941; it is now 0.937 (`#f1f0ed`), which the eye does not
  tell apart. The line is the browser's, and a page can't turn it off.
**Why:** the owner saw a thin blue line for half a second and it looked like a fault.

## D-584 — Nothing is drawn by the browser in the app's place
2027-01-02 · accepted · decided by the owner
- **One base rule in the theme, for every screen.** What scrolls shows no bar under a finger; beside a mouse there is a thin one in the
  app's own ink. A row that scrolls sideways (`no-bar`) shows none on any device: what is cut at its end says that there is more.
- The page itself is not pulled past its edge, so it neither bounces nor loads again. No search field has the browser's cross, no text area its
  grip, no filled field its yellow or blue ground, and marked words take the app's colors.
- **A finger held on a control marks no words and opens no menu.** Written fields and links (a phone number) stay the phone's.
- The keyboard's ring stays, and where a control had no ring of its own it has the app's and not the browser's.
- **Two checks keep it.** `check:raw-values` fails on a class that nothing defines: the row of types asked for no bar by a name that nobody had
  written, and nothing said so. `expectNothingOfTheBrowser` looks for bars, native lists and pickers, grips and markings on the screens it is given.
- There were none of: native select lists, date or time pickers, number arrows.
**Why:** the owner: an old visible scrollbar across the types; better to look everywhere it matters.

## D-585 — A message is written as a request is, and goes to several too
2027-01-02 · accepted · amends D-576 · decided by the owner
- **The same form.** "הודעה לחיילים" is made of the parts of a request (D-544): whom it is for is a line of text above the words, a press on it
  lists the people in the form's own place, and one round button sends it. It opens on "אל מי?",
  as a request does on "עבור מי?", with everyone one press away in the list, and not with the keyboard, since what was sent stands under it.
- **To one, to several, or to everyone.** `announcements.soldier_ids` names several; NULL beside a NULL `soldier_id` is everyone, as for every message
  sent before. Choosing every name is everyone, so who joins before reading it is told too; who was named is told also when they
  joined after it. The server checks each name and who may send. "ראו X מתוך Y" counts those it was for.
- **What was sent** is a list of plain rows: the first words, to whom, when and how many read it. A row opens in its place to the whole
  message and the way to take it back, where a ✕ stood on each.
- An older version reads a message to several as one to everyone, so the server goes back to one only after such messages are taken back.
**Why:** the owner: it works, but it was built from old parts a day after the people picker was made.

## D-586 — New work is built of the current parts
2027-01-02 · accepted · refines D-510 · decided by the owner
- Something new, also inside a screen that was not rebuilt, is made of the parts of the last round. Matching an old screen means building the
  new thing twice.
- `docs/Design.md` says which part is for what. `scripts/old-parts.cjs` names the old parts and the files that still stand on them, and
  `check:layers` refuses them to any other file. A file leaves the list when its screen is rebuilt.
**Why:** the owner: it makes no sense to go on adding in the old design and then to go over everything.

## D-587 — From a request in its list to its place on the board, and back
2027-01-02 · accepted · refines D-536, D-540, D-552, D-557 · decided by the owner
- An open request in "בקשות" has the sign of a soldier's "צפייה ביומן" beside its days, with no word. It opens the board in the view it was last
  seen in on this phone, on everyone and with no filter, on the request.
- **Where it lands is the logic's** (`view-state/jump.ts`). The timeline has the request in the middle of its days and its soldier in the middle of the
  rows, marked as any row is, with a line around the request; one that is longer than what is in sight starts with its first day. The calendar
  opens on its first day, and the movements have it in the middle. In a list its row has the ground of a marked row.
- **It is a place of its own in the history.** One press of the phone's back returns to the list: the request is open, as high as it stood, with
  what was searched for. What was set on the board waits beside the address (`jump.aside`), and is back once the board is opened any other way.
- **Other days that are asked for** on an approved leave are on the timeline too, as a moved turn's are: the days that stand in green, the days
  added as waiting, and the days given back apart from them. Until now they were only in words.
- Who sees only their own calendar lands on the day there. A request to join has no place on the board, and no sign.
**Why:** the owner: the dates in a list do not say enough; one wants to see the request in the view one likes, in the middle of it, and not filtered.

## D-588 — In dark, what is chosen is gray, and purple is on its sign alone
2027-01-02 · accepted · amends D-535 · decided by the owner
- In light the chosen place is a white capsule with a purple sign, and in dark it was a purple capsule with a purple sign: a tone on a tone, as
  Material has it. Both looks now say it the same way. Two tokens changed and no component: `tab-active`, and `action-soft`, which is also the ground of a
  chosen day, of a condition that is on and of marked words.
- Full purple stays on the main action, on a switch that is on and on today.
- The chosen capsule is 2:1 on its bar and the purple sign on it 4:1. The number of a weekend that has passed is a little lighter in dark, so it is
  read on a chosen day too.
- `check:raw-values` fails when the ground of something chosen has a tint in the dark set.
**Why:** the owner: purple on purple in dark looks odd; a gray ground and the sign in purple.

## D-589 — A lighter menu: one switch of notifications, and what one may approve enters approved
2027-01-02 · accepted · amends D-121, D-299, D-358, D-571 · decided by the owner
- **One switch, "התראות".** It is this phone's, as before. The switch of "עדכונים על הבקשות שלי" is gone: whoever has notifications on hears the
  answers to their own requests. Under it, only for who answers others and only while it is on, one choice of how that is told: each one, or
  dynamic, with a line that says what the choice does. "Off" left it, since the switch above is off.
- **What is entered by who may approve it is approved.** One rule with no exception: every soldier in it is one they may approve, themself too
  where their permissions say so. One they may not approve makes all of it wait, as one. `domain` holds the rule (`entersApproved`), and the command checks
  the permission as before (D-013). The default was the other way (D-121).
- **The choice is hidden, not deleted.** "לאשר מיד בקשות שאני יוצר" is the feature `approve_choice`, hidden in the pilot's two screens, and the kinds are
  `NOTIFICATIONS.perKind`. Saved values stay as they were: `heardKinds` and `entersApproved` read past them while the choice is not offered,
  and read them again once it is. A full form that has the switch in it opens with it on there.
- **With no connection** what was entered as approved waits on the phone like the rest (D-579), and until it is sent its maker may take it back.
- **For the expansion, not built:** a "plan mode". A draft opened from the board, in which several moves are seen together and approved at once, and soldiers
  see none of it until then. It is what the switch was meant to give.
**Why:** the owner: two switches that both turn notifications off say nothing, and approving at once is the better default for who enters
for others.

## D-590 — A finger sideways on the day goes to the day beside it
2027-01-02 · accepted · amends D-536, D-564 · extends D-556, D-498 · decided by the owner
- On the day under the calendar, half a screen or whole, and on the day under the timeline, a finger that goes sideways brings the next day in from the
  side, or the one before. It is the movement of the months (D-556), the same code (`patterns/sideTrack`): one to one under the finger, with the day that comes already
  written, landing by the same share and speed, the next day in its place for who asked for less motion.
- **What follows.** The chosen day moves on the board above and the capsule's date with it. The month changes once the day is out of it, and the day stays as
  high as it stood. The timeline moves only as far as brings the day into sight.
- **One way at a time.** Whichever way the finger goes first it goes until it lifts: sideways to another day, up and down to the rows and the day's heights.
- **A row with a quick answer keeps its own way** (D-498): pushed to the right it uncovers its answers, and open it has both ways. To the left there is nothing to
  uncover, so the finger is the day's. Any other row, the title and empty room give it both ways. The buttons of an opened row and the switch between the events and the
  report keep theirs.
- The requests of the days beside are in the board already; their reports are read ahead once the one in sight is here.
- On the board itself a swipe does what it did: months, or days.
**Why:** the owner: half a screen has to go between days with a swipe, as his phone's own calendar does.

## D-591 — The month goes with the day over its end
2027-01-02 · accepted · extends D-590, D-556 · decided by the owner
- A finger that brings in a day of another month brings that month in above it, from the same side and by the same share, under the finger and after it. Before, the
  day slid and the month changed at once when it landed.
- Where the one has six weeks and the other five, the day goes a row down or up by that share too, so its name never jumps.
- Over the whole day only its week is in sight, and there the week is what turns, whatever the month (`turnBeside` in `logic`).
- On its side, where the month stands beside the day, it is the same. A month that comes in there by its own swipe is drawn as it will stand, its chosen day included.
- Who asked for less motion has the next day and its month in their place at once, as before.
**Why:** the owner saw the jump on his phone, and asked for the same smoothness as between days.

## D-592 — A lighter look, and one's own days on both calendars
2027-01-02 · accepted · amends D-536, D-538, D-539, D-583 · decided by the owner
- **Colors.** The page is nearly white and neutral, not warm; a day of the month is a step off it, and what is behind it all is one gray scale. Green and amber are fresher, as
  lines and as signs. On its white bar the tab in sight has a light gray place. Dark keeps its own set, with the same roles.
- **A request in the month** is a flat neutral ground with a short line of where it stands at its start, and only the line has a color. Over half a screen it is that line alone, which
  keeps clear of the rounded ends of its days.
- **The chosen day** has a thin line around it in every calendar of the two screens, and no ground: the ground is for presence.
- **One's own presence.** On one's own calendar a day one is present has a quiet purple ground over the whole of it, 7% in light and 18% in dark, about 1.12 and 1.27 to 1 against a day beside it:
  enough to scan, and still a ground. On everyone's calendar the same days keep what is left of it: a strip at their top. Going from the one to the other, it opens down or
  closes up, and what the calendar that was left wrote goes as the other's comes. Only transforms, cuts and opacity move, so a phone draws it with no layout. With less motion asked for it is there at once.
- **Where it rests is the reader's choice** of three: a strip at the top, a line under the number, or a head that fades. In the options of the board, as three small days with no words, only for who has
  days of their own. It is kept on the device.
- **On the timeline** presence is a light purple bar with small corners, an approved leave a neutral ground as high as it with a green line, and what waits is the bar at half its strength with an amber
  line: the soldier is still there. A leave of a day or two is its line alone, with no icon.
- **The bar of the phone while the app opens** is a step darker than the light page (`opening-bar`) and takes the page's color once the browser has loaded it: on a
  bar as light as the page Chrome draws its own loading line blue (D-583).
**Alternatives rejected:** capsules of a tinted glass (they spoke another language than the lines of the other views, and looked like balloons); a purple run behind the numbers (D-536), which was the one
thing in the month that looked drawn on.
**Why:** the owner: the structure was right and the colors dated it.

## D-593 — The last old parts leave the two screens
2027-01-02 · accepted · refines D-586, D-547
- **What may be done with a person** is the options menu of every other screen (`OptionsMenu`), with its actions alone, and archiving last in the color of an error.
- **A search** is one field everywhere, `SearchLine`: the capsule at a phone's foot, the one a wide screen opens over its list, and in "צפייה כמשתמש".
- **A person's edit** is written in the lines their card has: the name's two fields stand where the name was, and the phone, the number and the rank have their name inside the capsule
  and what is written across from it (`LineField`, `ChoiceRow` with its name inside). No label stands above a field.
**Why:** the owner: what is new among old parts makes both look wrong.

## D-594 — A phone on its side keeps one rail in every view
2027-01-02 · accepted · amends D-565 · decided by the owner

- **In every view.** The movements too are the whole screen on a phone's side, with the same circle in place of the bar.
- **The rail** at the board's start holds what the head and the bar did: the month at its top, whose calendar it is in its middle, standing up, and the
  circle at its foot. The calendar begins at the top of the screen and takes about six tenths of it; its day stands beside it.
- **The circle opens up the rail**, in the two capsules the bar has upright: the calendar and the people, and over them what one does: a request,
  today, the options. In the timeline too, where it covers a few names while it is open.
- **Whose calendar it is never moves and is never covered.** Its room ends where the longest menu does. Only on a screen lower than 340 px does it step aside
  while that menu is open. The timeline has names there, and no switch.
- **A range brings a plus.** Once days were marked a filled plus stands over the circle, over no day. The open menu has the plain one instead, so there are never
  two. One chosen day brings none.
- **A name in a low week** stands a little closer to its number there, so it and the count of the rest fit.
**Alternatives rejected:** a menu that opens over the days; the switch inside the menu (a press more, and it is out of sight); a switch for the month in the
rail (a finger does it).
**Why:** the owner, on his own phone: half of a low screen was a strip with one button, and the movements still had a bar.

## D-595 — Focus on every screen of the two, and on a phone's side from the start
2027-01-02 · accepted · amends D-480, D-512, D-565 · decided by the owner

- **The mode there was** (D-301, D-480), as it looked and as it was left: "מיקוד" at the end of the view's options, and an X in see-through glass at the foot, on the
  side no thumb rests on. It may lie over days. It is in the calendar, the timeline and the movements, upright and on a phone's side.
- **Upright it is off** until it is asked for, and then only the X is left beside the board. This device keeps it.
- **On its side it is on** from the start, with the rail (D-594) and the same X in the same place. Left there, the head and the bar come back around the same board, and the
  options bring it on again. So does the next turn of the phone: nobody is left on a low screen with no way back to it.
- **One's own calendar** has no options (D-536), so it is asked for from everyone's.
**Alternatives rejected:** keeping what was left on its side (one's own calendar has no way back to it there); no X on its side (the same mode would end another way).
**Why:** the owner: on a small screen the board is what one came for, and D-565 took the way to it upright.

## D-600 — The approved leaves are written to the company's sheet
2027-01-02 · accepted
- **One way.** The company plans in a spreadsheet of its own, and the app writes its approved leaves there; nothing is read from it
  into the app. The app's leaves are the truth, so there is no queue: each run works out what the sheet should say and writes only
  the difference, and a run that was lost is made up for by the next. It runs after a commit that matters, once an answer can no
  longer be taken back (D-529), and every five minutes (`scripts/sheet-knock.sql`). One run at a time holds the link.
- **The translation.** An approved leave that makes its soldier unavailable is one row: name, from, to, "יציאה" as its kind and as all
  that is told of why, "אושרה", and the leave's id in a last column of the app's own. Moved, its row moves; no longer counting, its row
  is refused and never deleted; counting again, the same row is approved. A soldier who was matched is set as there on every day no
  row says otherwise. A request that waits is not written.
- **Found by words, not by place.** Columns are found by their headers and rows by the leave's id, so what was sorted, or moved by a
  row put in above, is found. A header that is gone, or stands twice, stops everything.
- **Written by hand.** A row of the same person with the same days is taken over by its id alone, and one that lies inside a leave also
  gets its days; only approved ones: a refused row and one that waits are never touched. A row of the app's that someone changed or
  deleted is left and told, until it is the same again or an administrator presses to write the app's over it.
- **First it only reads.** A link starts paused, and lists every row it would add, take over or change; only then can it be started.
- **Equal** is said only after the sheet's own board was read and each day of each soldier is the same, within a quarter of an hour.
- **Off unless set.** It needs the function's `SHEET_ID` and `SHEET_KEY`. Staging's id is the trial copy, in its workflow; production's
  workflow sets neither. A link never writes into another file than the one it was started on.
- **What an administrator sees.** One row of "ניהול": a green dot with the time of the last equal reading, a gray one while it is off,
  a red one when something needs a person, always beside words. Its page is the switch and a line for each soldier, those who need
  something first; a line opens in its place with what would be written or what was changed there, and has at most two acts: to write
  what the app says, and the soldier's name there. Starting asks once, with how many changes wait; pausing is one press. Where no
  sheet is offered, and for anyone else, there is no row. An open screen asks again every five minutes: a run that stopped tells nobody.
- What the service cannot give is a write only if nothing changed since the reading. Everything is one request that is carried out whole
  or not at all, and the sheet is read again right after it: a row of someone else's that is gone is told.
**Alternatives rejected:** a queue of changes (a lost or doubled item leaves the two apart for good, and nobody knows); deleting rows
(people look for them); writing over what was changed by hand (it is someone else's sheet).
**Why:** the owner: the company commander goes on working in the sheet he knows, and sees there what the platoon decided here.

## D-610 — One word for each thing, and a check that keeps it
2027-01-02 · accepted · amends D-250, D-509; ref D-345, D-504, D-567 · decided by the owner
- **Chosen by him:** יציאה and not היעדרות, and until it is approved it is a בקשה; יומן and not לוח for the main screen; גאנט and not ציר זמן;
  לא נוכח and not בבית, which stays as a group of דוח 1 alone.
- **Settled with them:** דרג without פיקודי, יציאת סבב in one form, ממתין, יחידה, מייל, קישור, אפליקציה, התראות, ללא, and a noun on every button.
  `docs/Design.md`, "Words", holds the short map.
- **The list and its check.** `src/i18n/he/terms.ts` says each word and those it took the place of, and `scripts/check-terms.ts` stops a text
  that uses one of these. An exception is by key and has its reason, and one that is no longer needed fails too. It reads words and
  not meaning: a new thing needs its term first.
- **What ends is called by what it is** (`cancelKindOf`): "ביטול הבקשה" while it waits, "ביטול היציאה" once approved, in the card, the question and
  what is said after.
- **Equal texts keep their own keys.** W3C's advice on re-using strings: share one only where the context is always the same.
- **Counts.** "ימים בבית" and "ימים נוכח" are "ימי יציאה" and "ימי נוכחות".
- **Names that are stored stay.** "סבב יציאות" and "סבב יציאה" of an organization that exists are its data (D-347); only the names proposed to a
  new one changed.
**Why:** the owner: every screen worded the same thing its own way, and the next row would be worded another way again. The map of D-250
was written and nothing held the texts to it.

## D-611 — Permissions are given as templates
2027-01-02 · accepted · extends D-003, D-028, D-060, D-156 · amends D-029, D-589 · decided by the owner
- **A template is a role that says over whom.** `roles.reach`: its holder, their unit at one level with all under it, or the whole
  organization. NULL: a role that is not a template yet. What a template holds is changed in one place, and everyone who holds it follows: their grant
  has the anchor `role`, so it covers what its role says, now and later.
- **One scale for every area.** Requests, soldiers, joining, the unit's setup and permissions, each at one step of: none, view, edit, approve. A step holds the ones
  before it, and an area leaves out a step that it has nothing for. Together with a background that every template reads, the areas hold every pair there is,
  each once (`contracts`, held by a test). A role made pair by pair is shown at the highest step it can do, never below it.
- **What was approved changes only by who approves.** Edit asks, for others too, takes back what still waits (D-555) and asks for other days (D-557). Updating,
  deleting and copying an approved leave are approve's.
- **Nobody approves themself through a template**, nor changes what was approved of their own. The exception is a template that runs the permissions of the whole
  organization: its holder could give themself any right, so refusing them would only look like a rule.
- **One fixed template for a person, and others with an end.** The fixed one has no end, and stands in place of every other open grant of theirs and of what their rank
  gives. One with an end only adds, and is over by itself. Nobody is given less by a template with an end: for that the fixed one changes.
- **Everyone else is in the default one**, the organization's baseline role. It is never archived.
- **Off is not gone.** A grant that is switched off gives nothing and is kept; its person has what they would have had without it. Switched on, it passes the same guards as
  on the day it was given. One with an end is still over at its end.
- **Given to one or to several in one act**, all or none (`access_grants.assign`), with what it takes the place of in the same write.
- **The guards hold for every one of these**: who gives holds every pair and gives within their own reach; "על מי" beyond one's self is set only by who gives access over the
  whole organization; the last access manager is not switched off, given less or replaced, by themself either.
- **Nothing moves by itself.** The columns are added empty, apart from a role that is given to its holder alone everywhere, or to everyone everywhere, which says so. Rank
  bindings go on as before for who has no fixed template, so nobody holds more or less after the change.
**Alternatives rejected:** a template that also takes rights away (one wrong mark would quietly take what someone has); a copy of the scope on each grant (a
change of the template would leave behind whoever already holds it); ending the rank bindings (a change of stored data that nothing needs).
**Why:** the owner: one place where he sees and changes what each kind of person may do, gives it to several at once, for good or for a weekend, and can switch it off
for a moment without losing it.

## D-612 — One centre of permissions: the people, and the templates
2027-01-02 · accepted · extends D-611 · refines D-540, D-544, D-547; in place of the screens of D-165 in the two screens · decided by the owner
- **One row of "ניהול", two lists with their names on top**: "הרשאות", who holds what, and "תבניות", what each one is. What a template is has no people in it but
  their number, which leads to the list of them.
- **People are one list**, of whoever was given something; the search finds everyone. A name, what they hold, and at the end of the line until when, or "לא פעיל". Nothing is grouped by
  for good and until a day: an end is a small date.
- **A person opens in place**, as a request does (D-517): each thing they hold with its switch, what it includes, and its two acts, "שינוי" and "ביטול ההרשאה". What comes by rank
  or by default has no switch, and only a change.
- **Off is a switch, and ending asks first.** Off keeps it, quiet, in the list.
- **One scale of words** for every area: ללא, צפייה, עריכה, אישור, an area showing only the steps that it has. "על מי" goes by the unit's own names for its levels. There is no
  explanation on the screen: a word that needs one is the wrong word.
- **A change of a template is saved by one capsule**, which says how many people it changes.
- **Giving is the small form of a request** (D-544): for whom, which template, for good or until a day. Before it is pressed one line says what it takes the place of, or what it is
  added to, and by name where that is not so for everyone chosen. People may be picked by their rank.
- **The same from a soldier's card**: what they hold, and a press that opens the form with them in it.
- **Roles, rank bindings and personal grants pair by pair** stay in the full app and in the pilot of before (`rawAccess`), hidden where the centre is.

**Alternatives rejected:** people inside each template's page (the two subjects made one crowded screen); sections for good and for a while (the same person in two places); a screen for
each person (a change of screens for three lines).
**Why:** the owner: whoever runs a platoon, with no technical knowledge, sees at a glance who may do what, and changes it in a few presses.
