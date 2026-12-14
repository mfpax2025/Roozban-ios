# Day-Guardian (روزبان) v1.1 — Financial Reminders — Technical Specification

App version: **1.1.0** (versionCode 10100) · Database version: **2**

This file **adds to** `docs/TECHNICAL.md` (v1.0). Everything in v1.0 still holds unless §16 of
this file says it is changed. Design: `docs/v1.1/design/`. Plan: `docs/v1.1/PLAN-v1.1.md`.

---

## Contents

1. Scope
2. Locked decisions
3. Domain model additions
4. Payment ledger
5. Day-before notice
6. Month summary
7. Archive and report
8. Amounts and identifiers
9. Database v2
10. Alarm pipeline changes
11. UI
12. Strings
13. Versioning
14. Testing
15. Allowed classes added
16. Changes to v1.0 rules

---

## 1. Scope

| # | Feature |
|---|---|
| 1 | Financial reminders: switch «یادآور مالی», category (قسط، چک، اجاره، هزینه عمومی), amount in Toman, category fields |
| 2 | «پرداخت شد» / «وصول شد» per due date; paid entries go to the archive; undo |
| 3 | Overdue: unpaid after the due day → red, section «معوق», «n روز تأخیر» |
| 4 | Month summary: card on Home + screen (this month / next month, categories, received checks, list) |
| 5 | Archive and report: month range + category filters, totals, share as text |
| 6 | Versioning: Room v1 → v2 AutoMigration, 1.1.0, CHANGELOG, What's new |
| 7 | Day-before notice at the same time of day, for financial non-daily items, global switch |

**Out of scope:** PDF/Excel export, income beyond received checks, budgets/charts, notice times other
than one day and per-item notice settings, repeated overdue alerts, currencies other than Toman.

---

## 2. Locked decisions

| # | Decision |
|---|---|
| E1 | Amounts are `Long` **Toman**. Never `Int`, `Float` or `Double` |
| E2 | A **payment ledger** (`payments` table): one row per financial due date once it is due or paid early |
| E3 | PAID rows are snapshots and are **never deleted** by deleting or editing a reminder |
| E4 | Overdue = UNPAID row whose `dueEpochDay < today`. Due day itself is «سررسید امروز», not red |
| E5 | Received checks are never expenses; they have their own line and the label «وصول شد / وصول‌شده» |
| E6 | Disabled reminders add no projections; their existing UNPAID rows still count |
| E7 | Day-before notice = second system alarm per reminder (`ACTION_PRE_NOTICE`), own channel |
| E8 | Archive is grouped and filtered by **due month** |
| E9 | One AutoMigration 1 → 2; destructive migration forbidden |
| E10 | Design corrections V1–V4 in `docs/v1.1/design/design-corrections-v1.1.md` are binding |

---

## 3. Domain model additions

```kotlin
enum class FinCategory { INSTALLMENT, CHECK, RENT, GENERAL }
enum class CheckDirection { ISSUED, RECEIVED }

data class Finance(
    val category: FinCategory,
    val amount: Long,                    // Toman, 1..999_999_999_999
    val bank: String = "",               // installment lender or check bank
    val installmentTotal: Int? = null,   // INSTALLMENT only, 1..999
    val installmentsPaidBefore: Int = 0, // INSTALLMENT only (V1), 0..total-1
    val checkDirection: CheckDirection? = null,  // CHECK only, required
    val checkNumber: String = "",        // CHECK only, digits, ≤ 20
    val sayadId: String = "",            // CHECK only, exactly 16 Latin digits
    val counterparty: String = "",       // CHECK: payee (ISSUED) or payer (RECEIVED)
)

// Reminder gains:  val finance: Finance? = null,  val preNoticeSentFor: Instant? = null

enum class PaymentStatus { UNPAID, PAID }

data class Payment(
    val id: Long, val reminderId: Long,
    val dueAt: Instant, val dueEpochDay: Long,
    val status: PaymentStatus, val paidAt: Instant?,
    // snapshot at creation time:
    val title: String, val category: FinCategory, val checkDirection: CheckDirection?,
    val amount: Long, val installmentNumber: Int?, val installmentTotal: Int?,
)
```

`isExpense(category, direction) = !(category == CHECK && direction == RECEIVED)`.

---

## 4. Payment ledger

### 4.1 Rules

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #3

> ⚠ v1.3: superseded — see docs/v1.3/TECHNICAL-v1.3.md §8 (B4: L09 is not offered when the reminder no longer exists)

