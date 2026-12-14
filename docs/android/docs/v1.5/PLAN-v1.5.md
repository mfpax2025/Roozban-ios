# Day-Guardian (روزبان) — Implementation Plan v1.5.0 — Motion, Confirmation Sound, Icon B

8 phases in 3 groups (5A–5C). Every phase runs in a **new session**. A gate closes every group.

`docs/v1.5/TECHNICAL-v1.5.md` = what to build (adds to v1.0–v1.4) ·
`docs/v1.5/icon/`, `sound/`, `store/` = assets to copy exactly ·
`docs/v1.5/BACKLOG.md` = rows R1–R10 · `docs/v1.6/BACKLOG.md` = new differences ·
`.claude/skills/day-guardian/SKILL.md` = how to work (v1.5 changes merged).

---

## Before you start (for you)

1. **v1.4 is finished** (every row of `docs/v1.4/PLAN-v1.4.md` is `done`) and 1.4.x is released.
2. Paste into Claude Code once:
   ```
   Tag the current commit v1.4.1 (if not tagged) and copy the signed release APK to
   ~/roozban-apks/roozban-1.4.1.apk. Add a "Status" column to docs/v1.5/BACKLOG.md (empty for all
   rows). Commit: "Docs: prepare v1.5".
   ```
3. The v1.5 Step 4 files are unzipped and `SKILL-CHANGES-v1.5.md` is merged (committed).
4. Release key and `keystore.properties` in place (gates test the signed release APK).

## How each phase runs (session rule)

1. Start the phase in a **new session**: `/model opus` or `/model sonnet`, then paste the phase's
   **Prompt**.
2. Claude Code ends with `Done:` (or `ERROR:`). The Done block's last line is
   `Next session: /compact` or `Next session: /clear` — the same as the **After** column below.
3. Do exactly that before the next phase:
   - **`/compact`** — the next phase continues the same code; the summary of this session helps it.
   - **`/clear`** — the next phase needs nothing from this session (it reads the docs).
4. At a gate: do the checks, then `/clear` and send `Gate 5X passed.` + the next prompt.
5. `ERROR:` → read "What I need"; if nothing, `/clear` and run the same prompt again. Twice failed on
   Sonnet → once on Opus.

Commits: `Phase 1.5-NN — <title>`. Every phase ≤ 200 lines of production Kotlin and runs
`./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease`. 2 Opus · 6 Sonnet.

---

## Status

| # | Phase | Group | Model | Item | Est. LOC | After | Status |
|---|---|---|---|---|---|---|---|
| 1.5-01 | Docs corrections R1–R9 | 5A | Sonnet | M1 | 0 | `/clear` | todo |
| 1.5-02 | Icon B | 5A | Sonnet | M2 | 0 (resources) | `/clear` | todo |
| — | **Gate 5A — Docs and icon** | | | | | `/clear` | todo |
| 1.5-03 | Confirmation feedback & setting | 5B | Sonnet | M3 | 110 | `/compact` | todo |
| 1.5-04 | Motion tokens, reduce motion & PaidButton | 5B | Opus | M4, M3 | 150 | `/compact` | todo |
| 1.5-05 | Paid feedback on the alarm screen and notification | 5B | Opus | M3 | 80 | `/clear` | todo |
| — | **Gate 5B — Paid feel** | | | | | `/clear` | todo |
| 1.5-06 | List items & screen transitions | 5C | Sonnet | M4 | 90 | `/compact` | todo |
| 1.5-07 | Tabs, bars & onboarding motion | 5C | Sonnet | M4 | 90 | `/clear` | todo |
| 1.5-08 | Release 1.5.0 | 5C | Sonnet | — | 30 | `/clear` | done |
| — | **Gate 5C — Release 1.5.0** | | | | | — | done (user passed 2026-11-23) |

---

# Group 5A — Docs and icon

