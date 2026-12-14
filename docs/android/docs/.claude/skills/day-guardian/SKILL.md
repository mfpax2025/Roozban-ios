---
name: "day-guardian"
description: Rules and workflow for building Day-Guardian (روزبان), a minimalist offline Android reminder app in Kotlin + Jetpack Compose (Material 3) with Solar Hijri (Jalali) dates, Persian RTL UI, exact alarms, a full-screen alarm screen and (v1.1) financial reminders with a payment ledger, monthly summary, archive and day-before notices. Use for every session that adds, changes, tests or reviews code in this repository — even a small fix — because it defines the one-phase-per-session loop, the rules that must never be broken (Jalali math, alarm scheduling, RTL, Persian text, file and phase size), the design reference, and what "Done" means.
---

# Working on Day-Guardian

> **Note:** this is the v1.1 copy of the skill. The current rules (v1.2–v1.4: snooze, photos,
> release, archive tabs, sound, overlay) live in `.claude/skills/day-guardian/SKILL.md`. As built:
> app version 1.4.1, Room DB version 5.

You are implementing **one phase** per session. This file tells you how. The specifications say what:

| Read for | File |
|---|---|
| v1.0 — the whole app (still valid in v1.1 unless v1.1 §16 changes it) | `docs/TECHNICAL.md` |
| v1.1 — financial reminders, ledger, summary, archive, day-before notice | `docs/v1.1/TECHNICAL-v1.1.md` |
| The phase you are on | The first of `docs/PLAN.md` → `docs/v1.1/PLAN-v1.1.md` → `docs/v1.2/PLAN-v1.2.md` → `docs/v1.3/PLAN-v1.3.md` → `docs/v1.4/PLAN-v1.4.md` with a row not `done` |
| What a v1.0 screen looks like | `docs/design/` (+ `design-corrections.md`) |
| What a v1.1 screen looks like | `docs/v1.1/design/` (+ `design-corrections-v1.1.md`) |

---

## The loop, every session

1. **Read** the active plan (table above) and find the first phase whose status is not `done`.
   If the user's prompt names a different phase, stop and ask.
2. **Read** the TECHNICAL sections the phase names (v1.1 phases name sections of both files).
3. **If the phase builds any UI**, read the design `README.md` and corrections file of that
   version, **open the PNG(s)** the phase names, and read the matching component in the design
   HTML (`DATA.components[...]` `tpl` and `src`). Do not build a screen you have not looked at.
4. **Read** every existing file the phase touches. Never guess at existing code.
5. **Implement** only that phase. Nothing from a later phase, however small.
6. **Run** `./gradlew testDebugUnitTest lintDebug assembleDebug`
   (Phase 01 says what to run before the setup is complete).
7. **Report** — one of exactly these two shapes, as the last thing you say:

   ```
   Done: Phase 05 — NextOccurrence calculator
   Files: domain/schedule/NextOccurrence.kt (118 lines),
          test/.../NextOccurrenceTest.kt (164 lines)
   Production LOC this phase: 118 / 200
   Tests: 47 passed · Lint: 0 errors · Build: OK
   Next: Phase 06 — Use cases: save, enable, delete
   ```

   ```
   ERROR: Phase 05 — NextOccurrence calculator
   What failed: NextOccurrenceTest.N20 — expected 1406-01-31 09:00, got 1406-01-30 09:00
   What I tried: clamping with monthLength of the *current* month; the clamp must use the
                 candidate month
   What I need: nothing — retrying next session / OR: a decision on <question>
   ```

   No third shape. Never report Done with a failing, skipped or unwritten test, a lint
   error, a build failure, or a `TODO` left in code.

   For a UI phase add one line to the Done block: `Design: <PNG names>, light + dark;
   differences: <none | list>`.
8. **Commit**: `git add -A && git commit -m "Phase NN — <title>"` (v1.1: `"Phase 1.1-NN — <title>"`).
   Local only. **Never push.**