`now` from the Clock; `today` = local epoch day of `now`. All writes that change a reminder and its
rows happen in **one Room transaction** (`withTransaction`).

| ID | Event | Effect |
|---|---|---|
| L01 | Due alarm fires, financial (regular occurrence, §v1.0 6.4) | `MaterializeDue`: insert UNPAID row for `dueAt = nextTriggerAt` (insert-or-ignore on `(reminderId, dueEpochDay)`), then advance as in v1.0 |
| L02 | Snooze fire of a financial reminder | no new row |
| L03 | Installment number | `installmentsPaidBefore + rowsCountForReminder + 1` at the moment the row is created |
| L04 | Installment total reached (row number == total) | after creating that row: `nextTriggerAt = null`, `enabled = false` |
| L05 | «پرداخت شد» on an UNPAID row (Home card, alarm, ringing notification) | `status = PAID`, `paidAt = now` |
| L06 | «پرداخت شد» on an **upcoming** card or from the day-before notice (pay early) | insert PAID row for `dueAt = nextTriggerAt`; `nextTriggerAt = next(rule, nextTriggerAt)` (or null for Once / last installment, then `enabled = false`); `snoozedUntil = null`; reschedule due alarm and notice |
| L07 | Undo of L05 | `status = UNPAID`, `paidAt = null` |
| L08 | Undo of L06 | delete the row; `nextTriggerAt = row.dueAt`; `enabled = true`; reschedule |
| L09 | Archive «علامت پرداخت‌نشده» | if `row.dueEpochDay ≤ today` → L07; else if the reminder exists → L08; else delete the row |
| L10 | Delete reminder | delete its UNPAID rows; keep PAID rows; undo restores the reminder and its UNPAID rows |
| L11 | Edit financial fields | applies to future rows only; existing rows keep their snapshot |
| L12 | Turn «یادآور مالی» off with UNPAID rows | confirm dialog; on confirm delete UNPAID rows, keep PAID rows |
| L13 | `RescheduleAll` with `nextTriggerAt < now` on a financial reminder | loop: L01 for each missed due (max 24 per reminder), then schedule |
| L14 | Paid from the alarm | target = latest UNPAID row of that reminder with `dueAt ≤ now`; none → no-op |
| L15 | Pay-early guard | L06 runs only if `reminder.nextTriggerAt == dueAt` sent by the caller (stale notification → no-op) |

### 4.2 Home visibility

| Section | Content |
|---|---|
| «معوق» | UNPAID rows with `dueEpochDay < today`, oldest first, «n روز تأخیر» = `today − dueEpochDay` |
| «امروز» | UNPAID rows due today + enabled reminders whose effective trigger is today (v1.0) |
| «پیش‌رو» | enabled reminders with a later effective trigger (v1.0) |
| «غیرفعال» | disabled reminders; a **financial** one only if `nextTriggerAt != null` (completed financial items are not shown) |

A recurring reminder can appear in «معوق» (its unpaid rows) and in «پیش‌رو» (its next due date).
Overdue count on the summary card = number of rows in «معوق».

### 4.3 Test vectors — fixed truth

`now` = 1405-07-25 10:00 `Asia/Tehran`. Fixture F (used again in §6 and §7):

| Ref | Reminder | Rule | Finance | State at `now` |
|---|---|---|---|---|
| R1 | اجاره خانه | Monthly 1, 09:00 | RENT 15,000,000 | next 1405-08-01 09:00 |
| R2 | قسط بانک ملت | Monthly 31, 10:00 | INSTALLMENT 4,200,000, total 36, paidBefore 10, bank «بانک ملت» | next 1405-07-30 10:00 |
| R3 | قسط وام مسکن | Monthly 20, 09:00 | INSTALLMENT 8,500,000, total 60, paidBefore 5, bank «بانک مسکن» | next 1405-08-20 09:00 |
| R4 | چک خرید یخچال | Once 1405-07-23 09:00 | CHECK ISSUED 22,000,000, «بانک سامان», no. 742118, Sayad 1234567890123456 | next null, enabled false |
| R5 | قبض برق | Once 1405-07-25 12:00 | GENERAL 650,000 | next 1405-07-25 12:00 |
| R6 | چک آقای رضایی | Once 1405-08-05 10:00 | CHECK RECEIVED 18,000,000 | next 1405-08-05 10:00 |
| R7 | قبض گاز | Once 1405-06-18 09:00 | GENERAL 420,000 | next null, enabled false |
| R8 | قرص فشار خون | Daily 08:00 | — | non-financial, next 1405-07-26 08:00 |

