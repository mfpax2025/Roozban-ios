# Day-Guardian (روزبان) v1.4 — Archive Tabs, Receipts, Sound, Overlay — Technical Specification

App version: **1.4.0** (versionCode 10400) · Database version: **5**

This file **adds to** TECHNICAL v1.0–v1.3. Where they differ, this file wins (§17). Design:
`docs/v1.4/design/` (+ `design-corrections-v1.4.md`). Plan: `docs/v1.4/PLAN-v1.4.md`.
Backlog source: `docs/v1.4/BACKLOG.md` rows L1–L4 (row order). New differences → `docs/v1.5/BACKLOG.md`.

---

## Contents

1. Scope · 2. Locked decisions · 3. Database v5 · 4. Sound (per reminder + reminder sound) ·
5. Last day of the month · 6. Overlay: alarm screen while the phone is in use · 7. Onboarding and
re-check · 8. Archive tabs · 9. Receipts from the archive · 10. Backlog fixes · 11. Settings ·
12. Fixture G · 13. Strings · 14. Versioning and release · 15. Testing · 16. Allowed classes ·
17. Changes to earlier rules

---

## 1. Scope

| # | Change | Source |
|---|---|---|
| K1 | Fix L1 (collected-check wording, share text), L2 (undo with deleted reminder), L3 (`''` → NULL), L4 (import) | backlog |
| K2 | Receipts from the archive: row menu «افزودن رسید», 📎 count, open affordance; RC tests first | item 2 |
| K3 | «آخرین روز ماه» option and label (stored as 31) | item 3 |
| K4 | Per-reminder «صدای زنگ» switch; vibration always on (global switch removed) | item 4 |
| K5 | «بررسی دوباره دسترسی‌ها» in Settings (re-check mode of onboarding) | item 5 |
| K6 | «صدای یادآور»: system alarm sounds or a file from the phone; one sound for all | item 6 |
| K7 | Archive in two tabs «گزارش» / «پرداخت‌ها» | item 7 |
| K8 | Optional «نمایش روی برنامه‌های دیگر» permission; alarm screen opens directly while the phone is in use | item 8 |

Out of scope: per-reminder sounds, volume/fade-in, "N days before month end", receipt export.

---

## 2. Locked decisions

| # | Decision |
|---|---|
| J1 | No new dependency; offline guarantee O1 unchanged |
| J2 | DB 4 → 5 is one **manual** migration (§3) |
| J3 | Vibration always runs; sound only when `soundEnabled`; `vibrate` setting removed |
| J4 | Day 31 = last day of every month (logic unchanged); label «آخرین روز هر ماه» |
| J5 | Direct alarm launch only per `shouldLaunchDirectly` (§6); the full-screen notification is always posted as before |
| J6 | Overlay step is optional, last, Android 10+ only; same one-by-one rules as v1.3 §5.3 |
| J7 | Re-check mode shows only missing permissions, returns to Settings, never touches `onboarding_done` |
| J8 | Archive default tab «گزارش»; both tabs share one state |
| J9 | Design corrections Y1–Y5 are binding |

---

## 3. Database v5

```sql
ALTER TABLE reminders ADD COLUMN soundEnabled INTEGER NOT NULL DEFAULT 1;
UPDATE reminders SET bank = NULL WHERE bank = '';
UPDATE reminders SET checkNumber = NULL WHERE checkNumber = '';
UPDATE reminders SET sayadId = NULL WHERE sayadId = '';
UPDATE reminders SET counterparty = NULL WHERE counterparty = '';
UPDATE payments SET bank = NULL WHERE bank = '';
UPDATE payments SET checkNumber = NULL WHERE checkNumber = '';
UPDATE payments SET sayadId = NULL WHERE sayadId = '';
UPDATE payments SET counterparty = NULL WHERE counterparty = '';
```

- `MIGRATION_4_5` added with `addMigrations`; `AppDatabase` version 5; commit `5.json`;
  `ReminderEntity.soundEnabled` with `@ColumnInfo(defaultValue = "1")`. Column names as in the
  code (check entities; difference → v1.5 backlog row).
- Mapper writes `null` for blank text in both tables from now on; readers keep treating blank as
  absent.
- DataStore: stop reading `vibrate`; remove the key once at start-up. `alarm_sound_uri`:
  `null` = system default alarm.

