# SKILL.md and docs/README.md changes for v1.4 — merge, do not overwrite

Apply into `.claude/skills/day-guardian/SKILL.md` and `docs/README.md`; keep everything else
(all v1.2 and v1.3 changes).

## A. SKILL.md

### A1. Description — append
`… and (v1.4) archive tabs and receipts, last-day-of-month, silent reminders, reminder sound,
permission re-check and the optional overlay permission (DB v5).`

### A2. "Read for" table — add rows
| Read for | File |
|---|---|
| v1.4 — archive tabs, receipts, sound, overlay, re-check | `docs/v1.4/TECHNICAL-v1.4.md` |
| What a v1.4 screen looks like | `docs/v1.4/design/` (+ `design-corrections-v1.4.md`) |
| v1.4 work items (L1–L4) | `docs/v1.4/BACKLOG.md` |
| New differences from v1.4 on | `docs/v1.5/BACKLOG.md` |

Active-plan chain: `… → docs/v1.3/PLAN-v1.3.md → docs/v1.4/PLAN-v1.4.md`.

### A3. Commit step
`v1.4: "Phase 1.4-NN — <title>"`.

### A4. Backlog rule
New differences go to `docs/v1.5/BACKLOG.md`. Resolved rows of `docs/v1.4/BACKLOG.md` get
`Resolved in 1.4-NN` in a `Status` column.

### A5. New hard rules (section "### v1.4")
- **Vibration always runs** for every alarm; only the sound follows `soundEnabled` and
  `SoundSource`. The vibration setting must not come back.
- **The full-screen notification is always posted**; a direct `startActivity` of the alarm is an
  extra, only when `LaunchPolicy.shouldLaunchDirectly` is true, and a blocked start must never stop
  the ringing.
- **Re-check mode never changes `onboarding_done`** and always returns to Settings.
- **Day 31 means last day of the month** — never add a separate "last day" value or logic.
- **The allowed permission list** is TECHNICAL-v1.4 §14; INTERNET stays forbidden.

### A6. New traps
- `takePersistableUriPermission` only works for URIs from `OpenDocument` (not `GetContent`); release
  the old file's permission when the choice changes, or the app hits the persisted-permission limit.
- `RingtoneManager` cursor must be closed; previews must be stopped in `onStop`.
- `Settings.canDrawOverlays()` must be re-read in `onResume`; it can change while the app is away.
- Room manual migration 4→5: `soundEnabled` needs `NOT NULL DEFAULT 1` in SQL **and**
  `@ColumnInfo(defaultValue = "1")` in the entity, or schema validation fails.

### A7. Definition of done — add
`- [ ] v1.4: vibration untouched by any sound setting; BACKLOG v1.4 status filled where resolved.`

## B. docs/README.md — add a row
| 1.4.0 | `v1.4/TECHNICAL-v1.4.md` (adds to 1.0–1.3) | `v1.4/PLAN-v1.4.md` | `v1.4/design/` |
And: `New differences: v1.5/BACKLOG.md.`