| Row | Reminder | Due | Status | Paid | No. |
|---|---|---|---|---|---|
| P1 | R1 | 1405-06-01 09:00 | PAID | 1405-06-02 11:00 | — |
| P2 | R1 | 1405-07-01 09:00 | PAID | 1405-07-01 09:30 | — |
| P3 | R2 | 1405-06-31 10:00 | PAID | 1405-06-31 10:15 | 11/36 |
| P4 | R3 | 1405-06-20 09:00 | UNPAID | — | 6/60 |
| P5 | R3 | 1405-07-20 09:00 | UNPAID | — | 7/60 |
| P6 | R4 | 1405-07-23 09:00 | UNPAID | — | — |
| P7 | R7 | 1405-06-18 09:00 | PAID | 1405-06-18 12:00 | — |

| ID | Action on fixture F | Expected |
|---|---|---|
| LV1 | Home sections | «معوق»: P4 (36 روز), P5 (5 روز), P6 (2 روز) · «امروز»: R5 12:00 · «پیش‌رو»: R8 (07-26 08:00), R2, R1, R6, R3 · R4 and R7 not shown |
| LV2 | Pay P6 (L05) | P6 PAID at now; R4 unchanged; «معوق» = P4, P5 |
| LV3 | Pay early R1 (L06, dueAt 1405-08-01 09:00) | new PAID row 1405-08-01; R1 next = 1405-09-01 09:00 |
| LV4 | Undo LV3 (L08) | row deleted; R1 next = 1405-08-01 09:00 |
| LV5 | R2 fires at 1405-07-30 10:00 (L01) | UNPAID row 12/36 due 1405-07-30; R2 next = 1405-08-30 10:00 |
| LV6 | Delete R3 (L10) | P4, P5 deleted; no PAID rows of R3 exist; undo restores R3 + P4 + P5 |
| LV7 | Archive unmark P2 (L09, due ≤ today) | P2 UNPAID → appears in «معوق» (24 روز) |
| LV8 | Phone off from 1405-07-29 to 1405-09-02 10:00, then RescheduleAll on R2 | rows 12/36 (07-30) and 13/36 (08-30) UNPAID; next = 1405-09-30 10:00 |
| LV9 | New installment reminder (no rows), Monthly 31 10:00, total 12, paidBefore 10, fires 1405-07-30 | row 11/12, next 1405-08-30; firing 1405-08-30 → row 12/12, next null, enabled false, hidden from «غیرفعال» |
| LV10 | Pay early with stale `dueAt` (≠ next) | no-op (L15) |

---

## 5. Day-before notice

### 5.1 Rules

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #3

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #14

`noticeAt = (nextTriggerAt at zone).minusDays(1)` (same local time). Scheduled only when **all** hold:
financial, frequency ≠ DAILY, enabled, setting `pre_notice_enabled`, `noticeAt > now`,
and `preNoticeSentFor != nextTriggerAt`.

- Scheduled by `AndroidAlarmScheduler` with `setExactAndAllowWhileIdle(RTC_WAKEUP, …)` (fallback
  `setAndAllowWhileIdle`), PendingIntent broadcast to `PreNoticeReceiver`, action
  `ACTION_PRE_NOTICE`, request code `id.toInt()`.
- `PreNoticeReceiver` (`goAsync`): reload reminder; if the rules still hold for the same
  `nextTriggerAt`, post the notice and set `preNoticeSentFor = nextTriggerAt`.
- `RescheduleAll`: if `noticeAt ≤ now < nextTriggerAt` and not yet sent → post it now.
- Every place that schedules the due alarm also schedules or cancels the notice. Disabling,
  deleting, paying early, switching the setting off → cancel.

### 5.2 Notification

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #4

Channel `payment_due` («سررسید پرداخت» / "Payment due"), `IMPORTANCE_DEFAULT`, default sound.
Id `20_000 + id.toInt()`. Tap → MainActivity.

| Kind | Title | Text | Action |
|---|---|---|---|
| expense | «فردا سررسید: اجاره خانه» | «۱۵٬۰۰۰٬۰۰۰ تومان · جمعه ۱ آبان، ۰۹:۰۰» | «پرداخت شد» |
| received check | «فردا سررسید چک دریافتی: چک آقای رضایی» | «۱۸٬۰۰۰٬۰۰۰ تومان · سه‌شنبه ۵ آبان، ۱۰:۰۰» | «وصول شد» |

