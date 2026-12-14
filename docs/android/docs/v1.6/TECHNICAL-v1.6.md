# Day-Guardian (روزبان) v1.6 — Finished Loans, Month Pager — Technical Specification

App version: **1.6.0** (versionCode 10600) · Database version: **6**

This file **adds to** TECHNICAL v1.0–v1.5. Where they differ, this file wins (§12). No design
boards (the existing card and dialog styles are reused). Plan: `docs/v1.6/PLAN-v1.6.md`.
Backlog source: `docs/v1.6/BACKLOG.md` rows B1–B5 (row order). New differences →
`docs/v1.7/BACKLOG.md`.

---

## Contents

1. Scope · 2. Locked decisions · 3. Database v6 · 4. Finished-loan rule · 5. Payment-rule changes ·
6. Finished dialog and card · 7. Home summary pager · 8. Backlog items · 9. Strings ·
10. Versioning, release, test devices · 11. Testing · 12. Changes to earlier rules · 13. Allowed classes

---

## 1. Scope

| # | Change | Source |
|---|---|---|
| N1 | Installment loan finished → dialog / card → user confirms → reminder ends; payments stay in the archive | item 1 |
| N2 | Home summary card becomes a 2-page pager: this month / next month (forecast) | item 2 |
| N3 | Fixed-width Paid button while the ✓ shows (B2) | backlog |
| N4 | Docs: `LocalConfirmFeedback` allowed (B1); list-key rule (B5); phone emulators for gates (B4) | backlog |

Out of scope: more than two pager pages, a month picker on Home, a finish step for non-installment
items, celebration animations beyond the dialog.

---

## 2. Locked decisions

| # | Decision |
|---|---|
| S1 | No new dependency, no new permission; offline guarantee unchanged |
| S2 | DB 5 → 6 is one **manual** migration with the §3 backfill |
| S3 | A loan is finished only when the total is reached **and** nothing is unpaid (§4) |
| S4 | The last installment's arrival no longer switches the reminder off; only the user's confirmation does |
| S5 | Pager pages use `MonthSummary` only (same numbers as the summary screen) |
| S6 | Instrumented gate tests run on phone emulators/devices, never on a watch |
| S7 | v1.5 session rule continues: each phase in a new session; `/compact` or `/clear` per the plan |

---

## 3. Database v6

```sql
ALTER TABLE reminders ADD COLUMN completedAt INTEGER;
UPDATE reminders SET completedAt = updatedAt
 WHERE category = 'INSTALLMENT' AND installmentTotal IS NOT NULL
   AND enabled = 0 AND nextTriggerAt IS NULL
   AND installmentsPaidBefore
       + (SELECT COUNT(*) FROM payments p WHERE p.reminderId = reminders.id AND p.status = 'PAID')
       >= installmentTotal
   AND NOT EXISTS (SELECT 1 FROM payments p
                   WHERE p.reminderId = reminders.id AND p.status = 'UNPAID');
```

`MIGRATION_5_6` with `addMigrations`; version 6; commit `6.json`. Column and enum names must match
the code (`ReminderEntity`, `PaymentEntity`; check stored strings for category/status) — any
difference → follow the code and add a v1.7 backlog row. Domain `Reminder.completedAt: Instant?`.

| ID | v5 data | After migration |
|---|---|---|
| MV601 | installment, total 12, paidBefore 10, PAID rows 11 and 12, enabled 0, next NULL | `completedAt = updatedAt` |
| MV602 | same, but row 12 UNPAID | `completedAt` NULL |
| MV603 | rent reminder, enabled 0 | `completedAt` NULL |
| MV604 | installment still running (enabled 1, next set) | `completedAt` NULL |
| MV605 | every other column, row counts of all tables | unchanged |

---

## 4. Finished-loan rule (`domain/finance/InstallmentCompletion.kt`, pure)

```kotlin
enum class CompletionState { NOT_APPLICABLE, IN_PROGRESS, AWAITING_CONFIRMATION, CONFIRMED }
fun completionState(reminder: Reminder, rows: List<Payment>): CompletionState
```

