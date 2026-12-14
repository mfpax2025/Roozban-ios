# SKILL.md and docs/README.md changes for v1.5 — merge, do not overwrite

Apply into `.claude/skills/day-guardian/SKILL.md` and `docs/README.md`; keep everything else
(all v1.2–v1.4 changes).

## A. SKILL.md

### A1. Description — append
`… and (v1.5) motion, a confirmation chime, and the gradient icon B.`

### A2. "Read for" table — add rows
| Read for | File |
|---|---|
| v1.5 — motion, confirmation sound, icon B, docs corrections R1–R9 | `docs/v1.5/TECHNICAL-v1.5.md` |
| v1.5 assets (copy exactly) | `docs/v1.5/icon/`, `docs/v1.5/sound/`, `docs/v1.5/store/` |
| v1.5 work items (R1–R10) | `docs/v1.5/BACKLOG.md` |
| New differences from v1.5 on | `docs/v1.6/BACKLOG.md` |

Active-plan chain: `… → docs/v1.4/PLAN-v1.4.md → docs/v1.5/PLAN-v1.5.md`.

### A3. Commit step
`v1.5: "Phase 1.5-NN — <title>"`.

### A4. Session rule (replaces "/clear after each phase")
Every phase runs in a new session. The `Done:` report ends with one extra line taken from the
plan's **After** column: `Next session: /compact` (next phase continues this work) or
`Next session: /clear` (it does not).

### A5. New hard rules (section "### v1.5")
- **Assets are copied, never recreated:** icon XMLs, `confirm_chime.ogg`, store icons from `docs/v1.5/`.
- **One tap = one payment:** the Paid button ignores taps while its ✓ is showing.
- **The chime never plays** in vibrate/silent mode or with «صدای تأیید» off, and never over the alarm sound.
- **All motion respects `LocalReduceMotion`**; motion uses only Compose APIs (no animation library).

### A6. New traps
- `Modifier.animateItem` needs stable `key`s in `LazyColumn` items — without them items flash or jump.
- `SoundPool.load` is asynchronous: play only after `OnLoadCompleteListener`; skip otherwise.
- `slideIntoContainer(SlideDirection.Start)` already mirrors in RTL — do not flip the sign manually.
- Vector gradients need `xmlns:aapt` on the root `<vector>`; missing it fails the resource build.

### A7. Definition of done — add
`- [ ] v1.5: the Done block ends with "Next session: /compact" or "Next session: /clear".`

## B. docs/README.md — add a row
| 1.5.0 | `v1.5/TECHNICAL-v1.5.md` (adds to 1.0–1.4) | `v1.5/PLAN-v1.5.md` | `v1.5/icon/`, `v1.5/sound/`, `v1.5/store/` |
And: `New differences: v1.6/BACKLOG.md.`
