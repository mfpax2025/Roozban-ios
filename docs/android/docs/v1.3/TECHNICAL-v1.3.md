# Day-Guardian (روزبان) v1.3 — Cleanup and Backlog — Technical Specification

App version: **1.3.0** (versionCode 10300) · Database version: **4**

This file **adds to** `docs/TECHNICAL.md` (v1.0), `docs/v1.1/TECHNICAL-v1.1.md` and
`docs/v1.2/TECHNICAL-v1.2.md`. Where they differ, this file wins (§16). There is no design step:
no screen is added or redesigned. Plan: `docs/v1.3/PLAN-v1.3.md`. Source of the work:
`docs/v1.3/BACKLOG.md` (10 rows, referred to as B1–B10 in row order).

---

## Contents

1. Scope
2. Locked decisions
3. Backlog rules for v1.3
4. B1 — Docs alignment
5. C1 — Remove battery optimization
6. C6 — Snooze note from one source (B5)
7. C2 — Archive bug (B2)
8. C3 — Orphaned photos (B4)
9. C4 — Payment records keep their facts, database v4 (B7)
10. C5 — One shared photo component (B8)
11. Docs-only corrections (B3, B6, B9, B10)
12. Strings
13. Versioning
14. Testing
15. Allowed classes added and removed
16. Changes to earlier rules

---

## 1. Scope

| # | Change | Backlog row | Kind |
|---|---|---|---|
| A1 | Alignment report of v1.0 code vs specs; notes added to old specs | B1 | docs |
| C1 | Remove battery optimization from Settings and onboarding | (user request) | code |
| C2 | Paid items always appear in the archive | B2 | bug |
| C3 | No orphaned photos; startup cleanup of existing orphans | B4 | bug |
| C4 | Payment records snapshot bank, check number, Sayad ID, payee/payer, frequency (DB v4) | B7 | bug / data |
| C5 | One shared photo component for editor and payment detail | B8 | refactor |
| C6 | `SnoozeOptions` exposes `nextRegular`; note carries its time | B5 | refactor |
| C7 | Onboarding asks for every permission in turn; denying or postponing one never skips the rest | (user request) | bug / behavior |
| D1 | Docs-only corrections | B3, B6, B9, B10 | docs |

User-visible change: the battery item disappears, and onboarding always walks through every
permission step (C7, with a «۱ از ۳» step counter). Everything else must look and behave the
same, except that the three bugs are gone.

---

## 2. Locked decisions

| # | Decision |
|---|---|
| H1 | The code is the reference for B1; older spec text is never rewritten, only annotated |
| H2 | Onboarding has at most 3 steps (§5.2); battery optimization is gone everywhere in the app |
| H3 | Archive default range = earliest due month among paid rows → later of this month and the latest due month (§7.2) |
| H4 | «علامت پرداخت‌نشده» is never offered on a paid record whose reminder no longer exists (§8) |
| H5 | Orphan cleanup runs only at app start and never touches gallery photos |
| H6 | DB 3 → 4 is a **manual** migration with a backfill; payment detail reads only the record's snapshot |
| H7 | C5 changes no behavior; the v1.2 photo checks are repeated on both screens |
| H9 | Onboarding is a fixed sequence: every outcome of a step (granted, denied, «بعداً», back from settings without granting) moves to the next step (§5.3) |
| H8 | All v1.2 rules stay: offline guarantee (O1), no new dependency, gates on the shrunk release APK |

---

## 3. Backlog rules for v1.3

- Every row of `docs/v1.3/BACKLOG.md` handled by a phase gets a fifth column value
  `Resolved in 1.3-NN` (docs-only rows: `Docs in 1.3-NN`). Add the column header `Status` once.
- New differences found while building v1.3 go to `docs/v1.4/BACKLOG.md` (same format,
  TECHNICAL-v1.2 §3 procedure). Nothing new is fixed silently.
- A bug found by the B1 alignment report is **not** fixed in the alignment phase: the phase reports
  it; the user decides (extra v1.3 phase or v1.4).

---

## 4. B1 — Docs alignment