9. **Update** the phase's status in the active plan to `done`.

At a **gate** (marked in PLAN.md): after reporting, print the gate checklist from PLAN.md
for the user and **stop**. Do not start the next phase until the user says the gate passed.

---

## Design reference

- **The PNG is the target.** Compare your screen with it, light and dark, before reporting Done.
- **The HTML is where exact numbers and strings live**: sizes, radii, paddings, which color role
  each element uses. 1 CSS px = 1 dp (sp for text).
- **The corrections files override the boards**: v1.0 C1–C4 (long-press Dismiss, Esfand text,
  snooze rollover, no start date for Weekly/Monthly); v1.1 V1–V4 (installments-paid field,
  «وصول شد» for received checks, financial alarm layout, gaps filled).
- **Persian UI strings are copied** from the HTML into `res/values/strings.xml`. Copy, do not
  retype. Sample data (reminder titles, dates, times) is not UI text — never copy it.
- **Never port HTML, CSS or JS.** Read values, build with Compose Material 3 components.
- Screens without a board (Settings, Onboarding, Notifications, English Home, dialogs) use
  standard Material 3 and the tokens in TECHNICAL.md §11.

---

## Hard rules — breaking one is a defect, not a style choice

### Language & platform

1. **Kotlin + Jetpack Compose + Material 3 only.** No XML layouts, no Fragments, no View-based UI.
   XML is only for the manifest, resources, themes and vector drawables.
2. **minSdk 26, targetSdk 36, JVM target 11.** Any API above 26 needs a `Build.VERSION.SDK_INT`
   check (see traps: show-when-locked is 27, exact-alarm check 31, notification permission 33,
   full-screen check and FGS type 34).
3. **No new dependency without asking.** The approved list is TECHNICAL.md §3.2. No
   `material-icons-extended`, no calendar/date library, no Robolectric.

### Scope & size

4. **A phase adds or changes at most 200 lines of production Kotlin.** Tests, `strings.xml`,
   vector drawables, font files and generated Room schema JSON do not count. Report the number.
5. **Every file is at most 200 lines** (Kotlin, including tests, and XML). Split if needed and say
   so in the report.
6. **Minimal code.** Only the classes and abstractions in TECHNICAL.md §4 and §16 and
   TECHNICAL-v1.1 §15. No base classes,
   no extra interfaces, no event bus, no reflection, no generic `Result` wrappers.
7. Do not refactor an earlier phase's code unless the current phase says so. If you see a
   problem, finish your phase, then name it in the report.

### Correctness

8. `domain/`, `core/jalali/` and `core/format/` have **no `android.*` imports**.
9. **Time is injected.** Use cases and ViewModels take a `java.time.Clock`. Never call
   `System.currentTimeMillis()`, `Instant.now()`, `LocalDateTime.now()` etc. without the clock.
   Zone = `clock.zone`, never a fixed offset.
10. `NextOccurrence` returns a time **strictly after** `after`. The vectors in TECHNICAL.md §5.3
    and §6.3 are fixed truth.
11. The next occurrence is computed and scheduled **when the alarm fires**, not when it is
    dismissed. One reminder = one pending **due** alarm at `min(snoozedUntil, nextTriggerAt)`
    (TECHNICAL.md §6.4) **plus**, for financial non-daily reminders, at most one **notice** alarm
    (TECHNICAL-v1.1 §5). `schedule()` and `cancel()` always handle both.
12. `AlarmManager` is called **only** in `AndroidAlarmScheduler`. The ringing service is started
    **only** from `AlarmReceiver`.
13. Week starts **Saturday**; Friday is the weekend. Every date the user sees is **Jalali**.
    Store `java.time` values (epoch day / epoch millis), never Jalali numbers.
14. Room schema changes always come with a version bump, exported schema and a migration with a
    test. Destructive migration is forbidden.

