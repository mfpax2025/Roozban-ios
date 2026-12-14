# Day-Guardian (روزبان) — Implementation Plan v1.3.0 — Cleanup and Backlog

11 phases in 3 groups (T–V). One phase = one Claude Code session. A gate closes every group.

`docs/v1.3/TECHNICAL-v1.3.md` = what to build (adds to v1.0–v1.2) ·
`docs/v1.3/BACKLOG.md` = the rows being resolved (B1–B10) ·
`.claude/skills/day-guardian/SKILL.md` = how to work (with the v1.3 changes merged) ·
`docs/v1.4/BACKLOG.md` = where new differences go. No design files: no screen is redesigned.

---

## Before you start (for you)

1. **v1.2 is finished:** every row of `docs/v1.2/PLAN-v1.2.md` is `done`, including Gate S.
2. **Keep the 1.2.0 build** (Gates U and V test the upgrade). Paste into Claude Code once:
   ```
   Tag the current commit v1.2.0 (if not tagged yet) and copy the signed 1.2.0 release APK to
   ~/roozban-apks/roozban-1.2.0.apk. Add a "Status" column to docs/v1.3/BACKLOG.md (empty for all
   rows). Commit: "Docs: prepare v1.3".
   ```
3. The v1.3 Step 4 files are unzipped and `SKILL-CHANGES-v1.3.md` is merged (committed).
4. Your release key and `keystore.properties` are still in place (every gate tests the signed
   **release** APK).
5. Run phases as before: `/model opus` or `/model sonnet`, paste the **Prompt**, wait for `Done:` or
   `ERROR:`, `/clear`, next. At a gate: checks, then `Gate X passed.` + the next prompt. Twice failed
   on Sonnet → once on Opus.

Commits: `Phase 1.3-NN — <title>`. Every phase ≤ 200 lines of production Kotlin and runs
`./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease`. 6 Opus · 5 Sonnet.

---

## Status

