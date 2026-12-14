# Day-Guardian (روزبان) — Implementation Plan v1.1.0 — Financial Reminders

21 phases in 6 groups. One phase = one Claude Code session. A gate closes every group.

`docs/v1.1/TECHNICAL-v1.1.md` = what to build (adds to `docs/TECHNICAL.md`) ·
`.claude/skills/day-guardian/SKILL.md` = how to work ·
`docs/v1.1/design/` = what it looks like (PNG = target, HTML = exact values, corrections = overrides).

---

## Before you start (for you)

1. **v1.0 must be finished:** every row of `docs/PLAN.md` is `done`, including Gate G.
2. **Keep the 1.0.0 APK.** Copy `app/build/outputs/apk/release/app-release.apk` (or the debug APK)
   to a safe folder as `roozban-1.0.0.apk`. Gate M installs it first to test the upgrade (F1).
3. Run phases exactly as in v1.0: pick the model (`/model opus` or `/model sonnet`), paste the
   phase's **Prompt**, wait for `Done:` or `ERROR:`, `/clear`, next phase. At a gate: do the
   checks, then send `Gate X passed.` with the next prompt. Same failure rule: twice on Sonnet →
   once on Opus.

Commits are `Phase 1.1-NN — <title>`. Every phase ≤ 200 lines of production Kotlin. 8 Opus · 13 Sonnet.

---

## Status

Claude Code updates only the **Status** column.

| # | Phase | Group | Model | Est. LOC | Status |
|---|---|---|---|---|---|
| 1.1-01 | Finance model & AmountText | H | Sonnet | 140 | done — 123 LOC |
| 1.1-02 | Database v2 & migration | H | Opus | 170 | done |
| 1.1-03 | Payment repository & notice setting | H | Sonnet | 120 | done — 115 LOC |
| — | **Gate H — Money foundation** | | | | done |
| 1.1-04 | Ledger lifecycle: materialize, delete, reschedule | I | Opus | 170 | done — 249 LOC, over-budget exception approved by user |
| 1.1-05 | Ledger actions: paid, pay early, undo, unmark | I | Opus | 190 | done — 226 LOC, over-budget exception approved by user |
| 1.1-06 | Occurrences & PreNoticeRule | I | Opus | 110 | done |
| 1.1-07 | MonthSummary | I | Opus | 150 | done |
| 1.1-08 | ArchiveReport & ReportText | I | Sonnet | 140 | done — 265 LOC, over-budget exception approved by user |
| — | **Gate I — Ledger & calculations** | | | | done |
| 1.1-09 | Extended colors, icons & AmountField | J | Sonnet | 140 | done — 213 LOC, over-budget exception approved by user (standing rule) |
| 1.1-10 | Editor FinanceSection UI | J | Sonnet | 190 | done — 1038 LOC, over-budget exception approved by user (standing rule) |
| 1.1-11 | Editor financial state & validation | J | Opus | 180 | done — 477 LOC, over-budget exception approved by user |
| — | **Gate J — Financial editor** | | | | done |
| 1.1-12 | Day-before notice | K | Opus | 190 | done — 321 LOC, over-budget exception approved by user |
| 1.1-13 | Paid from alarm & notice | K | Opus | 180 | done — 720 LOC, over-budget exception approved by user |
| — | **Gate K — Alarms & notices** | | | | done |
| 1.1-14 | FinancialCard & SummaryCard | L | Sonnet | 190 | done — 881 LOC, over-budget exception approved by user (standing rule) |
| 1.1-15 | HomeViewModel v1.1 | L | Sonnet | 170 | done — 265 LOC, over-budget exception approved by user |
| 1.1-16 | HomeScreen v1.1 | L | Sonnet | 170 | done — 402 LOC, over-budget exception approved by user (standing rule) |
| 1.1-17 | Summary I: totals, received, categories | L | Sonnet | 180 | done — 784 LOC (163 VM/logic + 621 UI), over-budget exception approved by user (standing rule) |
| 1.1-18 | Summary II: list, month switch, route | L | Sonnet | 160 | done — 468 LOC (69 VM/logic/nav + 399 UI), over-budget exception approved by user (standing rule) |
| 1.1-19 | Archive state & month-range dialog | L | Sonnet | 180 | done — 274 LOC (126 VM/logic + 148 UI), over-budget exception approved by user (standing rule) |
| 1.1-20 | ArchiveScreen & share | L | Sonnet | 190 | done — 878 LOC (686 screen/UI + 125 previews + 67 wiring/theme), over-budget exception approved by user (standing rule) |
| — | **Gate L — Home, summary, archive** | | | | done |
| 1.1-21 | Release 1.1.0 | M | Sonnet | 60 | done — 3 LOC (bilingual-pass fix) |
| — | **Gate M — Release 1.1.0** | | | | done |

