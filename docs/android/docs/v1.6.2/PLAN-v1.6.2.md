# Day-Guardian (روزبان) — Implementation Plan v1.6.2 — Patch

3 phases, 2 gates. Every phase runs in a **new session**.

`docs/v1.6.2/TECHNICAL-v1.6.2.md` = what to build · `docs/v1.7/BACKLOG.md` = root causes and new
differences · `.claude/skills/day-guardian/SKILL.md` = how to work (v1.6.2 changes merged).

---

## Before you start (for you)

1. 1.6.1 is released. Paste into Claude Code once:
   ```
   Tag the current commit v1.6.1 (if not tagged) and copy the signed 1.6.1 release APK to
   ~/roozban-apks/roozban-1.6.1.apk. Commit: "Docs: prepare v1.6.2".
   ```
2. Unzip the v1.6.2 files and merge `docs/v1.6.2/SKILL-CHANGES-v1.6.2.md` into SKILL.md and
   docs/README.md (do not remove anything); commit.
3. The **Pixel API 34 phone emulator** is running, with test data: at least one paid payment without
   receipts and one with receipts. It has a camera (the emulator's virtual camera is fine).
4. Release key and `keystore.properties` in place.

## How each phase runs (session rule)

New session → `/model …` → paste the **Prompt** → `Done:` ends with `Next session: /compact` or
`Next session: /clear` (= **After** column) → do that → next phase. At a gate: checks, `/clear`,
`Gate X passed.` + next prompt. `ERROR:` → read "What I need"; if nothing, `/clear` and retry; twice
failed on Sonnet → once on Opus.

Commits: `Phase 1.6.2-NN — <title>`. Every phase runs
`./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease`.

---

## Status

| # | Phase | Model | Item | Est. LOC | After | Status |
|---|---|---|---|---|---|---|
| 1.6.2-01 | Receipt from the row menu: reproduce, root cause, fix | Opus | Q1 | 90 | `/clear` | done (LOC +259/−74 raw, 164 code-only; over 200 raw: new screen-level flow replaces the 53-line sheet) |
| 1.6.2-02 | Safer «علامت پرداخت‌نشده» | Sonnet | Q2 | 80 | `/clear` | done (LOC +195/−73 raw, under 200; new ArchiveUnmarkFlow.kt 91, UM01–UM05 pass on emulator-5554) |
| — | **Gate Q-A — Fixes** | | | | `/clear` | todo |
| 1.6.2-03 | Release 1.6.2 | Sonnet | — | 20 | `/clear` | done |
| — | **Gate Q-B — Release 1.6.2** | | | | — | todo |

---

## Phase 1.6.2-01 — Receipt from the row menu · Opus · After: `/clear`

**Read:** TECHNICAL-v1.6.2 §2 (all); TECHNICAL-v1.3 §10; TECHNICAL-v1.4 §9.
**Build:** reproduce on debug and signed release (gallery, camera, "Don't keep activities"), with
logcat; report the cause; write RX06–RX10 first (report which fail); fix per §2.3 (launchers at
`ArchiveScreen` level, `pendingReceiptPaymentId` in `SavedStateHandle`, `Existing(PAYMENT, id)` owner,
snackbar, cancel path). Root cause → `docs/v1.7/BACKLOG.md` with Status.
**Tests:** RX06–RX10 (instrumented, test `ActivityResultRegistry`); verify on the RELEASE APK by hand.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6.2-01 from docs/v1.6.2/PLAN-v1.6.2.md.
Reproduce first on debug AND the signed release APK (gallery, camera, "Don't keep activities"), with
logcat, and report the exact cause before changing code. Fix per TECHNICAL-v1.6.2 §2.3.
RX06–RX10 are fixed truth. End with the Done block and "Next session: /clear".
```

## Phase 1.6.2-02 — Safer «علامت پرداخت‌نشده» · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.6.2 §3, §5.
**Build:** payment detail: remove the bottom button, add the top-bar ⋮ menu (hidden item when the
reminder is gone); confirmation dialog in payment detail and the archive row menu; confirm →
`MarkUnpaid` → close detail → archive snackbar «پرداخت به پرداخت‌نشده برگشت».
**Tests:** UM01–UM05 (Compose UI).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6.2-02 from docs/v1.6.2/PLAN-v1.6.2.md.
Nothing may remain at the bottom of payment detail. UM01–UM05 are fixed truth.
End with the Done block and "Next session: /clear".
```

## Gate Q-A — Fixes

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] Pixel API 34 emulator: ./gradlew connectedDebugAndroidTest → RX06–RX10, UM01–UM05 green
[ ] On the signed RELEASE APK:
[ ] Row ⋮ → «افزودن رسید» → gallery → confirm → 📎 +1, snackbar, photo visible in the details
[ ] Same with the camera
[ ] Same with Developer options → "Don't keep activities" ON (then turn it off again)
[ ] Payment detail: nothing at the bottom; top-bar ⋮ → «علامت پرداخت‌نشده» → dialog;
    «انصراف» keeps it; «برگرداندن» → back to the archive, snackbar, item back on Home
[ ] Row ⋮ → «علامت پرداخت‌نشده» asks the same question
[ ] docs/v1.7/BACKLOG.md has the root-cause row with Status
Then: /clear
```

## Phase 1.6.2-03 — Release 1.6.2 · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.6.2 §5 (whats_new), §6.
**Build:** `appPatch = "2"` → 1.6.2 (10602); What's new (three lines); CHANGELOG; README;
`bundleRelease` + `assembleRelease`; `mapping.txt` → `release-archive/1.6.2/`; report the merged-manifest
permission list (= TECHNICAL-v1.4 §14).
**Tests:** full suite.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6.2-03 from docs/v1.6.2/PLAN-v1.6.2.md.
No new features. Bump to 1.6.2, What's new, CHANGELOG, AAB + APK, archive mapping.txt, check the
permission list. End with the Done block, "Next session: /clear", then print Gate Q-B.
```

## Gate Q-B — Release 1.6.2

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleRelease bundleRelease → green
[ ] Pixel API 34 emulator: connectedDebugAndroidTest → green
[ ] Install roozban-1.6.1.apk with data → install the 1.6.2 RELEASE APK over it → data kept,
    What's new once
[ ] RX-gate (extended, TECHNICAL-v1.6.2 §4) on the RELEASE APK
[ ] Release checks: permissions = v1.4 list, no INTERNET, v2+v3, exported list
[ ] Regression: M1, F4–F7, V1, V5, Z1, Q2, G1, G6, 10-photo limit
[ ] release-archive/1.6.2/mapping.txt saved; git log: Phase 1.6.2-01 … 03; nothing pushed
```