Output: `docs/v1.3/ALIGNMENT.md`.

```markdown
| # | Spec (file §) | Spec says | Code does | File(s) | Kind |
|---|---|---|---|---|---|
| 1 | TECHNICAL.md §3.2 | … | … | … | Docs |
```

- Cover at least the five known notes (KSP2, live clock, wall clock, `app_language`, inexact
  alarms) and every other difference found by reading the code against TECHNICAL v1.0–v1.2.
- `Kind` is `Docs` (code is right) or `Bug` (code is wrong). Bugs: list them at the end of the
  report and stop the phase with `ERROR … What I need: decision on bugs #…`.
- For each `Docs` row, add one line directly under the matching heading or table row of the old
  spec: `> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #n`. Do not change the old text.
- No code changes in this phase.

---

## 5. C1 — Remove battery optimization

### 5.1 Changes

| Where | Change |
|---|---|
| `PermissionChecker` | delete the battery check and its result field |
| Settings, permissions section | delete the battery row |
| Onboarding | delete the battery step (enum value, screen content, intent); sequence rules in §5.3 |
| Strings `values/`, `values-en/` | delete every battery string |
| Tests | delete battery cases; update onboarding step-list tests to §5.2 |
| Manifest | nothing (never declared) |
| Old specs | `⚠ v1.3: superseded` notes on TECHNICAL.md §9.2 (battery row), §9.3 (step 4), §14.1, §15 (vendor battery note) |

### 5.2 Onboarding steps — fixed truth

> ⚠ v1.4: superseded — see docs/v1.4/TECHNICAL-v1.4.md §7.1 (OVERLAY step; counter «مرحلهٔ n از N», Y2).

Steps appear in this order, each only if not granted / applicable.

| ID | API | State | Steps |
|---|---|---|---|
| OB01 | 26–30 | any | none (onboarding completes at once) |
| OB02 | 31–32 | exact alarms denied | EXACT_ALARM |
| OB03 | 33 | notifications and exact alarms denied | NOTIFICATIONS, EXACT_ALARM |
| OB04 | 34+ | all denied | NOTIFICATIONS, EXACT_ALARM, FULL_SCREEN |
| OB05 | 34+ | all granted | none |
| OB06 | any | any | never contains a battery step |

A user who updates in the middle of onboarding sees the recomputed list; `onboarding_done` is set
when the list is empty or finished.

### 5.3 C7 — Every permission is asked, one by one

**Rule.** The step list is computed **once** when onboarding starts (§5.2) and then frozen. Each
step is shown in turn. **Whatever happens on a step, the flow moves to the next step**:

| Outcome on a step | Next |
|---|---|
| «اجازه دادن» → permission granted | next step |
| «اجازه دادن» → system dialog denied | next step |
| «اجازه دادن» → system settings opened, user returns **without** granting | next step |
| «بعداً» | next step |
| last step finished in any way | onboarding ends, `onboarding_done = true`, go to Home |

Nothing ends onboarding early except finishing the last step. A denied permission is never asked
again inside the same run (no loops); it stays available in Settings → permissions (and the v1.0
exact-alarm banner on Home).

**Per-step details**

- **Step counter:** each step shows «۱ از ۳» / "1 of 3" (counts the frozen list). Standard M3 text,
  no design board.
- **Already granted when reached** (e.g. granted from the system meanwhile): the step is skipped
  automatically; the counter keeps its numbers.
- **Notifications permanently denied** (Android 13+: the system no longer shows the dialog after
  two denials — `shouldShowRequestPermissionRationale` false and still denied): the step's main
  button becomes «باز کردن تنظیمات» / "Open settings" and opens the app's notification settings
  (`Settings.ACTION_APP_NOTIFICATION_SETTINGS`); returning moves to the next step. The app cannot
  force Android to show the dialog again — this is the only way to "ask" in that state.
- **Exact alarms / full-screen:** the system settings screen is opened; the result is read in
  `onResume` (ON_RESUME lifecycle event) and the flow advances whether or not it was granted.