| ID | Case | Expected |
|---|---|---|
| MV01 | v4 reminders (financial and not) | `soundEnabled = 1` for all |
| MV02 | reminder `bank = ''`, another `bank = 'بانک سامان'` | first NULL, second unchanged |
| MV03 | payments with `''` in the four columns | all NULL |
| MV04 | all other columns and row counts of every table | unchanged |

---

## 4. Sound

### 4.1 Per-reminder switch

`Reminder.soundEnabled: Boolean = true`. Editor row «صدای زنگ» + helper «لرزش همیشه فعال است»
(on) / «بی‌صدا — فقط لرزش» (off). Home card: muted-bell icon next to the time when off. Alarm
screen: chip «بی‌صدا · فقط لرزش» when off. Dismiss keeps the 1-second long-press (Y5).

### 4.2 `domain/schedule/SoundSource.kt` (pure)

Input: `soundEnabled`, chosen URI (string or null), and three predicates/values supplied by the
platform layer: `isReadable(uri)`, `defaultAlarm`, `defaultNotification`.

| ID | Case | Result |
|---|---|---|
| SF01 | enabled, chosen readable | chosen |
| SF02 | enabled, chosen not readable (deleted / permission lost) | default alarm |
| SF03 | enabled, nothing chosen | default alarm |
| SF04 | enabled, no default alarm on the device | default notification |
| SF05 | enabled, neither default exists | none (vibration only) |
| SF06 | `soundEnabled = false` | none (vibration only) |

`AlarmPlayer`: vibration pattern always starts; MediaPlayer (`USAGE_ALARM`, looping) only when the
result is not none.

### 4.3 Sound picker (Settings → «صدای یادآور», boards 244–247)

- System list: `RingtoneManager(TYPE_ALARM)` cursor (title + URI). First row «صدای پیش‌فرض سیستم»
  (stored as `null`).
- Tap a row → selected and saved at once (Y1). ▶ / ■ preview with `USAGE_ALARM`; one preview at a
  time; stops on sheet dismiss and on `ON_STOP`.
- «انتخاب فایل از گوشی…» → `ActivityResultContracts.OpenDocument(arrayOf("audio/*"))` →
  `takePersistableUriPermission(uri, FLAG_GRANT_READ_URI_PERMISSION)`; release the previous file's
  persisted permission when the choice changes. Name from `OpenableColumns.DISPLAY_NAME`.
  Try `MediaPlayer.prepare()` on IO: failure → snackbar «این فایل پخش نمی‌شود», nothing saved.
- Settings row summary: sound title / file name; unreadable file → «فایل در دسترس نیست — صدای پیش‌فرض».
- Note under the list: «اگر فایل حذف شود، صدای پیش‌فرض پخش می‌شود».

> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (R4). The default may also be stored as
> the alias `content://settings/system/alarm_alert` (from v1.0–v1.3); both mean "system default"
> and play the same sound. No migration.
> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (R5). The file row exists only while the
> saved choice is that file; choosing another sound releases its grant. An unreadable saved file
> shows «فایل در دسترس نیست — صدای پیش‌فرض» as its row title.

---

## 5. Last day of the month

> ⚠ v1.4.1: superseded — «آخرین روز ماه» is a checkbox below the day grid; every day 1–31 stays
> selectable, picking 31 ticks the box, any other day unticks it; no separate "equivalent" cell
> (user decision 2026-11-04). Storage and NextOccurrence unchanged (31 = last day).
> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (R9). User decision 2026-11-04: «آخرین
> روز ماه» is a checkbox below the 1–31 grid; picking 31 ticks it, other days untick it; no divider,
> no special day-31 look. Stored value unchanged (31).

No change to `NextOccurrence`. Day-of-month sheet (as of 1.4.0; see note above for 1.4.1): top option «آخرین روز ماه» (stores 31) with
helper «هر ماه در روز آخرش زنگ می‌زند: ۳۱ یا ۳۰ یا ۲۹ روز»; cell 31 shown as equivalent. One
formatter `dayOfMonthLabel(31)` = «آخرین روز هر ماه» / "Last day of each month" everywhere
(editor field, cards, alarm chip); other days unchanged.

