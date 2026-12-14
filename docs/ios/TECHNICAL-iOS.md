# روزبان for iPhone — Technical Specification (iOS 1.0.0, Track A)

Target: **iOS 1.0.0 = Android 1.6.2 behaviour** with the iOS adaptations in this file.
Repository: `roozban-ios` (separate from Android). Development: **Windows**. Debug testing: **Expo Go
on a real iPhone**. Plan: `docs/ios/PLAN-iOS.md`. How to work: `.claude/skills/roozban-ios/SKILL.md`.

**Reference docs.** The whole Android `docs/` folder is copied read-only into `docs/android/`
(plus `docs/android/strings/` and `docs/android/fonts/`, see PLAN "Before you start"). When this file
says "Android v1.1 §4.3", it means `docs/android/v1.1/TECHNICAL-v1.1.md` §4.3. Android `docs/TECHNICAL.md`
is "Android v1.0". Where Android files and this file differ, **this file wins**. Android's later
specs win over its earlier ones, as they did on Android (final state = 1.6.2).

---

## Contents

1. Scope and tracks · 2. Locked decisions · 3. Windows setup · 4. Architecture · 5. Port map and
fixed truth · 6. Data · 7. Notification model · 8. In-app alarm screen · 9. Snooze · 10. Onboarding
and permissions · 11. Photos · 12. UI · 13. Language, RTL, strings · 14. Feedback and motion ·
15. Versioning · 16. Testing and gates · 17. Allowed libraries and modules · 18. Track B and C outline

---

## 1. Scope and tracks

| Track | Status | Content |
|---|---|---|
| **A — Debug app in Expo Go** | **planned now** (`PLAN-iOS.md`) | full feature parity with Android 1.6.2, adapted to iOS |
| B — Native build (free path) | outline only (§18) | GitHub Actions macOS build + Sideloadly (free Apple ID, 7-day): AlarmKit, custom notification sounds, real icon and name, iCloud-backup exclusion, backup file |
| C — Release | outline only (§18) | macOS / cloud release build and distribution |

**Feature set of iOS 1.0.0** (final Android behaviour, never intermediate states):
Jalali calendar; Once / Daily / Weekly / Monthly incl. «آخرین روز ماه» (day 31, checkbox under the
grid); title, description, sound switch; financial reminders (installment, check issued/received,
rent, general) with ledger, overdue, Paid only from the due day, day-before notice (master switch +
per item), finished-loan confirmation; Home sections («اقساط تمام‌شده», «معوق», «امروز»,
«پیش‌رو», «غیرفعال»); month pager (this / next month); monthly summary screen; archive with
«گزارش» / «پرداخت‌ها» tabs, filters, share text, payment detail, receipts (max 10), unmark in the
top-bar menu with confirmation; snooze up to 24 h; photos up to 10; settings; onboarding;
fa (default) / en; light / dark; motion; confirmation chime + haptic.

Not in Track A (iOS cannot, or needs Track B): full-screen alarm over the lock screen; system ringtone
list or custom notification sounds; forced vibration in a notification; exact-alarm / full-screen /
overlay / battery permissions (do not exist on iOS); iCloud-backup exclusion; real app icon and name
(Expo Go shows its own).

---

## 2. Locked decisions

| # | Decision |
|---|---|
| I1 | Expo (React Native) + TypeScript strict; **only libraries built into Expo Go** (§17); no custom native code in Track A |
| I2 | **Offline:** no `fetch`, `XMLHttpRequest`, WebSocket or network library in app code (lint-enforced); no analytics, crash reporting, ads, remote fonts, OTA updates |
| I3 | Domain logic is a 1:1 port of the Android rules; Android's fixed test tables are **truth** (§5) |
| I4 | Built straight to the final 1.6.2 behaviour; superseded Android rules are never implemented (paying early, battery option, automatic finish of a loan, 5-photo limit) |
| I5 | Notifications only through the scheduler (§7): rolling window of **60**, keep-alive notice, catch-up on every app open |
| I6 | All notification buttons **open the app**, which then performs the action |
| I7 | Amounts are integer Toman in `number`, always `Number.isSafeInteger`; never fractional arithmetic |
| I8 | Pickers (photo library, camera) are launched only from **screen-level** code, never from inside a menu, dialog or sheet that can unmount; the target id is held in screen state |
| I9 | List keys are `"<kind>:<id>"`; ids are never parsed from keys |
| I10 | Same روزبان look: colors, Vazirmatn, layouts from the Android boards; iOS habits (swipe back, sheets) |
| I11 | One phase per new session; `/compact` or `/clear` per the plan's **After** column |

---

## 3. Windows setup