- **Back button:** on step n > 1 → step n − 1; on step 1 → leaves the app without setting
  `onboarding_done` (next launch starts onboarding again).
- **Process death / rotation:** the frozen list and the current index live in `SavedStateHandle`;
  the flow resumes on the same step.

**Test vectors — fixed truth** (API 34, all three denied at start → list NOTIFICATIONS,
EXACT_ALARM, FULL_SCREEN):

| ID | Actions | Expected |
|---|---|---|
| OS01 | step 1 «اجازه دادن» → dialog denied | step 2 shown (EXACT_ALARM), counter «۲ از ۳» |
| OS02 | step 2 «بعداً» | step 3 shown (FULL_SCREEN) |
| OS03 | step 3 «اجازه دادن» → settings → back, not granted | onboarding done, Home |
| OS04 | «بعداً» on every step | all three shown in order, then done |
| OS05 | step 1, notifications permanently denied | button «باز کردن تنظیمات»; on return → step 2 |
| OS06 | exact alarms granted from the system before step 2 is reached | step 2 skipped; step 3 shows «۳ از ۳» |
| OS07 | recreate (rotation / process death) on step 2 | resumes on step 2 |
| OS08 | back on step 2 | step 1; back on step 1 → app closes, `onboarding_done` stays false |
| OS09 | grant on every step | all three shown in order, then done |

