# Day-Guardian (روزبان) — Technical Specification

Version of this document: 1.0 (Step 4, approved decisions from Steps 1–3)
App version described: **1.0.0**

This file says **what** the app is. `.claude/skills/day-guardian/SKILL.md` says **how** to work
on it. `docs/PLAN.md` lists the phases. `docs/design/` holds the approved design.

---

## Contents

1. Product scope
2. Locked decisions
3. Toolchain and dependencies
4. Architecture and package layout
5. Jalali engine
6. Domain model and recurrence rules
7. Data layer
8. Alarm pipeline
9. Permissions, manifest and onboarding
10. UI specification
11. Design tokens
12. Localization and formatting
13. Versioning
14. Testing strategy
15. Known limitations
16. Allowed classes and abstractions

---

## 1. Product scope

Day-Guardian («روزبان») is a minimalist, offline Android reminder app built on the Solar Hijri
(Shamsi / Jalali) calendar. A reminder has a title, an optional description, a time and a
frequency. When it is due, a full-screen alarm rings; the user snoozes it or dismisses it.

### 1.1 In scope (v1.0)

| Area | Features |
|---|---|
| Reminders | Create, edit, delete (confirm dialog + undo snackbar), enable/disable switch |
| Frequencies | Once, Daily, Weekly (Saturday-first weekday set), Monthly (day 1–31, clamped) |
| Calendar | Jalali date picker; every date shown to the user is Jalali |
| Alarm | Exact alarm, sound + vibration, full-screen alarm over the lock screen, 1-minute timeout → "missed" notification |
| Alarm actions | Snooze (presets 5, 10, 15, 30 min, 1 h, or custom time); Dismiss = 1-second long-press |
| Reliability | Re-schedule after boot, time change, time-zone change, app update, exact-alarm permission grant |
| Home | Sections Today / Upcoming / Disabled, sorted by next ring time; empty state; snoozed card |
| Settings | Theme (light/dark/system), default snooze, alarm sound, vibration, language, permission status, About |
| Onboarding | Permission walkthrough on first launch |
| Languages | Persian (default, RTL, Persian digits), English (LTR, Latin digits) |
| Versioning | Semantic app version, Room schema export + migrations, CHANGELOG.md, "What's new" dialog |

### 1.2 Out of scope (v1.0)

Yearly frequency, categories/colors, home-screen widget, backup/restore, Iranian holiday overlay,
"every N days/months", history/statistics, Direct Boot, cloud sync.

**Bank checks:** in v1.0 a check is a *Once* reminder with the amount written in the description
(Option A). A dedicated Check type (amount, check number, bank, payee/payer, Sayad ID, issued or
received, advance reminder) is the candidate for **v1.1** and will be the first feature delivered
through the migration path in §13.

---

## 2. Locked decisions

Do not change any of these without the user's explicit agreement.

| # | Decision |
|---|---|
| D1 | Kotlin + Jetpack Compose + Material 3. Single `:app` module, strict package layers |
| D2 | MVVM, one immutable `UiState` per screen exposed as `StateFlow` |
| D3 | Hilt (KSP) for DI; Room (KSP) for data; DataStore Preferences for settings |
| D4 | Navigation Compose with type-safe `@Serializable` routes |
| D5 | Custom pure-Kotlin Jalali engine (jalaali-js / Borkowski algorithm), no calendar library |
| D6 | `AlarmManager.setAlarmClock()` + foreground service type `specialUse` for ringing |
| D7 | `SCHEDULE_EXACT_ALARM` only (no `USE_EXACT_ALARM`) |
| D8 | Persian default (`values/`), English second (`values-en/`), per-app language via AppCompat |
| D9 | Vazirmatn bundled in `res/font/` (OFL). No downloadable fonts, no `INTERNET` permission |
| D10 | minSdk **26**, targetSdk/compileSdk **36**, Java/JVM target **11** |
| D11 | The four design corrections in `docs/design/design-corrections.md` are binding |

---

## 3. Toolchain and dependencies

### 3.1 The project as it exists (from `app/build.gradle.kts`)

| Item | Current | Required change |
|---|---|---|
| namespace / applicationId | `com.partertebat.dayguardian` | none |
| compileSdk / targetSdk | 36 / 36 | none |
| minSdk | **24** | change to **26** (Phase 01) |
| versionCode / versionName | 1 / "1.0" | computed from catalog, `"1.0.0"` (§13) |
| Java / JVM target | 11 | none |
| `kotlinOptions { jvmTarget }` | present | replace with `kotlin { compilerOptions { jvmTarget.set(JvmTarget.JVM_11) } }` if the Kotlin version reports it as deprecated |
| Plugins | android.application, kotlin.android, kotlin.compose | add ksp, hilt, room, kotlin.serialization |
| Minify | off | off for the shipped 1.0.0 and 1.1.0 APKs; after the 1.1.0 release: R8 minify + resource shrinking in release (no app keep rules needed — library consumer rules cover Navigation, Hilt, Room, serialization, DataStore; keep `mapping.txt` per release) |

`gradle/libs.versions.toml` was not reviewed. **Phase 01 must read it first**, keep every
existing version, and add the libraries below at the **latest stable version compatible with the
project's Kotlin and AGP versions**. Phase 01 records the chosen versions in §3.3 of this file.
If AGP is 9.x (built-in Kotlin), the `kotlin.android` plugin rules differ — stop and report.

### 3.2 Approved dependencies (nothing else without asking)