## Phase 1.5-01 — Docs corrections R1–R9 · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.5 §3; `docs/v1.5/BACKLOG.md`.
**Build (docs only):** add `> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (Rn)` under each
matching older section (TECHNICAL-v1.4, PLAN-v1.4, design-corrections-v1.4 for R9); never rewrite old
text. BACKLOG Status: R1–R9 → `Docs in 1.5-01`.
**Tests:** none (no code).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.5-01 — Docs corrections R1–R9 from docs/v1.5/PLAN-v1.5.md.
Docs only: add the ⚠ notes from TECHNICAL-v1.5 §3, never rewrite older text. Fill the BACKLOG
Status. End with the Done block and "Next session: /clear".
```

## Phase 1.5-02 — Icon B · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.5 §4; SKILL trap "Vector gradients need xmlns:aapt".
**Build:** copy `docs/v1.5/icon/ic_launcher_background.xml` and `ic_launcher_foreground.xml` over
`res/drawable/` (exactly); leave monochrome, notification and `mipmap-anydpi-v26` files untouched.
BACKLOG R10 → `Resolved in 1.5-02`.
**Tests:** resource build; `assembleRelease`.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.5-02 — Icon B from docs/v1.5/PLAN-v1.5.md.
Copy the two icon files from docs/v1.5/icon/ exactly; touch nothing else in the icon set.
End with the Done block and "Next session: /clear".
```

## Gate 5A — Docs and icon

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] git diff of older docs shows only added ⚠ lines (no removed lines)
[ ] Q1 install the RELEASE APK: launcher icon B in circle and squircle shapes, matches
    docs/v1.5/store/icon-512.png; Android 13+ themed icon unchanged
Then: /clear
```

---

# Group 5B — Paid feel

## Phase 1.5-03 — Confirmation feedback & setting · Sonnet · After: `/compact`

**Read:** TECHNICAL-v1.5 §5.1–§5.3, §7, §8; SKILL trap "SoundPool.load is asynchronous".
**Build:** copy `docs/v1.5/sound/confirm_chime.ogg` to `res/raw/`; `domain/feedback/ConfirmPolicy`
(CF01–CF04); `ui/feedback/ConfirmFeedback` (SoundPool, `confirm(view)`, `confirmFromBackground`);
DataStore `confirm_sound` (default true); Settings switch «صدای تأیید» in «زنگ»; strings.
**Tests:** CF01–CF04; settings repository test for the new key.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.5-03 — Confirmation feedback & setting from
docs/v1.5/PLAN-v1.5.md. CF01–CF04 are fixed truth. Copy the chime exactly; never wait for SoundPool.
Do not wire it to buttons yet (Phase 1.5-04). End with the Done block and "Next session: /compact".
```

## Phase 1.5-04 — Motion tokens, reduce motion & PaidButton · Opus · After: `/compact`

**Read:** TECHNICAL-v1.5 §6.1, §6.2 (Paid row), §6.3, §5.4 (Home row).
**Build:** `ui/theme/Motion.kt`; `LocalReduceMotion` (animator scale, re-read on resume) provided at the
root; `ui/components/PaidButton` (pending state, ✓ crossfade + scale, taps ignored while pending,
`ConfirmFeedback.confirm`, pay action after `PAID_COMMIT_DELAY`, immediate with reduce motion) used on
Home financial cards for «پرداخت شد» / «وصول شد».
**Tests:** Compose UI AN01, AN02, AN04 (`mainClock.autoAdvance = false`); AN03 ViewModel; reduce-motion
mapping test.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.5-04 — Motion tokens, reduce motion & PaidButton from
docs/v1.5/PLAN-v1.5.md. AN01–AN04 are fixed truth: one tap = one payment. Compose APIs only.
End with the Done block and "Next session: /compact".
```

## Phase 1.5-05 — Paid feedback on the alarm screen and notification · Opus · After: `/clear`

**Read:** TECHNICAL-v1.5 §5.4 (alarm and notification rows).
**Build:** financial alarm screen uses `PaidButton` behaviour; after `ACTION_PAID`, wait until the
service's `ringingId` changes, then `confirm` (chime never overlaps the alarm); ringing-notification
Paid action calls `confirmFromBackground` (haptic only).
**Tests:** ViewModel/host test: confirm is called only after the ringing state ends.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.5-05 — Paid feedback on the alarm screen and notification
from docs/v1.5/PLAN-v1.5.md. The chime must start only after the alarm sound has stopped.
Notification action: haptic only. End with the Done block and "Next session: /clear".
```