| ID | now | Monthly 31, 09:00 → next |
|---|---|---|
| LD01 | — | label «آخرین روز هر ماه» for every reminder with day 31 |
| LD02 | 1405-08-11 10:00 | 1405-08-30 09:00 (Sat) |
| LD03 | 1405-08-30 10:00 | 1405-09-30 09:00 (Mon) |
| LD04 | 1405-12-01 09:00 | 1405-12-29 09:00 (non-leap Esfand) |
| LD05 | 1408-12-01 09:00 | 1408-12-30 09:00 (leap Esfand) |
| LD06 | 1405-06-20 09:00 | 1405-06-31 09:00 |

---

## 6. Overlay: alarm screen while the phone is in use

- Manifest: `<uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />`.
- Check: `Settings.canDrawOverlays(context)`. Request: `Settings.ACTION_MANAGE_OVERLAY_PERMISSION`
  with `Uri.parse("package:$packageName")`.
- `domain/alarm/LaunchPolicy.kt` (pure): `shouldLaunchDirectly(api, canDrawOverlays, interactive,
  keyguardLocked)`.
- `AlarmRingingService`, when a reminder starts ringing: post the full-screen notification exactly
  as now; then, if `shouldLaunchDirectly` → `startActivity(AlarmActivity, FLAG_ACTIVITY_NEW_TASK)`.
  `AlarmActivity` is single-instance, so it never opens twice. A blocked start must never crash or
  stop the ringing (catch and log).

| ID | api | overlay granted | interactive | keyguard locked | Direct launch |
|---|---|---|---|---|---|
| OV01 | 34 | yes | yes | no | **yes** |
| OV02 | 34 | no | yes | no | no (heads-up only) |
| OV03 | 34 | yes | no | — | no (full-screen intent) |
| OV04 | 34 | yes | yes | yes | no (full-screen intent on the lock screen) |
| OV05 | 28 | no | yes | no | **yes** (no background-start limit before Android 10) |

Some vendors (e.g. Xiaomi) add their own "pop-up windows in the background" switch: the step only
explains it. If a phone still blocks the start, the heads-up notification rings as before.

---

## 7. Onboarding and re-check

### 7.1 Steps (supersedes TECHNICAL-v1.3 §5.2)

| ID | API | Not granted | Steps |
|---|---|---|---|
| OB01 | 26–28 | — | none |
| OB02 | 29–30 | overlay | OVERLAY |
| OB03 | 31–32 | exact, overlay | EXACT_ALARM, OVERLAY |
| OB04 | 33 | notifications, exact, overlay | NOTIFICATIONS, EXACT_ALARM, OVERLAY |
| OB05 | 34+ | all four | NOTIFICATIONS, EXACT_ALARM, FULL_SCREEN, OVERLAY |
| OB06 | 34+ | none | none |
| OB07 | any | — | never a battery step |

OVERLAY step (board 248): chip «اختیاری», reason «تا وقتی با گوشی کار می‌کنید هم صفحهٔ زنگ خودکار
باز شود», vendor note, «اجازه دادن» → overlay settings page, «بعداً». Counter for every step:
«مرحلهٔ n از N» with a segmented progress bar (Y2). All v1.3 §5.3 rules hold (frozen list, every
outcome advances, auto-skip granted, back, SavedStateHandle). Vectors OS01–OS09 apply with N = 4
on API 34; add:

| ID | Actions (API 34, all denied) | Expected |
|---|---|---|
| OS10 | steps 1–3 any outcome, step 4 «بعداً» | onboarding done, Home |
| OS11 | step 4 «اجازه دادن» → settings → back granted | done, Home; `canDrawOverlays` true |

> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (R1). With N = 4, OS03 ends on step 4
> (OVERLAY), not on Home; onboarding ends only after step 4 (OS10/OS11).
> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (R2). Every step uses the board-248
> layout: the step's own icon in a `primaryContainer` circle, segmented bar with unfilled segments
> in `surfaceContainerHighest`.

### 7.2 Re-check mode (Settings → «بررسی دوباره دسترسی‌ها»)

Route `Onboarding(mode = RECHECK)`. List = §7.1 steps not granted now.

| ID | Case | Expected |
|---|---|---|
| RK01 | nothing missing | dialog «همه دسترسی‌ها فعال است» + «باشه»; stay in Settings (board 250) |
| RK02 | only overlay missing (API 34) | one step «مرحلهٔ ۱ از ۱»; end → Settings |
| RK03 | exact + overlay missing | EXACT_ALARM, OVERLAY; end → Settings |
| RK04 | back on step 1 | Settings |
| RK05 | any re-check | `onboarding_done` unchanged |