### Money & ledger (v1.1)

15. **Amounts are `Long` Toman** everywhere — never `Int`, `Float`, `Double`, never formatted
    text in logic. Formatting only through `AmountText`.
16. **PAID rows are never deleted** by deleting or editing a reminder. Only TECHNICAL-v1.1 §4.1
    L08/L09 remove a row.
17. A ledger change that touches a reminder and its rows runs in **one transaction**.
18. **Received checks are never expenses** — not in totals, not in category sums, not in the
    archive's paid total. They have their own line.
19. Overdue is decided by **local epoch day** (`dueEpochDay < today`), never by comparing
    millis. The ledger, notice, fixture and summary vectors in TECHNICAL-v1.1 are fixed truth.
20. `domain/finance/` has no `android.*` imports and takes `now`/zone from the Clock.

### UI

21. Colors, typography and shapes come from `ui/theme` only. No hex colors or raw `sp` in
    screens. Dimensions from `Dimens.kt` (0.dp and obvious 1.dp dividers excepted).
22. Every user-visible string is in `values/strings.xml` (Persian) **and**
    `values-en/strings.xml` (English) in the same phase. Digits through `Digits.localize`.
23. Layout uses **start/end**, never left/right. Directional icons are auto-mirrored.
    Check every UI phase in both Persian (RTL) and English (LTR).
24. Edge-to-edge: `enableEdgeToEdge()` in every activity; content respects window insets.
25. Dismiss on the alarm screen is the 1-second `LongPressButton` with its accessibility action.

### Tests

26. Every phase that adds logic adds tests in the same phase.
27. A test that needs the code to be wrong to pass is not a test. Never weaken, delete or
    `@Ignore` an assertion to finish a phase.

---

## Traps specific to this project

**ی/ک vs ي/ك.** Persian uses ی (U+06CC) and ک (U+06A9). Arabic ي (U+064A) and ك (U+0643) look
almost the same and are defects. ZWNJ (U+200C) is required in «پیش‌رو», «یک‌بار», «پنج‌شنبه»,
«سه‌شنبه», «می‌کند». Copy from the design HTML.

**Persian digits are display only.** Never parse them, never use them in keys, comparisons or
numeric tests.

**jalaali-js integer division** truncates toward zero (`~~` / `parseInt`). Kotlin `/` on `Int`
does the same, but `Math.floorDiv` does not — do not "improve" it.

**Monthly clamp** uses the length of the **candidate** month, not of the current month (N20).

**API 26 show-when-locked.** `setShowWhenLocked(true)` / `setTurnScreenOn(true)` exist from
API 27. On 26 add `WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or FLAG_TURN_SCREEN_ON`.

**Exact alarms.** On API 31+ call `canScheduleExactAlarms()` before `setAlarmClock`, otherwise
it throws `SecurityException`; fall back to `setAndAllowWhileIdle`. Revoking the permission
deletes every exact alarm — the grant broadcast must reschedule all.

**PendingIntent identity** ignores extras. Request code = reminder id; the alarm broadcast, the
"show" activity intent and each notification action use different actions so they never
overwrite each other. Always `FLAG_IMMUTABLE`.

**Foreground service type.** On API 34+ start with
`ServiceCompat.startForeground(this, id, notification, FOREGROUND_SERVICE_TYPE_SPECIAL_USE)`
within 5 seconds of `onStartCommand`. Never start the service from `SystemEventsReceiver`.

**Notification channels are frozen** after creation (sound, vibration, importance). The `alarm`
channel has no sound and no vibration; `AlarmPlayer` does both so settings can change.

**Hilt receivers** (`@AndroidEntryPoint` on a `BroadcastReceiver`) must call
`super.onReceive(context, intent)` first. With `goAsync()`, call `finish()` in `finally`.

**MediaPlayer** needs `setAudioAttributes(USAGE_ALARM)` before `setDataSource`/`prepare`. If the
saved sound URI is missing, fall back to the default alarm URI, then the default notification URI.