| # | Phase | Group | Model | Backlog / item | Est. LOC | Status |
|---|---|---|---|---|---|---|
| 1.3-01 | Docs alignment report | T | Opus | B1 + docs-only B3, B6, B9, B10 | 0 | done — 0 LOC; Bug ALIGNMENT #21 → fixed in 1.3-05 (user decision) |
| 1.3-02 | Remove battery optimization | T | Sonnet | C1 | −80 / +20 | done — net −62 LOC |
| 1.3-03 | Onboarding: every permission in turn | T | Opus | C7 | 150 | done — 304 LOC (+304 / −157, net +147; ~120 moved unchanged into OnboardingStepContent.kt), over-budget exception approved by user (standing rule); repro: OS01, OS03 failed on 1.3-02 code |
| 1.3-04 | Snooze note from one source | T | Sonnet | B5 / C6 | 60 | done — net −6 LOC |
| — | **Gate T — Alignment, onboarding, snooze** | | | | | done |
| 1.3-05 | Archive bug (test first) | U | Opus | B2 / C2 + ALIGNMENT #21 | 120 | done — 118 LOC (+118 / −32); red first: AR01, AR02, AR05 + both #21 tests failed (AR03, AR04, AR06 already passed); B2 cause: fixed two-months-back default range |
| 1.3-06 | Orphaned photos | U | Opus | B4 / C3 | 110 | done — 127 LOC (+127 / −32); red first: OR02 (use case, incl. the B4 repro), OR03–OR05 and the archive/detail OR01/OR02 failed (OR01 use case, OR06 already passed) |
| 1.3-07 | Database v4 & payment snapshots | U | Opus | B7 / C4 | 130 | done — 96 LOC (+96 / −7); DB v4, 4.json; MG01–MG04 compile only (no device); B7 left for 1.3-08 |
| 1.3-08 | Payment detail reads the snapshot | U | Sonnet | B7 / C4 | 90 | done — 59 LOC (+59 / −25); PaymentDetailUiState/ViewModel/Facts/Format now read bank/checkNumber/sayadId/counterparty/frequency off Payment; reminder lookup only for canUnmark; B7 resolved |
| — | **Gate U — Data and archive** | | | | | done |
| 1.3-09 | Shared photo component + editor | V | Opus | B8 / C5 | 190 | done — 310 LOC (+310 / −217 rename-aware; mostly moved from EditorPhotos*), over-budget exception approved by user (standing rule); PhotosViewModel via Hilt assisted injection (Hilt 2.57.2, hilt-navigation-compose 1.3.0); owner rules in OwnerPhotos (JVM-tested); EditorPhotos* deleted |
| 1.3-10 | Payment detail on the shared component | V | Sonnet | B8 / C5 | 80 (+ deletions) | done — 32 LOC (+32 / −359); PhotosSection gained rowTitle/showHint (forwarded to PhotosRow); payment detail now uses PhotosViewModel with owner Existing(PAYMENT, paymentId) (paymentId passed from AppNavHost via toRoute, same pattern as Editor's reminderId); PaymentPhotosViewModel/PaymentDetailPhotosSection/PaymentDetailPhotoIntents deleted; B8 resolved |
| 1.3-11 | Release 1.3.0 | V | Sonnet | — | 30 | done — 0 production LOC (version bump, What's new strings reusing existing keys, CHANGELOG, README, mapping.txt archived); unsigned (no keystore.properties) |
| — | **Gate V — Release 1.3.0** | | | | | done |

---

# Group T — Alignment, onboarding, snooze

## Phase 1.3-01 — Docs alignment report · Opus

**Read:** TECHNICAL-v1.3 §3, §4, §11; `docs/TECHNICAL.md` (its notes), TECHNICAL-v1.1, TECHNICAL-v1.2;
the code.
**Build (docs only, no code):** `docs/v1.3/ALIGNMENT.md` in the §4 format, covering the five known
notes and every other difference found; `> ⚠ v1.3: superseded — see …` notes under each matching old
spec heading/row (also for B3, B6, B9, B10 pointing to TECHNICAL-v1.3 §11). BACKLOG Status: B1, B3,
B6, B9, B10 → `Docs in 1.3-01`.
**Stop rule:** any row of kind `Bug` → list them and end with `ERROR … What I need: decision on bugs #…`
(the docs work is still committed).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.3-01 — Docs alignment report from docs/v1.3/PLAN-v1.3.md.
Follow TECHNICAL-v1.3.md §4 exactly. No code changes. Never rewrite old spec text — only add the
⚠ notes. If you find real bugs, list them and stop with ERROR asking me to decide.
End with the Done/ERROR block.
```

## Phase 1.3-02 — Remove battery optimization · Sonnet

**Read:** TECHNICAL-v1.3 §5.1, §5.2, §12.
**Build:** delete the battery check, Settings row, onboarding step, strings (both languages), tests;
update the onboarding step-list logic and tests to OB01–OB06. Old-spec ⚠ notes per §5.1.
**Tests:** OB01–OB06.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.3-02 — Remove battery optimization from
docs/v1.3/PLAN-v1.3.md. Remove every trace (code, strings, tests, intents). OB01–OB06 are fixed
truth. Fill the BACKLOG/Status where relevant. End with the Done/ERROR block.
```

## Phase 1.3-03 — Onboarding: every permission in turn · Opus

**Read:** TECHNICAL-v1.3 §5.3 (all), §12.
**Build:** first run OS01–OS04 against the current code and record which fail (reproduction). Then:
frozen step list + current index in `SavedStateHandle`; every outcome advances (granted, denied,
«بعداً», back from settings without granting); auto-skip already granted; step counter
«n از N»; permanent-denial button «باز کردن تنظیمات» → `ACTION_APP_NOTIFICATION_SETTINGS`;
settings results read on ON_RESUME; back = previous step, on step 1 leaves without
`onboarding_done`.
**Tests:** OS01–OS09 (ViewModel with a fake permission source and fake launcher results).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.3-03 — Onboarding: every permission in turn from
docs/v1.3/PLAN-v1.3.md. Start by reporting which of OS01–OS04 fail on the current code.
Then implement TECHNICAL-v1.3 §5.3 exactly; OS01–OS09 are fixed truth. A denial or «بعداً» must
never end onboarding before the last step. End with the Done/ERROR block.
```

## Phase 1.3-04 — Snooze note from one source · Sonnet

**Read:** TECHNICAL-v1.3 §6; BACKLOG B5.
**Build:** `SnoozeNote` (Equal/Earlier with time); `SnoozeOptions.nextRegular` public; remove the
extra `nextRegular` parameter from `SnoozeSheet`, `SnoozeSheetText`, `AlarmSnoozeSheetHost` and their
callers. BACKLOG B5 → `Resolved in 1.3-04`.
**Tests:** SN02 and SN13 assert the note's time; all SN rows still pass.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.3-04 — Snooze note from one source from
docs/v1.3/PLAN-v1.3.md. No visible change. SN01–SN13 stay green; SN02/SN13 also check the note time.
End with the Done/ERROR block.
```

## Gate T — Alignment, onboarding, snooze

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] docs/v1.3/ALIGNMENT.md exists; old specs only have ⚠ notes added (git diff shows no removed lines)
[ ] If Phase 1.3-01 reported bugs: you decided each one (extra phase now / v1.4) — tell me
[ ] On the RELEASE APK:
[ ] X1 Settings has no battery item; onboarding step counts per OB01–OB05 on the phones you have
[ ] X1b Android 13/14 fresh install: deny notifications → exact-alarm step appears; «بعداً» on it →
    full-screen step appears; then Home. Repeat with «بعداً» on every step, and with rotation mid-way
[ ] X6 snooze sheet notes look exactly as before
```

---

# Group U — Data and archive

## Phase 1.3-05 — Archive bug (test first) · Opus

**Read:** TECHNICAL-v1.3 §7 (all); TECHNICAL-v1.1 §4.3, §7; BACKLOG B2.
**Build:** fixture F+ (P8, P9) in the test helper; AR01–AR06 tests written first — report which fail
and why; find the root cause; fix (default range §7.2, reactive state with `flatMapLatest`, empty
category set = all, correct pay action from Home — whatever the cause requires). Root cause in one
sentence in the report and in BACKLOG B2 → `Resolved in 1.3-05`.
**Tests:** AR01–AR06; existing archive tests stay green (update only the default-range expectation).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.3-05 — Archive bug (test first) from docs/v1.3/PLAN-v1.3.md.
Write AR01–AR06 first and report which fail. Find and fix the root cause; state it in one sentence.
AR01–AR06 are fixed truth. End with the Done/ERROR block.
```

## Phase 1.3-06 — Orphaned photos · Opus

**Read:** TECHNICAL-v1.3 §8; TECHNICAL-v1.2 §6.6; BACKLOG B4.
**Build:** `MarkUnpaid` returns `ReminderGone` when the reminder is missing (no change made); archive
row menu and payment detail hide «علامت پرداخت‌نشده» in that case; `AttachmentJanitor` deletes
attachment rows whose owner is missing (+ internal files), never gallery items. BACKLOG B4 →
`Resolved in 1.3-06`.
**Tests:** OR01–OR06 (pure selection + use case with fakes).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.3-06 — Orphaned photos from docs/v1.3/PLAN-v1.3.md.
OR01–OR06 are fixed truth. Payment photos are never deleted while their payment exists; gallery
items are never touched. End with the Done/ERROR block.
```

## Phase 1.3-07 — Database v4 & payment snapshots · Opus

**Read:** TECHNICAL-v1.3 §9.1, §9.2, §9.4 (MG, SS); SKILL trap "manual Migration(3, 4)".
**Build:** five new `payments` columns (entity, domain `Payment`, mapper); `MIGRATION_3_4` exactly as
§9.2 (column names checked against `ReminderEntity`), `addMigrations`, version 4, commit `4.json`;
`MaterializeDue` and the due-today pay path copy the five facts.
**Tests:** androidTest `Migration3To4Test` (MG01–MG04); JVM SS01–SS02.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.3-07 — Database v4 & payment snapshots from
docs/v1.3/PLAN-v1.3.md. Manual Migration(3,4) with the §9.2 backfill; keep the existing
AutoMigrations; commit 4.json. MG01–MG04 (instrumented) and SS01–SS02 are fixed truth.
End with the Done/ERROR block.
```

## Phase 1.3-08 — Payment detail reads the snapshot · Sonnet

**Read:** TECHNICAL-v1.3 §9.3, §8 (OR01/OR02); BACKLOG B7.
**Build:** `PaymentDetailViewModel` reads bank, check number, Sayad ID (grouped), payee/payer and
frequency from the payment; the reminder is looked up only for "still exists"; «دسته» line =
category + frequency word. BACKLOG B7 → `Resolved in 1.3-07/08`.
**Tests:** ViewModel tests: check payment of a deleted reminder still shows all facts; rent shows
«اجاره، ماهانه»; unmark hidden when the reminder is gone.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.3-08 — Payment detail reads the snapshot from
docs/v1.3/PLAN-v1.3.md. Never read bank/check/frequency from the reminder any more.
Match boards 134–137 as before. End with the Done/ERROR block + Design line.
```

## Gate U — Data and archive

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → Migration3To4Test (MG01–MG04) green
[ ] app/schemas/.../4.json committed
[ ] On the RELEASE APK:
[ ] X2 pay an overdue item from an older month → appears in the archive at once; default range
    covers every paid month
[ ] X3 pay a Once check, delete its reminder → detail still shows bank, number, Sayad ID;
    «علامت پرداخت‌نشده» not offered
[ ] X4 (early) install roozban-1.2.0.apk with a paid check and a paid installment → install this
    build over it → both details now show their facts; nothing else changed
```

---

# Group V — Photo refactor and release

## Phase 1.3-09 — Shared photo component + editor · Opus

**Read:** TECHNICAL-v1.3 §10 (all); TECHNICAL-v1.2 §6; SKILL trap "Assisted ViewModel injection".
**Build:** `ui/photos/PhotoOwner`, `PhotosViewModel` (assisted injection or idempotent `init` —
report which), `PhotosSection`, `PhotoIntents` if needed; the **editor** switches to it (Existing and
Pending owners); delete the `EditorPhotos*` files. Behavior parity list §10.2 must hold.
**Tests:** PhotosViewModel tests (limit, remaining count, Pending attaches after Save, Existing saves
at once); existing editor tests stay green.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.3-09 — Shared photo component + editor from
docs/v1.3/PLAN-v1.3.md. Behavior must not change (TECHNICAL-v1.3 §10.2). Move only the editor in
this phase; payment detail is Phase 1.3-10. Delete the EditorPhotos* duplicates.
End with the Done/ERROR block + Design line.
```

## Phase 1.3-10 — Payment detail on the shared component · Sonnet

**Read:** TECHNICAL-v1.3 §10.2, §10.3; BACKLOG B8.
**Build:** payment detail uses `PhotosSection` with `PhotoOwner.Existing(PAYMENT, id)`; delete
`PaymentPhotosViewModel`, `PaymentDetailPhotosSection`, `PaymentDetailPhotoIntents` (names as in the
code); W3 wording still per owner. BACKLOG B8 → `Resolved in 1.3-09/10`.
**Tests:** existing payment-detail tests stay green; grep shows no remaining duplicate photo glue.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.3-10 — Payment detail on the shared component from
docs/v1.3/PLAN-v1.3.md. Delete the duplicate photo files; behavior unchanged (§10.2).
End with the Done/ERROR block + Design line.
```

## Phase 1.3-11 — Release 1.3.0 · Sonnet

**Read:** TECHNICAL-v1.3 §12, §13, §14.1; TECHNICAL-v1.2 §9.4; RELEASE-SIGNING.md step 6.
**Build:** `appMinor = "3"` → 1.3.0 (10300); What's new three lines (§12); CHANGELOG
`## 1.3.0 — <date>`; README; `./gradlew bundleRelease assembleRelease`; `mapping.txt` →
`release-archive/1.3.0/`; confirm every BACKLOG row has a Status.
**Tests:** full suite.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.3-11 — Release 1.3.0 from docs/v1.3/PLAN-v1.3.md.
No new features. Bump to 1.3.0, What's new (three lines), CHANGELOG, build AAB + APK, archive
mapping.txt, check every BACKLOG row has a Status. End with the Done/ERROR block, then print the
Gate V checklist.
```

## Gate V — Release 1.3.0

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleRelease bundleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → green
[ ] X4 final: install roozban-1.2.0.apk with photos, paid checks and installments → install the
    1.3.0 RELEASE APK over it → data kept, payment details complete, What's new shown once
[ ] X5 photo checks V2–V6 on the editor AND on payment detail (camera, picker limit, gallery,
    location removed, move on payment + undo, delete keeps gallery copy)
[ ] X7 aapt2/apksigner/apkanalyzer: no INTERNET, not debuggable, v2+v3, exported = MainActivity,
    SystemEventsReceiver, ProfileInstallReceiver
[ ] X8 regression: M1, M3, M9, F4–F7, V1, V5, V8
[ ] Settings → version row shows «نسخه ۱.۳.۰»
[ ] release-archive/1.3.0/mapping.txt saved and backed up
[ ] docs/v1.3/BACKLOG.md: every row has a Status; docs/v1.4/BACKLOG.md reviewed (send it to me for v1.4)
[ ] git log: Phase 1.3-01 … 1.3-11 (+ Fix Gate commits); nothing pushed
```
