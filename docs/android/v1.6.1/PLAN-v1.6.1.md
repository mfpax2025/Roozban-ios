# Day-Guardian (روزبان) — Implementation Plan v1.6.1 — Patch

4 phases, 2 gates. Every phase runs in a **new session**.

`docs/v1.6.1/TECHNICAL-v1.6.1.md` = what to build · `docs/v1.7/BACKLOG.md` = where root causes and new
differences are recorded · `.claude/skills/day-guardian/SKILL.md` = how to work (v1.6.1 changes merged).

---

## Before you start (for you)

1. 1.6.0 is released. Paste into Claude Code once:
   ```
   Tag the current commit v1.6.0 (if not tagged) and copy the signed 1.6.0 release APK to
   ~/roozban-apks/roozban-1.6.0.apk. Commit: "Docs: prepare v1.6.1".
   ```
2. Unzip the v1.6.1 files and merge `docs/v1.6.1/SKILL-CHANGES-v1.6.1.md` into SKILL.md and
   docs/README.md (do not remove anything); commit.
3. The **Pixel API 34 phone emulator** is running, with the app's test data: at least one paid
   payment with 2 receipts (Phase 1.6.1-01 installs both builds on it).
4. Release key and `keystore.properties` in place.

## How each phase runs (session rule)

New session → `/model …` → paste the **Prompt** → `Done:` block ends with `Next session: /compact`
or `Next session: /clear` (= **After** column) → do that → next phase. At a gate: checks, `/clear`,
`Gate X passed.` + next prompt. `ERROR:` → read "What I need"; if nothing, `/clear` and retry; twice
failed on Sonnet → once on Opus.

Commits: `Phase 1.6.1-NN — <title>`. Every phase runs
`./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease`.

---

## Status

| # | Phase | Model | Item | Est. LOC | After | Status |
|---|---|---|---|---|---|---|
| 1.6.1-01 | Reproduce on debug + release, root cause, fix | Opus | P1 | 60 | `/compact` | done |
| 1.6.1-02 | Receipts in payment detail & viewer (verify / fix) | Sonnet | P1 | 40 | `/clear` | done |
| — | **Gate P1 — Archive detail and receipts** | | | | `/clear` | todo |
| 1.6.1-03 | Photo limit 10 | Sonnet | P2 | 40 | `/clear` | done |
| 1.6.1-04 | Release 1.6.1 | Sonnet | — | 20 | `/clear` | done |
| — | **Gate P2 — Release 1.6.1** | | | | — | todo |

---

## Phase 1.6.1-01 — Reproduce on debug + release, root cause, fix · Opus · After: `/compact`

**Read:** TECHNICAL-v1.6.1 §2 (all); TECHNICAL-v1.4 §8–§9; TECHNICAL-v1.2 §9.2.
**Build:** install debug and signed release APKs on the phone emulator; tap a paid row in «پرداخت‌ها»,
capture `adb logcat` for both; report which build fails and why; write RX01, RX04, RX05 first (report
which fail); fix every confirmed suspect from §2.2 (a–c); add the R8 keep rule only if suspect b is
confirmed, with a comment naming this bug. Root cause → `docs/v1.7/BACKLOG.md` row `Resolved in 1.6.1-01`.
**Tests:** RX01, RX04 (instrumented), RX05 (JVM); then verify on the RELEASE APK by hand and report.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6.1-01 from docs/v1.6.1/PLAN-v1.6.1.md.
Reproduce first on BOTH the debug and the signed release APK on the phone emulator, with logcat.
Report the exact root cause before fixing. RX01, RX04, RX05 are fixed truth. Verify the fix on the
release APK. End with the Done block and "Next session: /compact".
```

## Phase 1.6.1-02 — Receipts in payment detail & viewer · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.6.1 §2.2 (suspect d), §2.3 (RX02, RX03); TECHNICAL-v1.2 §6.5.
**Build:** with payment detail now opening, check thumbnails and the viewer on debug and RELEASE; fix
the loading path if thumbnails show placeholders (suspect d). If everything already works, add the
tests and report "no code change needed".
**Tests:** RX02, RX03 (instrumented).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6.1-02 from docs/v1.6.1/PLAN-v1.6.1.md.
Check receipts in payment detail and the viewer on debug AND the release APK. RX02–RX03 are fixed
truth. End with the Done block and "Next session: /clear".
```

## Gate P1 — Archive detail and receipts

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] Pixel API 34 emulator: ./gradlew connectedDebugAndroidTest → RX01–RX04 green
[ ] RX-gate on the signed RELEASE APK: archive → «پرداخت‌ها» → tap a paid row → detail opens →
    receipts visible → tap one → viewer opens
[ ] Also from the row ⋮ → «جزئیات پرداخت»
[ ] docs/v1.7/BACKLOG.md has the root-cause row(s) with Status
Then: /clear
```

## Phase 1.6.1-03 — Photo limit 10 · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.6.1 §3, §5.
**Build:** `MAX_PHOTOS = 10`; counters and full texts from the constant (`photos_max`, `photos_count`);
picker rules; archive menu greying at 10; remove the hard-coded 5-photo strings.
**Tests:** AT01b, AT02b, RC04b, PK01; existing photo tests updated to the constant.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6.1-03 from docs/v1.6.1/PLAN-v1.6.1.md.
One constant MAX_PHOTOS = 10; no hard-coded limit anywhere in code or strings. AT01b, AT02b, RC04b,
PK01 are fixed truth. End with the Done block and "Next session: /clear".
```

## Phase 1.6.1-04 — Release 1.6.1 · Sonnet · After: `/clear`

**Read:** TECHNICAL-v1.6.1 §5 (whats_new), §6.
**Build:** `appPatch = "1"` → 1.6.1 (10601); What's new (three lines); CHANGELOG; README;
`bundleRelease` + `assembleRelease`; `mapping.txt` → `release-archive/1.6.1/`; report the merged-manifest
permission list (= TECHNICAL-v1.4 §14).
**Tests:** full suite.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.6.1-04 from docs/v1.6.1/PLAN-v1.6.1.md.
No new features. Bump to 1.6.1, What's new, CHANGELOG, AAB + APK, archive mapping.txt, check the
permission list. End with the Done block, "Next session: /clear", then print Gate P2.
```

## Gate P2 — Release 1.6.1

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleRelease bundleRelease → green
[ ] Pixel API 34 emulator: connectedDebugAndroidTest → green
[ ] Install roozban-1.6.0.apk with paid items and receipts → install the 1.6.1 RELEASE APK over it →
    data kept, What's new once
[ ] RX-gate on the RELEASE APK (row → detail → receipts → viewer)
[ ] Add photos up to 10 on a payment and on a reminder → counter «۱۰ از ۱۰», add disabled,
    «حداکثر ۱۰ تصویر»; picker never offers more than the free slots
[ ] Release checks: permissions = v1.4 list, no INTERNET, v2+v3, exported list
[ ] Regression: M1, F4–F7, V1, V5, Z1, Q2, G1, G6
[ ] release-archive/1.6.1/mapping.txt saved; git log: Phase 1.6.1-01 … 04; nothing pushed
```