---

# Group H — Money foundation

## Phase 1.1-01 — Finance model & AmountText · Sonnet

**Read:** TECHNICAL-v1.1 §2, §3, §8.1.
**Build:** `domain/model/Finance.kt` (Finance, FinCategory, CheckDirection, `isExpense`),
`domain/model/Payment.kt` (Payment, PaymentStatus); add `finance: Finance? = null` and
`preNoticeSentFor: Instant? = null` to `Reminder` (defaults keep v1.0 code compiling);
`core/format/AmountText.kt` (`group`, `words`, `parse`).
**Tests:** `AmountTextTest` — every §8.1 row in both languages, grouping with «٬» and ",", parse of
Persian digits, mixed separators, 12 digits OK, 13 digits → null, empty → null.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-01 — Finance model & AmountText from docs/v1.1/PLAN-v1.1.md.
Read TECHNICAL-v1.1.md §2, §3, §8.1. Amounts are Long Toman. The §8.1 table is fixed truth.
New Reminder fields must have defaults so existing v1.0 code and tests stay green.
End with the Done/ERROR block.
```

## Phase 1.1-02 — Database v2 & migration · Opus

**Read:** TECHNICAL-v1.1 §9, SKILL trap "Room AutoMigration and NOT NULL".
**Build:** new columns on `ReminderEntity` (§9.1), `PaymentEntity`, `PaymentDao` (§9.3),
`AppDatabase` version 2 + `AutoMigration(1, 2)`, `ReminderMapper` maps `Finance` both ways,
`PaymentMapper`. Commit `app/schemas/.../2.json`.
**Tests:** JVM `ReminderMapperTest` extended (each category, check fields, null finance),
`PaymentMapperTest`. androidTest `Migration1To2Test` (§9.4) and `PaymentDaoTest` (unique index
→ ignore, unpaid/paid/due-range queries).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-02 — Database v2 & migration from docs/v1.1/PLAN-v1.1.md.
Follow TECHNICAL-v1.1.md §9 exactly. AutoMigration 1→2 only, never destructive.
Commit the 2.json schema. Migration and DAO tests go under androidTest (they run at Gate H).
End with the Done/ERROR block.
```

## Phase 1.1-03 — Payment repository & notice setting · Sonnet

**Read:** TECHNICAL-v1.1 §9.3, §5.1 (setting), v1.0 TECHNICAL §7.3.
**Build:** `domain/repository/PaymentRepository.kt`, `data/repository/RoomPaymentRepository.kt`,
`LedgerTransaction` type + Hilt binding to `db.withTransaction`, `DataModule` additions;
settings key `pre_notice_enabled` (default true) in `AppSettings` and the DataStore repository.
**Tests:** settings repository test extended for the new key.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-03 — Payment repository & notice setting
from docs/v1.1/PLAN-v1.1.md. PaymentRepository is the only new interface (TECHNICAL-v1.1 §15).
End with the Done/ERROR block.
```

## Gate H — Money foundation

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug → green
[ ] ./gradlew connectedDebugAndroidTest → Migration1To2Test and PaymentDaoTest green
[ ] app/schemas/.../2.json committed next to 1.json
[ ] Install over the v1.0 app on a phone that has reminders → app opens, all reminders still there
```

---

# Group I — Ledger & calculations

## Phase 1.1-04 — Ledger lifecycle · Opus