- NOT_APPLICABLE: not INSTALLMENT, or `installmentTotal == null`.
- CONFIRMED: `completedAt != null`.
- AWAITING_CONFIRMATION: `installmentsPaidBefore + count(PAID rows of this reminder) >= total`
  **and** no UNPAID row of this reminder.
- IN_PROGRESS: otherwise.

| ID | Case | Expected |
|---|---|---|
| IC01 | total 36, paidBefore 10, rows 11–35 PAID, row 36 not created | IN_PROGRESS |
| IC02 | IC01 + row 36 PAID | AWAITING_CONFIRMATION |
| IC03 | total 12, paidBefore edited to 12, row 11 UNPAID | IN_PROGRESS |
| IC04 | IC02 with `completedAt` set | CONFIRMED |
| IC05 | RENT reminder; INSTALLMENT with total null | NOT_APPLICABLE |
| IC06 | total edited from 36 to 30, paidBefore 10, rows 11–30 PAID, none UNPAID | AWAITING_CONFIRMATION |

---

## 5. Payment-rule changes

| Rule | v1.6 |
|---|---|
| v1.1 L04 (last installment row → `nextTriggerAt = null`, `enabled = false`) | `nextTriggerAt = null` only; **`enabled` stays true** |
| Pay result (MarkPaid / due-today pay / alarm / notification) | returns `finishedLoan: Boolean` = this payment moved the reminder from IN_PROGRESS to AWAITING_CONFIRMATION |
| `CompleteInstallments(reminderId)` (new) | one transaction: `completedAt = now`, `enabled = false`, `snoozedUntil = null`, cancel alarms |
| `UndoCompleteInstallments(reminderId)` (new) | `completedAt = null`, `enabled = true` (back to AWAITING_CONFIRMATION) |
| Home visibility | CONFIRMED reminders are never shown; AWAITING_CONFIRMATION shown in the finished section (§6); a financial reminder with `nextTriggerAt == null` is still never shown in «غیرفعال» |

| ID | Case | Expected |
|---|---|---|
| LV9b | new installment reminder, Monthly 31 10:00, total 12, paidBefore 10, fires 1405-07-30 | row 11/12; next 1405-08-30 |
| LV9c | LV9b, fires 1405-08-30 | row 12/12 UNPAID; next NULL; **enabled true**; state IN_PROGRESS |
| LV9d | LV9c, pay row 12 | `finishedLoan = true`; state AWAITING_CONFIRMATION |
| LV9e | LV9d, `CompleteInstallments` | CONFIRMED; enabled false; hidden from Home; rows 11–12 PAID in the archive |
| LV9f | LV9e, undo | AWAITING_CONFIRMATION; finished card back |

---

## 6. Finished dialog and card

### 6.1 Dialog (`ui/components/LoanFinishedDialog`, M3 `AlertDialog`)

Title «همهٔ اقساط پرداخت شد 🎉»; text «<title>: n از N قسط پرداخت شد. یادآور غیرفعال شود؟
پرداخت‌ها در بایگانی می‌مانند.» (n = N = total, Persian digits); confirm «پایان یادآور», dismiss
«بعداً». Dismiss by back/outside = «بعداً».

### 6.2 Flows

| ID | Where | Expected |
|---|---|---|
| FD01 | Home Paid on the final installment | v1.5 ✓ + chime, then the dialog; **no** undo snackbar for this payment |
| FD02 | dialog «پایان یادآور» | `CompleteInstallments`; card leaves Home (animateItem); snackbar «یادآور به پایان رسید» + «بازگردانی» |
| FD03 | FD02 snackbar «بازگردانی» | `UndoCompleteInstallments`; finished card back |
| FD04 | dialog «بعداً» | finished card shown in «اقساط تمام‌شده» |
| FD05 | ringing-notification Paid on the final installment | no dialog; finished card present when Home opens |
| FD06 | financial alarm screen Paid on the final installment | chime after the alarm stops (v1.5), then the dialog; «پایان یادآور»/«بعداً» then close the alarm screen |
| FD07 | finished card «پایان» | same as FD02 |