| Purpose | Artifact(s) |
|---|---|
| Compose (existing) | compose BOM, ui, ui-graphics, ui-tooling(-preview), material3, activity-compose |
| Lifecycle | lifecycle-runtime-ktx (existing), lifecycle-runtime-compose, lifecycle-viewmodel-compose |
| Per-app language | androidx.appcompat |
| DI | hilt-android, hilt-compiler (KSP), androidx.hilt:hilt-navigation-compose |
| Database | room-runtime, room-ktx, room-compiler (KSP), Room Gradle plugin, room-testing (androidTest) |
| Settings | datastore-preferences |
| Navigation | navigation-compose, kotlinx-serialization-json + serialization plugin |
| Build | KSP plugin |
| Unit tests | junit 4 (existing), kotlinx-coroutines-test, app.cash.turbine:turbine |
| Instrumented tests | androidx junit, espresso (existing), compose ui-test-junit4 (existing), room-testing, hilt-android-testing (only if a UI test needs Hilt) |

**Icons:** no `material-icons-extended`. Icons are vector drawables in `res/drawable/ic_*.xml`,
converted from the SVG paths in the design HTML (stroke icons, 24 × 24 viewport). Directional
icons (chevrons, back arrow) set `android:autoMirrored="true"`.

### 3.3 Chosen versions (filled in by Phase 01)

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #1

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #6

| Library | Version |
|---|---|
| AGP / Gradle wrapper (existing) | 8.13.2 / 8.13 |
| Kotlin + compose + serialization plugins (existing Kotlin) | 2.0.21 |
| KSP plugin | 2.0.21-1.0.28 (last release for Kotlin 2.0.21) |
| core-ktx (existing) | 1.18.0 |
| compose BOM (existing) | 2024.09.00 |
| activity-compose (existing) | 1.13.0 |
| lifecycle-runtime-ktx (existing), lifecycle-runtime-compose, lifecycle-viewmodel-compose | 2.10.0 |
| appcompat | 1.8.0 |
| hilt-android, hilt-compiler, Hilt Gradle plugin | 2.57.2 |
| hilt-navigation-compose | 1.3.0 |
| room-runtime, room-ktx, room-compiler, room-testing, Room Gradle plugin | 2.8.5 |
| datastore-preferences | 1.2.1 |
| navigation-compose | 2.9.8 |
| kotlinx-serialization-json | 1.7.3 |
| kotlinx-coroutines-test | 1.10.2 |
| turbine | 1.2.1 |
| junit / androidx junit / espresso (existing) | 4.13.2 / 1.3.0 / 3.7.0 |

Ceilings, verified by compiling: Hilt ≥ 2.58 and coroutines ≥ 1.11 pull kotlin-stdlib 2.2
(metadata 2.2 is unreadable by Kotlin 2.0.21). Hilt ≥ 2.59, navigation-compose ≥ 2.10 and
hilt-navigation-compose ≥ 1.4 require AGP 9. kotlinx-serialization 1.7.3 is the runtime paired
with Kotlin 2.0.x. Raising any of these means upgrading Kotlin/AGP first.

KSP runs in **KSP2** mode (`ksp.useKSP2=true` in `gradle.properties`, set in Phase 06): under
KSP1, Room 2.8's schema export crashes (`AbstractMethodError` in `FieldBundle$$serializer`)
because an older `kotlinx-serialization` wins on the KSP1 processor classloader; KSP2 does not
have this problem.

**Known for 1.0.0 — Compose versions differ between build types.** lifecycle 2.10 and
navigation 2.9.8 raise Compose UI to 1.9.2 above the BOM (2024.09.00). In debug, `ui-tooling`
also raises Foundation to 1.9.2; in release, Foundation stays at the BOM's 1.7.2. So device
checks for a release (Gate G) are run on `app-release.apk`, not the debug build. Fix planned
for 1.0.1: move the Compose BOM to a release aligned with Compose 1.9.x so both build types
resolve the same versions.

---

## 4. Architecture and package layout

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #2

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #11

Root package: `com.partertebat.dayguardian`

```
app/src/main/java/com/partertebat/dayguardian/
├── DayGuardianApp.kt          @HiltAndroidApp
├── MainActivity.kt            AppCompatActivity, edge-to-edge, hosts AppNavHost
├── core/
│   ├── jalali/                JalaliDate, JalaliCalendar                 ← no android.*
│   ├── format/                Digits, JalaliText, AmountText (v1.1)      ← no android.*
│   └── time/                  ClockModule (provides java.time.Clock)
├── domain/                                                               ← no android.*
│   ├── model/                 Reminder, Recurrence, WeekDay, AppSettings, ThemeMode
│   ├── schedule/              NextOccurrence, EffectiveTrigger
│   ├── repository/            ReminderRepository, SettingsRepository (interfaces)
│   ├── alarm/                 AlarmScheduler (interface)
│   └── usecase/               SaveReminder, SetEnabled, DeleteReminder, RestoreReminder,
│                              Snooze, OnAlarmFired, Dismiss, RescheduleAll
├── data/
│   ├── db/                    AppDatabase, ReminderEntity, ReminderDao, Converters, ReminderMapper
│   ├── repository/            RoomReminderRepository
│   ├── settings/              DataStoreSettingsRepository
│   └── di/                    DataModule
├── alarm/
│   ├── AndroidAlarmScheduler.kt
│   ├── AlarmReceiver.kt       fires a reminder
│   ├── SystemEventsReceiver.kt boot / time / zone / package replaced / exact-alarm granted
│   ├── AlarmRingingService.kt foreground service (specialUse)
│   ├── AlarmPlayer.kt         MediaPlayer + Vibrator
│   ├── AlarmNotifications.kt  channels + notification builders
│   ├── PermissionChecker.kt   read-only permission status
│   └── di/AlarmModule.kt
├── ui/
│   ├── theme/                 Color.kt, Type.kt, Shape.kt, Theme.kt, Dimens.kt
│   ├── components/            ReminderCard, FrequencySelector, WeekdayChips, DayOfMonthSheet,
│   │                          JalaliDatePickerSheet, TimePickerDialog24, LongPressButton,
│   │                          NextRingLine, PermissionBanner
│   ├── home/                  HomeScreen, HomeViewModel, HomeUiState
│   ├── editor/                EditorScreen, EditorViewModel, EditorUiState, EditorValidation
│   ├── alarm/                 AlarmActivity, AlarmScreen, SnoozeSheet, CustomSnoozeDialog
│   ├── settings/              SettingsScreen, SettingsViewModel
│   ├── onboarding/            OnboardingScreen, OnboardingViewModel
│   └── whatsnew/              WhatsNewDialog
└── navigation/                Routes.kt, AppNavHost.kt
```

