# Day-Guardian (روزبان) — Implementation Plan v1.0.0

30 phases in 7 groups. One phase = one Claude Code session. A gate closes every group.

`docs/TECHNICAL.md` = what to build · `.claude/skills/day-guardian/SKILL.md` = how to work ·
`docs/design/` = what it looks like (PNG = target, HTML = exact values, corrections = overrides).

---

## How to run a phase (for you)

1. Open Claude Code in the project root.
2. Pick the model the phase names: `/model opus` or `/model sonnet`.
3. Paste the phase's **Prompt** block. Nothing else.
4. Claude Code ends with either `Done: Phase NN — …` or `ERROR: Phase NN — …`.
   - **Done** → it has committed locally and marked the phase `done` below. Run `/clear`, go on.
   - **ERROR** → read "What I need". If it needs nothing, run the same prompt again in a fresh
     session. If the same phase fails twice on Sonnet, run it once on Opus.
5. After the last phase of a group Claude Code prints the **gate checklist** and stops. Do the
   checks, then start the next phase with: `Gate X passed.` + the next phase's prompt.
   If a check fails, paste what you saw; Claude Code fixes it in a short fix session
   (commit `Fix Gate X — <what>`), then re-check.

**Model choice.** Opus for phases where a subtle mistake is invisible until an alarm is missed:
Jalali math, recurrence and state rules, Android alarm/service/permission code, project setup.
Sonnet for UI built from the design and for wiring. 11 Opus · 19 Sonnet.

**Size.** Every phase is planned at ≤ 200 lines of production Kotlin (estimate shown). Tests,
strings, drawables, fonts and schema JSON are not counted. Files ≤ 200 lines each.

---

## Status

Claude Code updates only the **Status** column (`todo` → `done`).

| # | Phase | Group | Model | Est. LOC | Status |
|---|---|---|---|---|---|
| 01 | Project setup & versioning | A | Opus | 110 | done |
| 02 | Theme, fonts & tokens | A | Sonnet | 170 | done |
| 03 | Jalali engine | A | Opus | 130 | done |
| 04 | Digits & Jalali text | A | Sonnet | 90 | done |
| — | **Gate A — Foundation** | | | | done |
| 05 | Domain model & NextOccurrence | B | Opus | 160 | done |
| 06 | Room database | B | Sonnet | 160 | done |
| 07 | Repositories, settings store & DI | B | Sonnet | 170 | done |
| 08 | Use cases I: save, enable, delete, restore | B | Opus | 150 | done |
| 09 | Use cases II: fired, snooze, dismiss, reschedule | B | Opus | 170 | done |
| — | **Gate B — Domain & data** | | | | done |
| 10 | LongPressButton | C | Opus | 110 | done |
| 11 | 24-hour TimePicker | C | Sonnet | 190 | done — 410 LOC, over-budget exception approved by user 2026-10-17 |
| 12 | AlarmScreen | C | Sonnet | 170 | done — 322 LOC, over-budget exception approved by user 2026-10-17 |
| 13 | Snooze sheet & custom snooze | C | Sonnet | 180 | done — 449 LOC, over-budget exception approved by user (standing rule) |
| — | **Gate C — Alarm UI components** | | | | done |
| 14 | Notifications & AlarmPlayer | D | Sonnet | 180 | done |
| 15 | Ringing service & AlarmActivity | D | Opus | 195 | done — 363 LOC, over-budget exception approved by user |
| 16 | Ringing behaviour: sound, queue, timeout | D | Opus | 140 | done — 232 LOC, over-budget exception approved by user |
| 17 | Scheduler, permission checker & AlarmReceiver | D | Opus | 190 | done — 300 LOC, over-budget exception approved by user |
| 18 | System events & rescheduling | D | Opus | 120 | done |
| — | **Gate D — Alarm engine** | | | | done |
| 19 | Home components | E | Sonnet | 170 | done — 438 LOC, over-budget exception approved by user (standing rule) |
| 20 | HomeViewModel | E | Sonnet | 160 | done |
| 21 | HomeScreen & navigation | E | Sonnet | 190 | done — 785 LOC, over-budget exception approved by user (standing rule) |
| — | **Gate E — Home** | | | | done |
| 22 | Jalali date picker | F | Sonnet | 190 | done — 371 LOC, over-budget exception approved by user (standing rule) |
| 23 | Frequency components | F | Sonnet | 190 | done — 617 LOC, over-budget exception approved by user (standing rule) |
| 24 | EditorViewModel & validation | F | Opus | 190 | done — 311 LOC, over-budget exception approved by user |
| 25 | EditorScreen & delete flow | F | Sonnet | 190 | done — 768 LOC, over-budget exception approved by user (standing rule) |
| — | **Gate F — First real alarms** | | | | done |
| 26 | Settings I: theme, snooze, sound, vibration | G | Sonnet | 180 | done — 344 LOC, over-budget exception approved by user (standing rule) |
| 27 | Settings II: language, permissions, about | G | Sonnet | 170 | done — 355 LOC, over-budget exception approved by user (standing rule) |
| 28 | Onboarding | G | Sonnet | 180 | done — 324 LOC, over-budget exception approved by user (standing rule) |
| 29 | What's new & bilingual pass | G | Sonnet | 120 | done — 337 LOC, over-budget exception approved by user |
| 30 | Release 1.0.0 | G | Sonnet | 40 | done — 6 LOC (ReminderCard.kt opt-in fix); CHANGELOG, README.md, TECHNICAL.md stale-statement pass, release signing config |
| — | **Gate G — Release** | | | | done |