English: "Due tomorrow: …", "Received check due tomorrow: …", actions "Paid" / "Collected".
The action → `PaymentActionReceiver` (`ACTION_PAY_EARLY`, extras id + dueAt millis) → L06/L15,
then cancels the notice notification.

### 5.3 Test vectors — fixed truth (`now` = 1405-07-25 10:00)

| ID | Case | Expected noticeAt |
|---|---|---|
| PN01 | R1, next 1405-08-01 09:00 | 1405-07-30 09:00 (Thu) |
| PN02 | R2, next 1405-07-30 10:00 | 1405-07-29 10:00 (Wed) |
| PN03 | R5, next today 12:00 | none (1405-07-24 12:00 is past) |
| PN04 | Daily financial 21:00 | none (DAILY) |
| PN05 | R6, next 1405-08-05 10:00 | 1405-08-04 10:00 (Mon), received-check wording |
| PN06 | R1 with setting off | none |
| PN07 | R1 disabled | none |
| PN08 | R1 after pay early (next 1405-09-01 09:00) | 1405-08-30 09:00 (Sat) |
| PN09 | Reboot at 1405-07-29 10:30, R2 not sent | sent immediately |
| PN10 | Reboot at 1405-07-30 10:30, R2 | none; L13 creates the row |
| PN11 | Weekly financial Sat 18:00, next 1405-07-25 18:00 | none (1405-07-24 18:00 is past) |
| PN12 | `preNoticeSentFor == nextTriggerAt` | none (already sent) |

---

## 6. Month summary

### 6.1 Algorithm (`domain/finance/MonthSummary.kt`, pure)

Input: Jalali month `(y, m)`, reminders, all rows, `now` (zone from Clock).
`monthStart` / `monthEnd` = first / last local day of that Jalali month.

1. **Rows in month:** every row with `dueEpochDay` in the month.
2. **Projections:** for each **enabled financial** reminder with `nextTriggerAt != null`:
   `Occurrences.between(rule, time, from = nextTriggerAt, to = monthEnd 23:59)` (inclusive of
   `nextTriggerAt`), limited by the remaining installments
   (`total − paidBefore − rowsCount`), skipping a date that already has a row. The k-th projection
   of an installment gets number `paidBefore + rowsCount + k`.
3. **Item status:** PAID row → PAID; UNPAID row → OVERDUE (`dueEpochDay < today`) or DUE_TODAY;
   projection → DUE_TODAY if today else UPCOMING.
4. **Expense items** = items with `isExpense`. Received-check items go to `received`.
5. `total` = Σ expense amounts · `paid` = Σ PAID expense · `remaining = total − paid` ·
   `overdueThisMonth` = Σ OVERDUE expense · `byCategory` = Σ expense per category (all four keys,
   0 allowed) · `receivedTotal` = Σ received items.
6. `carriedOverdue` = Σ UNPAID expense rows with `dueEpochDay < monthStart` — **only** when the
   month contains today; for any other month it is `null` (shown as «—»).
7. Items sorted by due time.

`Occurrences.between` iterates `NextOccurrence.next` starting from `from − 1 minute`, max 62 items.

### 6.2 Test vectors on fixture F — fixed truth

| Field | Mehr 1405 | Aban 1405 |
|---|---|---|
| total | 50,350,000 | 27,700,000 |
| paid | 15,000,000 | 0 |
| remaining | 35,350,000 | 27,700,000 |
| overdueThisMonth | 30,500,000 | 0 |
| carriedOverdue | 8,500,000 | null |
| INSTALLMENT | 12,700,000 | 12,700,000 |
| CHECK | 22,000,000 | 0 |
| RENT | 15,000,000 | 15,000,000 |
| GENERAL | 650,000 | 0 |
| receivedTotal | 0 | 18,000,000 |
| items | P2 PAID 07-01 · P5 OVERDUE 07-20 · P6 OVERDUE 07-23 · R5 DUE_TODAY 07-25 · R2 UPCOMING 07-30 (12/36) | R1 08-01 · R6 08-05 (received) · R3 08-20 (8/60) · R2 08-30 (13/36), all UPCOMING |

Home card on F: «مانده این ماه، مهر ۱۴۰۵» 35,350,000 · progress 15,000,000 of 50,350,000 · «۳ معوق».
More required cases: empty month; a disabled financial reminder (no projection, its UNPAID row still
counted); pay-early row inside the month counted once; installment total stops projections.