**Read:** TECHNICAL-v1.1 §4.1 (L01–L04, L10–L13), §4.3 fixture, §10 (OnAlarmFired, RescheduleAll), §16.
**Build:** `domain/usecase/MaterializeDue.kt`; financial branch in `OnAlarmFired` (materialize before
advancing; installment total → complete); `RescheduleAll` loop for missed dues (max 24);
`DeleteReminder` / `RestoreReminder` with UNPAID rows (L10); `SaveReminder` handles L11 and returns
a flag when L12 needs confirmation (the editor shows the dialog in Phase 1.1-11).
**Tests:** test-only `FakePaymentRepository`; LV5, LV6, LV8, LV9, L02 snooze fire makes no row,
duplicate fire is ignored, L12 deletes only UNPAID.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-04 — Ledger lifecycle from docs/v1.1/PLAN-v1.1.md.
TECHNICAL-v1.1 §4.1 rows L01–L04 and L10–L13 are the contract; LV5, LV6, LV8, LV9 are fixed truth.
Every reminder+rows change runs inside LedgerTransaction. End with the Done/ERROR block.
```

## Phase 1.1-05 — Ledger actions · Opus

**Read:** TECHNICAL-v1.1 §4.1 (L05–L09, L14, L15), §4.3.
**Build:** `domain/usecase/MarkPaid.kt` (L05, and L14 target lookup for the alarm),
`PayEarly.kt` (L06 + L15 guard, reschedules due + notice), `UndoPaid.kt` (L07/L08),
`MarkUnpaid.kt` (L09). Return what Home needs for undo (the row id / previous state).
**Tests:** LV2, LV3, LV4, LV7, LV10; pay early on a Once → completed; pay early on the last
installment → completed; undo of that restores it; MarkUnpaid on a row whose reminder is deleted.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-05 — Ledger actions (paid, pay early, undo, unmark)
from docs/v1.1/PLAN-v1.1.md. TECHNICAL-v1.1 §4.1 L05–L09, L14, L15; LV2–LV4, LV7, LV10 are fixed
truth. PAID rows are only removed by L08/L09. End with the Done/ERROR block.
```

## Phase 1.1-06 — Occurrences & PreNoticeRule · Opus

**Read:** TECHNICAL-v1.1 §5.1, §5.3, §6.1 (Occurrences line).
**Build:** `domain/finance/Occurrences.kt` (`between(...)`, max 62), `domain/finance/PreNoticeRule.kt`
(`noticeAt(reminder, settingOn, now): ZonedDateTime?` and `catchUp(...)` for RescheduleAll).
**Tests:** PN01–PN12; Occurrences for Monthly 31 across Mehr–Esfand 1405, Weekly in a month,
inclusive start, limit.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-06 — Occurrences & PreNoticeRule from
docs/v1.1/PLAN-v1.1.md. Pure Kotlin in domain/finance, no android.*. PN01–PN12 are fixed truth.
End with the Done/ERROR block.
```

## Phase 1.1-07 — MonthSummary · Opus

**Read:** TECHNICAL-v1.1 §6 (all), §4.3 fixture.
**Build:** `domain/finance/MonthSummary.kt` + its result data classes (items with status
PAID/OVERDUE/DUE_TODAY/UPCOMING, installment numbers).
**Tests:** fixture F → the §6.2 table for Mehr and Aban **exactly**; the four required extra cases;
received check never in `total` or `byCategory`.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-07 — MonthSummary from docs/v1.1/PLAN-v1.1.md.
Build fixture F from TECHNICAL-v1.1 §4.3 in a test helper and reproduce §6.2 exactly
(Mehr and Aban). Received checks are never expenses. End with the Done/ERROR block.
```

## Phase 1.1-08 — ArchiveReport & ReportText · Sonnet

**Read:** TECHNICAL-v1.1 §7.
**Build:** `domain/finance/ArchiveReport.kt`, `domain/finance/ReportText.kt` (names, month names
and labels passed in; Persian and English).
**Tests:** fixture F numbers of §7.1; the §7.2 Persian text character for character; English text;
received line; CHECK-only filter → empty.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-08 — ArchiveReport & ReportText from
docs/v1.1/PLAN-v1.1.md. The share text in TECHNICAL-v1.1 §7.2 must match exactly (ZWNJ, «٬»,
Persian digits). Reuse the fixture helper from Phase 1.1-07. End with the Done/ERROR block.
```

## Gate I — Ledger & calculations

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug → green
[ ] Test report shows LV2–LV10 (LV1 comes in Phase 1.1-15), PN01–PN12, Mehr and Aban summary, archive and
    share-text tests — all passing
[ ] grep domain/finance for "android." → nothing
```

---

# Group J — Financial editor

## Phase 1.1-09 — Extended colors, icons & AmountField · Sonnet