---

# Group A — Foundation

## Phase 01 — Project setup & versioning · Opus

**Read:** TECHNICAL §2, §3, §4, §9.1 (application part), §12 (first three bullets), §13.
**Build:**
- Read `gradle/libs.versions.toml`, `settings.gradle.kts`, root and app `build.gradle.kts`.
  If AGP is 9.x, stop with ERROR (the Kotlin plugin setup differs).
- `git init` if the folder is not a repository; make sure `.gitignore` covers `build/`, `.gradle/`,
  `local.properties`, `.idea/`.
- minSdk 26. `appMajor/appMinor/appPatch = 1/0/0` in the catalog; versionName and versionCode
  computed (§13). `buildFeatures { buildConfig = true }`.
- Plugins: KSP, Hilt, Room (`room { schemaDirectory("$projectDir/schemas") }`), kotlin
  serialization. All approved libraries of §3.2 in the catalog and in `app/build.gradle.kts`.
  Keep every existing version; new ones = latest stable compatible with this Kotlin/AGP.
- Replace `kotlinOptions` with `kotlin { compilerOptions { … } }` if the build warns it is deprecated.
- `DayGuardianApp` (`@HiltAndroidApp`). `MainActivity` → `AppCompatActivity`, `@AndroidEntryPoint`,
  `enableEdgeToEdge()`; keep the template's placeholder content for now.
- Activity theme in `res/values/themes.xml` → parent `Theme.AppCompat.DayNight.NoActionBar`.
- Manifest: `android:name`, `supportsRtl`, `localeConfig`, `AppLocalesMetadataHolderService` (§9.1).
- `res/xml/locales_config.xml` (fa, en). `app_name`: «روزبان» in `values/`, "Day-Guardian" in
  `values-en/`.
- `CHANGELOG.md` with `## 1.0.0 — unreleased`. Fill TECHNICAL §3.3 with the chosen versions.
**Tests:** none new; the template tests must still pass.
**Run:** `./gradlew assembleDebug testDebugUnitTest lintDebug`

**Prompt**
```
Use the day-guardian skill. Run Phase 01 — Project setup & versioning from docs/PLAN.md.
Read TECHNICAL.md §2, §3, §4, §9.1, §12, §13 and every Gradle file before changing anything.
Stop with ERROR if AGP is 9.x. Do not add any library outside TECHNICAL.md §3.2.
Record the versions you chose in TECHNICAL.md §3.3. End with the Done/ERROR block.
```

## Phase 02 — Theme, fonts & tokens · Sonnet

**Read:** TECHNICAL §11, §2 D9. **Design:** `00-palette-typography.png`, component `Palette`.
**Build:**
- Vazirmatn TTFs (Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700) from the latest
  release of github.com/rastikerdar/vazirmatn into `res/font/vazirmatn_light.ttf` …
  `vazirmatn_bold.ttf`; OFL text to `app/src/main/assets/licenses/vazirmatn-OFL.txt`.
  No network → ERROR asking the user to place the five files.
- `ui/theme/Color.kt` (every role of §11.1 incl. derived ones), `Type.kt` (§11.2),
  `Shape.kt` (§11.3), `Dimens.kt`, `Theme.kt` → `DayGuardianTheme(themeMode, content)`,
  dynamic color off. Replace the template's theme files.
- `domain/model/ThemeMode.kt` (`SYSTEM, LIGHT, DARK`).
- One `@Preview` (light + dark) showing a few color roles and the type scale.
**Tests:** none (no logic).

**Prompt**
```
Use the day-guardian skill. Run Phase 02 — Theme, fonts & tokens from docs/PLAN.md.
Open docs/design/00-palette-typography.png and the Palette component in roozban-design.html.
Every color role in TECHNICAL.md §11.1 must be set in both schemes (no baseline purple left).
End with the Done/ERROR block, including the Design line.
```

## Phase 03 — Jalali engine · Opus

**Read:** TECHNICAL §5 (all), SKILL traps "jalaali-js integer division".
**Build:** `core/jalali/JalaliDate.kt`, `core/jalali/JalaliCalendar.kt`,
`domain/model/WeekDay.kt`. Port of jalaali-js; integer math only; no `android.*`.
**Tests:** `JalaliCalendarTest` — every §5.3 row both directions, leap years 1395–1436,
`monthLength` for 1403 and 1405, `isValid` cases, round trip every day 1300-01-01 … 1500-12-29,
weekday mapping for all seven days.

**Prompt**
```
Use the day-guardian skill. Run Phase 03 — Jalali engine from docs/PLAN.md.
Port the jalaali-js (Borkowski) algorithm exactly as TECHNICAL.md §5 describes.
The vectors in §5.3 are fixed truth — never change a test to match the code.
End with the Done/ERROR block.
```

## Phase 04 — Digits & Jalali text · Sonnet

**Read:** TECHNICAL §12.
**Build:**
- `core/format/Digits.kt` — `localize(text, persian)`.
- `core/format/JalaliText.kt` — pure functions taking name lists as parameters:
  long date «شنبه ۲۵ مهر ۱۴۰۵» / "Sat 25 Mehr 1405", short date «جمعه ۱ آبان», time «۰۸:۳۰»,
  and `relativeDay(date, today)` → TODAY / TOMORROW / OTHER.