First do a test-first check of the current code against OS01–OS04 and write in the report which
ones fail (this is the reproduction of the user's report).

---

## 6. C6 — Snooze note from one source (B5)

```kotlin
sealed interface SnoozeNote {
    data class Equal(val at: ZonedDateTime) : SnoozeNote    // «زنگ عادیِ بعدی هم … است»
    data class Earlier(val at: ZonedDateTime) : SnoozeNote  // «زنگ عادیِ بعدی زودتر است: …»
}
// SnoozeOptions: val nextRegular: ZonedDateTime? (public); each option result has note: SnoozeNote?
```

`SnoozeSheet`, `SnoozeSheetText`, `AlarmSnoozeSheetHost` lose their own `nextRegular`
parameter and word the note from `SnoozeNote`. Tests: SN02 → `Equal(1405-07-26 08:00)`,
SN13 → `Earlier(1405-07-25 18:00)`; all other SN rows unchanged. No visible change.

---

## 7. C2 — Archive bug (B2)

### 7.1 Procedure (test first)

1. Write the §7.3 tests; they must fail on the current code (state which ones fail and why).
2. Find the root cause. Check at least: default range, archive state not reactive (range/query read
   once), empty category set treated as "none", Home calling the wrong pay action.
3. Fix it. Write the root cause in one sentence in the report and in BACKLOG B2.

### 7.2 Default range and reactivity

- Default `from` = earliest `dueEpochDay` month among PAID rows; default `to` = the later of the
  current Jalali month and the latest PAID due month. No PAID rows → current month only.
- The user can narrow it with the month-range dialog; the choice lives in the ViewModel
  (`SavedStateHandle`), not in settings.
- State = `combine(range, categories, observePaidDueBetween(range))` with `flatMapLatest` on the
  range — a payment made anywhere in the app appears without reopening the screen.
- Empty category set = all categories.

### 7.3 Fixture F+ and test vectors — fixed truth

Fixture F (TECHNICAL-v1.1 §4.3) plus, **for archive tests only**:

| Row | Reminder | Due | Status | Paid | Amount |
|---|---|---|---|---|---|
| P8 | R1 اجاره خانه | 1405-03-01 09:00 | PAID | 1405-03-01 09:30 | 15,000,000 |
| P9 | R1 اجاره خانه | 1405-08-01 09:00 | PAID | 1405-07-20 12:00 (v1.1 early payment) | 15,000,000 |

| ID | Case | Expected |
|---|---|---|
| AR01 | F+, `now` 1405-07-25 10:00, default state | range خرداد ۱۴۰۵ – آبان ۱۴۰۵; months Aban 15,000,000 · Mehr 15,000,000 · Shahrivar 19,620,000 · Mordad 0 · Tir 0 · Khordad 15,000,000; total 64,620,000; count 6; late 1; RENT 60,000,000 · INSTALLMENT 4,200,000 · GENERAL 420,000 · CHECK 0 |
| AR02 | no PAID rows | range = مهر ۱۴۰۵ only; empty state |
| AR03 | archive open, then P5 paid | P5 appears in Mehr without reopening; total + 8,500,000 |
| AR04 | P4 paid (due Shahrivar) | appears in Shahrivar |
| AR05 | category set empty | same as all four categories |
| AR06 | user narrows to مهر ۱۴۰۵ | only Mehr rows (P2, plus P5/P6 if paid) |

---

## 8. C3 — Orphaned photos (B4)

| ID | Case | Expected |
|---|---|---|
| OR01 | PAID record, reminder exists | «علامت پرداخت‌نشده» offered (archive row menu and payment detail) |
| OR02 | PAID record, reminder deleted | not offered in either place; `MarkUnpaid` returns `ReminderGone` and changes nothing |
| OR03 | Startup: attachment owner REMINDER missing, INTERNAL | row deleted, file deleted |
| OR04 | Startup: attachment owner PAYMENT missing | row deleted; INTERNAL file deleted |
| OR05 | Startup: orphan attachment in GALLERY | row deleted; gallery item untouched |
| OR06 | Startup: attachments with living owners | untouched |

`AttachmentJanitor` (v1.2 AT09) gains the owner check: one query for attachment rows whose owner
id is not in `reminders` / `payments`, then the existing file cleanup. Runs once at app start, on IO.
The pure selection part is JVM-tested.

---

## 9. C4 — Payment records keep their facts (B7), database v4

### 9.1 New columns on `payments` (all `TEXT NULL`)

`bank`, `checkNumber`, `sayadId`, `counterparty`, `frequency` (`ONCE`/`DAILY`/`WEEKLY`/`MONTHLY`).
`Payment` (domain) gains the same fields; `PaymentEntity` / mapper updated.

### 9.2 Migration 3 → 4 (manual, `addMigrations(MIGRATION_3_4)`)

```sql
ALTER TABLE payments ADD COLUMN bank TEXT;
ALTER TABLE payments ADD COLUMN checkNumber TEXT;
ALTER TABLE payments ADD COLUMN sayadId TEXT;
ALTER TABLE payments ADD COLUMN counterparty TEXT;
ALTER TABLE payments ADD COLUMN frequency TEXT;
UPDATE payments SET
  bank         = (SELECT r.bank         FROM reminders r WHERE r.id = payments.reminderId),
  checkNumber  = (SELECT r.checkNumber  FROM reminders r WHERE r.id = payments.reminderId),
  sayadId      = (SELECT r.sayadId      FROM reminders r WHERE r.id = payments.reminderId),
  counterparty = (SELECT r.counterparty FROM reminders r WHERE r.id = payments.reminderId),
  frequency    = (SELECT r.frequency    FROM reminders r WHERE r.id = payments.reminderId);
```

Column names must match the existing `reminders` columns in the code (check `ReminderEntity`; any
difference → follow the code and add a BACKLOG v1.4 row). `AppDatabase` version 4; commit `4.json`.
The existing AutoMigrations 1→2 and 2→3 stay.

### 9.3 Snapshot from now on

Every place that creates a payment row (`MaterializeDue`, the due-today pay path) copies the five
facts from the reminder. `PaymentDetailViewModel` reads only the payment's snapshot; its only
reminder lookup is "does it still exist?" (for §8). «دسته» line = category name + frequency word
when `frequency` is not null («اجاره، ماهانه»); check rows show bank, number, Sayad ID
(grouped «۱۲۳۴ ۵۶۷۸ ۹۰۱۲ ۳۴۵۶») and payee/payer when present.

### 9.4 Test vectors — fixed truth

| ID | Case | Expected |
|---|---|---|
| MG01 | v3 db: payment of R4 (check: «بانک سامان», 742118, 1234567890123456, counterparty, ONCE) | after migration all five filled from R4 |
| MG02 | v3 db: payment whose reminder was deleted | five columns NULL |
| MG03 | v3 db: payment of R1 (rent, no bank) | bank NULL, frequency MONTHLY |
| MG04 | all other columns and row counts of `reminders`, `payments`, `attachments` | unchanged |
| SS01 | `MaterializeDue` for R4 | new row carries R4's check facts and ONCE |
| SS02 | pay R5 on its due day | new row carries frequency ONCE, bank NULL |

MG01–MG04: instrumented (`MigrationTestHelper`). SS01–SS02: JVM with fakes.
Known limitation: backfilled records get the reminder's **current** values.

---

## 10. C5 — One shared photo component (B8)

### 10.1 Shape

```kotlin
sealed interface PhotoOwner {
    data class Existing(val type: AttachmentOwnerType, val id: Long) : PhotoOwner
    data class Pending(val sessionKey: String) : PhotoOwner   // new reminder, attached after Save
}
```

`ui/photos/PhotosSection.kt` — the row, add-photo sheet, viewer host, picker/camera launchers,
Android 8–9 permission; `ui/photos/PhotosViewModel.kt` — Hilt, created per owner (assisted
injection `@HiltViewModel(assistedFactory = …)` if the project's Hilt is 2.49+ and
hilt-navigation-compose 1.2.0+, otherwise an idempotent `init(owner)`; report which).
`ui/photos/PhotoIntents.kt` if the launcher glue needs its own file.

### 10.2 Behavior parity (must stay exactly as v1.2)

Counter and 5-photo limit · picker count = remaining (single picker for 1) · camera hidden without a
camera app · Android 8–9 permission with internal fallback and snackbar · viewer swipe/zoom/share ·
delete wording per owner (W3: reminder vs payment) with the gallery note · existing owner: changes
saved at once · Pending owner: files kept aside and attached after Save (B6) · photo moves on payment
(AT04/AT05) unchanged.

### 10.3 Removed after migration

`ui/editor/EditorPhotosViewModel.kt` and the other `EditorPhotos*.kt`,
`ui/archive/PaymentPhotosViewModel.kt`, `PaymentDetailPhotosSection.kt`,
`PaymentDetailPhotoIntents.kt` (exact names as in the code). `EditorViewModel` stays ≤ 200 lines.

---

## 11. Docs-only corrections

| Row | Correction (supersedes) |
|---|---|
| B3 | Exported components allowed in the release check: `MainActivity`, `SystemEventsReceiver`, and the library's `androidx.profileinstaller.ProfileInstallReceiver` (guarded by `android.permission.DUMP`; it installs Compose's baseline profiles on non-Play installs). Supersedes TECHNICAL-v1.2 §9.3 audit line and §9.4 "Exported" row |
| B6 | Photos of an existing reminder or payment are saved the moment they are added or removed (no Save needed). A new reminder's photos are stored aside and attached after Save; an abandoned editor's files are removed by the startup cleanup. `EditorPhotosViewModel` → replaced by `PhotosViewModel` (§10). Supersedes TECHNICAL-v1.2 §6.2 (timing not stated) and §14 |
| B9 | What's new always uses the three bullet strings `whats_new_item_1/2/3`. Supersedes TECHNICAL-v1.2 §11 `whatsnew_120` and TECHNICAL-v1.1 §12 `whatsnew_110` |
| B10 | The version is shown only by Settings' own row (`settings_version_label`, «نسخه %s»). No `about_version` string. Supersedes TECHNICAL-v1.2 §11 `about_version` |