**Read:** TECHNICAL-v1.1 §11 (token, icons), §8.1. **Design:** `56-fin-card-sheet-light.png`,
`57-…-dark`, `60`/`61`.
**Build:** `ui/theme/ExtendedColors.kt` (`overdueContainer` light/dark via `LocalExtendedColors`,
provided by `DayGuardianTheme`); vector icons `ic_cat_installment`, `ic_cat_check`, `ic_cat_rent`,
`ic_cat_general`, `ic_archive`, `ic_share`, `ic_wallet`, `ic_received` from the design SVG paths;
`ui/components/AmountField.kt` (outlined, «تومان» suffix, live grouping, words helper, accepts
Persian digits). Category/direction strings in both languages.
**Tests:** none beyond AmountText.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-09 — Extended colors, icons & AmountField
from docs/v1.1/PLAN-v1.1.md. overdueContainer is an extended color, not a Material role.
Match the amount field in 60/61 PNGs. End with the Done/ERROR block + Design line.
```

## Phase 1.1-10 — Editor FinanceSection UI · Sonnet

**Read:** TECHNICAL-v1.1 §11 (Editor row), §12; corrections V1, V2, V4.
**Design:** `60`–`69` PNGs; component `EditorFin`.
**Build:** `ui/editor/FinanceSection.kt` (stateless): «یادآور مالی» switch, category segmented,
AmountField, installment fields **+ V1 field**, check fields (direction segmented, number, bank,
Sayad ID with 4-digit grouping and counter, payee/payer label by direction), error states,
the two preview lines. Insert it into `EditorScreen` below the description.
**Tests:** none (stateless UI); previews light/dark for each category.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-10 — Editor FinanceSection UI from docs/v1.1/PLAN-v1.1.md.
Match 60–69 PNGs and add the V1 field from design-corrections-v1.1.md. Stateless composable;
keep EditorScreen under 200 lines. End with the Done/ERROR block + Design line.
```

## Phase 1.1-11 — Editor financial state & validation · Opus

**Read:** TECHNICAL-v1.1 §4.1 (L11, L12), §5.1, §8.2, §11 (preview lines).
**Build:** financial fields in `EditorUiState`; `EditorValidation` §8.2 rules; `EditorViewModel`:
load/save `Finance`, notice preview line via `PreNoticeRule` (or «ندارد — …» variants), L12
confirm-dialog event and dialog in `EditorScreen` (standard M3 AlertDialog).
**Tests:** every §8.2 rule; preview line for rent/general/daily cases; save maps every field;
L12 dialog shown only when UNPAID rows exist.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-11 — Editor financial state & validation
from docs/v1.1/PLAN-v1.1.md. Validation exactly as TECHNICAL-v1.1 §8.2; the notice preview uses
PreNoticeRule with the injected Clock. End with the Done/ERROR block.
```

## Gate J — Financial editor

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug → green
[ ] Create one reminder of each category in the app; reopen each — every field saved
[ ] Amount accepts Persian digits; helper text shows «… میلیون و … هزار تومان»
[ ] Sayad ID with 15 digits → error; installments paid ≥ total → error
[ ] Editor screens match 60–69 PNGs in light and dark; English is mirrored
```

---

# Group K — Alarms & notices

## Phase 1.1-12 — Day-before notice · Opus

**Read:** TECHNICAL-v1.1 §5, §10; SKILL traps "Two PendingIntents per reminder".
**Build:** `AndroidAlarmScheduler` schedules/cancels the notice beside the due alarm (explicit
`ACTION_FIRE` on the due intent); `alarm/PreNoticeReceiver.kt`; channel `payment_due` and notice
builder in `AlarmNotifications`; `RescheduleAll` catch-up; Settings switch row
«یادآوری یک روز قبل از سررسید» (changing it → RescheduleAll). Manifest receiver.
**Tests:** JVM test that the use-case side calls `schedule` after every state change that moves
`nextTriggerAt` (fake scheduler).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-12 — Day-before notice from docs/v1.1/PLAN-v1.1.md.
Due alarm and notice share the request code but use different actions. schedule()/cancel()
always handle both. Notice texts exactly as TECHNICAL-v1.1 §5.2. End with the Done/ERROR block.
```

## Phase 1.1-13 — Paid from alarm & notice · Opus

**Read:** TECHNICAL-v1.1 §4.1 (L05, L06, L14, L15), §5.2, §10, §11 (Alarm financial); corrections V2, V3.
**Design:** `70-alarm-fin-light.png`, `71-alarm-fin-dark.png`; component `AlarmFin`.
**Build:** `alarm/PaymentActionReceiver.kt` (`ACTION_PAY_EARLY` → PayEarly, cancel notice);
ringing service `ACTION_PAID` → MarkPaid (L14) → stop like dismiss; third ringing-notification
action for financial items; financial variant of `AlarmScreen` (filled Paid/«وصول شد», tonal
snooze, outlined LongPressButton with permanent hint, amount line, category chip).
**Tests:** none new on the JVM beyond Phase 1.1-05; build and lint clean.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-13 — Paid from alarm & notice from docs/v1.1/PLAN-v1.1.md.
Financial alarm per 70/71 PNGs and design-corrections-v1.1.md V3; non-financial alarm unchanged.
Stale notice actions must be no-ops (L15). End with the Done/ERROR block + Design line.
```