- String arrays in `values/` and `values-en/`: `jalali_months`, `weekdays_long`,
  `weekdays_short` (ش ی د س چ پ ج / Sa Su Mo Tu We Th Fr); strings `today`, `tomorrow`.
**Tests:** `DigitsTest`, `JalaliTextTest` (both languages, single-digit padding, Esfand 30).

**Prompt**
```
Use the day-guardian skill. Run Phase 04 — Digits & Jalali text from docs/PLAN.md.
core/format must not import android.*; names come in as parameters.
Copy Persian month and weekday names exactly (ی/ک, ZWNJ in «پنج‌شنبه», «سه‌شنبه»).
End with the Done/ERROR block.
```

## Gate A — Foundation

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug → all green
[ ] JalaliCalendarTest shows the full round-trip test passing
[ ] The app installs on a phone/emulator (Android 8+) and opens without crashing
[ ] TECHNICAL.md §3.3 lists the chosen library versions
[ ] In Android Studio, the Phase 02 preview matches 00-palette-typography.png (light and dark)
[ ] git log shows one commit per phase: Phase 01 … Phase 04
```

---

# Group B — Domain & data

## Phase 05 — Domain model & NextOccurrence · Opus

**Read:** TECHNICAL §6.1–§6.4.
**Build:** `domain/model/Reminder.kt`, `Recurrence.kt`; `domain/schedule/NextOccurrence.kt`,
`EffectiveTrigger.kt` (`effectiveTrigger(reminder): Instant?`). No `android.*`.
**Tests:** `NextOccurrenceTest` — N01–N20 exactly; a seeded random test (2,000 cases in `Asia/Tehran`:
every frequency, random `after` across 1404–1409) asserting result > `after`, time-of-day equals the
rule's time, and the date satisfies the rule; DST-gap case with a nonexistent local time
(`America/New_York`, Daily 02:30 across 2027-03-14 → 03:30 that day). `EffectiveTriggerTest` — all null
combinations.

**Prompt**
```
Use the day-guardian skill. Run Phase 05 — Domain model & NextOccurrence from docs/PLAN.md.
Implement TECHNICAL.md §6.1–§6.2. Vectors N01–N20 in §6.3 are fixed truth.
Monthly clamps with the length of the candidate month. Result is strictly after `after`.
End with the Done/ERROR block.
```

## Phase 06 — Room database · Sonnet

**Read:** TECHNICAL §7.1, §7.2, §13 (Room bullet).
**Build:** `data/db/ReminderEntity.kt`, `ReminderDao.kt`, `AppDatabase.kt` (v1, exportSchema),
`ReminderMapper.kt` (entity ↔ domain, weekday mask, unknown frequency → skipped). Commit
`app/schemas/…/1.json`.
**Tests:** JVM `ReminderMapperTest` (every frequency round trip, mask bits Sat…Fri, unknown
frequency). androidTest `ReminderDaoTest` (upsert, delete, ordering with null combinations).

**Prompt**
```
Use the day-guardian skill. Run Phase 06 — Room database from docs/PLAN.md.
Frequency is stored as a string. Schema export must produce app/schemas/.../1.json — commit it.
Write ReminderDaoTest under androidTest (it runs at the gate); JVM tests must pass now.
End with the Done/ERROR block.
```

## Phase 07 — Repositories, settings store & DI · Sonnet

**Read:** TECHNICAL §4 (data, domain/repository, core/time), §7.3, §16.
**Build:** `domain/repository/ReminderRepository.kt`, `SettingsRepository.kt`;
`domain/model/AppSettings.kt`; `data/repository/RoomReminderRepository.kt`;
`data/settings/DataStoreSettingsRepository.kt`; `core/time/ClockModule.kt`
(`Clock.systemDefaultZone()`); `data/di/DataModule.kt`.
**Tests:** `DataStoreSettingsRepositoryTest` on the JVM (`PreferenceDataStoreFactory` +
`TemporaryFolder`): defaults, each key round trip.

**Prompt**
```
Use the day-guardian skill. Run Phase 07 — Repositories, settings store & DI from docs/PLAN.md.
Only the interfaces named in TECHNICAL.md §16. Settings keys and defaults exactly as §7.3.
End with the Done/ERROR block.
```

## Phase 08 — Use cases I · Opus

**Read:** TECHNICAL §6.4 (rows Save/edit, Disable, Enable, Delete), §16.
**Build:** `domain/alarm/AlarmScheduler.kt` (`schedule(reminder)`, `cancel(id)`);
`domain/usecase/SaveReminder.kt` (returns saved id, or `null` when a Once is in the past),
`SetEnabled.kt` (returns false when a Once cannot be re-enabled), `DeleteReminder.kt`
(returns the deleted `Reminder` for undo), `RestoreReminder.kt`. All take `Clock`.
**Tests:** test-only `FakeReminderRepository`, `FakeAlarmScheduler`; one test per §6.4 row
above, incl. "edit clears snooze", "disable cancels and keeps nextTriggerAt", "restore keeps id".

**Prompt**
```
Use the day-guardian skill. Run Phase 08 — Use cases I (save, enable, delete, restore)
from docs/PLAN.md. Follow TECHNICAL.md §6.4 row by row; every row gets a test.
Fakes live only in src/test. Time only through the injected Clock.
End with the Done/ERROR block.
```

## Phase 09 — Use cases II · Opus

**Read:** TECHNICAL §6.4 (rows Alarm fires, Snooze, Dismiss, Timeout, Once no pending, RescheduleAll), design-corrections C3.
**Build:** `domain/usecase/OnAlarmFired.kt` (returns the reminder to ring, or null if it was deleted
or disabled before it fired; reschedules **before** returning — a Once that becomes disabled by
the "no pending alarm" rule is still returned and rings), `Snooze.kt` (by minutes, or to a `LocalTime`;
top-level pure `customSnoozeTarget(now: ZonedDateTime, time: LocalTime): ZonedDateTime` with the
C3 rollover; snooze sets `enabled = true`), `Dismiss.kt`, `RescheduleAll.kt` (returns the
reminders whose alarm was missed). Apply the "Once, no pending alarm → enabled = false" rule.
**Tests:** every row; fire within the 60-s tolerance; snooze + regular both pending → the earlier
one fires first and the other stays; rollover at equal time; RescheduleAll with past Once, past
Daily, future Weekly.

**Prompt**
```
Use the day-guardian skill. Run Phase 09 — Use cases II (fired, snooze, dismiss, reschedule)
from docs/PLAN.md. TECHNICAL.md §6.4 is the contract; design-corrections.md C3 defines rollover.
The next occurrence is scheduled at fire time, before anything else. Every row gets a test.
End with the Done/ERROR block.
```

## Gate B — Domain & data

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug → all green
[ ] ./gradlew connectedDebugAndroidTest (emulator or phone connected) → ReminderDaoTest green
[ ] app/schemas/…/1.json exists and is committed
[ ] NextOccurrenceTest: N01–N20 all present and passing (open the test report)
[ ] grep: no "System.currentTimeMillis" or ".now()" outside core/time
```