### 6.3 Finished section and card

Home section order: **«اقساط تمام‌شده»** (only when non-empty) → «معوق» → «امروز» → «پیش‌رو» →
«غیرفعال». Card: M3 `Card` on `secondaryContainer`; category icon with a check badge; title;
line «همهٔ N قسط پرداخت شد»; bank line when present; tonal button «پایان». Key per §8 rule:
`finished:<reminderId>`.

---

## 7. Home summary pager (`ui/home/SummaryPager`)

- `HorizontalPager(rememberPagerState(pageCount = { 2 }))`; page 0 = current Jalali month, page 1 =
  next month; both from `MonthSummary` (v1.1 §6). Layout direction mirrors automatically (RTL:
  swipe left→right for next month). The page index survives rotation and returning to Home.
- Page 0: as the v1.1 card («مانده این ماه، <month>», remaining, progress `paid/total`, overdue chip).
- Page 1: label «پیش‌بینی <month>»; amount = projected total remaining (= total − paid, paid
  normally 0); progress bar; **no** overdue chip (its slot is kept empty so both pages have the
  **same height**).
- Page dots under the card (2 dots, 6 dp, selected `primary`, other `outlineVariant`).
- Tap a page → `Summary(year, month)` of that page.
- Hidden (card and dots) when there are no financial reminders (v1.1 V4).
- Accessibility: page content description «<label>: <amount> تومان مانده»; pager scroll actions
  for TalkBack. v1.5 motion rules apply (progress animates; reduce motion → no animation).

| ID | Fixture F, now 1405-07-25 10:00 | Expected |
|---|---|---|
| HP01 | page 0 | «مانده این ماه، مهر ۱۴۰۵» ۳۵٬۳۵۰٬۰۰۰ · paid ۱۵٬۰۰۰٬۰۰۰ of ۵۰٬۳۵۰٬۰۰۰ · chip «۳ معوق» |
| HP02 | page 1 | «پیش‌بینی آبان ۱۴۰۵» ۲۷٬۷۰۰٬۰۰۰ · paid ۰ of ۲۷٬۷۰۰٬۰۰۰ · no chip |
| HP03 | tap page 1 | `Summary(1405, 8)` opens |
| HP04 | no financial reminders | no card, no dots |
| HP05 | page 0 and page 1 measured height | equal |

---

## 8. Backlog items

- **B2 — fixed-width Paid button.** `PaidButton` keeps the idle label in the layout with alpha 0
  while the ✓ shows (both stacked in one `Box`), so the width never changes.
  PB01 (Compose UI): width before the tap == width while pending.
- **B1 — docs.** `ui/feedback/LocalConfirmFeedback` (CompositionLocal `(View) -> Unit`, provided in
  MainActivity, no-op default) is an allowed class.
- **B5 — list-key rule (all lists, from now on).** Every lazy-list key is `"<kind>:<id>"`
  (e.g. `row:12`, `reminder:12`, `finished:12`, `month:1405-08`) — never a bare id.
- **B4 — test devices.** See §10.

---

## 9. Strings

| Key | Persian | English |
|---|---|---|
| loan_done_title | همهٔ اقساط پرداخت شد 🎉 | All installments paid 🎉 |
| loan_done_text | %1$s: %2$s از %3$s قسط پرداخت شد. یادآور غیرفعال شود؟ پرداخت‌ها در بایگانی می‌مانند. | %1$s: %2$s of %3$s installments paid. Turn off this reminder? Payments stay in the archive. |
| loan_done_confirm | پایان یادآور | End reminder |
| loan_done_later | بعداً | Later |
| section_finished | اقساط تمام‌شده | Finished installments |
| finished_card_line | همهٔ %1$s قسط پرداخت شد | All %1$s installments paid |
| finished_card_button | پایان | End |
| loan_ended | یادآور به پایان رسید | Reminder ended |
| undo | بازگردانی | Undo |
| pager_forecast | پیش‌بینی %s | Forecast %s |
| pager_page_desc | %1$s: %2$s تومان مانده | %1$s: %2$s Toman remaining |
| whats_new_item_1 | پایان اقساط با یک تأیید | Finish a loan with one tap |
| whats_new_item_2 | ورق زدن خلاصهٔ ماه در صفحهٔ اصلی | Swipe the monthly summary on Home |
| whats_new_item_3 | بهبودهای کوچک و پایداری بیشتر | Small improvements and more stability |