## Gate K — Alarms & notices

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug → green
[ ] adb shell dumpsys alarm | grep dayguardian → two alarms for a monthly rent item (due + notice)
[ ] F2 rent due tomorrow at T → notice today at T; switch off in Settings → no notice
[ ] F3 «پرداخت شد» on the notice → no alarm tomorrow at T (check dumpsys: next month)
[ ] F9 reboot inside the notice window → notice after unlock
[ ] Financial alarm: Paid stops ringing; dismiss needs a 1-second hold; layout like 70/71
[ ] Non-financial alarm still looks like v1.0 boards 40/41
```

---

# Group L — Home, summary, archive

## Phase 1.1-14 — FinancialCard & SummaryCard · Sonnet

**Read:** TECHNICAL-v1.1 §11 (Home, Financial card). **Design:** `50`–`57` PNGs; components
`FinCard`, `FinSheet`, `HomeV11`.
**Build:** `ui/components/FinancialCard.kt` (all 8 states of board 56), `ui/components/SummaryCard.kt`
(month, remaining, progress, overdue chip). Stateless; previews of every state light/dark.
**Tests:** none (stateless UI).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-14 — FinancialCard & SummaryCard from
docs/v1.1/PLAN-v1.1.md. Reproduce all 8 states of 56/57 PNGs; overdue uses overdueContainer +
1 dp error outline. Received checks say «وصول شد». End with the Done/ERROR block + Design line.
```

## Phase 1.1-15 — HomeViewModel v1.1 · Sonnet

**Read:** TECHNICAL-v1.1 §4.2, §6.1 (Home card), §4.1 (L05–L08 for events).
**Build:** `HomeViewModel` / `HomeUiState`: combines reminders + UNPAID rows + MonthSummary of the
current month; sections of §4.2; summary card data (hidden without financial reminders, V4);
actions pay (L05), pay early (L06), undo (L07/L08) with snackbar event.
**Tests:** LV1 sections on fixture F; summary card values (35,350,000 · 15,000,000 of 50,350,000 ·
3 overdue); pay → undo event → restore; no financial reminders → card hidden.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-15 — HomeViewModel v1.1 from docs/v1.1/PLAN-v1.1.md.
Sections exactly as TECHNICAL-v1.1 §4.2; LV1 on fixture F is fixed truth. Test with Turbine.
End with the Done/ERROR block.
```

## Phase 1.1-16 — HomeScreen v1.1 · Sonnet

**Read:** TECHNICAL-v1.1 §11 (Home). **Design:** `50`–`55` PNGs.
**Build:** `HomeScreen` with SummaryCard, «معوق» section, FinancialCard for financial items, archive
icon in the top bar, undo snackbar «پرداخت ثبت شد — بازگردانی». Summary-card and archive-icon
callbacks stay empty until Phases 1.1-18 and 1.1-20. Split into a section file if needed.
**Tests:** none new (logic in 1.1-15).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-16 — HomeScreen v1.1 from docs/v1.1/PLAN-v1.1.md.
Match 50–55 PNGs in light and dark. Leave the summary-card and archive callbacks empty for later
phases. End with the Done/ERROR block + Design line.
```

## Phase 1.1-17 — Summary I · Sonnet