---

# Group C — Alarm UI components

## Phase 10 — LongPressButton · Opus

**Read:** TECHNICAL §10.3, design-corrections C1. **Design:** `40-alarm-light.png`,
`41-alarm-dark.png` (the «بستن زنگ» button).
**Build:** `ui/components/LongPressButton.kt` — 1000 ms hold, start-edge fill, early release
animates back, tap hint text, haptic on confirm, accessibility custom action + onLongClick
semantics. Strings: hint and accessibility label in both languages.
**Tests:** androidTest `LongPressButtonTest` with `mainClock`: hold 900 ms → no confirm; hold
1000 ms → confirm once; tap → hint visible; accessibility action → confirm.

**Prompt**
```
Use the day-guardian skill. Run Phase 10 — LongPressButton from docs/PLAN.md.
Spec: TECHNICAL.md §10.3 and design-corrections.md C1. Look at 40/41 alarm PNGs for the look.
The fill grows from the start edge (right in RTL). Write the Compose test under androidTest.
End with the Done/ERROR block, including the Design line.
```

## Phase 11 — 24-hour TimePicker · Sonnet

**Read:** TECHNICAL §10.2 (Time picker row), design-corrections "Minute selection".
**Design:** `02-time-picker-component.png`, `36-time-picker-light.png`, `37-time-picker-dark.png`;
components `TimePicker`, `Editor` (screen=timepicker).
**Build:** `ui/components/TimePickerDialog24.kt` (+ a second file for the grid if needed):
HH : MM boxes, hour grid 00–23, minute grid 00–55 step 5, keyboard mode (any minute 00–59,
validated), «تأیید» / «انصراف». Expose the time boxes as a reusable composable (used in Phase 13).
**Tests:** small JVM test for any parsing/validation helper of keyboard mode.

**Prompt**
```
Use the day-guardian skill. Run Phase 11 — 24-hour TimePicker from docs/PLAN.md.
Match 02, 36 and 37 PNGs; take sizes from the TimePicker component in roozban-design.html.
Digits through Digits.localize. Make the HH:MM boxes reusable for the custom snooze dialog.
End with the Done/ERROR block, including the Design line.
```

## Phase 12 — AlarmScreen · Sonnet

**Read:** TECHNICAL §10.2 (Alarm row), §11. **Design:** `40-alarm-light.png`,
`41-alarm-dark.png`; component `Alarm` (screen=ringing).
**Build:** `ui/alarm/AlarmScreen.kt` — stateless: header «روزبان · یادآور», current time
(displayLarge), Jalali date, pulsing bell, title, description, frequency chip, «تعویق…» tonal
button, `LongPressButton` for dismiss. Callbacks only; no ViewModel. Previews: light, dark, English.
**Tests:** none (no logic).

**Prompt**
```
Use the day-guardian skill. Run Phase 12 — AlarmScreen from docs/PLAN.md.
Match 40/41 alarm PNGs; values from the Alarm component in roozban-design.html.
Stateless composable with callbacks; dismiss uses LongPressButton from Phase 10.
End with the Done/ERROR block, including the Design line.
```

## Phase 13 — Snooze sheet & custom snooze · Sonnet