---

## 8. Archive tabs (boards 200–207)

- Order: top bar (back, title, «اشتراک‌گذاری» — disabled when empty), range field, category chips,
  then M3 `PrimaryTabRow` «گزارش | پرداخت‌ها». Default «گزارش»; selected tab in `SavedStateHandle`.
  Range, categories and data are shared (v1.3 §7.2 live state).
- **«گزارش»:** total card (amount, «n پرداخت · m با تأخیر»); «بر اساس ماه» list (month, amount,
  thin bar = amount / largest month); «بر اساس دسته» list (icon, name, amount, bar = amount /
  largest category); collected-checks line «چک‌های وصول‌شده: … تومان (k چک)» when k > 0. One
  column only. Empty state «گزارشی برای این بازه نیست» + «نمایش همهٔ دسته‌ها».
- **«پرداخت‌ها»:** month groups (header: month + expense total), rows newest due first. Row:
  category icon with paid badge, title, amount, secondary line (installment, late badge), dates line
  (§10 L1 for collected checks), «📎 n» when n > 0, chevron (opens), ⋮ menu (§9). Empty state
  «پرداختی در این بازه نیست».

---

## 9. Receipts from the archive (boards 208–215)

Test first (report which fail on the current code):

| ID | Case | Expected |
|---|---|---|
| RC01 | tap an archive row | `PaymentDetail(paymentId)` opens for that payment |
| RC02 | add a photo in payment detail | attachment owner = PAYMENT(id); row shows «📎 1» |
| RC03 | ⋮ → «افزودن رسید» | add-photo sheet opens for PAYMENT(id) with header «رسید برای: <title> · <month>»; after adding → «📎 n+1» and snackbar «رسید اضافه شد» |
| RC04 | payment already has 5 photos | «افزودن رسید» disabled, supporting text «حداکثر ۵ تصویر» |
| RC05 | reminder deleted | menu has no «علامت پرداخت‌نشده»; row shows «یادآورِ این پرداخت حذف شده است» (Y3) |

The sheet is the v1.3 shared `PhotosSection` add sheet opened directly (owner
`PhotoOwner.Existing(PAYMENT, id)`), so all photo rules (importer, storage, limit) are unchanged.
Menu items: «افزودن رسید», «جزئیات پرداخت» (same as tapping the row), «علامت پرداخت‌نشده».

---

## 10. Backlog fixes

**L1 — collected checks.** Archive row dates line «سررسید ۵ آبان · وصول ۵ آبان» + tag «وصول‌شده».
Share text: collected checks are listed in their month among the other rows (newest due first) as
`• <title> — <amount> — سررسید <d>، وصول <d> (وصول‌شده)`; the month header shows the expense total
(may be «۰ تومان»); «پرداختی ثبت نشده» only when the month has no row at all. Exact expected text on
fixture G is in §12.

**L2 — undo with a deleted reminder.** The Home snackbar undo of a payment (`UndoPaid`, both paths)
checks the reminder first: missing → change nothing, snackbar «یادآور حذف شده است».
Vector UN01: pay R5 (due today) → delete R5 while the snackbar shows → undo → payment and its photos
unchanged; message shown.

**L3 —** §3. **L4 —** replace the deprecated `androidx.hilt.navigation.compose.hiltViewModel` import
with `androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel` in `ui/photos`; `OwnerPhotos` is an
allowed class (§16).

---

## 11. Settings (boards 240–243, 250–251)

Sections: ظاهر (theme, language) · زنگ («صدای یادآور», default snooze) · یادآوری مالی (day-before
master switch) · تصاویر (storage) · دسترسی‌ها (notifications, exact alarms, full-screen, «نمایش روی
برنامه‌های دیگر» with «خاموش · اختیاری» / «فعال», each «تنظیم»; button «بررسی دوباره دسترسی‌ها») ·
درباره («روزبان», «نسخه ۱٫۴٫۰»). Removed: vibration switch. Version text (Y4): Persian replaces
"." with «٫» after digit localization; English "1.4.0".

> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (R8). Settings rows have leading icons;
> `ic_theme`, `ic_language`, `ic_music` are allowed drawables.

---

## 12. Fixture G (design sample) and the share text

`now` = 1405-08-11 10:00 `Asia/Tehran`. PAID rows (archive tests only):