Dependency direction: `ui → domain ← data`, `alarm → domain`. `domain` and `core/jalali`,
`core/format` depend on nothing Android. Use cases take a `java.time.Clock`; nothing outside
`ClockModule` reads the system time. `ClockModule` provides `SystemClockLiveZone`, not
`Clock.systemDefaultZone()`: it reads `ZoneId.systemDefault()` on every call instead of fixing the
zone at creation, so a time-zone change is picked up by the running process (SKILL rule 9).

Threading: Room and DataStore are called from coroutines on `Dispatchers.IO` (Room's suspend/Flow
APIs). Receivers that touch data use `goAsync()` and finish within 10 seconds.

---

## 5. Jalali engine

### 5.1 API (`core/jalali`)

```kotlin
data class JalaliDate(val year: Int, val month: Int, val day: Int)   // month 1..12

object JalaliCalendar {
    fun fromGregorian(date: LocalDate): JalaliDate
    fun toGregorian(j: JalaliDate): LocalDate          // throws IllegalArgumentException if invalid
    fun isLeap(year: Int): Boolean
    fun monthLength(year: Int, month: Int): Int         // 31 (1–6), 30 (7–11), 29/30 (12)
    fun dayOfWeek(date: LocalDate): WeekDay             // SAT..FRI
    fun isValid(j: JalaliDate): Boolean
}
```

Algorithm: port of **jalaali-js** (Borkowski), valid for Jalali years 1–3177. Work through Julian
Day Numbers with integer division that truncates toward zero, exactly like the JS source. Do not
use floating point.

### 5.2 Week

`enum class WeekDay { SAT, SUN, MON, TUE, WED, THU, FRI }` — ordinal 0 = Saturday.
Mapping from `java.time.DayOfWeek`: `(dayOfWeek.value + 1) % 7` gives the ordinal
(MONDAY=1 → 2 = MON, SATURDAY=6 → 0 = SAT, SUNDAY=7 → 1 = SUN). Friday is the weekend day and is
drawn in the error color in the date picker.

### 5.3 Test vectors — fixed truth

Generated with the reference algorithm and checked against known dates. A test that disagrees is
a bug in the code, never in this table.

| Gregorian | Jalali | Weekday |
|---|---|---|
| 1979-02-11 | 1357-11-22 | Sun |
| 2000-01-01 | 1378-10-11 | Sat |
| 2024-03-20 | 1403-01-01 | Wed |
| 2025-03-20 | 1403-12-30 | Thu (leap Esfand) |
| 2025-03-21 | 1404-01-01 | Fri |
| 2026-03-20 | 1404-12-29 | Fri |
| 2026-03-21 | 1405-01-01 | Sat |
| 2026-09-22 | 1405-06-31 | Tue |
| 2026-09-23 | 1405-07-01 | Wed |
| 2026-10-17 | 1405-07-25 | Sat (design "today") |
| 2026-10-22 | 1405-07-30 | Thu |
| 2026-10-23 | 1405-08-01 | Fri |
| 2026-11-01 | 1405-08-10 | Sun |
| 2027-03-20 | 1405-12-29 | Sat |
| 2027-03-21 | 1406-01-01 | Sun |
| 2029-03-19 | 1407-12-29 | Mon |
| 2030-03-20 | 1408-12-30 | Wed (leap Esfand) |

Leap years 1395–1436: **1395, 1399, 1403, 1408, 1412, 1416, 1420, 1424, 1428, 1432, 1436**.
Non-leap examples: 1404, 1405, 1406, 1407.

Required tests: every row both directions; round-trip every day from 1300-01-01 to 1500-12-29;
`monthLength` for all months of 1403 and 1405; `isValid(1405-12-30) == false`,
`isValid(1408-12-30) == true`.

---

## 6. Domain model and recurrence rules

### 6.1 Model

```kotlin
data class Reminder(
    val id: Long,                 // 0 = not saved yet
    val title: String,            // trimmed, 1..60 chars
    val description: String,      // 0..500 chars
    val time: LocalTime,          // hour + minute, seconds = 0
    val recurrence: Recurrence,
    val enabled: Boolean,
    val nextTriggerAt: Instant?,  // next regular occurrence; null = none
    val snoozedUntil: Instant?,   // pending snooze; null = not snoozed
    val createdAt: Instant,
    val updatedAt: Instant,
)

sealed interface Recurrence {
    data class Once(val date: LocalDate) : Recurrence
    data class Daily(val startDate: LocalDate) : Recurrence
    data class Weekly(val days: Set<WeekDay>) : Recurrence          // non-empty
    data class Monthly(val dayOfMonth: Int) : Recurrence            // 1..31
}
```

Weekly and Monthly have no start date: they count from the moment they are saved (design
correction 4). Daily has a start date (field shown in the editor).

### 6.2 `NextOccurrence.next(recurrence, time, after: ZonedDateTime): ZonedDateTime?`