**AppCompatActivity theme.** Activities extend `AppCompatActivity` for per-app language; their
theme must descend from `Theme.AppCompat` or the app crashes at launch. Below API 33 the manifest
needs `AppLocalesMetadataHolderService` with `autoStoreLocales=true`.

**Lint MissingTranslation** is an error: a string in `values/` without `values-en/` breaks the build.

**Room `MIN(a, b)`** with a NULL argument returns NULL — wrap in `COALESCE` or sort in Kotlin.

**Room AutoMigration and NOT NULL.** A new non-null column needs `@ColumnInfo(defaultValue = "0")`
or the 1 → 2 AutoMigration fails to generate. Run the migration test before reporting Done.

**Unique ledger rows.** `(reminderId, dueEpochDay)` is unique; insert with
`OnConflictStrategy.IGNORE` and treat `-1` as "already there", never as an error.

**Amount input.** Users type Persian digits and «٬» or ","; `AmountText.parse` strips both. Never
`toLong()` the raw field text.

**Two PendingIntents per reminder.** The due alarm and the notice share the request code but use
different actions (`ACTION_FIRE` / `ACTION_PRE_NOTICE`) — that is what keeps them apart.

**Stale notice actions.** A «پرداخت شد» tapped on an old notice must check `dueAt` against
`nextTriggerAt` (L15) — otherwise it pays the wrong month.

**Times inside RTL text.** «۰۸:۳۰» is fine in Persian; if a mixed Latin/Persian line renders out of
order, wrap the time in U+2068 … U+2069. Verify on screen, do not assume.

---

## Where things live

```
docs/TECHNICAL.md                      what the app is (spec)
docs/PLAN.md                           phases, prompts, gates, status
docs/design/                           roozban-design.html · PNGs · README.md · design-corrections.md
docs/v1.1/TECHNICAL-v1.1.md            v1.1 spec (adds to TECHNICAL.md)
docs/v1.1/PLAN-v1.1.md                 v1.1 phases, prompts, gates, status
docs/v1.1/design/                      roozban-design-v1.1.html · PNGs 50–95 · README.md · design-corrections-v1.1.md
.claude/skills/day-guardian/SKILL.md   this file
CHANGELOG.md                           release notes, newest first
app/schemas/                           exported Room schemas (committed)
app/src/main/java/com/partertebat/dayguardian/
    core/jalali · core/format · core/time · core/image · core/locale  ← jalali, format: no android.*
    domain/model · schedule · finance · repository · alarm · usecase ← no android.*
    data/db · repository · settings · photos · di
    alarm/
    ui/theme · components · home · editor · alarm · settings · onboarding · whatsnew · summary · archive · photos
    navigation/
app/src/main/res/  values/ (fa) · values-en/ · font/ · drawable/ · xml/
app/src/test/      JVM unit tests
app/src/androidTest/  Room, migration and Compose UI tests (run at gates)
```

---

## Definition of done, per phase

- [ ] Only the current phase's work is present.
- [ ] Production Kotlin added/changed ≤ 200 lines; every file ≤ 200 lines.
- [ ] No new dependency; API checks for everything above 26.
- [ ] `testDebugUnitTest` green — no failures, no `@Ignore` added.
- [ ] `lintDebug` 0 errors; `assembleDebug` OK.
- [ ] New logic has a test that would fail without it.
- [ ] UI phase: compared with the named PNG(s), light + dark, Persian + English; differences named.
- [ ] Strings in both languages; no hex colors or raw sizes in screens.
- [ ] v1.1: amounts `Long`, received checks excluded from expenses, ledger writes in a transaction.
- [ ] `docs/PLAN.md` status updated; one local commit `Phase NN — <title>`.
- [ ] Final message is a `Done:` or `ERROR:` block in the exact shape above.