| Item | Requirement |
|---|---|
| Node.js | current **LTS** (installer from nodejs.org) |
| Git | Git for Windows |
| Claude Code | installed; run in the repository folder |
| iPhone | **Expo Go** from the App Store; Settings → App Store → **App Updates off** (Expo Go supports one SDK; an update can break the pinned project — see SKILL trap) |
| Network | PC and iPhone on the **same Wi-Fi**; allow **Node.js** through Windows Defender Firewall on **Private** networks; start with `npx expo start --lan` |
| Internet | only for `npm install`; the app itself never uses it |

Run on the phone: `npx expo start --lan` → scan the QR code with the iPhone Camera → opens in Expo Go.
Reload: shake the iPhone → Reload (or press `r` in the terminal).

---

## 4. Architecture

```
roozban-ios/
├── app/                      Expo Router screens (thin; logic in src/)
│   ├── _layout.tsx           providers: theme, i18n, db, scheduler sync, notification responses
│   ├── index.tsx             Home
│   ├── editor/new.tsx, editor/[id].tsx
│   ├── alarm/[id].tsx        in-app alarm screen (presentation: fullScreenModal)
│   ├── summary/[ym].tsx      ym = "1405-08"
│   ├── archive/index.tsx, archive/payment/[id].tsx
│   ├── settings.tsx
│   └── onboarding.tsx        (mode=first | recheck)
├── src/
│   ├── core/                 jalali/, format/ (digits, jalaliText, amountText), clock.ts   ← pure TS
│   ├── domain/               model/, schedule/, finance/, usecase/                          ← pure TS
│   ├── data/                 db.ts, schema.ts, migrations.ts, repositories/, settings.ts
│   ├── notify/               plan.ts (pure), scheduler.ts, responses.ts, categories.ts
│   ├── photos/               importer.ts, store.ts, janitor.ts
│   ├── feedback/             confirm.ts (chime + haptic), alarmLoop.ts
│   ├── ui/                   theme/ (tokens, motion), components/, screens/<name>/
│   └── i18n/                 fa.ts, en.ts, t.ts, rtl.ts
├── assets/                   fonts/, sounds/, images/
├── test/                     fixtures (F, G), helpers
└── docs/                     android/ (read-only copy), ios/ (this spec, plan, backlog, assets)
```

- `src/core` and `src/domain` import **nothing** from `react-native`, `expo-*` or React. They take a
  `Clock` (`now(): number` epoch millis, `zone: string`) — never `Date.now()` directly.
- Screens use small hooks (`useHome()`, `useEditor()` …) over repositories; state with React state +
  context. No state library is required (add none unless a phase proves it).
- Time zone: `Intl.DateTimeFormat().resolvedOptions().timeZone` read once at start and on foreground;
  local wall-clock math uses a tiny zone helper on top of `Date` (offset per instant). Do **not**
  use `Intl` for Jalali or digits (Hermes `Intl` is incomplete) — the own Jalali engine and
  formatter do that.

---

## 5. Port map and fixed truth

| Module (TS) | Android source of rules | Fixed tables (all must pass in Jest) |
|---|---|---|
| `core/jalali` | Android v1.0 §5 | §5.3 table both ways, round trip 1300–1500, leap years, month lengths |
| `core/format/amountText` | v1.1 §8.1 | §8.1 table (fa + en), parse cases |
| `core/format/jalaliText`, `digits` | v1.0 §12 | long/short dates, times, relative days, «٫» version text (v1.4 Y4) |
| `domain/schedule/nextOccurrence` | v1.0 §6.2–6.3 | **N01–N20**; random property test (2,000 cases) |
| `domain/schedule/effectiveTrigger` | v1.0 §6.4 | null combinations |
| `domain/schedule/snoozeOptions` | v1.2 §5, v1.3 §6 | **SN01–SN13** (note carries its time) |
| `domain/finance/ledger` (+ use cases) | v1.1 §4 as amended by v1.2 §7, v1.3 §8, v1.4 §10, v1.6 §5 | LV1–LV8, LV9b–LV9f, LV10 → **not applicable** (no pay-early), OR01–OR02, UN01 |
| `domain/finance/installmentCompletion` | v1.6 §4 | **IC01–IC06** |
| `domain/finance/payability` | v1.2 §7.1 | **PY01–PY08** |
| `domain/finance/preNoticeRule` | v1.1 §5, v1.2 §7.2 | PN01–PN09, PN11–PN15 (PN10 → §7.6 catch-up) |
| `domain/finance/monthSummary`, `occurrences` | v1.1 §6 | fixture F Mehr + Aban table; **HP01–HP02** (pager numbers) |
| `domain/finance/archiveReport`, `reportText` | v1.1 §7, v1.3 §7, v1.4 §10–§12 | AR01, AR03–AR06 numbers; fixture G totals; **§12 share text exactly**; collected-check month case |
| `domain/photos/ownership` | v1.2 §6.6, v1.3 §8, v1.6.1 §3 | AT01b, AT02b, AT03–AT09, OR03–OR06, PK01 |
| `domain/feedback/confirmPolicy` | v1.5 §5.3 adapted (§14) | CF-iOS table |
| `notify/plan` | this file §7 | **NW01–NW08** |
| `domain/usecase/catchUp` | v1.1 L13, this file §7.6 | **CU01–CU05** |
| `domain/onboarding/steps` | v1.3 §5.3 rules, this file §10 | **OI01–OI06** |