## Gate 5B — Paid feel

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → AN01, AN02, AN04 green
[ ] On the RELEASE APK:
[ ] Q2 Paid on a Home card: ✓, chime + haptic, card leaves; undo brings it back
[ ] Q3 vibrate / silent mode → no chime, haptic still; «صدای تأیید» off → no chime
[ ] Q4 financial alarm → Paid: alarm stops first, then the chime
[ ] Q5 ringing-notification Paid → haptic only
[ ] Q6 fast double tap on Paid → exactly one payment in the archive
Then: /clear
```

---

# Group 5C — Motion and release

## Phase 1.5-06 — List items & screen transitions · Sonnet · After: `/compact`

**Read:** TECHNICAL-v1.5 §6.2 (lists, screen transitions); SKILL traps (`animateItem` keys,
`SlideDirection.Start` in RTL).
**Build:** `Modifier.animateItem(...)` with stable keys on Home, archive «پرداخت‌ها» and the summary
list; NavHost enter/exit/pop transitions per §6.2; all honour `LocalReduceMotion`.
**Tests:** existing UI tests stay green; one test that list keys are stable (id-based).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.5-06 — List items & screen transitions from
docs/v1.5/PLAN-v1.5.md. Stable keys everywhere; Start/End directions only (no manual RTL flip);
reduce motion → no animation. End with the Done block and "Next session: /compact".
```

## Phase 1.5-07 — Tabs, bars & onboarding motion · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.5 §6.2 (tabs, bars, onboarding).
**Build:** archive tabs `Crossfade`; summary progress bar and report bars grow from 0
(`animateFloatAsState`); onboarding `AnimatedContent` slide + segment fill; all honour reduce motion.
**Tests:** existing tests green; reduce-motion path renders final values immediately.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.5-07 — Tabs, bars & onboarding motion from
docs/v1.5/PLAN-v1.5.md. Durations and easing only from Motion.kt; reduce motion → final values at
once. End with the Done block and "Next session: /clear".
```

## Phase 1.5-08 — Release 1.5.0 · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.5 §8 (whats_new), §9, §11.1.
**Build:** `appMinor = "5"` → 1.5.0 (10500); What's new (three lines); CHANGELOG; README;
`bundleRelease` + `assembleRelease`; `mapping.txt` → `release-archive/1.5.0/`; every v1.5 BACKLOG row
has a Status; report the merged-manifest permission list (must equal TECHNICAL-v1.4 §14).
**Tests:** full suite.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.5-08 — Release 1.5.0 from docs/v1.5/PLAN-v1.5.md.
No new features. Bump to 1.5.0, What's new, CHANGELOG, AAB + APK, archive mapping.txt, check the
permission list. End with the Done block, "Next session: /clear", then print Gate 5C.
```

## Gate 5C — Release 1.5.0

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleRelease bundleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → green
[ ] Q7 transitions slide right-to-left in Persian, left-to-right in English; tabs crossfade; bars grow
[ ] Q8 Developer options → animations off: no motion, Paid recorded at once
[ ] Q9 install roozban-1.4.1.apk with data → install the 1.5.0 RELEASE APK over it → data kept,
    What's new once; release checks: permissions = v1.4 list, no INTERNET, v2+v3, exported list
[ ] Q10 regression: M1, M3, M9, F4–F7, V1, V5, X2, Z1, Z5, Z8
[ ] Store listings: upload docs/v1.5/store/icon-512.png (Bazaar, Myket); for Google Play use
    icon-512-rgba.png if the small one is rejected
[ ] release-archive/1.5.0/mapping.txt saved and backed up
[ ] docs/v1.5/BACKLOG.md all rows have a Status; send me docs/v1.6/BACKLOG.md for v1.6
[ ] git log: Phase 1.5-01 … 1.5-08 (+ Fix Gate commits); nothing pushed
```