---

## 12. Strings

| Key | Persian | English |
|---|---|---|
| whats_new_item_1 | پرداخت‌ها همیشه در بایگانی دیده می‌شوند | Paid items always show in the archive |
| whats_new_item_2 | جزئیات چک و قسط در بایگانی ماندگار شد | Check and installment details now stay in the archive |
| whats_new_item_3 | تنظیمات ساده‌تر و بهبود پایداری | Simpler settings and stability improvements |

| onboarding_step_counter | %1$s از %2$s | %1$s of %2$s |
| onboarding_open_settings | باز کردن تنظیمات | Open settings |

Delete every battery-optimization string. No other string changes. (Digits in the counter go
through `Digits.localize`.)

---

## 13. Versioning

`appMinor = "3"` → 1.3.0, versionCode 10300. Room version 4 (§9). CHANGELOG `## 1.3.0 — <date>`.
Mapping archived to `release-archive/1.3.0/`.

---

## 14. Testing

| Area | Tests | Runs |
|---|---|---|
| Onboarding steps | OB01–OB06 | JVM |
| Onboarding sequence | OS01–OS09 (ViewModel with a fake permission source) | JVM |
| Snooze note | SN02, SN13 (with time) + all SN rows | JVM |
| Archive | AR01–AR06 on fixture F+ | JVM |
| Orphans | OR01–OR06 (selection pure; use case) | JVM |
| Snapshot | SS01–SS02 | JVM |
| Migration 3→4 | MG01–MG04 | instrumented, gate |