| Row | Title | Category | Due | Paid / collected | Amount | Extra |
|---|---|---|---|---|---|---|
| G1 | قسط وام رسالت | INSTALLMENT | 1405-08-11 09:00 | 1405-08-11 10:00 | 11,900,000 | 3 of 10 |
| G2 | اجاره خانه | RENT | 1405-08-01 09:00 | 1405-08-01 09:30 | 15,000,000 | 2 photos |
| G3 | چک آقای رضایی | CHECK RECEIVED | 1405-08-05 10:00 | 1405-08-05 11:00 | 18,000,000 | collected |
| G4 | قسط بانک ملت | INSTALLMENT | 1405-07-30 10:00 | 1405-07-30 10:15 | 4,200,000 | 12 of 36, 1 photo |
| G5 | اجاره خانه | RENT | 1405-07-01 09:00 | 1405-07-02 11:00 | 15,000,000 | late 1 day |

Range Mehr–Aban 1405, all categories: total 46,100,000 · count 4 · late 1 · Aban 26,900,000 ·
Mehr 19,200,000 · INSTALLMENT 16,100,000 · RENT 30,000,000 · CHECK 0 · GENERAL 0 · collected
18,000,000 (1). Bars: Aban 1.0, Mehr 19.2/26.9.

Share text — fixed truth:

```
گزارش پرداخت‌های روزبان
از مهر ۱۴۰۵ تا آبان ۱۴۰۵ · همهٔ دسته‌ها
جمع پرداخت‌شده: ۴۶٬۱۰۰٬۰۰۰ تومان (۴ پرداخت، ۱ با تأخیر)
چک‌های وصول‌شده: ۱۸٬۰۰۰٬۰۰۰ تومان (۱ چک)

آبان ۱۴۰۵ — ۲۶٬۹۰۰٬۰۰۰ تومان
• قسط وام رسالت (۳ از ۱۰) — ۱۱٬۹۰۰٬۰۰۰ — سررسید ۱۱ آبان، پرداخت ۱۱ آبان
• چک آقای رضایی — ۱۸٬۰۰۰٬۰۰۰ — سررسید ۵ آبان، وصول ۵ آبان (وصول‌شده)
• اجاره خانه — ۱۵٬۰۰۰٬۰۰۰ — سررسید ۱ آبان، پرداخت ۱ آبان

مهر ۱۴۰۵ — ۱۹٬۲۰۰٬۰۰۰ تومان
• قسط بانک ملت (۱۲ از ۳۶) — ۴٬۲۰۰٬۰۰۰ — سررسید ۳۰ مهر، پرداخت ۳۰ مهر
• اجاره خانه — ۱۵٬۰۰۰٬۰۰۰ — سررسید ۱ مهر، پرداخت ۲ مهر (۱ روز تأخیر)
```

Extra case: a month whose only row is a collected check → header «آذر ۱۴۰۵ — ۰ تومان» followed by
that check's line.

---

## 13. Strings

Copy every string that appears in the v1.4 design HTML. Additional:

| Key | Persian | English |
|---|---|---|
| sound_unplayable | این فایل پخش نمی‌شود | This file can’t be played |
| sound_file_missing | فایل در دسترس نیست — صدای پیش‌فرض | File not available — default sound |
| sound_default | صدای پیش‌فرض سیستم | System default |
| day_last_label | آخرین روز هر ماه | Last day of each month |
| undo_reminder_gone | یادآور حذف شده است | The reminder was deleted |
| receipt_max | حداکثر ۵ تصویر | Up to 5 photos |
| whats_new_item_1 | بایگانی ساده‌تر با دو زبانه و افزودن رسید | A simpler archive with two tabs and receipts |
| whats_new_item_2 | آخرین روز ماه و زنگ بی‌صدا برای هر یادآور | Last day of the month and silent reminders |
| whats_new_item_3 | انتخاب صدای یادآور و باز شدن خودکار صفحهٔ زنگ | Choose the reminder sound; alarm screen opens automatically |

Delete the vibration-switch strings. English text naming the app uses `\u2068روزبان\u2069` (W2).

---

## 14. Versioning and release