**Read:** TECHNICAL §10.2 (Snooze sheet, Custom snooze), design-corrections C3.
**Design:** `42-alarm-snooze-light.png`, `43-…-dark`, `44-alarm-custom-light.png`, `45-…-dark`.
**Build:** `ui/alarm/SnoozeSheet.kt` (five presets with the resulting time, «زمان دلخواه…» row),
`ui/alarm/CustomSnoozeDialog.kt` (reusable HH:MM boxes from Phase 11; confirmation line with
«امروز» / «فردا» computed with `customSnoozeTarget` from Phase 09). Previews light/dark.
**Tests:** none new beyond Phase 09's rollover tests, unless a helper is added.

**Prompt**
```
Use the day-guardian skill. Run Phase 13 — Snooze sheet & custom snooze from docs/PLAN.md.
Match 42–45 PNGs. Presets are 5, 10, 15, 30 min and 1 h. The confirmation line must say
«فردا» when customSnoozeTarget rolls over (design-corrections.md C3).
End with the Done/ERROR block, including the Design line.
```

## Gate C — Alarm UI components

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug → all green
[ ] ./gradlew connectedDebugAndroidTest → LongPressButtonTest green
[ ] Previews in Android Studio vs PNGs 02, 36, 37, 40–45 — light and dark look the same
[ ] English preview of AlarmScreen is mirrored (LTR) with Latin digits
[ ] TalkBack note: the dismiss button announces its action (check at Gate F on a device)
```

---

# Group D — Alarm engine

## Phase 14 — Notifications & AlarmPlayer · Sonnet

**Read:** TECHNICAL §8.1, SKILL traps "Notification channels are frozen", "MediaPlayer".
**Build:** `alarm/AlarmNotifications.kt` — creates channels `alarm` and `missed` (called from
`DayGuardianApp.onCreate`), builds the ringing notification (category ALARM, ongoing, full-screen
PendingIntent, snooze and dismiss action PendingIntents **passed in as parameters**) and the
missed notification. `alarm/AlarmPlayer.kt` — `start(soundUri: Uri?, vibrate: Boolean)` /
`stop()`: MediaPlayer with `USAGE_ALARM`, looping, URI fallback chain, vibration pattern.
Strings in both languages; small notification icon `ic_notification` vector.
**Tests:** none on the JVM (Android classes). Code must build and lint clean.

**Prompt**
```
Use the day-guardian skill. Run Phase 14 — Notifications & AlarmPlayer from docs/PLAN.md.
Values from TECHNICAL.md §8.1. The alarm channel has no sound/vibration; AlarmPlayer does both.
PendingIntents are parameters — do not reference classes from later phases.
End with the Done/ERROR block.
```

## Phase 15 — Ringing service & AlarmActivity · Opus

**Read:** TECHNICAL §8 (all), §9.1, SKILL traps "API 26 show-when-locked", "Foreground service type",
"PendingIntent identity". **Design:** `40`–`45` alarm PNGs.
**Build:**
- `alarm/AlarmRingingService.kt` (skeleton): actions `RING(id)`, `SNOOZE(id, minutes | epochMillis)`,
  `DISMISS(id)`; `startForeground` with the ringing notification (full-screen → AlarmActivity,
  actions → service) using `ServiceCompat` + `FOREGROUND_SERVICE_TYPE_SPECIAL_USE` on 34+;
  SNOOZE/DISMISS call the Phase 09 use cases then stop; companion `ringingId: StateFlow<Long?>`.
- `ui/alarm/AlarmActivity.kt`: show-when-locked/turn-screen-on (API 26 flags), edge-to-edge,
  loads the reminder, shows AlarmScreen + SnoozeSheet + CustomSnoozeDialog, sends actions to the
  service, finishes when `ringingId` no longer equals its reminder.
- Manifest: service (specialUse + subtype property) and activity attributes from §9.1.
**Tests:** none on the JVM; build and lint clean.

**Prompt**
```
Use the day-guardian skill. Run Phase 15 — Ringing service & AlarmActivity from docs/PLAN.md.
Only the skeleton: start foreground, notification, snooze/dismiss actions, ringingId flow,
and the activity. Sound, queue, wake lock and timeout are Phase 16 — do not add them.
Follow TECHNICAL.md §8 and §9.1 exactly. End with the Done/ERROR block.
```

## Phase 16 — Ringing behaviour · Opus

**Read:** TECHNICAL §8.1, §8.2, §6.4 (Timeout row).
**Build (in AlarmRingingService only, split a helper file if > 200 lines):** AlarmPlayer start/stop
with settings (sound URI, vibrate); partial wake lock (released on every exit path); `ArrayDeque`
queue — a RING for another id while ringing waits; 60-s timeout → stop, missed notification,
next in queue or stop self; notification actions use default snooze minutes from settings.
**Tests:** if queue/timeout logic is extracted into a pure class, JVM tests for it.

**Prompt**
```
Use the day-guardian skill. Run Phase 16 — Ringing behaviour (sound, queue, timeout)
from docs/PLAN.md. The wake lock must be released on every path (dismiss, snooze, timeout,
service destroyed). Second reminder in the same minute waits in the queue.
End with the Done/ERROR block.
```

## Phase 17 — Scheduler, permission checker & AlarmReceiver · Opus

**Read:** TECHNICAL §8 (diagram, §8.1, §8.2), §9.2, SKILL traps "Exact alarms", "Hilt receivers".
**Build:** `alarm/AndroidAlarmScheduler.kt` (`setAlarmClock` with show-intent → MainActivity;
fallback `setAndAllowWhileIdle` when exact alarms are denied; `cancel`), `alarm/PermissionChecker.kt`
(§9.2, read-only), `alarm/AlarmReceiver.kt` (`@AndroidEntryPoint`, `super.onReceive`, `goAsync`,
OnAlarmFired, then start the service with RING when it returns a reminder),
`alarm/di/AlarmModule.kt` (binds AlarmScheduler). Manifest receiver + permissions of §9.1.
**Tests:** none on the JVM; build and lint clean.

**Prompt**
```
Use the day-guardian skill. Run Phase 17 — Scheduler, permission checker & AlarmReceiver
from docs/PLAN.md. AlarmManager is used only in AndroidAlarmScheduler. One pending alarm per
reminder at effectiveTrigger. Check canScheduleExactAlarms() before setAlarmClock on API 31+.
End with the Done/ERROR block.
```

## Phase 18 — System events & rescheduling · Opus

**Read:** TECHNICAL §6.4 (RescheduleAll row), §8.2, §9.1 (receivers).
**Build:** `alarm/SystemEventsReceiver.kt` (BOOT_COMPLETED, TIME_SET, TIMEZONE_CHANGED,
MY_PACKAGE_REPLACED, SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED) → `goAsync` → RescheduleAll
→ post one missed notification per returned reminder. Never starts the ringing service.
Manifest entries.
**Tests:** none on the JVM beyond Phase 09; build and lint clean.

**Prompt**
```
Use the day-guardian skill. Run Phase 18 — System events & rescheduling from docs/PLAN.md.
This receiver must never start the foreground service (Android 15 boot restriction).
Finish goAsync in finally. End with the Done/ERROR block.
```

## Gate D — Alarm engine

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug → all green
[ ] Open app/build/intermediates/merged_manifests/debug/.../AndroidManifest.xml (or Android Studio
    "Merged Manifest" tab): permissions, receivers, service type and activity flags match §9.1
[ ] App installs and opens; no crash on start (Logcat clean)
[ ] Real alarm tests start at Gate F, when reminders can be created from the editor
```

