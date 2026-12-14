# SKILL.md and docs/README.md changes for v1.3 — merge, do not overwrite

Apply these changes **into** `.claude/skills/day-guardian/SKILL.md` and `docs/README.md`.
Keep everything else as it is (including all v1.2 changes).

## A. SKILL.md

### A1. Front-matter description — append
`… and (v1.3) cleanup: battery option removed, archive and photo fixes, payment snapshots (DB v4).`

### A2. "Read for" table — add rows
| Read for | File |
|---|---|
| v1.3 — cleanup and backlog fixes | `docs/v1.3/TECHNICAL-v1.3.md` |
| Where the old specs differ from the code | `docs/v1.3/ALIGNMENT.md` (written in Phase 1.3-01) |
| v1.3 work items (B1–B10) | `docs/v1.3/BACKLOG.md` |
| New spec/code differences found from v1.3 on | `docs/v1.4/BACKLOG.md` |

Active-plan chain becomes:
`docs/PLAN.md → docs/v1.1/PLAN-v1.1.md → docs/v1.2/PLAN-v1.2.md → docs/v1.3/PLAN-v1.3.md`
(the first with a row not `done`; `deferred → …` counts as done).

### A3. Commit step
`v1.3: "Phase 1.3-NN — <title>"`.

### A4. Backlog rule — replace the target file
From v1.3 on, new differences go to `docs/v1.4/BACKLOG.md`. When a phase resolves a row of
`docs/v1.3/BACKLOG.md`, fill its `Status` column: `Resolved in 1.3-NN` or `Docs in 1.3-NN`.

### A5. New hard rules (section "### v1.3", continue the numbering)
- **Old specs are annotated, never rewritten.** Add `> ⚠ v1.3: superseded — see …` under the
  heading or row; the original text stays.
- **Payment detail reads only the payment's snapshot** (TECHNICAL-v1.3 §9.3). The reminder is looked
  up only to know whether it still exists.
- **«علامت پرداخت‌نشده» never appears** for a paid record whose reminder is gone.
- **The release exported list** is MainActivity, SystemEventsReceiver and the library's
  ProfileInstallReceiver — nothing else.
- **No battery-optimization code, strings or intents** may come back.

### A6. New traps
- A manual `Migration(3, 4)` must produce exactly the schema Room generates for version 4 (types,
  nullability, column names) — otherwise the app crashes on open with "Migration didn't properly
  handle". Run `MigrationTestHelper` before reporting Done. Keep AutoMigrations 1→2, 2→3.
- `UPDATE … SET x = (SELECT …)` sets NULL when no reminder matches — that is the intended result
  for deleted reminders (MG02).
- Assisted ViewModel injection needs Hilt 2.49+ and hilt-navigation-compose 1.2.0+
  (`hiltViewModel<VM, VM.Factory>(creationCallback = { it.create(owner) })`); otherwise use an
  idempotent `init(owner)`.
- `flatMapLatest` on the archive range: never collect the paid-rows query once in `init`.

### A7. Definition of done — add
`- [ ] v1.3: BACKLOG row status filled for every row the phase resolves.`

## B. docs/README.md — add a row
| 1.3.0 | `v1.3/TECHNICAL-v1.3.md` (adds to 1.0–1.2) | `v1.3/PLAN-v1.3.md` | — (no design changes) |

And: `Spec/code corrections: v1.3/ALIGNMENT.md. New differences: v1.4/BACKLOG.md.`