Fixture F = Android v1.1 §4.3 (now 1405-07-25 10:00 Asia/Tehran). Fixture F+ = v1.3 §7.3.
Fixture G = Android v1.4 §12 (now 1405-08-11 10:00). Build them once in `test/fixtures/`.
Test vectors that mention Android-only behaviour (notification channels, overlay, battery, exact-alarm
permission, R8) are not ported.

---

## 6. Data

### 6.1 SQLite (`expo-sqlite`), database file `roozban.db`, schema version **1**

Same shape as Android database v6 (column names identical, enums stored as the same strings):

```sql
CREATE TABLE reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  frequency TEXT NOT NULL,                 -- ONCE | DAILY | WEEKLY | MONTHLY
  hour INTEGER NOT NULL, minute INTEGER NOT NULL,
  startEpochDay INTEGER, weekDaysMask INTEGER NOT NULL DEFAULT 0, dayOfMonth INTEGER,
  enabled INTEGER NOT NULL, nextTriggerAt INTEGER, snoozedUntil INTEGER,
  soundEnabled INTEGER NOT NULL DEFAULT 1, preNoticeEnabled INTEGER NOT NULL DEFAULT 1,
  category TEXT, amount INTEGER, bank TEXT, installmentTotal INTEGER,
  installmentsPaidBefore INTEGER NOT NULL DEFAULT 0, checkDirection TEXT, checkNumber TEXT,
  sayadId TEXT, counterparty TEXT, preNoticeSentFor INTEGER, completedAt INTEGER,
  createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL
);
CREATE TABLE payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, reminderId INTEGER NOT NULL,
  dueAt INTEGER NOT NULL, dueEpochDay INTEGER NOT NULL,
  status TEXT NOT NULL, paidAt INTEGER,
  title TEXT NOT NULL, category TEXT NOT NULL, checkDirection TEXT, amount INTEGER NOT NULL,
  installmentNumber INTEGER, installmentTotal INTEGER,
  bank TEXT, checkNumber TEXT, sayadId TEXT, counterparty TEXT, frequency TEXT,
  UNIQUE (reminderId, dueEpochDay)
);
CREATE INDEX payments_status_due ON payments(status, dueEpochDay);
CREATE TABLE attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ownerType TEXT NOT NULL, ownerId INTEGER NOT NULL,
  storage TEXT NOT NULL, location TEXT NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL,
  sizeBytes INTEGER NOT NULL, position INTEGER NOT NULL, createdAt INTEGER NOT NULL
);
CREATE INDEX attachments_owner ON attachments(ownerType, ownerId);
```

- Blank text is stored as `NULL` (Android v1.4 L3). `PRAGMA foreign_keys` stays off (paid rows and
  their photos outlive reminders).
- Migrations: `PRAGMA user_version`; `migrations.ts` holds an ordered list `[v1, …]`; each runs in a
  transaction. Schema 1 is created on first open.
- Ledger changes that touch a reminder and its rows run in one `withTransactionAsync`.

### 6.2 Settings (`expo-sqlite/kv-store`)

| Key | Default |
|---|---|
| `theme_mode` | `SYSTEM` |
| `language` | `fa` (first launch) |
| `locale_initialized` | `false` |
| `snooze_minutes` | `10` (5, 10, 15, 30, 60, 120, 180, 360, 720, 1440) |
| `pre_notice_enabled` | `true` |
| `confirm_sound` | `true` |
| `photo_storage` | `INTERNAL` (`INTERNAL` / `GALLERY`) |
| `onboarding_done` | `false` |
| `last_seen_version` | `""` |
| `last_zone` | `""` (time-zone change detection, §7.6) |

No `alarm_sound_uri`, no `vibrate` (vibration is always on).

---

## 7. Notification model

iOS runs no app code when a notification fires, and allows **64** pending local notifications per
app. Everything Android did "at fire time" happens at **catch-up** (§7.6) instead.

### 7.1 `notify/plan.ts` (pure)

`planNotifications(reminders, unpaidRows, settings, now, zone) → PlannedNotification[]`