---

# Group E — Home

## Phase 19 — Home components · Sonnet

**Read:** TECHNICAL §10.2 (Home row), §11. **Design:** `10`, `11`, `16`, `17` PNGs; component `Main`.
**Build:** `ui/components/ReminderCard.kt` (title, clock icon + when text, frequency chip,
description or note line with info icon, switch; disabled look; snoozed note),
`ui/components/PermissionBanner.kt`. Icon vectors from the design SVG paths (`ic_clock`,
`ic_info`, `ic_settings`, `ic_add`, `ic_bell`, `ic_snooze`, `ic_calendar`, `ic_close`, `ic_delete`,
`ic_check`, `ic_chevron`, `ic_keyboard`). Previews with sample data (light/dark/English).
**Tests:** none (no logic).

**Prompt**
```
Use the day-guardian skill. Run Phase 19 — Home components from docs/PLAN.md.
Match the cards in 10, 11, 16, 17 PNGs; read the Main component for sizes and color roles.
Create the listed icons as vector drawables from the design's SVG paths (directional ones
auto-mirrored). Sample data stays in previews only. End with the Done/ERROR block + Design line.
```

## Phase 20 — HomeViewModel · Sonnet

**Read:** TECHNICAL §6.4, §10.2 (Home), §12 (relative days).
**Build:** `ui/home/HomeUiState.kt`, `ui/home/HomeViewModel.kt` — observes reminders + settings +
permission status; sections Today / Upcoming / Disabled by `effectiveTrigger` (Jalali "today" via
Clock); card text data (when, frequency, note, snoozed original time); actions toggle, delete
(emits undo event with the deleted reminder), undo restore; exact-alarm banner flag.
**Tests:** `HomeViewModelTest` (Turbine): sectioning at 23:59 / 00:00, empty state, snoozed card
note, toggle Once in the past → event, delete → undo event → restore.

**Prompt**
```
Use the day-guardian skill. Run Phase 20 — HomeViewModel from docs/PLAN.md.
Sectioning uses effectiveTrigger and the injected Clock. One UiState data class; one-off events
through a Channel exposed as Flow. Test with Turbine. End with the Done/ERROR block.
```

## Phase 21 — HomeScreen & navigation · Sonnet

**Read:** TECHNICAL §10.1, §10.2 (Home). **Design:** `10`–`17` PNGs.
**Build:** `ui/home/HomeScreen.kt` (header with «روزبان» + today's date + settings icon, sections,
extended FAB «یادآور جدید», empty state, undo snackbar, permission banner, insets/edge-to-edge),
`navigation/Routes.kt` (`Home` only for now; later phases add theirs), `navigation/AppNavHost.kt`,
`MainActivity` shows `DayGuardianTheme { AppNavHost() }`. FAB/card/settings clicks are no-op
callbacks until their routes exist.
**Tests:** none new (logic tested in Phase 20).

**Prompt**
```
Use the day-guardian skill. Run Phase 21 — HomeScreen & navigation from docs/PLAN.md.
Match 10–17 PNGs in light and dark. Only the Home route exists after this phase; leave
the FAB, card and settings callbacks empty for later phases. End with the Done/ERROR block + Design line.
```