Pure function. Result is **strictly after** `after`. Works in `after.zone`.

| Recurrence | Rule |
|---|---|
| Once(date) | `date at time`, or `null` if not after `after` |
| Daily(start) | first day `d ≥ max(start, after.date)` where `d at time > after` |
| Weekly(days) | first day `d` in `after.date … after.date + 7` with `weekDay(d) ∈ days` and `d at time > after` |
| Monthly(dom) | in the Jalali month of `after`, then the next ones: day `min(dom, monthLength)`; first one `> after` |

Daylight-saving gap: build the result with `ZonedDateTime.of(date, time, zone)`; a nonexistent
local time moves forward (java.time default). Iran has no DST; this matters only abroad.

### 6.3 Test vectors — fixed truth

`after` is the instant written in Jalali, zone `Asia/Tehran`. Masks: Sat+Mon+Wed.

| ID | Recurrence and time | after | Expected |
|---|---|---|---|
| N01 | Once 1405-08-10, 10:00 | 1405-07-25 10:00 | 1405-08-10 10:00 (2026-11-01 Sun) |
| N02 | Once 1405-07-25, 09:00 | 1405-07-25 10:00 | null |
| N03 | Once 1405-07-25, 10:00 | 1405-07-25 10:00 | null (equal is not after) |
| N04 | Daily from 1405-07-25, 08:00 | 1405-07-25 10:00 | 1405-07-26 08:00 |
| N05 | Daily from 1405-07-20, 18:30 | 1405-07-25 10:00 | 1405-07-25 18:30 |
| N06 | Daily from 1405-07-25, 10:00 | 1405-07-25 10:00 | 1405-07-26 10:00 |
| N07 | Daily from 1405-08-01, 08:00 | 1405-07-25 10:00 | 1405-08-01 08:00 |
| N08 | Daily from 1405-01-01, 08:00 | 1405-12-29 09:00 | 1406-01-01 08:00 (2027-03-21) |
| N09 | Weekly Sat+Mon+Wed, 18:30 | 1405-07-25 10:00 | 1405-07-25 18:30 (Sat) |
| N10 | Weekly Sat+Mon+Wed, 18:30 | 1405-07-25 19:00 | 1405-07-27 18:30 (Mon) |
| N11 | Weekly Fri, 09:00 | 1405-07-25 10:00 | 1405-08-01 09:00 (Fri) |
| N12 | Weekly Sat, 10:00 | 1405-07-25 10:00 | 1405-08-02 10:00 (next Sat) |
| N13 | Monthly 31, 10:00 | 1405-07-25 10:00 | 1405-07-30 10:00 (Mehr has 30) |
| N14 | Monthly 31, 10:00 | 1405-07-30 10:00 | 1405-08-30 10:00 |
| N15 | Monthly 1, 09:00 | 1405-07-25 10:00 | 1405-08-01 09:00 |
| N16 | Monthly 25, 09:00 | 1405-07-25 10:00 | 1405-08-25 09:00 |
| N17 | Monthly 31, 09:00 | 1405-06-20 09:00 | 1405-06-31 09:00 (2026-09-22) |
| N18 | Monthly 30, 09:00 | 1405-12-01 09:00 | 1405-12-29 09:00 (non-leap Esfand) |
| N19 | Monthly 30, 09:00 | 1408-12-01 09:00 | 1408-12-30 09:00 (leap Esfand) |
| N20 | Monthly 31, 09:00 | 1405-12-29 10:00 | 1406-01-31 09:00 (2027-04-20) |

### 6.4 Effective trigger and state rules

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #3

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #8

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #9

```
effectiveTrigger = min(snoozedUntil, nextTriggerAt)   // nulls ignored; both null → no alarm
```

Every reminder has **at most one** pending system alarm, always at `effectiveTrigger`.

| Event | State change (then `scheduler.schedule(reminder)` or `cancel`) |
|---|---|
| Save new / edit | `nextTriggerAt = next(rule, now)`, `snoozedUntil = null`, `enabled = true`. Once in the past → validation error, not saved |
| Disable | `enabled = false`, `snoozedUntil = null`, cancel alarm (`nextTriggerAt` kept for display) |
| Enable | `nextTriggerAt = next(rule, now)`; Once with null result → stays disabled, snackbar «زمان این یادآور گذشته است» |
| Alarm fires at `now` | if `snoozedUntil ≤ now + 60 s` → `snoozedUntil = null`. If `nextTriggerAt ≤ now + 60 s` → `nextTriggerAt = next(rule, max(now, nextTriggerAt))`. Reschedule **immediately**, before ringing |
| Snooze to `t` | `snoozedUntil = t`. Custom time earlier than or equal to now → same time tomorrow (correction 3) |
| Dismiss | nothing to compute (already rescheduled at fire time) |
| Timeout (60 s) | ringing stops, "missed" notification posted; state unchanged |
| Once, no pending alarm | when both `nextTriggerAt` and `snoozedUntil` are null → `enabled = false` (moves to «غیرفعال») |
| Delete | cancel alarm, delete row; undo re-inserts the same row (same id) and recomputes as in "Enable" |
| RescheduleAll (boot, time, zone, update, permission granted) | for each enabled reminder: if `effectiveTrigger < now` → post one missed notification, then advance as in "Alarm fires"; on a zone change a pending `nextTriggerAt` is recomputed as `next(rule, now)` in the new zone (wall-clock time kept; `snoozedUntil` keeps its instant; a Once now past with nothing pending → disabled, not missed); then schedule |

---

## 7. Data layer

### 7.1 Room — database version 1