Candidates (each with `time`, `kind`, `reminderId`):
- `due` — every enabled reminder's occurrences from `effectiveTrigger`-style sources: its
  `nextTriggerAt` and the following occurrences (`occurrences.between`, up to 30 per reminder),
  stopping at a Once date and at an installment total.
- `snooze` — `snoozedUntil` when set.
- `notice` — the day-before notice for each `due` occurrence of a financial, non-daily reminder when
  `pre_notice_enabled` and `preNoticeEnabled` and PreNoticeRule allows it (Android v1.1 §5.1,
  v1.2 §7.2); `noticeAt > now`.
- A `due` within 60 s of a `snooze` of the same reminder is dropped (Android 60-s rule).

Sort by `time`, then kind order `snooze < due < notice`, then `reminderId`. Take the first **59**.
If more candidates exist, add a **keep-alive** notification at `time(59th) + 1 min` with the text
«برای فعال ماندن یادآورها، روزبان را باز کنید». Total ≤ 60.

| Kind | Identifier | Title | Body | Sound | Category |
|---|---|---|---|---|---|
| due | `due:<id>:<millis>` | reminder title | Persian date/time (+ amount for financial) | default; none if `soundEnabled = false` | `alarm` / `alarm_fin` / `alarm_fin_received` |
| snooze | `snooze:<id>:<millis>` | same | «تعویق‌شده · <time>» | as due | as due |
| notice | `notice:<id>:<millis>` | «فردا سررسید: <title>» (received check: «فردا سررسید چک دریافتی: …») | «<amount> تومان · <date>، <time>» | default | none (information only) |
| keep-alive | `keepalive:<millis>` | «روزبان» | as above | default | none |

`data` of every request: `{ kind, reminderId, at }`. All texts use Persian digits in fa, Latin in en.

### 7.2 Test vectors — fixed truth (`Asia/Tehran`)

| ID | Input | Expected |
|---|---|---|
| NW01 | 3 Daily reminders 08:00, 13:00, 21:00; now 1405-07-25 10:00 | 59 due: first 1405-07-25 13:00, then 21:00, then 3 per day through **1405-08-14 21:00**; keep-alive at 1405-08-14 21:01; total 60 |
| NW02 | fixture F at its `now` (few candidates) | every candidate scheduled, **no** keep-alive |
| NW03 | R1 of fixture F snoozed to 1405-07-25 10:30 | `snooze:R1` at 10:30 present; R1 due 1405-08-01 09:00 still present |
| NW04 | fixture F | notices exactly at PN01, PN02, PN05 times; none for R5 (PN03), none for daily |
| NW05 | reminder with `soundEnabled = false` | its due requests have no sound |
| NW06 | disabled reminder; Once in the past; CONFIRMED loan | nothing planned for them |
| NW07 | same inputs twice | identical identifier sets (deterministic) |
| NW08 | due and snooze of the same reminder 30 s apart | only the snooze |

### 7.3 `notify/scheduler.ts`

`sync()` = plan → diff with `getAllScheduledNotificationsAsync()` by identifier → cancel the
missing ones, schedule the new ones (`DATE` trigger). Called: app start, every `active` app state,
after every write that changes reminders/payments/settings, after handling a notification response.
Never called with more than 60 requests. Errors are logged; never crash.

### 7.4 Categories (`setNotificationCategoryAsync`, all actions `opensAppToForeground: true`)

| Category | Actions |
|---|---|
| `alarm` | `SNOOZE_DEFAULT` «تعویق <n> دقیقه» (n = setting), `SNOOZE_MORE` «تعویق…» |
| `alarm_fin` | `PAID` «پرداخت شد», `SNOOZE_DEFAULT`, `SNOOZE_MORE` |
| `alarm_fin_received` | `PAID` «وصول شد», `SNOOZE_DEFAULT`, `SNOOZE_MORE` |

Categories are re-registered when the language or default snooze changes.

### 7.5 Responses (`notify/responses.ts`)

Read both `addNotificationResponseReceivedListener` and `getLastNotificationResponseAsync()` at start
(cold launch). Run catch-up (§7.6) first, then:

| Response | Action |
|---|---|
| tap on `due` / `snooze` | open `alarm/<id>` |
| `SNOOZE_DEFAULT` | `Snooze(id, default minutes)` → sync → stay on / open Home, snackbar «تعویق تا <time>» |
| `SNOOZE_MORE` | open Home with the snooze sheet for `id` (Android v1.2 board 110/112) |
| `PAID` | `MarkPaid` for the due row (Android L14) → confirm feedback (§14) → finished-loan dialog if `finishedLoan` |
| tap on `notice` / keep-alive | open Home |

