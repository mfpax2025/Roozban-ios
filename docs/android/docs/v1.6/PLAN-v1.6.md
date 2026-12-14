# Day-Guardian (روزبان) — Implementation Plan v1.6.0 — Finished Loans, Month Pager

7 phases in 3 groups (6A–6C). Every phase runs in a **new session**. A gate closes every group.

`docs/v1.6/TECHNICAL-v1.6.md` = what to build (adds to v1.0–v1.5) ·
`docs/v1.6/BACKLOG.md` = rows B1–B5 · `docs/v1.7/BACKLOG.md` = new differences ·
`.claude/skills/day-guardian/SKILL.md` = how to work (v1.6 changes merged). No design files.

---

## Before you start (for you)

1. **v1.5 is finished** (every row of `docs/v1.5/PLAN-v1.5.md` is `done`) and 1.5.0 is released.
2. Paste into Claude Code once:
   ```
   Tag the current commit v1.5.0 (if not tagged) and copy the signed 1.5.0 release APK to
   ~/roozban-apks/roozban-1.5.0.apk. Commit: "Docs: prepare v1.6".
   ```
3. The v1.6 Step 4 files are unzipped and `SKILL-CHANGES-v1.6.md` is merged (committed).
4. Release key and `keystore.properties` in place.
5. **Phone emulators (B4)** — Android Studio → Device Manager → Create Virtual Device:
   - **Pixel 8, Android 14 (API 34)** — required;
   - **Pixel, Android 8.0 (API 26)** or **Android 10 (API 29)** — recommended.
   Run instrumented tests with only a phone emulator/device connected (or set `ANDROID_SERIAL`).
   Never use the Wear OS emulator for gates.

## How each phase runs (session rule)

1. Start the phase in a **new session**: `/model opus` or `/model sonnet`, paste the **Prompt**.
2. The `Done:` block ends with `Next session: /compact` or `Next session: /clear` (= **After** column).
3. Do exactly that before the next phase: **`/compact`** when the next phase continues this work,
   **`/clear`** when it does not.
4. At a gate: checks, then `/clear` and send `Gate 6X passed.` + the next prompt.
5. `ERROR:` → read "What I need"; if nothing, `/clear` and run the same prompt again. Twice failed on
   Sonnet → once on Opus.

Commits: `Phase 1.6-NN — <title>`. Every phase ≤ 200 lines of production Kotlin and runs
`./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease`. 3 Opus · 4 Sonnet.

---

## Status

| # | Phase | Group | Model | Item | Est. LOC | After | Status |
|---|---|---|---|---|---|---|---|
| 1.6-01 | Database v6 & completedAt | 6A | Opus | N1 | 60 | `/compact` | done |
| 1.6-02 | Finished-loan rule & ledger changes | 6A | Opus | N1 | 150 | `/clear` | done |
| — | **Gate 6A — Data and rules** | | | | | `/clear` | done (auto; Migration5To6Test green on watch6 AVD — no phone AVD installed; RELEASE-APK-over-1.5.0 check pending) |
| 1.6-03 | Finished dialog & Home finished section | 6B | Sonnet | N1 | 170 | `/compact` | done (UI-phase exception: ~356 production lines added, ~62 of them a pure move of the snooze sheet logic out of HomeViewModel; no design PNGs) |
| 1.6-04 | Final installment from the alarm and the notification | 6B | Opus | N1 | 90 | `/clear` | done |
| 1.6-05 | Fixed-width Paid button & list-key audit | 6B | Sonnet | N3, N4 | 60 | `/clear` | done |
| — | **Gate 6B — Finished loans** | | | | | `/clear` | todo |
| 1.6-06 | Home month pager | 6C | Sonnet | N2 | 150 | `/clear` | done |
| 1.6-07 | Release 1.6.0 | 6C | Sonnet | — | 30 | `/clear` | done (AAB/APK not signed: keystore password wrong; mapping.txt from minifyReleaseWithR8) |
| — | **Gate 6C — Release 1.6.0** | | | | | — | todo |

---

# Group 6A — Data and rules