```kotlin
@Entity(tableName = "reminders")
data class ReminderEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val description: String,
    val frequency: String,          // "ONCE" | "DAILY" | "WEEKLY" | "MONTHLY"
    val hour: Int,
    val minute: Int,
    val startEpochDay: Long?,       // ONCE date, DAILY start
    val weekDaysMask: Int,          // bit0 = SAT … bit6 = FRI; 0 unless WEEKLY
    val dayOfMonth: Int?,           // 1..31 for MONTHLY
    val enabled: Boolean,
    val nextTriggerAt: Long?,       // epoch millis
    val snoozedUntil: Long?,        // epoch millis
    val createdAt: Long,
    val updatedAt: Long,
)
```

- Frequency is stored as a **string**, not an ordinal, so new kinds can be added safely.
- `AppDatabase(version = 1, exportSchema = true)`; schema directory `app/schemas` via the Room
  Gradle plugin. The JSON schema files are committed.
- `ReminderMapper` converts entity ↔ domain; invalid rows (unknown frequency) are skipped and logged.

### 7.2 `ReminderDao`

```kotlin
@Query("SELECT * FROM reminders ORDER BY enabled DESC, COALESCE(MIN(snoozedUntil, nextTriggerAt), snoozedUntil, nextTriggerAt) ASC")
fun observeAll(): Flow<List<ReminderEntity>>
suspend fun getById(id: Long): ReminderEntity?
suspend fun getEnabled(): List<ReminderEntity>
@Upsert suspend fun upsert(entity: ReminderEntity): Long
suspend fun deleteById(id: Long)
```

Note: SQLite `MIN(a, b)` returns NULL if either is NULL — hence the `COALESCE`. Sorting may also be
done in Kotlin with `effectiveTrigger`; the DAO test must cover null combinations either way.

### 7.3 Settings (DataStore Preferences, file `settings`)

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #4

| Key | Type | Default |
|---|---|---|
| `theme_mode` | String `SYSTEM` / `LIGHT` / `DARK` | `SYSTEM` |
| `snooze_minutes` | Int (5, 10, 15, 30, 60) | 10 |
| `alarm_sound_uri` | String? | null = system default alarm sound |
| `vibrate` | Boolean | true |
| `onboarding_done` | Boolean | false |
| `last_seen_version_code` | Int | 0 |
| `app_language` | String? `"fa"` / `"en"` | null = follow system |

AppCompat per-app locales (§12) are the source of truth for the UI; `app_language` only mirrors
that choice, for the non-activity, pre-API-33 contexts AppCompat cannot reach (alarm
notifications, `AlarmRingingService`, the alarm/system-events receivers, `DayGuardianApp`'s own
`onCreate`) — a fresh process these start has not restored AppCompat's stored locale and would
otherwise fall back to the system language. From API 33 the framework applies the per-app locale
everywhere itself, so `app_language` is read but never forced there (see
`alarm/AppLocaleContext.kt`).

---

## 8. Alarm pipeline

```
AndroidAlarmScheduler.schedule(r)
   └─ AlarmManager.setAlarmClock(AlarmClockInfo(effectiveTrigger, showIntent → MainActivity),
                                  PendingIntent.getBroadcast(AlarmReceiver, id))
          ▼ (at trigger time)
AlarmReceiver  (@AndroidEntryPoint, calls super.onReceive, goAsync)
   ├─ OnAlarmFired use case → state update + reschedule (§6.4)
   └─ startForegroundService(AlarmRingingService, EXTRA_ID)
          ▼
AlarmRingingService  (foregroundServiceType = specialUse)
   ├─ startForeground(NOTIF_RINGING, ringing notification with full-screen intent)
   ├─ AlarmPlayer: sound (USAGE_ALARM, looping) + vibration (if enabled)
   ├─ queue: ArrayDeque<Long>; a second reminder waits until the first ends
   ├─ timeout 60 s → stop sound, post missed notification, next in queue or stopSelf
   └─ actions: ACTION_SNOOZE(id, minutes | epochMillis), ACTION_DISMISS(id)
          ▼
AlarmActivity  (showWhenLocked + turnScreenOn; API 26 uses window flags)
   └─ AlarmScreen (Compose) → sends ACTION_SNOOZE / ACTION_DISMISS to the service
```

### 8.1 Fixed values

| Item | Value |
|---|---|
| PendingIntent request code | `reminder.id.toInt()`; flags `FLAG_IMMUTABLE or FLAG_UPDATE_CURRENT` |
| Intent extra | `EXTRA_REMINDER_ID` (Long) |
| Ringing notification id | `1` (one ringing at a time) |
| Missed notification id | `10_000 + id.toInt()` |
| Channel `alarm` | `IMPORTANCE_HIGH`, **sound null, vibration off** (the service plays them so settings can change), category `CATEGORY_ALARM`, `setOngoing(true)` |
| Channel `missed` | `IMPORTANCE_DEFAULT`, default sound |
| Ringing notification actions | «تعویق» (default snooze minutes), «بستن» (single tap is fine in the notification) |
| Missed notification | title = reminder title, text «یادآور از دست رفته · ۰۸:۰۰», tap → MainActivity |
| Timeout | 60 seconds |
| Snooze presets | 5, 10, 15, 30, 60 minutes |
| Wake | `setAlarmClock` wakes the device; the service holds a partial wake lock while ringing, released on stop |
| Exact alarms denied | `setAndAllowWhileIdle(RTC_WAKEUP, …)` + warning banner on Home |
| Manifest service | `android:foregroundServiceType="specialUse"` + `<property android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE" android:value="alarm_ringing"/>` |

### 8.2 Rules

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #5