**Read:** TECHNICAL-v1.1 §6, §11 (Summary). **Design:** `80`, `81`; component `Summary` (screen=this).
**Build:** `ui/summary/SummaryViewModel.kt` (month from route, MonthSummary, months «این ماه» /
«ماه بعد»), `SummaryScreen.kt` part 1: top bar with back, month segmented, totals card (total,
paid, remaining, overdue this month, carried or «—»), received-checks card, category bars.
**Tests:** `SummaryViewModelTest` on fixture F (Mehr, Aban, switch).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-17 — Summary I from docs/v1.1/PLAN-v1.1.md.
Match 80/81 PNGs. Numbers come only from MonthSummary. End with the Done/ERROR block + Design line.
```

## Phase 1.1-18 — Summary II · Sonnet

**Read:** TECHNICAL-v1.1 §6, §11 (Summary). **Design:** `82`–`87`.
**Build:** payments list (status icons, installment numbers, overdue red), empty state with
«افزودن یادآور مالی» → Editor, route `Summary(year, month)`, Home summary-card tap → this month.
**Tests:** none new.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-18 — Summary II from docs/v1.1/PLAN-v1.1.md.
Match 82–87 PNGs; add the Summary route and wire the Home summary card.
End with the Done/ERROR block + Design line.
```

## Phase 1.1-19 — Archive state & month-range dialog · Sonnet

**Read:** TECHNICAL-v1.1 §7.1, §11 (Archive); correction V4. **Design:** `90`, `91`.
**Build:** `ui/archive/ArchiveViewModel.kt` (range default: two months back → this month, category
set, ArchiveReport, unmark action L09, share text via ReportText), `ui/components/MonthRangeDialog.kt`
(two Jalali month selectors, from ≤ to).
**Tests:** `ArchiveViewModelTest` on fixture F (default range numbers, CHECK filter empty, unmark
moves P2 out).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-19 — Archive state & month-range dialog from
docs/v1.1/PLAN-v1.1.md. Numbers from ArchiveReport, text from ReportText. Standard M3 dialog.
End with the Done/ERROR block.
```

## Phase 1.1-20 — ArchiveScreen & share · Sonnet

**Read:** TECHNICAL-v1.1 §7.2, §11 (Archive). **Design:** `90`–`95`; components `Archive`, `ArchiveRow`.
**Build:** `ArchiveScreen`: range field, category chips in a `LazyRow`, totals card, month groups,
rows with late badge and «وصول‌شده» label, overflow «علامت پرداخت‌نشده», empty state,
«اشتراک‌گذاری» (`ACTION_SEND` chooser). Route `Archive`; Home archive icon wired.
**Tests:** androidTest smoke test: archive opens, filter chip changes totals.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-20 — ArchiveScreen & share from docs/v1.1/PLAN-v1.1.md.
Match 90–95 PNGs. Share through Intent.createChooser with text/plain. Wire the Home archive icon.
End with the Done/ERROR block + Design line.
```

## Gate L — Home, summary, archive

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug → green
[ ] ./gradlew connectedDebugAndroidTest → green
[ ] F4 ignore a due alarm; next day the card is red in «معوق» with «۱ روز تأخیر»
[ ] F5 «پرداخت شد» on a Home card → snackbar undo works both ways
[ ] F6 archive «علامت پرداخت‌نشده» → back in «معوق»
[ ] F7 summary this month / next month match a hand sum; received check only on its own line
[ ] F8 delete a reminder with paid rows → archive keeps them
[ ] F10 share → text has the §7.2 shape (Persian and English)
[ ] F11 installment total 2, paid before 1 → one row, then the reminder disappears
[ ] F12 dark mode and English: Home, summary, archive readable and mirrored
```

---

# Group M — Release

## Phase 1.1-21 — Release 1.1.0 · Sonnet

**Read:** TECHNICAL-v1.1 §12 (whatsnew_110), §13, §14.1.
**Build:** `appMinor = "1"` → 1.1.0 (10100); `whatsnew_110` text in both languages; CHANGELOG
`## 1.1.0 — <date>`; README.md updated (features); bilingual pass of every v1.1 string; release build.
**Tests:** full suite.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.1-21 — Release 1.1.0 from docs/v1.1/PLAN-v1.1.md.
No new features. Bump to 1.1.0, write What's new and CHANGELOG, build release.
End with the Done/ERROR block, then print the Gate M checklist.
```

## Gate M — Release 1.1.0

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → green
[ ] F1 uninstall → install roozban-1.0.0.apk → create 3 reminders → install the 1.1.0 build over
    it → reminders kept, non-financial, What's new shown once
[ ] F2–F12 once more on the final build
[ ] v1.0 regression: M1, M3, M9, M10, M12 from TECHNICAL.md §14.1
[ ] Settings → About shows «نسخه ۱.۱.۰»
[ ] git log: Phase 1.1-01 … 1.1-21 (+ any Fix Gate commits); nothing pushed
```