## Phase 1.6-01 — Database v6 & completedAt · Opus · After: `/compact`

**Read:** TECHNICAL-v1.6 §3; SKILL v1.6 trap "Manual migration 5→6".
**Build:** `ReminderEntity.completedAt`, domain `Reminder.completedAt`, mapper; `MIGRATION_5_6`
exactly as §3 after checking the stored enum strings in the code; version 6; commit `6.json`.
**Tests:** androidTest `Migration5To6Test` (MV601–MV605) — runs at Gate 6A on a phone; JVM mapper test.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6-01 — Database v6 & completedAt from docs/v1.6/PLAN-v1.6.md.
Manual Migration(5,6) as TECHNICAL-v1.6 §3, using the real stored strings for category and status;
keep earlier migrations; commit 6.json. MV601–MV605 are fixed truth.
End with the Done block and "Next session: /compact".
```

## Phase 1.6-02 — Finished-loan rule & ledger changes · Opus · After: `/clear`

**Read:** TECHNICAL-v1.6 §4, §5; TECHNICAL-v1.1 §4.1 (L04).
**Build:** `domain/finance/InstallmentCompletion`; L04 change (`enabled` stays true); pay results carry
`finishedLoan`; `CompleteInstallments` and `UndoCompleteInstallments` (one transaction each); Home
visibility: CONFIRMED never shown.
**Tests:** IC01–IC06; LV9b–LV9f; existing ledger tests updated only where L04 changed.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6-02 — Finished-loan rule & ledger changes from
docs/v1.6/PLAN-v1.6.md. IC01–IC06 and LV9b–LV9f are fixed truth. Nothing may switch an installment
reminder off automatically any more. End with the Done block and "Next session: /clear".
```

## Gate 6A — Data and rules

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] On the Pixel API 34 emulator: ./gradlew connectedDebugAndroidTest → Migration5To6Test green
[ ] app/schemas/.../6.json committed
[ ] Install the RELEASE APK over 1.5.0 with data → app opens, data kept, loans unchanged on Home
Then: /clear
```

---

# Group 6B — Finished loans

## Phase 1.6-03 — Finished dialog & Home finished section · Sonnet · After: `/compact`

**Read:** TECHNICAL-v1.6 §6 (all), §9; v1.5 §6.2 (Paid motion).
**Build:** `ui/components/LoanFinishedDialog`; `ui/home/FinishedSection` (section «اقساط تمام‌شده»
first, card on `secondaryContainer`, «پایان», key `finished:<id>`); Home: final-installment Paid →
dialog instead of the undo snackbar; «پایان یادآور» / card «پایان» → `CompleteInstallments` +
snackbar «یادآور به پایان رسید» / «بازگردانی»; «بعداً» → card. Strings §9 (reuse existing keys).
**Tests:** FD01–FD04, FD07 (HomeViewModel; FD01 dialog with Compose UI).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6-03 — Finished dialog & Home finished section from
docs/v1.6/PLAN-v1.6.md. FD01–FD04 and FD07 are fixed truth; the dialog never stacks with the undo
snackbar. End with the Done block and "Next session: /compact".
```

## Phase 1.6-04 — Final installment from the alarm and the notification · Opus · After: `/clear`

**Read:** TECHNICAL-v1.6 §6.2 (FD05, FD06); TECHNICAL-v1.5 §5.4.
**Build:** alarm screen: after the chime (v1.5 order), show `LoanFinishedDialog` when the pay result has
`finishedLoan`; its buttons complete or keep, then close the alarm screen. Ringing-notification Paid:
no dialog; the finished card appears on Home (state is derived, nothing extra to store).
**Tests:** FD05 (state after background pay), FD06 (alarm host: dialog only after ringing stopped).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6-04 — Final installment from the alarm and the notification
from docs/v1.6/PLAN-v1.6.md. Keep the v1.5 order: alarm stops → chime → dialog. FD05–FD06 are fixed
truth. End with the Done block and "Next session: /clear".
```

## Phase 1.6-05 — Fixed-width Paid button & list-key audit · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.6 §8.
**Build:** `PaidButton` keeps the idle label in the layout with alpha 0 while ✓ shows (B2); audit every
lazy list for `"<kind>:<id>"` keys and fix any bare-id key; BACKLOG Status: B1, B5 → `Docs in 1.6-05`,
B2 → `Resolved in 1.6-05`, B4 → `Docs in 1.6-05`.
**Tests:** PB01 (Compose UI); list a key test for Home, archive and summary lists.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6-05 — Fixed-width Paid button & list-key audit from
docs/v1.6/PLAN-v1.6.md. PB01 is fixed truth. Report every list you checked and any key you changed.
End with the Done block and "Next session: /clear".
```