## Gate E — Home

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug → all green
[ ] App opens on Home: empty state like 12/13 PNG, today's Jalali date in the header
[ ] Phone in dark mode → dark Home like 13 PNG
[ ] Previews of the list, snoozed and undo states match 10, 11, 14–17 PNGs
[ ] If exact alarms are off (Android 14+ fresh install), the warning banner shows
```

---

# Group F — Editor

## Phase 22 — Jalali date picker · Sonnet

**Read:** TECHNICAL §5.2, §10.2 (Jalali date picker row). **Design:** `34-date-picker-light.png`,
`35-date-picker-dark.png`; component `Editor` (screen=datepicker).
**Build:** `ui/components/JalaliDatePickerSheet.kt` (+ month-grid file if needed): header
«انتخاب تاریخ» + selected long date, month/year with prev/next, Saturday-first grid from
`JalaliCalendar`, Friday column in error color, today outlined, selected filled, «تأیید» /
«انصراف». Optional `minDate` to disable past days.
**Tests:** JVM test for the month-grid helper (leading blanks for 1 Aban 1405 = Friday → 6 blanks;
Esfand 1405 = 29 cells, Esfand 1408 = 30 cells).

**Prompt**
```
Use the day-guardian skill. Run Phase 22 — Jalali date picker from docs/PLAN.md.
Match 34/35 PNGs. The grid comes from JalaliCalendar; Saturday is the first column.
Put the grid computation in a pure helper and test it. End with the Done/ERROR block + Design line.
```

## Phase 23 — Frequency components · Sonnet

**Read:** TECHNICAL §10.2 (Editor row), design-corrections C2, C4.
**Design:** `20`–`27` PNGs; component `Editor`.
**Build:** `ui/components/FrequencySelector.kt` (segmented: یک‌بار، روزانه، هفتگی، ماهانه),
`WeekdayChips.kt` (ش ی د س چ پ ج, multi-select), `DayOfMonthSheet.kt` (1–31 grid + the **C2**
helper text), `NextRingLine.kt` («زنگ بعدی: …»). Stateless, previews light/dark.
**Tests:** none (no logic).

**Prompt**
```
Use the day-guardian skill. Run Phase 23 — Frequency components from docs/PLAN.md.
Match 20–27 PNGs. Use the corrected Esfand text from design-corrections.md C2, not the board's.
Stateless composables only. End with the Done/ERROR block + Design line.
```

## Phase 24 — EditorViewModel & validation · Opus

**Read:** TECHNICAL §6.1, §6.4 (Save/edit), §10.2 (Editor), design-corrections C4.
**Build:** `ui/editor/EditorUiState.kt`, `EditorValidation.kt` (title required/≤ 60, description
≤ 500, weekly needs a day, Once must be in the future), `EditorViewModel.kt` (new vs edit by
`reminderId`, field updates, frequency switching keeps compatible values, live next-ring preview
through NextOccurrence, save via SaveReminder, delete via DeleteReminder → event for Home undo).
Weekly/Monthly have no start date (C4); Daily start defaults to today.
**Tests:** `EditorValidationTest`, `EditorViewModelTest` (load edit, each frequency preview,
errors, save success, Once in the past, delete event).

**Prompt**
```
Use the day-guardian skill. Run Phase 24 — EditorViewModel & validation from docs/PLAN.md.
Preview text uses NextOccurrence with the injected Clock. Weekly and Monthly have no start date
(design-corrections.md C4). Every validation rule gets a test. End with the Done/ERROR block.
```

## Phase 25 — EditorScreen & delete flow · Sonnet

**Read:** TECHNICAL §10.1, §10.2 (Editor). **Design:** `20`–`37` PNGs.
**Build:** `ui/editor/EditorScreen.kt` (+ a section file if > 200 lines): top bar (close; delete
in edit mode), fields, frequency section, date/time fields opening the pickers, next-ring line,
«ذخیره», error states (32/33), delete AlertDialog → back to Home → undo snackbar.
Add route `Editor(reminderId: Long? = null)`; wire Home FAB and card taps to it.
**Tests:** androidTest `EditorScreenTest`: empty title shows the error; weekly with no day blocks
save; switching frequency shows the right fields.

**Prompt**
```
Use the day-guardian skill. Run Phase 25 — EditorScreen & delete flow from docs/PLAN.md.
Match 20–37 PNGs. Delete asks with a Material 3 AlertDialog, then Home shows the undo snackbar.
Add the Editor route and wire Home's FAB and cards. End with the Done/ERROR block + Design line.
```

## Gate F — First real alarms

Create reminders in the app, then:

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug → green
[ ] ./gradlew connectedDebugAndroidTest → all androidTest green
[ ] Create a Once reminder 2 min ahead → `adb shell dumpsys alarm | grep dayguardian` shows it
[ ] M1 locked phone, screen off → full-screen alarm, sound, vibration
[ ] M2 app swiped from recents → still fires
[ ] M3 adb shell dumpsys deviceidle force-idle, alarm 2 min ahead → on time
[ ] M8 two reminders in the same minute → second rings after the first is handled
[ ] M9 ignore for 1 minute → stops, missed notification
[ ] M10 custom snooze to a past time → «فردا» shown, alarm next day (or set the clock forward)
[ ] M11 TalkBack → dismiss through the accessibility action
[ ] Hold dismiss < 1 s → nothing; ≥ 1 s → dismissed. Snooze presets show correct times
[ ] Edit, disable, enable, delete + undo all behave as TECHNICAL.md §6.4
```