- `AlarmManager` is used **only** inside `AndroidAlarmScheduler`.
- The service is started only from `AlarmReceiver` (exact-alarm exemption allows the background
  start). It is never started from `SystemEventsReceiver` (Android 15 restricts FGS from
  `BOOT_COMPLETED`).
- Revoking `SCHEDULE_EXACT_ALARM` deletes all exact alarms; the grant broadcast triggers
  `RescheduleAll`.
- Full-screen intent unavailable (Android 14+ denial) → the heads-up notification still rings;
  the sound comes from the service either way.
- Exact alarms denied (API 31+): the alarm is inexact (`setAndAllowWhileIdle`), which does not
  exempt the app from the background-FGS-start ban, so `AlarmReceiver`'s `startForegroundService`
  throws `ForegroundServiceStartNotAllowedException`. `AlarmReceiver` catches it and posts the
  full-screen ringing notification directly (no sound/vibration yet); its full-screen intent opens
  `AlarmActivity`, which — now in the foreground — starts `AlarmRingingService` itself.

---

## 9. Permissions, manifest and onboarding

### 9.1 Manifest entries

```
uses-permission: POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, USE_FULL_SCREEN_INTENT,
                 FOREGROUND_SERVICE, FOREGROUND_SERVICE_SPECIAL_USE, RECEIVE_BOOT_COMPLETED,
                 VIBRATE, WAKE_LOCK   (no REQUEST_IGNORE_BATTERY_OPTIMIZATIONS — Play restricts it)
application: android:name=".DayGuardianApp", android:supportsRtl="true",
             android:localeConfig="@xml/locales_config"
activities: MainActivity (launcher), AlarmActivity (showWhenLocked, turnScreenOn,
            excludeFromRecents, launchMode singleInstance, taskAffinity "")
receivers:  AlarmReceiver (exported=false)
            SystemEventsReceiver (exported=true for system broadcasts): BOOT_COMPLETED,
            TIME_SET, TIMEZONE_CHANGED, MY_PACKAGE_REPLACED,
            android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED
service:    AlarmRingingService (exported=false, specialUse as in §8.1)
service:    androidx.appcompat.app.AppLocalesMetadataHolderService
            (enabled=false, exported=false, meta-data autoStoreLocales=true)
```

### 9.2 PermissionChecker (read-only)

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #7

| Check | API | How |
|---|---|---|
| Notifications | 33+ | `checkSelfPermission(POST_NOTIFICATIONS)`; below 33 → `areNotificationsEnabled()` |
| Exact alarms | 31+ | `alarmManager.canScheduleExactAlarms()`; below 31 → true |
| Full-screen | 34+ | `notificationManager.canUseFullScreenIntent()`; below 34 → true |
| Battery | 23+ | `powerManager.isIgnoringBatteryOptimizations(packageName)` |

> ⚠ v1.3: superseded — the Battery row above is removed (TECHNICAL-v1.3 §5.1, C1); no replacement.

Re-checked in `onResume` of MainActivity (user may change them in system settings).

### 9.3 Onboarding (first launch, Material 3, no design board)

Steps, each a full screen with icon, title, one-paragraph reason, «اجازه دادن» and «بعداً»:
1. Notifications (runtime request) 2. Exact alarms (`ACTION_REQUEST_SCHEDULE_EXACT_ALARM`)
3. Full-screen alarm (`ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT`, API 34+ only)
4. Battery optimization (optional, opens `Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS`;
   the user picks the app in the system list, so no extra permission is needed).
Steps whose permission is already granted or not applicable are skipped. `onboarding_done = true`
at the end. Settings shows the same four statuses with a «تنظیم» button each.

> ⚠ v1.3: superseded — step 4 (Battery optimization) is removed; the step order and sequencing
> rules are now TECHNICAL-v1.3 §5.2/§5.3. Settings shows three statuses, not four.

---

## 10. UI specification

Design boards: see `docs/design/README.md`. 1 CSS px = 1 dp (sp for text).

### 10.1 Navigation

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #10

`@Serializable` routes: `Home`, `Editor(reminderId: Long? = null)`, `Settings`, `Onboarding`.
Start destination: `Onboarding` if `onboarding_done == false`, otherwise `Home`.
`AlarmActivity` is a separate activity, not a route.

### 10.2 Screens

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #8

| Screen | Boards | Notes |
|---|---|---|
| Home | 10–17 | Header: «روزبان» + today's Jalali date + settings icon. Sections «امروز», «پیش‌رو», «غیرفعال» (only non-empty ones). Card tap → Editor(id). Switch toggles enabled. Extended FAB «یادآور جدید». Empty state. Undo snackbar after delete (duration short, action «بازگردانی»). Snoozed card shows the snooze time and the note «به تعویق افتاد — زمان اصلی ۰۸:۰۰». Exact-alarm banner when denied |
| Editor | 20–33 | Title «یادآور جدید» / «ویرایش یادآور»; close icon; delete icon in edit mode → confirm AlertDialog → back to Home → undo snackbar. Fields: title, description, frequency segmented button, then per frequency: Once (date, time), Daily (time, start date), Weekly (weekday chips ش ی د س چ پ ج, time), Monthly (day-of-month field → DayOfMonthSheet, time). Live «زنگ بعدی: …» line. «ذخیره» full-width button. Errors: empty title «عنوان یادآور را وارد کنید»; weekly with no day; once in the past |
| Jalali date picker | 34–35 | Modal sheet/dialog: header «انتخاب تاریخ» + selected date; month/year with prev/next; Saturday-first grid; Friday column in error color; today outlined, selected filled; «تأیید» / «انصراف» |
| Time picker | 02, 36–37 | Two boxes HH : MM (selected box highlighted); 24-hour grid 00–23; keyboard toggle switches to text input. Minute box selected → grid 00–55 step 5 (gap filled, see corrections) |
| Alarm | 40–41 | Header «روزبان · یادآور»; large current time; Jalali date; pulsing bell; title; description; frequency chip; «تعویق…» tonal button; «بستن زنگ» **LongPressButton** (§10.3) |
| Snooze sheet | 42–43 | «تعویق تا…»; rows 5/10/15/30 min/1 h, each showing the resulting time; «زمان دلخواه…» row |
| Custom snooze | 44–45 | Time boxes «تعویق تا ساعت»; line «زنگ دوباره: امروز، شنبه ۲۵ مهر ۱۴۰۵، ساعت ۰۸:۲۰» (becomes «فردا، …» when rolled over); «تعویق» / «انصراف» |
| Settings | none | M3 list: Theme (3 options), default snooze, alarm sound (system ringtone picker `RingtoneManager.ACTION_RINGTONE_PICKER`, type ALARM), vibration switch, language (فارسی / English), permissions (4 rows), About «نسخه ۱.۰.۰» |
| What's new | none | AlertDialog shown once when `BuildConfig.VERSION_CODE > last_seen_version_code` (skipped on first install) |
| English Home | none | Same layout mirrored LTR, Latin digits |