---

## 7. Archive and report

### 7.1 Report (`domain/finance/ArchiveReport.kt`, pure)

Input: from/to Jalali month (inclusive), category set (empty = all), PAID rows.
Rows filtered by `dueEpochDay` in range and category. Output: months newest first, each with its
expense total and rows (newest due first); totals: `total` (expense), `count` (expense rows),
`lateCount` (`paidEpochDay > dueEpochDay`), `byCategory`, `receivedTotal` + `receivedCount`.
Months with no rows are still listed («پرداختی ثبت نشده»).

Fixture F, Mordad–Mehr 1405, all categories: total 34,620,000 · count 4 · late 1 ·
Mehr 15,000,000 · Shahrivar 19,620,000 · Mordad 0 · RENT 30,000,000 · INSTALLMENT 4,200,000 ·
GENERAL 420,000 · CHECK 0 · received 0. Filter CHECK only → empty state.

### 7.2 Share text (Persian; English mirrors it)

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #16

```
گزارش پرداخت‌های روزبان
از مرداد ۱۴۰۵ تا مهر ۱۴۰۵ · همهٔ دسته‌ها
جمع پرداخت‌شده: ۳۴٬۶۲۰٬۰۰۰ تومان (۴ پرداخت، ۱ با تأخیر)

مهر ۱۴۰۵ — ۱۵٬۰۰۰٬۰۰۰ تومان
• اجاره خانه — ۱۵٬۰۰۰٬۰۰۰ — سررسید ۱ مهر، پرداخت ۱ مهر

شهریور ۱۴۰۵ — ۱۹٬۶۲۰٬۰۰۰ تومان
• قسط بانک ملت (۱۱ از ۳۶) — ۴٬۲۰۰٬۰۰۰ — سررسید ۳۱ شهریور، پرداخت ۳۱ شهریور
• قبض گاز — ۴۲۰٬۰۰۰ — سررسید ۱۸ شهریور، پرداخت ۱۸ شهریور
• اجاره خانه — ۱۵٬۰۰۰٬۰۰۰ — سررسید ۱ شهریور، پرداخت ۲ شهریور (۱ روز تأخیر)

مرداد ۱۴۰۵ — پرداختی ثبت نشده
```

If `receivedCount > 0`, a line after the total: «چک‌های وصول‌شده: ۱۸٬۰۰۰٬۰۰۰ تومان (۱ چک)».
Category filter text: «همهٔ دسته‌ها» or the chosen names joined by «، ». Sent with `ACTION_SEND`
`text/plain` through `Intent.createChooser`. The text builder is pure and tested.

---

## 8. Amounts and identifiers

### 8.1 `core/format/AmountText.kt` (pure)

- `group(amount, persian)`: «۵۰٬۳۵۰٬۰۰۰» (U+066C) / "50,350,000".
- `words(amount, persian)`: parts billion/million/thousand/units, zero parts omitted, joined by
  « و » / " ", suffix «تومان» / "Toman". Digits localized.
- `parse(input)`: accepts Persian and Latin digits and separators, returns `Long?`; more than 12
  digits or no digits → null.

| Amount | Persian words | English words |
|---|---|---|
| 999 | ۹۹۹ تومان | 999 Toman |
| 1,500 | ۱ هزار و ۵۰۰ تومان | 1 thousand 500 Toman |
| 650,000 | ۶۵۰ هزار تومان | 650 thousand Toman |
| 4,200,000 | ۴ میلیون و ۲۰۰ هزار تومان | 4 million 200 thousand Toman |
| 15,000,000 | ۱۵ میلیون تومان | 15 million Toman |
| 1,000,000,000 | ۱ میلیارد تومان | 1 billion Toman |
| 2,350,000,500 | ۲ میلیارد و ۳۵۰ میلیون و ۵۰۰ تومان | 2 billion 350 million 500 Toman |
| 999,999,999,999 | ۹۹۹ میلیارد و ۹۹۹ میلیون و ۹۹۹ هزار و ۹۹۹ تومان | 999 billion 999 million 999 thousand 999 Toman |

### 8.2 Validation (editor, financial on)