### 14.1 Manual checklist v1.3 (on the RELEASE APK)

| ID | Check |
|---|---|
| X1 | Settings has no battery item. Fresh install on Android 14: at most 3 onboarding steps; on Android 12: only exact alarms; on Android 8–11: none |
| X1b | Android 13/14 fresh install: deny notifications → exact-alarm step still appears; «بعداً» on it → full-screen step still appears; after the last step → Home. Repeat with every step denied |
| X2 | Pay an overdue item from an older month → it appears in the archive at once; the default range covers every paid month |
| X3 | Pay a Once check, then delete its reminder → payment detail still shows bank, check number, Sayad ID; «علامت پرداخت‌نشده» not offered |
| X4 | Upgrade 1.2.0 → 1.3.0 with paid checks and installments → their details now show bank / number / Sayad ID |
| X5 | Photo checks V2–V6 (TECHNICAL-v1.2 §13.1) on the editor **and** on payment detail |
| X6 | Snooze sheet notes look exactly as before (SN02, SN13 situations) |
| X7 | Release checks: no INTERNET, not debuggable, v2+v3, exported = MainActivity, SystemEventsReceiver, ProfileInstallReceiver |
| X8 | Regression: M1, M3, M9, F4–F7, V1, V5, V8 |

---

## 15. Allowed classes added and removed

Added: `ui/photos`: PhotosSection, PhotosViewModel, PhotoOwner, PhotoIntents (optional) ·
`domain/schedule`: SnoozeNote · `data/db`: `MIGRATION_3_4`.
Removed: battery parts of PermissionChecker/Onboarding/Settings; `EditorPhotos*`,
`PaymentPhotosViewModel`, `PaymentDetailPhoto*` (§10.3).

---

## 16. Changes to earlier rules

| Earlier rule | v1.3 |
|---|---|
| v1.0 §9.2 / §9.3 battery check and onboarding step 4 | removed (§5) |
| v1.0 §9.3 onboarding flow (outcome of «بعداً»/denial not specified) | every outcome advances to the next step; frozen list; counter; permanent-denial button (§5.3) |
| v1.0 §15 vendor battery note | users can exempt the app themselves in system settings; the app no longer prompts |
| v1.1 §3 `Payment` snapshot | plus bank, checkNumber, sayadId, counterparty, frequency (§9) |
| v1.1 §4.1 L09 | not offered when the reminder no longer exists (§8) |
| v1.1 §7 archive default range | §7.2 |
| v1.2 §4 database 3 | 4, manual migration with backfill (§9.2) |
| v1.2 §6.6 AT09 janitor | plus orphan-owner cleanup (§8) |
| v1.2 §9.3 / §9.4 exported list | plus ProfileInstallReceiver (§11 B3) |
| v1.2 §5.1 SnoozeOptions | `nextRegular` public, `SnoozeNote` carries the time (§6) |
| v1.2 §6.2, §11, §14 | B6, B9, B10 corrections (§11) |
| Backlog file | new differences go to `docs/v1.4/BACKLOG.md` (§3) |