### 10.3 LongPressButton (design correction 1)

- Press and hold 1000 ms → `onConfirm()`. Release earlier → progress animates back to 0, nothing
  happens.
- Progress: a fill in `primary` growing across the button from the **start** edge (right in RTL,
  left in LTR), drawn under the label; label/icon color stays readable during the fill.
- A single tap shows a short hint below the button: «برای بستن، نگه دارید» / "Hold to dismiss".
- Haptic feedback on confirm.
- Accessibility: `semantics { customActions = listOf(CustomAccessibilityAction(label) { onConfirm(); true }) }`
  and `onLongClick` semantics, so TalkBack users can dismiss without holding.

---

## 11. Design tokens

### 11.1 Colors (from the Palette board; `lightColorScheme` / `darkColorScheme`)

| Role | Light | Dark |
|---|---|---|
| primary | #13636F | #84D2DE |
| onPrimary | #FFFFFF | #00363D |
| primaryContainer | #C3E8EE | #034E57 |
| onPrimaryContainer | #034E57 | #A6EEFA |
| secondary | #4A6267 | #B1CBD0 |
| onSecondary | #FFFFFF | #1C3438 |
| secondaryContainer | #CFE5E9 | #334A4E |
| onSecondaryContainer | #334A4E | #CFE5E9 |
| tertiary | #4A5C8F | #B7C4FF |
| onTertiary | #FFFFFF | #1B2D60 |
| tertiaryContainer | #DCE1FF | #32447A |
| onTertiaryContainer | #32447A | #DCE1FF |
| error | #BA1A1A | #FFB4AB |
| onError | #FFFFFF | #690005 |
| errorContainer | #FFDAD6 | #93000A |
| onErrorContainer | #93000A | #FFDAD6 |
| surface / background | #F6FAFA | #0E1415 |
| onSurface / onBackground | #161D1E | #DEE4E5 |
| surfaceContainerLow | #EDF3F4 | #161D1E |
| surfaceContainer | #E9EFF0 | #1A2122 |
| surfaceContainerHigh | #E3E9EA | #242B2C |
| surfaceContainerHighest | #DDE4E5 | #2F3637 |
| onSurfaceVariant | #3F494B | #BFC8CA |
| outline | #6F797B | #899294 |
| outlineVariant | #BFC8CA | #3F494B |
| inverseSurface | #2B3133 | #DEE4E5 |
| inverseOnSurface | #ECF2F3 | #2B3133 |
| inversePrimary | #84D2DE | #13636F |

Not in the design, derived (set them so no baseline-purple role leaks): surfaceContainerLowest
L #FFFFFF / D #090F10; surfaceVariant L #DBE4E6 / D #3F484A; surfaceDim L #D6DBDC / D #0E1415;
surfaceBright L #F6FAFA / D #343A3B; scrim #000000 (alarm overlay alpha 0.32 light, 0.56 dark).
**Dynamic color is off.**

### 11.2 Typography (Vazirmatn; size/line-height sp, weight)

| Style | Value | Used for |
|---|---|---|
| displayLarge | 80/88 W300 | alarm clock time |
| displayMedium | 46/52 W400 | time-picker digits |
| headlineMedium | 26/36 W700 | alarm reminder title, date-picker header |
| headlineSmall | 20/28 W600 | editor top bar, empty-state title |
| titleLarge | 22/30 W700 | Home app name |
| titleMedium | 16/24 W600 | card title |
| titleSmall | 14/20 W600 | section headers |
| bodyLarge | 16/24 W400 | field text, alarm description |
| bodyMedium | 14/22 W400 | body text |
| bodySmall | 13/20 W400 | card meta, Home date subtitle |
| labelLarge | 15/20 W600 | buttons, FAB |
| labelMedium | 12/16 W500 | chips, field labels |

Font files: Vazirmatn Regular (400), Medium (500), SemiBold (600), Bold (700), Light (300) as
`res/font/vazirmatn_*.ttf` with a `FontFamily`. Keep the OFL license text in `app/src/main/assets/licenses/`.

### 11.3 Shapes and dimensions

| Token | Value | Used for |
|---|---|---|
| extraSmall | 8 dp | chips, text fields, snackbar |
| small | 12 dp | time-picker boxes, info boxes |
| medium | 16 dp | cards, extended FAB |
| large | 24 dp | — |
| extraLarge | 28 dp | dialogs, bottom sheets |
| pill | 50 % | buttons, segmented button, switch |
| screen padding | 16 dp | horizontal |
| card padding | 14 dp vertical, 16 dp start | reminder card |
| section header height | 36 dp | Home |
| list bottom padding | 96 dp | space for FAB |
| min touch target | 48 dp | everything tappable |
| FAB height | 56 dp | |
| primary button height | 56 dp | «ذخیره», alarm buttons |