---

# Group G — Settings, onboarding, release

## Phase 26 — Settings I · Sonnet

**Read:** TECHNICAL §7.3, §10.2 (Settings row), §11.
**Build:** `ui/settings/SettingsViewModel.kt`, `SettingsScreen.kt` (part 1): theme (3 options),
default snooze (5 values), alarm sound (`ACTION_RINGTONE_PICKER`, TYPE_ALARM, shows the sound's
title), vibration switch. Route `Settings`; Home settings icon opens it. `MainActivity` applies
`themeMode` from settings to `DayGuardianTheme`.
**Tests:** `SettingsViewModelTest` (Turbine): each change writes to the repository.

**Prompt**
```
Use the day-guardian skill. Run Phase 26 — Settings I (theme, snooze, sound, vibration)
from docs/PLAN.md. Standard Material 3 list, tokens from ui/theme (no design board).
Theme choice must apply app-wide immediately. End with the Done/ERROR block.
```

## Phase 27 — Settings II · Sonnet

**Read:** TECHNICAL §9.2, §9.3 (last sentence), §10.2 (Settings), §12 (language switch).
**Build:** Settings part 2: language (فارسی / English via `AppCompatDelegate.setApplicationLocales`),
permission rows (4 statuses from PermissionChecker, each «تنظیم» opens the matching system screen,
re-checked on resume), About («نسخه ۱.۰.۰» from BuildConfig, Vazirmatn license line).
**Tests:** extend `SettingsViewModelTest` for permission status mapping.

**Prompt**
```
Use the day-guardian skill. Run Phase 27 — Settings II (language, permissions, about)
from docs/PLAN.md. Language switch through AppCompat per-app locales only; check the app
mirrors correctly after switching. End with the Done/ERROR block.
```

## Phase 28 — Onboarding · Sonnet

**Read:** TECHNICAL §9.2, §9.3, §10.1.
**Build:** `ui/onboarding/OnboardingViewModel.kt`, `OnboardingScreen.kt`: steps for notifications
(runtime request), exact alarms, full-screen (34+), battery (settings list); skip granted or
not-applicable steps; «اجازه دادن» / «بعداً»; sets `onboarding_done`. Route `Onboarding`; start
destination chosen from settings.
**Tests:** `OnboardingViewModelTest`: step list for API 26 / 33 / 34 combinations, skip logic,
done flag.

**Prompt**
```
Use the day-guardian skill. Run Phase 28 — Onboarding from docs/PLAN.md.
Steps and skip rules exactly as TECHNICAL.md §9.3. Standard Material 3, tokens from ui/theme.
End with the Done/ERROR block.
```

## Phase 29 — What's new & bilingual pass · Sonnet

**Read:** TECHNICAL §10.2 (What's new, English Home), §12, §13.
**Build:** `ui/whatsnew/WhatsNewDialog.kt` shown from MainActivity when
`VERSION_CODE > last_seen_version_code` (not on first install); updates the key.
Bilingual pass: every string present in both files, no hard-coded text, no left/right in layouts,
Latin digits in English everywhere (dates, times, chips, notifications).
**Tests:** JVM test for the show/skip rule.

**Prompt**
```
Use the day-guardian skill. Run Phase 29 — What's new & bilingual pass from docs/PLAN.md.
Audit every screen in Persian and English; list what you fixed in the report.
End with the Done/ERROR block.
```

## Phase 30 — Release 1.0.0 · Sonnet

**Read:** TECHNICAL §13 (release checklist), §14.1.
**Build:** CHANGELOG `## 1.0.0 — <today's date>` with the feature list; What's new text final;
version 1.0.0 confirmed; `./gradlew assembleRelease` builds (debug signing is fine for now);
TECHNICAL.md has no stale statements; README.md in the root (what the app is, how to build).
**Tests:** full suite.

**Prompt**
```
Use the day-guardian skill. Run Phase 30 — Release 1.0.0 from docs/PLAN.md.
Do not add features. Update CHANGELOG, confirm version 1.0.0, build release, write README.md.
End with the Done/ERROR block, then print the Gate G checklist.
```

## Gate G — Release

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → green
[ ] Fresh install → onboarding → each permission screen opens the right system page
[ ] M1–M3, M8–M11 again on the final build
[ ] M4 reboot → alarms back after unlock; a missed one shows a missed notification
[ ] M5 change time zone → reminders keep their wall-clock time
[ ] M6 revoke exact alarms → banner; grant → alarms restored
[ ] M7 Android 14+, deny full-screen → heads-up notification still rings
[ ] M12 فارسی ↔ English and light ↔ dark from Settings → mirrors, digits switch, no crash
[ ] Settings → About shows «نسخه ۱.۰.۰»; What's new does not show on first install
[ ] git log: Phase 01 … Phase 30 (+ any Fix Gate commits); nothing pushed
```

---

## After 1.0.0

v1.1 candidate: the bank-check type (TECHNICAL.md §1.2). It starts with a new plan file
`docs/v1.1/PLAN-v1.1.md`, a TECHNICAL addendum, and Room version 2 with a tested migration.