| Field | Rule | Error string |
|---|---|---|
| amount | 1 … 999,999,999,999 | «مبلغ را وارد کنید» |
| installmentTotal | empty or 1 … 999 | «تعداد اقساط نامعتبر است» |
| installmentsPaidBefore | 0 … total − 1 (if total set), else 0 … 998 | «تعداد پرداخت‌شده باید کمتر از تعداد کل باشد» |
| checkDirection | required for CHECK | — (default ISSUED) |
| checkNumber | empty or digits ≤ 20 | «شمارهٔ چک فقط رقم است» |
| sayadId | empty or exactly 16 digits; stored Latin, shown «۱۲۳۴ ۵۶۷۸ ۹۰۱۲ ۳۴۵۶» | «شناسهٔ صیادی باید ۱۶ رقم باشد» |

Strings marked in the design are copied from the HTML; the others above are new (§12).

---

## 9. Database v2

`AppDatabase(version = 2, autoMigrations = [AutoMigration(from = 1, to = 2)])`.
Commit `app/schemas/.../2.json`.

### 9.1 `reminders` — new columns

| Column | Type | Default |
|---|---|---|
| category | TEXT NULL | null (= non-financial) |
| amount | INTEGER NULL | null |
| bank | TEXT NULL | null |
| installmentTotal | INTEGER NULL | null |
| installmentsPaidBefore | INTEGER NOT NULL | `@ColumnInfo(defaultValue = "0")` |
| checkDirection | TEXT NULL | null |
| checkNumber | TEXT NULL | null |
| sayadId | TEXT NULL | null |
| counterparty | TEXT NULL | null |
| preNoticeSentFor | INTEGER NULL | null |

Enum values are stored as strings (same rule as `frequency`).

### 9.2 `payments`

```kotlin
@Entity(tableName = "payments",
    indices = [Index(value = ["reminderId", "dueEpochDay"], unique = true),
               Index(value = ["status", "dueEpochDay"])])
data class PaymentEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val reminderId: Long,            // no foreign key: PAID rows outlive the reminder
    val dueAt: Long, val dueEpochDay: Long,
    val status: String, val paidAt: Long?,
    val title: String, val category: String, val checkDirection: String?,
    val amount: Long, val installmentNumber: Int?, val installmentTotal: Int?,
)
```

### 9.3 `PaymentDao`

`observeUnpaid(): Flow` · `observeDueBetween(fromDay, toDay): Flow` ·
`observePaidDueBetween(fromDay, toDay): Flow` · `countForReminder(id)` ·
`latestUnpaidForReminder(id, nowMillis)` · `insertOrIgnore(row): Long` · `update(row)` ·
`deleteById(id)` · `deleteUnpaidForReminder(id)` · `unpaidForReminder(id)`.

Repository: `PaymentRepository` (interface, for fakes) + `RoomPaymentRepository`. Ledger use cases
receive a `LedgerTransaction` function (`suspend (suspend () -> Unit) -> Unit`) bound to
`db.withTransaction` in production and to a direct call in tests.

### 9.4 Migration test (instrumented)

Create schema 1 with: a Once, a Daily, a Weekly (mask), a Monthly, a snoozed and a disabled
reminder → migrate to 2 → every column of v1 unchanged, `category` null, `installmentsPaidBefore`
0, `payments` exists and is empty, `validateDroppedTables = true`.

---

## 10. Alarm pipeline changes

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #4

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #13

| Item | Change |
|---|---|
| `OnAlarmFired` | for a financial regular fire, call `MaterializeDue` before advancing (L01, L03, L04) |
| `RescheduleAll` | L13 + notice catch-up (§5.1) |
| `AndroidAlarmScheduler` | `schedule(reminder)` sets/cancels both the due alarm and the notice; `cancel(id)` cancels both. The due-alarm intent gets the explicit action `ACTION_FIRE` (added if the v1.0 intent has none) so it never matches `ACTION_PRE_NOTICE` |
| Ringing service | new `ACTION_PAID(id)` → L14 + L05 → stop ringing (same as dismiss) |
| Ringing notification | financial items get a third action «پرداخت شد» / «وصول شد» → `ACTION_PAID` |
| New receivers | `PreNoticeReceiver`, `PaymentActionReceiver` (exported=false, `@AndroidEntryPoint`, `goAsync`) |
| New channel | `payment_due` (§5.2) |
| Notification ids | ringing 1 · missed `10_000 + id` · notice `20_000 + id` |
| `SystemEventsReceiver` | unchanged (calls RescheduleAll) |
| Setting switch | changing `pre_notice_enabled` → RescheduleAll |

---

## 11. UI