Reuse existing keys where identical (e.g. «بازگردانی», «بعداً») instead of duplicating.

---

## 10. Versioning, release, test devices

- `appMinor = "6"` → 1.6.0, versionCode 10600. DB 6. CHANGELOG `## 1.6.0 — <date>`. Mapping →
  `release-archive/1.6.0/`. Permissions = TECHNICAL-v1.4 §14 exactly; never INTERNET; exported list
  unchanged.
- **Test devices (B4):** instrumented tests and manual gate checks run on a **phone** emulator or
  device — at least Pixel-class Android 14 (API 34); ideally also Android 8.0 (API 26) or 10 (API 29).
  A Wear OS emulator is never valid for gates.

---

## 11. Testing

| Area | Tests | Runs |
|---|---|---|
| Migration 5→6 | MV601–MV605 | instrumented, gate |
| Completion rule | IC01–IC06 | JVM |
| Ledger with completion | LV9b–LV9f | JVM |
| Flows | FD01–FD07 (ViewModels; FD01/FD06 dialog with Compose UI) | JVM + instrumented |
| Pager | HP01–HP05 (HP03/HP05 Compose UI) | JVM + instrumented |
| Paid width | PB01 | instrumented |

### 11.1 Manual checklist v1.6 (RELEASE APK, phone)

| ID | Check |
|---|---|
| G1 | Installment with total 2, paid before 1: due → pay on Home → dialog; «پایان یادآور» → gone from Home, payments in the archive; «بازگردانی» → finished card back |
| G2 | Same, «بعداً» → card in «اقساط تمام‌شده»; «پایان» on the card ends it |
| G3 | Pay the final installment from the notification → card waits on Home |
| G4 | Pay the final installment from the alarm screen → chime after the alarm, then the dialog |
| G5 | An overdue earlier installment keeps the loan unfinished until it is paid |
| G6 | Pager: swipe to next month (Persian: left→right), dots follow, tap opens that month's summary; heights equal; English mirrors |
| G7 | Paid button keeps its width while ✓ shows |
| G8 | Upgrade 1.5.0 → 1.6.0 with an already-finished hidden loan → it does **not** reappear; running loans unchanged; What's new once |
| G9 | Release checks (permissions, no INTERNET, v2+v3, exported) + regression M1, M3, F4–F7, V1, X2, Z1, Z8, Q2, Q6 |

---

## 12. Changes to earlier rules

| Earlier rule | v1.6 |
|---|---|
| v1.1 §4.1 L04 | §5 (no automatic switch-off) |
| v1.1 §4.2 Home sections | plus «اقساط تمام‌شده» first (§6.3) |
| v1.1 §6.1 Home summary card | pager of two pages (§7) |
| v1.5 §6.2 Paid button | fixed width (§8 B2); final installment → dialog instead of undo snackbar (§6.2) |
| v1.4 §3 DB 5 | DB 6 (§3) |
| All lists | key rule `"<kind>:<id>"` (§8 B5) |
| Test environment | phone devices only (§10) |
| Backlog target | `docs/v1.7/BACKLOG.md` |

---

## 13. Allowed classes

Added: `domain/finance/InstallmentCompletion` · `domain/usecase/CompleteInstallments`,
`UndoCompleteInstallments` · `data/db/MIGRATION_5_6` · `ui/components/LoanFinishedDialog` ·
`ui/home/FinishedSection` (card + section) · `ui/home/SummaryPager` ·
`ui/feedback/LocalConfirmFeedback` (B1, existing).
