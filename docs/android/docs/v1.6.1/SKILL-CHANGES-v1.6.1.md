# SKILL.md changes for v1.6.1 — merge, do not overwrite

Apply into `.claude/skills/day-guardian/SKILL.md` and `docs/README.md`; keep everything else.

## A. SKILL.md
- **"Read for" table — add:** `| v1.6.1 — archive detail fix, receipts, 10 photos | docs/v1.6.1/TECHNICAL-v1.6.1.md |`
- **Active-plan chain:** `… → docs/v1.6/PLAN-v1.6.md → docs/v1.6.1/PLAN-v1.6.1.md`.
- **Commit step:** `v1.6.1: "Phase 1.6.1-NN — <title>"`.
- **New hard rules (section "### v1.6.1"):**
  - List keys are for lists only — **never parse an id out of a key**; click lambdas receive the real id.
  - Every release gate includes the **RX-gate** (TECHNICAL-v1.6.1 §4) on the signed RELEASE APK.
  - The photo limit is the single constant `MAX_PHOTOS`; no hard-coded "5" or "10" in texts.
- **New trap:** a feature can pass every debug/instrumented test and still fail in the shrunk
  release build — when a bug report says "nothing happens", reproduce on the RELEASE APK first.

## B. docs/README.md — add a row
| 1.6.1 | `v1.6.1/TECHNICAL-v1.6.1.md` | `v1.6.1/PLAN-v1.6.1.md` | — |