Design boards: `docs/v1.1/design/README.md`. Corrections: `design-corrections-v1.1.md`.

| Screen | Boards | Notes |
|---|---|---|
| Home v1.1 | 50–55 | Archive icon in the top bar; `SummaryCard` (hidden if no financial reminders, V4); «معوق» section; `FinancialCard`; undo snackbar «پرداخت ثبت شد — بازگردانی» |
| Financial card | 56–57 | States: upcoming (outlined Paid), due today (filled Paid + «سررسید امروز»), overdue (`overdueContainer` + 1 dp error outline, red amount/date, filled Paid, «n روز تأخیر»), installment line «قسط n از N، bank», issued check, received check («وصول شد»), paid (archive row), disabled (no Paid button) |
| Editor financial | 60–69 | «یادآور مالی» switch, category segmented, `AmountField` (live grouping + words helper), category fields, **V1 field** «اقساط پرداخت‌شده تا امروز — اختیاری» after the total, preview lines «زنگ بعدی» + «یادآوری پیش از سررسید» (or «ندارد — کمتر از یک روز تا سررسید»; for DAILY «ندارد — یادآور روزانه»), errors, L12 dialog |
| Alarm financial | 70–71 | V3: filled «پرداخت شد»/«وصول شد», tonal «تعویق…», outlined LongPressButton «بستن زنگ» with permanent hint; amount line + category chip. Non-financial alarm unchanged |
| Summary | 80–87 | Routes `Summary(year, month)`; segmented «این ماه · مهر ۱۴۰۵» / «ماه بعد · آبان ۱۴۰۵»; totals card; received-checks card; category bars; payments list; empty state |
| Archive | 90–95 | Route `Archive`; range field opens a month-range picker (two Jalali month selectors in a dialog, standard M3); category chips in a horizontal scroll (V4); totals; month groups; row overflow «علامت پرداخت‌نشده»; «اشتراک‌گذاری»; empty state |
| Settings | none | New switch row «یادآوری یک روز قبل از سررسید» in the notifications group |

New token: `overdueContainer` light **#FFEDEA**, dark **#33191A** (contrast: error text 5.71 / 9.55,
onSurface 15.1 / 12.62). Add to `Color.kt` as an extended color (CompositionLocal
`LocalExtendedColors`), not a Material role. Category icons (`ic_cat_installment`, `ic_cat_check`,
`ic_cat_rent`, `ic_cat_general`, `ic_archive`, `ic_share`, `ic_wallet`, `ic_received`) are vector
drawables from the design SVG paths.

---

## 12. Strings

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #16

> ⚠ v1.3: superseded — see docs/v1.3/TECHNICAL-v1.3.md §11 (B9)

Copy every string that appears in the v1.1 design HTML. New strings not in the design:

| Key | Persian | English |
|---|---|---|
| fin_paid_before | اقساط پرداخت‌شده تا امروز — اختیاری | Installments already paid — optional |
| fin_err_paid_before | تعداد پرداخت‌شده باید کمتر از تعداد کل باشد | Must be less than the total |
| fin_err_total | تعداد اقساط نامعتبر است | Invalid number of installments |
| fin_err_check_no | شمارهٔ چک فقط رقم است | Check number must be digits |
| fin_off_title | یادآور مالی خاموش شود؟ | Turn off financial reminder? |
| fin_off_text | پرداخت‌های پرداخت‌نشدهٔ این یادآور حذف می‌شوند. پرداخت‌های انجام‌شده در بایگانی می‌مانند. | Unpaid payments of this reminder will be deleted. Paid ones stay in the archive. |
| notice_channel | سررسید پرداخت | Payment due |
| notice_title | فردا سررسید: %s | Due tomorrow: %s |
| notice_title_received | فردا سررسید چک دریافتی: %s | Received check due tomorrow: %s |
| notice_none_daily | ندارد — یادآور روزانه | None — daily reminder |
| settings_pre_notice | یادآوری یک روز قبل از سررسید | Remind one day before due |
| settings_pre_notice_sub | برای قسط، چک، اجاره و هزینه‌ها | For installments, checks, rent and expenses |
| archive_received | وصول‌شده | Collected |
| report_title | گزارش پرداخت‌های روزبان | Day-Guardian payment report |
| collected | وصول شد | Collected |
| whatsnew_110 | (three short lines: یادآور مالی و خلاصهٔ ماه · پرداخت شد و بایگانی · یادآوری یک روز قبل) | (same in English) |