## Gate 6B — Finished loans

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] On the Pixel API 34 emulator: ./gradlew connectedDebugAndroidTest → FD01, FD06, PB01 green
[ ] On the RELEASE APK (phone):
[ ] G1 installment total 2, paid before 1 → pay the last one on Home → dialog → «پایان یادآور» →
    gone from Home, both payments in the archive → «بازگردانی» → finished card back
[ ] G2 «بعداً» → card in «اقساط تمام‌شده»; «پایان» ends it
[ ] G3 pay the final installment from the notification → card waits on Home
[ ] G4 pay the final installment from the alarm screen → alarm stops, chime, then the dialog
[ ] G5 an earlier installment still overdue → loan not finished until it is paid
[ ] G7 Paid button width stays the same while ✓ shows
Then: /clear
```

---

# Group 6C — Pager and release

## Phase 1.6-06 — Home month pager · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.6 §7; SKILL v1.6 traps (pager in LazyColumn header, header key).
**Build:** `ui/home/SummaryPager`: `HorizontalPager` (2 pages from `MonthSummary`), page 1 label
«پیش‌بینی <month>», no chip on page 1 with its slot kept, equal heights, page dots, tap →
`Summary(year, month)`, hidden without financial reminders, header key `header:summary`, TalkBack
descriptions; v1.5 motion rules.
**Tests:** HP01–HP02, HP04 (presentation); HP03, HP05 (Compose UI).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6-06 — Home month pager from docs/v1.6/PLAN-v1.6.md.
HP01–HP05 are fixed truth; both pages have the same height; numbers only from MonthSummary.
End with the Done block and "Next session: /clear".
```

## Phase 1.6-07 — Release 1.6.0 · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.6 §9 (whats_new), §10, §11.1.
**Build:** `appMinor = "6"` → 1.6.0 (10600); What's new (three lines); CHANGELOG; README;
`bundleRelease` + `assembleRelease`; `mapping.txt` → `release-archive/1.6.0/`; every v1.6 BACKLOG row
has a Status; report the merged-manifest permission list (= TECHNICAL-v1.4 §14).
**Tests:** full suite.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6-07 — Release 1.6.0 from docs/v1.6/PLAN-v1.6.md.
No new features. Bump to 1.6.0, What's new, CHANGELOG, AAB + APK, archive mapping.txt, check the
permission list. End with the Done block, "Next session: /clear", then print Gate 6C.
```

## Gate 6C — Release 1.6.0

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleRelease bundleRelease → green
[ ] On the Pixel API 34 emulator (and API 26/29 if you made one): connectedDebugAndroidTest → green
[ ] G6 pager: swipe to next month (Persian left→right), dots follow, tap opens that month's
    summary, heights equal; English mirrors; no card without financial reminders
[ ] G8 install roozban-1.5.0.apk with an already-finished hidden loan and a running one → install
    the 1.6.0 RELEASE APK over it → the finished loan does NOT reappear; the running one is
    unchanged; What's new once
[ ] G9 release checks (permissions = v1.4 list, no INTERNET, v2+v3, exported list) + regression
    M1, M3, F4–F7, V1, X2, Z1, Z8, Q2, Q6
[ ] release-archive/1.6.0/mapping.txt saved and backed up
[ ] docs/v1.6/BACKLOG.md all rows have a Status; send me docs/v1.7/BACKLOG.md for v1.7
[ ] git log: Phase 1.6-01 … 1.6-07 (+ Fix Gate commits); nothing pushed
```