`appMinor = "4"` → 1.4.0, versionCode 10400. DB 5. CHANGELOG `## 1.4.0 — <date>`. Mapping to
`release-archive/1.4.0/`. Release check — merged-manifest permissions must be exactly:
POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, USE_FULL_SCREEN_INTENT, FOREGROUND_SERVICE,
FOREGROUND_SERVICE_SPECIAL_USE, RECEIVE_BOOT_COMPLETED, VIBRATE, WAKE_LOCK,
WRITE_EXTERNAL_STORAGE (maxSdk 28), SYSTEM_ALERT_WINDOW (+ library-internal permissions such as
`DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`). Never INTERNET. Exported: MainActivity,
SystemEventsReceiver, ProfileInstallReceiver.

---

## 15. Testing

| Area | Tests | Runs |
|---|---|---|
| Migration 4→5 | MV01–MV04 | instrumented, gate |
| SoundSource | SF01–SF06 | JVM |
| Last day | LD01–LD06 | JVM |
| LaunchPolicy | OV01–OV05 | JVM |
| Onboarding / re-check | OB01–OB07, OS01–OS11, RK01–RK05 | JVM |
| Archive on fixture G | totals, bars, share text (§12) | JVM |
| Receipts | RC01–RC05 (RC01/RC03 as Compose UI tests) | instrumented + JVM |
| Undo | UN01 | JVM |

### 15.1 Manual checklist v1.4 (RELEASE APK)

| ID | Check |
|---|---|
| Z1 | Archive: two tabs, report calm and single-column, list with chevron, 📎 and ⋮; empty states |
| Z2 | Receipt from ⋮ → appears with 📎 and in payment detail; 5-photo limit greys the item |
| Z3 | Collected check reads «وصول» on screen and in the shared text |
| Z4 | «آخرین روز ماه» saved; card label; next ring 30 Aban; (set date to 29 Esfand 1405 → rings) |
| Z5 | Silent reminder: alarm vibrates, no sound, chip shown; vibration with sound on too |
| Z6 | Sound picker: preview, choose system sound, choose an MP3, delete the MP3 → default sound plays and Settings says so |
| Z7 | Re-check: all granted → dialog; revoke exact alarms → re-check shows that step, returns to Settings |
| Z8 | Overlay: grant it, use another app, alarm due → alarm screen opens by itself (Android 10, 13, 14/15). Without it → heads-up. Xiaomi note visible |
| Z9 | Fresh install Android 14: 4 steps with «مرحلهٔ n از ۴»; overlay step optional |
| Z10 | Upgrade 1.3.0 → 1.4.0: data kept, every reminder has sound on, vibration on, What's new once |
| Z11 | Release checks (§14) + regression M1, M3, M9, F4–F7, V1, V5, X2, X3 |

---

## 16. Allowed classes added and removed

Added: `domain/schedule/SoundSource` · `domain/alarm/LaunchPolicy` · `data/db/MIGRATION_4_5` ·
`ui/settings/SoundPickerSheet` (+ `SoundPickerViewModel`) · `ui/archive/ArchiveReportTab`,
`ArchivePaymentsTab`, `ArchiveRowMenu` · `ui/photos/OwnerPhotos` (existing, now allowed) ·
`core/format/dayOfMonthLabel`. Removed: the vibration switch and its setting key.

> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (R3). Also allowed: a
> `domain/repository/SoundLibrary` (+ `SystemSound`) port, implemented by `alarm/DeviceSoundLibrary`,
> bound in `DataModule`; `ui/settings/SoundPickerRow.kt`.
> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (R7). Also allowed:
> `ui/settings/SettingsSoundRowViewModel`.

---

## 17. Changes to earlier rules

| Earlier rule | v1.4 |
|---|---|
| v1.0 §7.3 `vibrate` setting | removed; vibration always on (§4) |
| v1.0 §10.2 Settings alarm sound | §4.3 (system list + file, persisted permission, fallback) |
| v1.0 Monthly day picker | plus «آخرین روز ماه» (= 31) and label (§5) |
| v1.0 §8 ringing | plus direct launch per `LaunchPolicy` (§6) |
| v1.3 §5.2 onboarding steps | §7.1 (overlay step, counter style Y2) |
| v1.1 §7 / v1.3 §7 archive screen | two tabs (§8) |
| v1.1 §7.2 share text | collected checks itemised (§10 L1, §12) |
| v1.3 §9 payments columns | blank → NULL (§3) |
| v1.2 §9.4 release permission check | §14 list incl. SYSTEM_ALERT_WINDOW |
| Backlog target | `docs/v1.5/BACKLOG.md` |