Category names: قسط / Installment, چک / Check, اجاره / Rent, هزینه عمومی / General expense.
Check direction: صادره / Issued, دریافتی / Received. Amount unit: تومان / Toman.

---

## 13. Versioning

> ⚠ v1.3: superseded — see docs/v1.3/TECHNICAL-v1.3.md §11 (B9)

`appMinor = "1"` → 1.1.0, versionCode 10100. CHANGELOG `## 1.1.0 — <date>` listing features 1–7.
What's new dialog shows `whatsnew_110` once after the update from 1.0.0. Room version 2 (§9).

---

## 14. Testing

| Area | Tests | Runs |
|---|---|---|
| AmountText | §8.1 table, parse cases (Persian digits, separators, 13 digits → null) | JVM |
| Ledger use cases | L01–L15 + LV1–LV10 with fakes and fixed Clock | JVM |
| Notice rules | PN01–PN12 (pure `PreNoticeRule.noticeAt(...)`) | JVM |
| Occurrences / MonthSummary | §6.2 table + required extra cases | JVM |
| ArchiveReport + share text | §7.1 numbers, §7.2 text exactly, received line | JVM |
| Validation | §8.2 every rule | JVM |
| ViewModels | Home v1.1 sections, Summary, Archive, Editor financial (Turbine) | JVM |
| Migration 1→2 | §9.4 | instrumented, gate |
| PaymentDao | unique index, unpaid/paid queries | instrumented, gate |

### 14.1 Manual checklist v1.1

| ID | Check |
|---|---|
| F1 | Upgrade: install the 1.0.0 build with reminders → install 1.1.0 → every reminder kept, non-financial, What's new shown once |
| F2 | Rent due tomorrow at T → notice arrives today at T; Settings switch off → no notice |
| F3 | «پرداخت شد» on the notice → card moves to next month, no alarm at T tomorrow |
| F4 | Let a due alarm ring and ignore it; next day the card is red in «معوق», «۱ روز تأخیر» |
| F5 | «پرداخت شد» on the alarm → ringing stops, row in archive; undo from Home works |
| F6 | Archive «علامت پرداخت‌نشده» → row back in «معوق» |
| F7 | Summary this month and next month match a hand sum; received check only on its own line |
| F8 | Delete a reminder with paid rows → archive keeps them |
| F9 | Reboot inside the notice window → notice after unlock |
| F10 | Share report → text matches §7.2 shape in Persian and English |
| F11 | Installment with total 2, paidBefore 1 → one row, then the reminder completes and disappears |
| F12 | Dark mode: overdue cards and summary readable; RTL/LTR both correct |

---

## 15. Allowed classes added

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #11

`domain/model`: Finance, FinCategory, CheckDirection, Payment, PaymentStatus ·
`domain/finance`: Occurrences, MonthSummary (+ its result data classes), ArchiveReport, ReportText,
PreNoticeRule · `domain/repository`: PaymentRepository · `domain/usecase`: MaterializeDue, MarkPaid,
PayEarly, UndoPaid, MarkUnpaid · `core/format`: AmountText ·
`data/db`: PaymentEntity, PaymentDao · `data/repository`: RoomPaymentRepository ·
`alarm`: PreNoticeReceiver, PaymentActionReceiver ·
`ui/components`: FinancialCard, AmountField, SummaryCard, MonthRangeDialog ·
`ui/summary`: SummaryScreen, SummaryViewModel · `ui/archive`: ArchiveScreen, ArchiveViewModel ·
`ui/editor`: FinanceSection (split of EditorScreen) · `ui/theme`: ExtendedColors.
Interfaces: only `PaymentRepository` is new.

---

## 16. Changes to v1.0 rules

| v1.0 | v1.1 |
|---|---|
| TECHNICAL §6.4 / SKILL rule 11: at most one pending system alarm per reminder | one **due** alarm at `effectiveTrigger` **plus** at most one **notice** alarm (§5) |
| §6.4 "Once, no pending alarm → disabled" shows it in «غیرفعال» | still disabled, but a financial one is hidden from «غیرفعال» (§4.2) |
| §6.4 "Delete" | plus L10 (UNPAID rows deleted, PAID kept) |
| §7.1 database version 1 | version 2 (§9) |
| §8.1 notification ids / channels | plus `payment_due`, id `20_000 + id` |
| §11.1 colors | plus extended `overdueContainer` |
| §10.2 alarm screen | financial variant per V3; non-financial unchanged |