---

## 12. Localization and formatting

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #4

- `values/strings.xml` = Persian (default). `values-en/strings.xml` = English.
  `res/xml/locales_config.xml` lists `fa` and `en`.
- Language switch: `AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags("fa" | "en"))`.
  `MainActivity` and `AlarmActivity` extend `AppCompatActivity`; their theme must descend from
  `Theme.AppCompat` (e.g. `Theme.AppCompat.DayNight.NoActionBar`); Compose draws everything.
- Persian strings are copied from the design HTML, not retyped (ی U+06CC, ک U+06A9, ZWNJ U+200C).
- `Digits.localize(text, persian: Boolean)` converts 0–9 ↔ ۰–۹ for display only.
- Jalali month names (فروردین … اسفند) and weekday names (شنبه … جمعه) are string arrays in
  both languages (English: Farvardin … Esfand, Saturday … Friday).
- Date format, Persian: «شنبه ۲۵ مهر ۱۴۰۵»; time «۰۸:۳۰» (always 24-hour, two-digit).
  English: "Sat 25 Mehr 1405", "08:30".
- Relative day words: «امروز» / «فردا» (Today / Tomorrow) for the next two days.
- When a Latin time sits inside Persian text, wrap the time in Unicode isolates
  (U+2068 … U+2069) if the screen shows it out of order.

---

## 13. Versioning

- `gradle/libs.versions.toml` `[versions]`: `appMajor = "1"`, `appMinor = "0"`, `appPatch = "0"`.
  `versionName = "$major.$minor.$patch"`, `versionCode = major * 10000 + minor * 100 + patch`
  (1.0.0 → 10000).
- `CHANGELOG.md` in the repository root, newest first, format "## 1.0.0 — yyyy-mm-dd".
- Room: every schema change increments the database version, exports the new schema JSON and adds
  an `AutoMigration` (additive) or a manual `Migration`, each with a `MigrationTestHelper` test.
  Destructive migration is **never** allowed.
- Release checklist: bump version, update CHANGELOG, update What's new text, run the gate.

---

## 14. Testing strategy

| Layer | Tests | Runs |
|---|---|---|
| Jalali engine | §5.3 vectors, round trip 1300–1500, month lengths | JVM, every phase |
| Next occurrence | §6.3 vectors + random property test (result > after, matches rule) | JVM |
| Use cases | §6.4 table, with fake repository, fake scheduler, fixed `Clock` | JVM |
| ViewModels | state flows with Turbine and `StandardTestDispatcher` | JVM |
| Room DAO + migrations | queries, null ordering, schema 1 validates | instrumented, at gates |
| Compose UI | editor validation, frequency switching, LongPressButton (hold < 1 s does nothing, ≥ 1 s confirms, accessibility action works) | instrumented, at gates |

Per-phase command: `./gradlew testDebugUnitTest lintDebug assembleDebug`.
Gate command (user, with a device or emulator): `./gradlew connectedDebugAndroidTest`.

### 14.1 Manual alarm checklist (final gates)

| ID | Check |
|---|---|
| M1 | Phone locked, screen off → full-screen alarm appears, sound + vibration |
| M2 | App swiped away from recents → alarm still fires |
| M3 | `adb shell dumpsys deviceidle force-idle`, alarm 2 min ahead → fires on time |
| M4 | Reboot → after unlock, alarms are restored; a missed one shows a missed notification |
| M5 | Change time zone → reminders keep their wall-clock time |
| M6 | Revoke exact-alarm permission → Home banner; grant again → alarms restored |
| M7 | Android 14+: deny full-screen intent → heads-up notification rings |
| M8 | Two reminders in the same minute → the second rings after the first is handled |
| M9 | Ignore an alarm for 1 minute → ringing stops, missed notification |
| M10 | Custom snooze to a time already past → «فردا» shown and alarm fires tomorrow |
| M11 | TalkBack: dismiss via the accessibility action |
| M12 | Switch فارسی ↔ English and light ↔ dark → layout mirrors, digits switch, no restart bugs |

> ⚠ v1.3: superseded — this checklist no longer has a battery-exemption step to verify (removed,
> TECHNICAL-v1.3 §5.1); the v1.3 manual checklist is TECHNICAL-v1.3 §14.1.

---

## 15. Known limitations (v1.0)

- After a reboot, alarms resume only after the first unlock (no Direct Boot).
- If the user denies exact alarms, alarms may be several minutes late.
- Aggressive vendor battery managers can still kill the app; onboarding step 4 reduces this.

> ⚠ v1.3: superseded — there is no onboarding battery step any more; the user can still exempt the
> app themselves in system settings, the app just no longer prompts for it (TECHNICAL-v1.3 §16).
- Custom snooze chooses a time only (today or tomorrow), not an arbitrary date.

---

## 16. Allowed classes and abstractions

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #11

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #12

Only the types named in §4 exist. In particular:

- Interfaces only where a test needs a fake: `ReminderRepository`, `SettingsRepository`,
  `AlarmScheduler`. No other interfaces, no base ViewModel, no base screen, no event bus,
  no reflection, no generic "Result" wrapper.
- One `UiState` data class per screen; one-off events via a `Channel` exposed as `Flow`.
- Use cases are small classes with one `operator fun invoke`.
- Hilt modules: `DataModule`, `AlarmModule`, `ClockModule`. Nothing else is `@Module`.