Foreground: `setNotificationHandler` — `due`/`snooze` while the app is active → do **not** show the
banner; navigate to `alarm/<id>` (equivalent of Android's direct launch). `notice` → show banner.

### 7.6 Catch-up (`domain/usecase/catchUp.ts`)

Runs at app start, on every `active` state, and before handling a response. For each enabled
reminder whose `effectiveTrigger ≤ now` (and for every missed occurrence, max 24 per reminder):
apply Android "Alarm fires" (v1.0 §6.4) + ledger L01/L03 (financial row created) + v1.6 L04
(last installment: `nextTriggerAt = null`, enabled stays true) + "Once, no pending alarm → disabled".
Time-zone change (`last_zone` ≠ current) → recompute every enabled reminder's `nextTriggerAt` from
its wall-clock rule, then store the zone. Then `sync()`.

| ID | Case | Expected |
|---|---|---|
| CU01 | Daily 08:00, next 1405-07-26 08:00; open at 1405-07-26 09:00 | next 1405-07-27 08:00 |
| CU02 | LV8: R2 (fixture F), open at 1405-09-02 10:00 | rows 12/36 (07-30) and 13/36 (08-30) UNPAID; next 1405-09-30 10:00 |
| CU03 | Once 1405-07-25 12:00 (R5), open at 1405-07-25 13:00 | R5 UNPAID row created (due today, payable); `nextTriggerAt` null; reminder disabled (Once rule) and shown via its row |
| CU04 | snoozed to 10:30, open at 10:45 | `snoozedUntil` cleared; regular next unchanged |
| CU05 | zone changes Asia/Tehran → Europe/Istanbul, Daily 08:00 | next = 08:00 local Istanbul time |

---

## 8. In-app alarm screen (`app/alarm/[id].tsx`)

Port of Android boards 40/41 (normal) and 70/71 (financial, v1.1 V3) and 230/231 (silent chip).
Presentation `fullScreenModal`, gesture dismiss off.

- Plays `assets/sounds/alarm_loop.m4a` in a loop (expo-audio, `playsInSilentMode: true`) unless the
  reminder is silent; vibration every ~1 s (`Vibration.vibrate(1000, true)` — iOS ignores patterns).
  Both stop on any action and after **60 s** (Android timeout).
- Actions: «تعویق…» (sheet §9), «بستن زنگ» = 1-second long-press with start-edge fill + hint +
  accessibility action (Android C1), financial: «پرداخت شد» / «وصول شد» filled (only if payable,
  Android v1.2 §7.1). Paid order: stop the loop → confirm feedback → finished-loan dialog when needed
  (Android v1.6 FD06) → close.
- Header «روزبان · یادآور», current time (large), Jalali date, title, description, frequency chip,
  amount line (financial), «بی‌صدا · فقط لرزش» chip when silent.

---

## 9. Snooze

`SnoozeSheet` with the ten presets, «مدت دلخواه…», «ساعت دلخواه…», note line and confirm button
(Android v1.2 boards 100–113, W1, W4; v1.3 §6). Targets from `snoozeOptions` (SN01–SN13).
`Snooze` use case: `now < target ≤ now + 24 h`; sets `snoozedUntil`; re-enables a disabled Once
(Android rule); then `sync()`.

---

## 10. Onboarding and permissions

iOS has no exact-alarm, full-screen, overlay or battery permissions. Steps (same one-by-one rules as
Android v1.3 §5.3: frozen list, every outcome advances, counter «مرحلهٔ n از N», back = previous,
re-check mode returns to Settings and never changes `onboarding_done`):

| Step | Shown when | Action |
|---|---|---|
| NOTIFICATIONS | not granted | `requestPermissionsAsync({ ios: { allowAlert, allowSound, allowBadge: false } })`; permanently denied → button «باز کردن تنظیمات» → `Linking.openSettings()` |
| PHOTOS_SAVE | `photo_storage = GALLERY` and add-only access not granted | `MediaLibrary.requestPermissionsAsync(true)` (write-only) |

Camera access is asked **just in time** on the first camera use (system dialog); photo-library
picking needs no permission (system picker).

| ID | Case | Expected |
|---|---|---|
| OI01 | first launch, nothing granted, storage INTERNAL | [NOTIFICATIONS] «مرحلهٔ ۱ از ۱» |
| OI02 | storage GALLERY, nothing granted | [NOTIFICATIONS, PHOTOS_SAVE] |
| OI03 | notifications denied in the dialog | next step (or done) — never ends early |
| OI04 | everything granted | onboarding completes at once |
| OI05 | re-check, nothing missing | dialog «همه دسترسی‌ها فعال است» |
| OI06 | re-check, back on step 1 | returns to Settings; `onboarding_done` unchanged |

Settings → «دسترسی‌ها»: rows for notifications, camera, photo saving (status + «تنظیم» →
`Linking.openSettings()`), and «بررسی دوباره دسترسی‌ها».

---

## 11. Photos

| Topic | Rule |
|---|---|
| Limit | `MAX_PHOTOS = 10` per owner (REMINDER or PAYMENT); counter «n از ۱۰», «حداکثر ۱۰ تصویر» |
| Library | `ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: remaining > 1, selectionLimit: remaining, exif: false, quality: 1 })` |
| Camera | `ImagePicker.launchCameraAsync({ exif: false, quality: 1 })`; option hidden when `ImagePicker.getCameraPermissionsAsync()` reports the camera unavailable |
| Import | `ImageManipulator`: resize so the long side ≤ 2048 (only if larger), save JPEG `compress: 0.85` → the output is a new file without metadata (location removed). Copy to `documentDirectory/attachments/<uuid>.jpg` |
| GALLERY mode | the app copy is always kept (iOS add-only access cannot read photos back); additionally `MediaLibrary.saveToLibraryAsync(copy)`; failure/denied → keep the app copy, snackbar «در داخل برنامه ذخیره شد» |
| Remove | deletes the app file and row; a copy in Photos is never touched |
| Ownership | Android v1.2 §6.6 + v1.3 §8: photos of a Once financial item move to its payment when paid (same transaction), back on undo; payment photos never deleted while the payment exists; orphan cleanup at start (`photos/janitor.ts`) |
| Pending owner | a new reminder's photos are kept aside and attached after Save (Android v1.3 B6) |
| Viewer | full screen, `viewerBackground` #0A0D0E, swipe (RTL order), pinch-zoom (gesture-handler + reanimated), share (`expo-sharing`), delete with the owner-specific wording (Android W3) |
| Launch rule | I8: launched by the screen, never by a sheet/menu; target owner in screen state |

---

## 12. UI

- **Design source:** Android boards in `docs/android/design/`, `v1.1/design/`, `v1.2/design/`,
  `v1.4/design/` (PNGs are the target, HTML holds exact values) plus every corrections file
  (C1–C4, V1–V4, W1–W7, Y1–Y5, v1.5 R9). Screens without a board follow the same tokens.
- **Tokens:** Android v1.0 §11 colors (light/dark), `overdueContainer`, `viewerBackground`, type
  scale, shapes, spacing (1 dp = 1 pt). Vazirmatn weights 300/400/500/600/700, each registered as its
  own family (`Vazirmatn-Regular` …), from `docs/android/fonts/`.
- **Layout direction:** RTL in Persian. Use `start`/`end` style props (`marginStart`, `paddingEnd`,
  `start`, `end`) only — never `left`/`right`. Directional icons flip in RTL.
- **Navigation:** stack with iOS swipe-back; editor and payment detail as cards; alarm as
  full-screen modal; sheets as bottom sheets (own component on `Modal` + reanimated, or a
  library from §17).
- **Home:** sections in Android v1.6 order; Paid button per Android v1.5 §6.2 + v1.6 B2 (fixed width,
  350 ms commit, one tap = one payment); finished-loan dialog and card (v1.6 §6); undo snackbars.
- **Pager:** `react-native-pager-view` with 2 pages (this / next month), `layoutDirection` from the
  language, equal heights, dots, tap → `summary/<ym>`; hidden without financial reminders (v1.6 §7).
- **Archive:** v1.4 §8 tabs and rows + v1.6.1/1.6.2 fixes: row tap → payment detail; row ⋮ →
  «افزودن رسید», «جزئیات پرداخت», «علامت پرداخت‌نشده» (with confirmation; hidden if the reminder is
  gone); payment detail has **nothing at the bottom**, unmark in the top-bar ⋮ menu with confirmation.
- **Editor:** Android boards 20–37, 60–69, 160–167, 220–227: frequency segmented control, weekday
  chips (Saturday first), day-of-month sheet with «آخرین روز ماه» **checkbox under the grid**
  (v1.5 R9), Jalali date picker, 24-hour time picker, sound switch, financial section with V1 field
  and validation (v1.1 §8.2), day-before line with switch states (v1.2 §7.2), photos section.
- **Settings:** theme, language, default snooze, «صدای تأیید», day-before master switch, photo storage,
  permissions + re-check, version «نسخه ۱٫۰٫۰». No sound picker, no vibration switch, no overlay row.

---

## 13. Language, RTL, strings

- `i18n/fa.ts` and `i18n/en.ts`: every UI string, keys as on Android where possible. Persian text is
  **copied** from `docs/android/strings/values/strings.xml` and the design HTML (ی U+06CC, ک U+06A9,
  ZWNJ), never retyped. English from `values-en`.
- First launch: Persian regardless of the phone (Android v1.2 §8.1 rules, `locale_initialized`).
- Direction: `I18nManager.allowRTL(true)`; `I18nManager.forceRTL(language === 'fa')`; if the current
  `I18nManager.isRTL` differs, reload the app (`expo-updates` `reloadAsync()`; fallback
  `DevSettings.reload()` in development). Switching language in Settings shows «برنامه دوباره باز
  می‌شود» and reloads.
- The name is always «روزبان»; inside English text `⁨روزبان⁩`.
- Digits through `digits.localize` (never `Intl`). Amounts «۱۲٬۵۰۰٬۰۰۰ تومان».

---

## 14. Feedback and motion

- **Chime** `assets/sounds/confirm_chime.m4a` (the approved cue1), played with expo-audio and
  `playsInSilentMode: false` — iOS mutes it when the ring/silent switch is on (iOS has no API to read
  the switch).
- **Haptic** `Haptics.notificationAsync(Success)` always.

| ID | `confirm_sound` | Expected |
|---|---|---|
| CF-iOS1 | on | chime requested + haptic |
| CF-iOS2 | off | haptic only |
| CF-iOS3 | from the alarm screen | chime only after the alarm loop stopped |

- **Motion** (Android v1.5 §6): durations/easing tokens in `ui/theme/motion.ts`; list item
  enter/exit/layout (reanimated layout animations), screen transitions (stack default), tab crossfade,
  bars grow, onboarding slide, Paid ✓. **Reduce Motion** (`useReducedMotion()` from reanimated /
  `AccessibilityInfo.isReduceMotionEnabled`) → no decorative motion, Paid commits at once.
  AN01–AN04 apply (Jest with fake timers).

---

## 15. Versioning

`app.json`: `version` **1.0.0**, `name` «روزبان», `slug` `roozban`, `ios.bundleIdentifier`
`com.partertebat.dayguardian`, `ios.supportsTablet: false`, `userInterfaceStyle: automatic`,
`icon` `./assets/images/icon-1024.png` (shown only in Track B builds). `CHANGELOG.md` and the What's
new dialog (three lines) as on Android. Database schema version 1.

---

## 16. Testing and gates

- **Every phase (Windows):** `npx tsc --noEmit`, `npx eslint .`, `npx jest` — all green.
  `expo-doctor` (`npx expo-doctor`) at gates.
- **Jest:** all fixed tables of §5 and §7; components with React Native Testing Library (`jest-expo`
  preset); expo modules mocked at the boundary.
- **Manual gates on the iPhone (Expo Go)** — iOS check IDs (I-xx) map to Android checks:

| iOS ID | Check (Android equivalent) |
|---|---|
| I-01 | Lock screen: a due reminder notification with sound arrives on time; tap → in-app alarm screen (M1) |
| I-02 | App swiped away → still notified (M2) |
| I-03 | Restart the iPhone → notifications still arrive (M4) |
| I-04 | Notification «تعویق ۱۰ دقیقه» → app opens, snackbar, rings again 10 min later (V1) |
| I-05 | Ignore a financial due → next day red in «معوق» after opening the app (F4) |
| I-06 | Paid from Home, from the alarm screen, from the notification (F5, Q2, Q4) |
| I-07 | Day-before notice arrives; switch off → none (F2, V7) |
| I-08 | Snooze sheet: presets, «فردا همین ساعت», duration 24 h limit (V1) |
| I-09 | Photos: camera, library (limit = free slots), 10 max, location removed, gallery copy (V2–V6) |
| I-10 | RX-gate: archive row → detail → receipts → viewer; receipt from the row ⋮ appears |
| I-11 | Finished loan: dialog, card, undo (G1–G5) |
| I-12 | Pager both languages, summary, archive tabs, share text (G6, Z1, Z3, F10) |
| I-13 | fa ↔ en, light ↔ dark, Reduce Motion (M12, Q7, Q8) |
| I-14 | Keep-alive: 60-limit reached → keep-alive notice scheduled (NW01 on device) |

---

## 17. Allowed libraries and modules (Track A)

Only packages **included in Expo Go** for the pinned SDK, installed with `npx expo install`:
`expo-router`, `expo-sqlite`, `expo-notifications`, `expo-image-picker`, `expo-image-manipulator`,
`expo-file-system`, `expo-media-library`, `expo-sharing`, `expo-haptics`, `expo-audio`, `expo-font`,
`expo-localization`, `expo-updates` (reload only), `expo-crypto` (uuid), `react-native-reanimated`,
`react-native-gesture-handler`, `react-native-pager-view`, `react-native-safe-area-context`,
`react-native-screens`, `react-native-svg` (icons). Dev only: `typescript`, `jest`, `jest-expo`,
`@testing-library/react-native`, `eslint` (+ `eslint-config-expo`).
Anything else → ask first. Never a network, analytics or date library.

### Pinned versions (Phase iOS-01, 2026-12-14)

Expo Go on the test iPhone: **SDK 58**. All Expo/RN packages installed with `npx expo install`.

| Package | Version | Note |
|---|---|---|
| expo | 58.1.3 | SDK 58 |
| react-native | 0.88.2 | |
| react | 19.3.0 | |
| expo-router | 58.1.0 | |
| expo-constants | 58.0.16 | required peer of expo-router (BACKLOG) |
| expo-linking | 58.0.17 | required peer of expo-router (BACKLOG) |
| react-dom | 19.3.0 | web peer of expo-router, pinned to react's version (BACKLOG) |
| react-native-safe-area-context | 5.11.1 | |
| react-native-screens | 4.31.0 | |
| typescript (dev) | 6.0.3 | strict |
| jest (dev) | 30.5.2 | |
| jest-expo (dev) | 58.0.16 | |
| expo-font | 58.0.12 | Phase iOS-02 |
| expo-sqlite | 58.0.19 | Phase iOS-02 (kv-store for language keys) |
| expo-updates | 58.0.23 | Phase iOS-02 (reloadAsync only) |
| @testing-library/react-native (dev) | 14.1.1 | |
| eslint (dev) | 9.39.5 | flat config |
| eslint-config-expo (dev) | 58.0.4 | |
| @types/jest, @types/react (dev) | 30.0.0, 19.3.x | |
| expo-notifications | 58.1.11 | Phase iOS-11 (local notifications; no config plugin — works in Expo Go) |
| expo-audio | 58.0.12 | Phase iOS-12b (alarm loop; its config plugin is not added — microphone only) |
| react-native-svg | 15.16.0 | Phase iOS-12b (bell icon) |
| expo-asset | 58.0.21 | Phase iOS-12b — required peer of expo-audio (expo-doctor; in Expo Go; BACKLOG) |
| expo-media-library | 58.0.15 | Phase iOS-14 (add-only photo permission; no config plugin added — works in Expo Go) |
| react-native-pager-view | 9.0.7 | Phase iOS-17 (month pager; no config plugin — works in Expo Go) |
| expo-image-picker | 58.0.10 | Phase iOS-21 (library + camera; no config plugin — Expo Go provides the usage strings) |
| expo-image-manipulator | 58.0.16 | Phase iOS-21 (re-encode: `ImageManipulator.manipulate` context API) |
| expo-file-system | 58.0.18 | Phase iOS-21 (new `File` / `Directory` / `Paths` API, not `legacy`) |
| expo-crypto | 58.0.9 | Phase iOS-21 (`randomUUID` for photo file names) |
| expo-sharing | 58.0.24 | Phase iOS-22b (viewer share; the config plugin `npx expo install` added to app.json was removed — Expo Go needs none) |
| react-native-gesture-handler | 3.3.0 | Phase iOS-22b (viewer pinch/pan/double-tap; no config plugin) |
| expo-haptics | 58.0.8 | Phase iOS-27 (confirm + dismiss haptics; no config plugin — works in Expo Go) |
| react-native-reanimated | 4.7.1 | Phase iOS-22b (viewer zoom; babel-preset-expo adds the worklets plugin by itself, no babel.config.js) |
| react-native-worklets | 0.13.0 | Phase iOS-22b — required peer of reanimated 4 (in Expo Go; BACKLOG) |

Later phases add the other §17 packages with `npx expo install` and append them here.

---

## 18. Track B and C outline (planned later)

**Track B — native build, free path (no paid Apple account):**
`npx expo prebuild` → GitHub Actions `macos-latest` runner → `xcodebuild … CODE_SIGNING_ALLOWED=NO`
→ unsigned `.ipa` artifact → **Sideloadly** on Windows signs it with a free Apple ID and installs it
over USB (re-sign every 7 days; free accounts are limited to a few apps and capabilities). Content:
AlarmKit alarms (iOS 26+; `NSAlarmKitUsageDescription`), custom notification sounds (`confirm_chime`,
`alarm_loop` and a few tones as `.wav`/`.caf` ≤ 30 s in the bundle), real icon and name, iCloud-backup
exclusion of `roozban.db` and `attachments/`, backup export/import file. Capability limits of free
signing are verified in Track B's first phase.

**Track C — release:** on macOS (or a cloud macOS build), signing per the chosen distribution;
`expo-updates` disabled (no OTA, offline guarantee).
