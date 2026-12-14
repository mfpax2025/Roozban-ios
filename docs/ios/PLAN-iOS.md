# روزبان for iPhone — Implementation Plan, Track A (iOS 1.0.0 debug in Expo Go)

42 phases in 6 groups (IA–IF). Every phase runs in a **new session**. A gate closes every group;
gates are checked **on your iPhone in Expo Go**.

`docs/ios/TECHNICAL-iOS.md` = what to build · `.claude/skills/roozban-ios/SKILL.md` = how to work ·
`docs/android/` = Android rules, fixed tables, design boards, strings, fonts (read-only) ·
`docs/ios/BACKLOG.md` = spec/code differences.

---

## Before you start (for you, once)

1. **Windows tools** (TECHNICAL-iOS §3): Node.js LTS, Git for Windows, Claude Code.
2. **iPhone:** install **Expo Go** from the App Store; Settings → App Store → turn **App Updates off**.
   PC and iPhone on the same Wi-Fi.
3. **Create the repository** (e.g. `C:\dev\roozban-ios`) and run `git init` in it.
4. **Copy the Android references** into it (from the Android project):
   - the whole Android `docs\` folder → `docs\android\`
   - `app\src\main\res\values\strings.xml` → `docs\android\strings\values\strings.xml`
   - `app\src\main\res\values-en\strings.xml` → `docs\android\strings\values-en\strings.xml`
   - `app\src\main\res\font\*.ttf` (Vazirmatn) → `docs\android\fonts\`
5. **Unzip the iOS bundle** into the repository root (adds `.claude\skills\roozban-ios\`,
   `docs\ios\`, `CLAUDE.md`).
6. First commit: `git add -A && git commit -m "Docs: iOS specification, plan and Android references"`.

## How each phase runs

New session in the repository folder → `/model opus` or `/model sonnet` → paste the phase's
**Prompt** → wait for `Done:` / `ERROR:` → try the "Try on iPhone" line if you like → do what the
Done block's last line says (`/compact` or `/clear`, = **After** column) → next phase.
At a gate: run `npx expo start --lan`, scan the QR code with the iPhone camera, do the checks, then
`/clear` and send `Gate IX passed.` + the next prompt. `ERROR:` → read "What I need"; if nothing,
`/clear` and run the same prompt again; twice failed on Sonnet → once on Opus.

Commits: `Phase iOS-NN — <title>`. Every phase ≤ 200 production lines and ends with
`npx tsc --noEmit`, `npx eslint .`, `npx jest` green. 12 Opus · 17 Sonnet.

---

## Status

| # | Phase | Group | Model | After | Status |
|---|---|---|---|---|---|
| iOS-01 | Project setup | IA | Opus | `/clear` | done |
| iOS-02 | Theme, fonts, i18n & RTL | IA | Sonnet | `/clear` | done |
| iOS-03 | Jalali engine | IA | Opus | `/clear` | done |
| iOS-04 | Digits, Jalali text, amounts | IA | Sonnet | `/clear` | done |
| — | **Gate IA — Foundation** | | | `/clear` | done |
| iOS-05 | Domain model & NextOccurrence | IB | Opus | `/clear` | done |
| iOS-06a | SQLite schema, payments & attachments repositories | IB | Opus | `/clear` | done |
| iOS-06b | Reminders repository & settings | IB | Opus | `/clear` | done |
| iOS-07 | Reminder use cases & catch-up | IB | Opus | `/compact` | done |
| iOS-08 | Ledger & finished loans | IB | Opus | `/clear` | done |
| iOS-09 | Month summary, notices, payability | IB | Opus | `/clear` | done |
| iOS-10 | Archive report, share text, snooze options, photo ownership rules | IB | Opus | `/clear` | done |
| — | **Gate IB — Domain and data** | | | `/clear` | PC checks done; device check deferred |
| iOS-11a | Notification plan (pure) & notice catch-up | IC | Opus | `/clear` | done |
| iOS-11b | Scheduler, categories & wiring | IC | Opus | `/compact` | done |
| iOS-12a | Responses, foreground handler & LongPressButton | IC | Opus | `/clear` | done |
| iOS-12b | In-app alarm screen & alarm loop | IC | Opus | `/clear` | done |
| iOS-13 | Snooze sheet, duration & time pickers | IC | Sonnet | `/clear` | done |
| iOS-14 | Onboarding & re-check | IC | Sonnet | `/clear` | done |
| — | **Gate IC — Notifications and alarm** | | | `/clear` | PC checks done; device check deferred |
| iOS-15a | Reminder card, chips & icons | ID | Sonnet | `/clear` | done |
| iOS-15b | Financial card & Paid button | ID | Sonnet | `/compact` | done |
| iOS-16a | Home sections, texts & state | ID | Sonnet | `/compact` | done |
| iOS-16b | Home screen, cards wiring & snackbars | ID | Sonnet | `/clear` | done |
| iOS-17 | Month pager | ID | Sonnet | `/clear` | done |
| iOS-18 | Jalali date picker & 24-hour time picker | ID | Sonnet | `/clear` | done |
| iOS-19a | Editor form logic: validation, preview, useEditor | ID | Sonnet | `/clear` | done |
| iOS-19b | Editor parts: fields, frequency, last-day sheet, sound | ID | Sonnet | `/clear` | done |
| iOS-19c | Editor screen, routes & Home entry points, delete undo | ID | Sonnet | `/compact` | done |
| iOS-20a | Editor financial logic: validation, day-before states, L12 | ID | Opus | `/clear` | done |
| iOS-20b | Editor financial section UI & L12 dialog | ID | Opus | `/clear` | done |
| — | **Gate ID — Home and editor** | | | `/clear` | PC checks done; device check deferred |
| iOS-21 | Photo pipeline | IE | Opus | `/compact` | done |
| iOS-22a | Photos section, add sheet & editor wiring | IE | Sonnet | `/compact` | done |
| iOS-22b | Photo viewer: pager, zoom, share, delete | IE | Sonnet | `/clear` | done |
| iOS-23a | Archive: state, range & category filters, tabs | IE | Sonnet | `/compact` | done |
| iOS-23b | Archive: report tab & empty states | IE | Sonnet | `/compact` | done |
| iOS-23c | Archive: payments tab, rows, menu & unmark | IE | Sonnet | `/compact` | done |
| iOS-23d | Archive: receipts & share | IE | Sonnet | `/compact` | done |
| iOS-24 | Payment detail | IE | Sonnet | `/clear` | done |
| iOS-25a | Monthly summary: route, month switch, categories, payments list, empty | IE | Sonnet | `/compact` | done |
| iOS-25b | Monthly summary: totals & received-checks cards | IE | Sonnet | `/clear` | done |
| — | **Gate IE — Archive and photos** | | | `/clear` | PC checks done; device check deferred |
| iOS-26 | Settings | IF | Sonnet | `/clear` | done |
| iOS-27 | Confirmation feedback & finished-loan flows | IF | Sonnet | `/clear` | done |
| iOS-28 | Motion & Reduce Motion | IF | Sonnet | `/clear` | done |
| iOS-29 | iOS 1.0.0 debug: What's new, regression pass | IF | Sonnet | `/clear` | done |
| — | **Gate IF — iOS 1.0.0 debug sign-off** | | | — | PC checks done; device sign-off pending |

---

# Group IA — Foundation

## iOS-01 — Project setup · Opus · After: `/clear`

**Read:** TECHNICAL-iOS §1–§4, §15, §17; SKILL (all).
**Build:** check which Expo SDK the **current App Store Expo Go** supports and use exactly that SDK;
scaffold an Expo Router TypeScript app **in the repository root without touching `docs/` and
`.claude/`**; TypeScript strict; ESLint (`eslint-config-expo`) + offline rules (no `fetch`,
`XMLHttpRequest`, `WebSocket`, network imports); Jest with `jest-expo` + RNTL; folder layout §4;
`src/core/clock.ts`; `app.json` per §15 (name «روزبان», slug, bundle id, icon path); copy
`docs/ios/assets/*` to `assets/` (images, sounds); `.gitignore`; `CHANGELOG.md` (`## 1.0.0 — unreleased`);
`npx expo-doctor` clean. Record the SDK version and package versions in TECHNICAL-iOS §17 (append a
"Pinned versions" table).
**Tests:** a clock test; a lint test fixture proving `fetch` is rejected.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-01 — Project setup from docs/ios/PLAN-iOS.md.
Use exactly the Expo SDK that the current App Store Expo Go supports. Scaffold in place without
touching docs/ and .claude/. Only TECHNICAL-iOS §17 packages, installed with npx expo install.
End with the Done block and "Next session: /clear".
```

## iOS-02 — Theme, fonts, i18n & RTL · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §12 (tokens), §13; Android v1.0 §11, v1.1 §11 (`overdueContainer`),
v1.2 §10 (`viewerBackground`). **Design:** `docs/android/design/00-palette-typography.png`.
**Build:** `src/ui/theme` (light/dark colors, type scale with Vazirmatn families, shapes, spacing,
`motion.ts` tokens), font loading from `docs/android/fonts/` copied to `assets/fonts/`, theme provider
(system / light / dark); `src/i18n` (`t()`, fa/en dictionaries, first-launch Persian rule
LG01–LG05, `rtl.ts` forceRTL + reload when direction differs); a temporary Home placeholder showing
«روزبان», a Persian sentence and both themes.
**Tests:** LG01–LG05 (pure decision); `t()` fallback test.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-02 — Theme, fonts, i18n & RTL from docs/ios/PLAN-iOS.md.
Colors and type exactly from Android v1.0 §11 (+ overdueContainer, viewerBackground). Persian first
launch; RTL via I18nManager with reload only when needed. LG01–LG05 are fixed truth.
End with the Done block and "Next session: /clear".
```

## iOS-03 — Jalali engine · Opus · After: `/clear`

**Read:** Android v1.0 §5 (all); SKILL trap (integer math).
**Build:** `src/core/jalali` — `JalaliDate`, `fromGregorian`, `toGregorian`, `isLeap`, `monthLength`,
`dayOfWeek` (Saturday = 0), `isValid`; port of jalaali-js with `Math.trunc` integer division.
**Tests:** every row of Android v1.0 §5.3 both ways; round trip 1300-01-01 … 1500-12-29; leap years
1395–1436; month lengths 1403, 1405; weekday mapping.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-03 — Jalali engine from docs/ios/PLAN-iOS.md.
Port jalaali-js exactly as Android v1.0 §5 describes, integer math only. The §5.3 vectors are
fixed truth. End with the Done block and "Next session: /clear".
```

## iOS-04 — Digits, Jalali text, amounts · Sonnet · After: `/clear`

**Read:** Android v1.0 §12, v1.1 §8.1, v1.4 Y4; TECHNICAL-iOS §13.
**Build:** `src/core/format/digits.ts`, `jalaliText.ts` (long/short date, time, relative day, month
names from parameters), `amountText.ts` (group «٬»/",", words, parse incl. Persian digits), version
text with «٫».
**Tests:** Android v1.1 §8.1 table (fa + en), parse cases (13 digits → null), date/time formats, Esfand 30.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-04 — Digits, Jalali text, amounts from docs/ios/PLAN-iOS.md.
No Intl. Android v1.1 §8.1 is fixed truth. Copy Persian names from docs/android/strings.
End with the Done block and "Next session: /clear".
```

## Gate IA — Foundation

```
[ ] npx tsc --noEmit · npx eslint . · npx jest → green; npx expo-doctor → no errors
[ ] npx expo start --lan → scan the QR with the iPhone camera → opens in Expo Go
[ ] Placeholder screen: «روزبان» in Vazirmatn, right-to-left, Persian digits
[ ] iPhone in dark mode → dark colors; light mode → light colors
[ ] TECHNICAL-iOS §17 has the "Pinned versions" table (Expo SDK = the one Expo Go supports)
Then: /clear
```

---

# Group IB — Domain and data

## iOS-05 — Domain model & NextOccurrence · Opus · After: `/clear`

**Read:** Android v1.0 §6.1–§6.4, v1.1 §3, v1.2 §6.1, v1.6 §3–§4 (model fields); TECHNICAL-iOS §5.
**Build:** `src/domain/model` (Reminder, Recurrence, WeekDay, Finance, Payment, Attachment, settings
types), `schedule/nextOccurrence.ts`, `effectiveTrigger.ts`, `occurrences.ts`; zone helper in `core`.
**Tests:** N01–N20 exactly; 2,000-case seeded property test; DST-gap case (America/New_York); effective
trigger null combinations; Occurrences for Monthly 31 across Mehr–Esfand 1405.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-05 — Domain model & NextOccurrence from docs/ios/PLAN-iOS.md.
N01–N20 (Android v1.0 §6.3) are fixed truth; result strictly after `after`; monthly clamp uses the
candidate month. Pure TS only. End with the Done block and "Next session: /clear".
```

## iOS-06a — SQLite schema, payments & attachments repositories · Opus · After: `/clear`

**Read:** TECHNICAL-iOS §6.1.
**Build:** `src/data/schema.ts` (§6.1 exactly), `migrations.ts` (`user_version`, ordered list, one
transaction each), `db.ts` (open `roozban.db`), payment and attachment mappers (blank → NULL, enums as
strings), payments and attachments repositories with the one transaction helper. Repository
interfaces in `src/domain`.
**Tests:** schema column names and indexes; migrations (idempotent, rollback); payment and attachment
mapper round trips (check fields, unknown enums); repository tests against an in-memory SQLite
implementing the same `Sql` interface (unique due day, transaction commit and rollback).

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-06a — SQLite schema, payments & attachments repositories from
docs/ios/PLAN-iOS.md. Schema exactly as TECHNICAL-iOS §6.1 (same names as Android DB v6). Ledger writes
need one transaction helper. End with the Done block and "Next session: /clear".
```

## iOS-06b — Reminders repository & settings · Opus · After: `/clear`

**Read:** TECHNICAL-iOS §6, §13; Android v1.0 §7.1 (weekday mask).
**Build:** reminder mapper (every frequency, weekday mask bit0 = SAT, finance fields, blank → NULL)
and reminders repository; `Settings` record and defaults in `src/domain/model/settings.ts`;
`src/data/settings.ts` (§6.2 keys and defaults, synchronous); `src/i18n/bootstrap.ts` reads and writes
`language` / `locale_initialized` through it.
**Tests:** reminder mapper round trips (every frequency, every category, check fields, masks, bad
rows); reminders repository; settings defaults, round trip, invalid values.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-06b — Reminders repository & settings from docs/ios/PLAN-iOS.md.
Same names as Android DB v6; settings keys and defaults exactly as TECHNICAL-iOS §6.2. End with the
Done block and "Next session: /clear".
```

## iOS-07 — Reminder use cases & catch-up · Opus · After: `/compact`

**Read:** Android v1.0 §6.4, v1.1 §4.1 (L01–L04, L13), v1.6 §5 (L04 change); TECHNICAL-iOS §7.6.
**Build:** `SaveReminder`, `SetEnabled`, `DeleteReminder`, `RestoreReminder`, `Snooze`, `Dismiss`,
`catchUp` (missed occurrences, max 24, financial rows via `materializeDue`, Once rule, time-zone
change). A `NotifySync` port (interface) that use cases call after writes.
**Tests:** every Android v1.0 §6.4 row; CU01–CU05; LV5, LV8, LV9b, LV9c; snooze fire makes no row.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-07 — Reminder use cases & catch-up from docs/ios/PLAN-iOS.md.
"At fire time" logic lives in catchUp (TECHNICAL-iOS §7.6). CU01–CU05 and the listed Android rows
are fixed truth. End with the Done block and "Next session: /compact".
```

## iOS-08 — Ledger & finished loans · Opus · After: `/clear`

**Read:** Android v1.1 §4 (L05, L07, L09–L12, L14), v1.2 §7.1, v1.3 §8 (OR01–OR02), v1.4 §10 (L2),
v1.6 §4–§5; TECHNICAL-iOS §5 (LV10 not applicable).
**Build:** `MarkPaid` (returns `finishedLoan`), due-today pay path, `UndoPaid` (ReminderGone rule),
`MarkUnpaid` (ReminderGone), `installmentCompletion`, `CompleteInstallments`,
`UndoCompleteInstallments`; payment snapshots (bank, check number, Sayad ID, counterparty, frequency).
**Tests:** LV1–LV7, LV9d–LV9f, IC01–IC06, OR01–OR02, UN01, SS01–SS02 on fixture F.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-08 — Ledger & finished loans from docs/ios/PLAN-iOS.md.
Build fixture F in test/fixtures once. No paying early (Android v1.2 §7.1). IC, LV, OR, UN, SS rows
are fixed truth. End with the Done block and "Next session: /clear".
```

## iOS-09 — Month summary, notices, payability · Opus · After: `/clear`

**Read:** Android v1.1 §5–§6, v1.2 §7.1–§7.2, v1.6 §7 (HP numbers).
**Build:** `monthSummary.ts`, `preNoticeRule.ts` (with master + per-item switch), `payability.ts`.
**Tests:** fixture F Mehr and Aban table exactly; HP01–HP02 numbers; PN01–PN09, PN11–PN15; PY01–PY08.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-09 — Month summary, notices, payability from
docs/ios/PLAN-iOS.md. Reproduce Android v1.1 §6.2 exactly. Received checks are never expenses.
End with the Done block and "Next session: /clear".
```

## iOS-10 — Archive report, share text, snooze options, photo ownership rules · Opus · After: `/clear`

**Read:** Android v1.1 §7, v1.3 §7, v1.4 §10–§12, v1.2 §5, v1.3 §6, v1.2 §6.6, v1.3 §8, v1.6.1 §3.
**Build:** `archiveReport.ts` (default range = earliest paid month → later of this month and latest),
`reportText.ts` (collected checks itemised), `snoozeOptions.ts` (note with its time),
`domain/photos/ownership.ts` (limit 10, positions, moves, orphan selection — pure, with a `PhotoFiles` port).
**Tests:** fixture G totals and the **§12 share text character for character** (fa + en); AR01,
AR03–AR06 on fixture F+; SN01–SN13; AT01b, AT02b, AT03–AT09, OR03–OR06, PK01.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-10 from docs/ios/PLAN-iOS.md.
The Android v1.4 §12 share text must match exactly (ZWNJ, «٬», Persian digits). SN, AR, AT, OR, PK
rows are fixed truth. End with the Done block and "Next session: /clear".
```

## Gate IB — Domain and data

```
[ ] tsc · eslint · jest → green; open the Jest summary: N01–N20, CU, LV, IC, PN, PY, SN, AR, AT,
    OR, UN, SS, fixture F Mehr/Aban, fixture G share text — all passing
[ ] grep src/core and src/domain for "react-native" or "expo-" → nothing
[ ] App still opens in Expo Go (no visible change expected)
Then: /clear
```

---

# Group IC — Notifications and alarm

## iOS-11a — Notification plan (pure) & notice catch-up · Opus · After: `/clear`

**Read:** TECHNICAL-iOS §7.1–§7.2, §7.6; SKILL traps (fire time, 64 limit); BACKLOG iOS-09 (PN09, ALIGNMENT #3).
**Build:** `notify/plan.ts` (pure, NW rules: candidates, sort, first 59 + keep-alive, deterministic
identifiers, sounds and categories per reminder), `notify/texts.ts` (titles/bodies, fa + en);
catch-up marks a shown notice sent and keeps it sent across a zone change (v1.3 ALIGNMENT #3);
install `expo-notifications` (§17 row).
**Tests:** NW01–NW08; installment-total limit; notice sent across a zone change.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-11a — Notification plan (pure) & notice catch-up from
docs/ios/PLAN-iOS.md. NW01–NW08 are fixed truth; never more than 60; deterministic identifiers.
End with the Done block and "Next session: /clear".
```

## iOS-11b — Scheduler, categories & wiring · Opus · After: `/compact`

**Read:** TECHNICAL-iOS §7.3–§7.4, §7.6; `notify/plan.ts` from iOS-11a.
**Build:** `notify/scheduler.ts` (`sync()` diff by identifier, cancel first, DATE triggers),
`notify/categories.ts` (three categories, all actions open the app, re-registered on language /
default-snooze change), wiring: `sync()` through the `NotifySync` port after writes; catch-up then
`sync()` on start and on `AppState` active; a temporary `__DEV__`-only button on the
placeholder Home «یادآور آزمایشی تا ۲ دقیقه» (removed in iOS-29) to test before the editor exists.
**Tests:** scheduler diff test with a mocked `expo-notifications`; categories.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-11b — Scheduler, categories & wiring from docs/ios/PLAN-iOS.md.
Never more than 60 pending; notifications only through sync(). End with the Done block and
"Next session: /compact".
```

## iOS-12a — Responses, foreground handler & LongPressButton · Opus · After: `/clear`

Split from iOS-12 (line cap, same rule as iOS-06/11).

**Read:** TECHNICAL-iOS §7.5; Android v1.0 §10.3 (long-press), design correction C1, v1.4 Y5.
**Build:** `notify/responses.ts` (listener + cold-start `getLastNotificationResponseAsync`, catch-up first,
response table §7.5, each response handled once), foreground handler (due → open alarm screen, no banner),
wiring in `app/_layout.tsx`, `LongPressButton` component (start-edge fill, tap hint, accessibility action,
Reduce Motion).
**Tests:** response routing table (mocked), catch-up first, cold start; long-press: < 1 s nothing,
≥ 1 s once, accessibility action (fake timers).

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-12a — Responses, foreground handler & LongPressButton from
docs/ios/PLAN-iOS.md. Every response runs catch-up first. Dismiss is the 1-second long-press.
End with the Done block and "Next session: /clear".
```

## iOS-12b — In-app alarm screen & alarm loop · Opus · After: `/clear`

Split from iOS-12 (line cap, same rule as iOS-06/11).

**Read:** TECHNICAL-iOS §8; Android v1.1 V3, v1.4 Y5.
**Design:** `docs/android/design/40-alarm-light.png`, `41`; `docs/android/v1.1/design/70`, `71`;
`docs/android/v1.4/design/230`, `231`.
**Build:** `app/alarm/[id].tsx` (header, time, Jalali date, rings, title, amount, chips, silent chip,
financial Paid when payable, «تعویق…», long-press dismiss), `ui/alarm/useAlarmLoop.ts` (expo-audio loop
`playsInSilentMode: true` + vibration, 60-s stop); expo-audio in §17.
**Tests:** alarm screen render (mocked expo-audio): loop starts, stops after 60 s (fake timers), Paid only
when payable.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-12b — In-app alarm screen & alarm loop from
docs/ios/PLAN-iOS.md. Match the alarm boards in light and dark.
End with the Done block and "Next session: /clear".
```

## iOS-13 — Snooze sheet, duration & time pickers · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §9; Android v1.2 §5, design corrections W1, W4.
**Design:** `docs/android/v1.2/design/100`–`113`; `docs/android/design/36`, `37` (time boxes).
**Build:** `SnoozeSheet` (ten presets in two columns, default pre-selected, rows «مدت دلخواه…» /
«ساعت دلخواه…», note, confirm button), `DurationPicker`, custom-time dialog; used from the alarm
screen and from Home (`SNOOZE_MORE` response).
**Tests:** presentation test of sheet texts from `snoozeOptions` (SN01, SN03 times).

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-13 — Snooze sheet, duration & time pickers from
docs/ios/PLAN-iOS.md. Every time shown comes from snoozeOptions. Match 100–113.
End with the Done block and "Next session: /clear".
```

## iOS-14 — Onboarding & re-check · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §10; Android v1.3 §5.3 rules, v1.4 Y2. **Design:** `docs/android/v1.4/design/248`, `250`.
**Build:** `app/onboarding.tsx` (first / recheck mode), frozen step list, «مرحلهٔ n از N» with
segmented bar, NOTIFICATIONS and PHOTOS_SAVE steps, permanent-denial «باز کردن تنظیمات», all-granted
dialog; start route = onboarding until `onboarding_done`.
**Tests:** OI01–OI06.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-14 — Onboarding & re-check from docs/ios/PLAN-iOS.md.
OI01–OI06 are fixed truth: a denial never ends onboarding early; re-check never changes
onboarding_done. End with the Done block and "Next session: /clear".
```

## Gate IC — Notifications and alarm

Use a temporary debug button (added in iOS-11b under a `__DEV__` check) or the editor once it exists;
until then Claude Code's Done block says how to create a test reminder.

```
[ ] tsc · eslint · jest → green
[ ] Fresh start in Expo Go: onboarding asks for notifications «مرحلهٔ ۱ از ۱»
[ ] I-01 lock the iPhone; a reminder 2 min ahead arrives with sound; tap → alarm screen, loop + vibration,
    stops after 60 s
[ ] I-02 swipe Expo Go away → still notified
[ ] I-04 «تعویق ۱۰ دقیقه» from the notification → app opens, rings again 10 min later
[ ] «تعویق…» → snooze sheet; «فردا همین ساعت» and a 6 h 30 m duration work
[ ] App open when a reminder is due → alarm screen opens by itself
[ ] Hold «بستن زنگ» < 1 s → nothing; 1 s → dismissed
Then: /clear
```

---

# Group ID — Home and editor

## iOS-15a — Reminder card, chips & icons · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §12 (Home), Android v1.2 §7.1, v1.6 §8.
**Design:** `docs/android/design/10`, `11`, `16`, `17`; `docs/android/v1.2/design/138`; `docs/android/v1.4/design/228`.
**Build:** `ReminderCard` (switch, frequency chip, silent and last-day chips, snoozed note, attachment badge),
shared card parts, icons as `react-native-svg` from the design paths.
**Tests:** card presentation (texts, chips, snoozed note, real id on toggle/open).

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-15a — Reminder card, chips & icons from docs/ios/PLAN-iOS.md.
Match the listed boards. End with the Done block and "Next session: /clear".
```

## iOS-15b — Financial card & Paid button · Sonnet · After: `/compact`

**Read:** TECHNICAL-iOS §12 (Home), Android v1.1 §11, v1.2 §7.1, v1.5 §6.2, v1.6 §8 (B2).
**Design:** `docs/android/v1.1/design/56`, `57`; `docs/android/v1.2/design/168`.
**Build:** `FinancialCard` (all states, overdue on `overdueContainer`, no Paid before the due day),
`PaidButton` (fixed width, ✓, 350 ms commit, one tap = one payment, Reduce Motion → at once).
**Tests:** AN01, AN02, AN04 (fake timers), PB01 (width), card presentation for overdue/today/upcoming.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-15b — Financial card & Paid button from docs/ios/PLAN-iOS.md.
Paid only when payable; one tap = one payment. End with the Done block and "Next session: /compact".
```

## iOS-16a — Home sections, texts & state · Sonnet · After: `/compact`

**Read:** TECHNICAL-iOS §12; Android v1.1 §4.2, v1.6 §6.3.
**Build:** `domain/home/sections.ts` (pure: «اقساط تمام‌شده» → «معوق» → «امروز» → «پیش‌رو» → «غیرفعال»,
keys `"<kind>:<id>"`), `ui/home/cardText.ts` (when, subtitle, weekdays, snooze text), `useHome()` (load after
catch-up, Paid/toggle/finish with undo, snooze sheet state), `Snackbar`.
**Tests:** LV1 sections on fixture F; keys unique for a payment and a reminder with the same id; texts; `useHome` LV2 + undo.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-16a — Home sections, texts & state from docs/ios/PLAN-iOS.md.
Sections exactly as Android v1.6 §6.3 order; LV1 is fixed truth; keys "<kind>:<id>".
End with the Done block and "Next session: /compact".
```

## iOS-16b — Home screen, cards wiring & snackbars · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §12; Android v1.1 §4.2, v1.6 §6.3. **Design:** `docs/android/design/10`–`17`,
`docs/android/v1.1/design/50`–`55`.
**Build:** `app/index.tsx` (header «روزبان» + today's Jalali date, SectionList, empty state, snackbars,
`?snoozedUntil` and `?snooze=<id>`), `HomeCard` (item → card, real ids), `FinishedCard`. Archive/settings
icons, FAB and card open arrive with their screens (BACKLOG).
**Tests:** Home screen on fixture F (order, badges, Paid → snackbar → undo), empty state, snooze snackbar, English.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-16b — Home screen, cards wiring & snackbars from docs/ios/PLAN-iOS.md.
Match boards 10–17 and 50–55. End with the Done block and "Next session: /clear".
```

## iOS-17 — Month pager · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §12 (Pager); Android v1.6 §7. **Design:** `docs/android/v1.1/design/50`, `51`.
**Build:** `SummaryPager` (`react-native-pager-view`, direction from the language, 2 pages, equal
heights, dots, tap → `summary/<ym>`, hidden without financial reminders, progress animation).
**Tests:** HP01–HP02, HP04 presentation; HP03 navigation (mocked router).

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-17 — Month pager from docs/ios/PLAN-iOS.md.
Numbers only from monthSummary; both pages the same height; direction follows the language.
End with the Done block and "Next session: /clear".
```

## iOS-18 — Jalali date picker & 24-hour time picker · Sonnet · After: `/clear`

**Read:** Android v1.0 §10.2 (pickers), design corrections (minute grid). **Design:**
`docs/android/design/34`–`37`, `02-time-picker-component.png`.
**Build:** `JalaliDatePicker` (Saturday first, Friday in error color, today outlined, prev/next
month, min date), `TimePicker24` (hour/minute boxes, grids, keyboard mode).
**Tests:** month-grid helper (1 Aban 1405 → 6 blanks; Esfand 1405 = 29, 1408 = 30 cells).

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-18 from docs/ios/PLAN-iOS.md.
Grid from the Jalali engine; Saturday first. Match 34–37. End with the Done block and
"Next session: /clear".
```

## iOS-19a — Editor form logic: validation, preview, useEditor · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §12 (Editor); Android v1.0 §10.2, C2, C4, v1.4 §4.1, §5.
**Build:** `domain/editor/draft.ts` (form state, validation, next ring, form ↔ Reminder), `ui/editor/editorText.ts`
(day label, «زنگ بعدی» value, errors), `useEditor()` (load, save, delete through the use cases), the Home hand-off
`pendingDelete.ts`.
**Tests:** validation rules; preview for each frequency; LD01–LD06 labels / next ring; `useEditor` save and delete.

## iOS-19b — Editor parts: fields, frequency, last-day sheet, sound · Sonnet · After: `/clear`

**Design:** `docs/android/design/20`–`27`, `32`, `33`; `docs/android/v1.4/design/220`–`227` (with v1.5 R9 layout).
**Build:** `BoxField` (label on the border, error, note), `FrequencyTabs`, `WeekdayChips`, `DayOfMonthSheet`
(«آخرین روز ماه» checkbox under the 1–31 grid, stored as 31), `SoundRow`, `NextRingLine`, editor icons, the new i18n key `editor_monthly_helper` (C2).
**Tests:** each part (board order, checkbox ↔ day 31, helper texts, switch).

## iOS-19c — Editor screen, routes & Home entry points, delete undo · Sonnet · After: `/compact`

**Build:** `EditorScreen` + `app/editor/new.tsx`, `[id].tsx` (date/time pickers, save, delete with confirmation),
Home: FAB «یادآور جدید», empty-state button, card tap → editor, «یادآور حذف شد» + undo. The financial section is iOS-20.
**Tests:** editor screen flows (error board 32, Once, Weekly, Monthly last day, edit + delete, English); Home entry points and delete undo.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-19c from docs/ios/PLAN-iOS.md.
«آخرین روز ماه» is a checkbox under the 1–31 grid (stored as 31). Match the editor boards.
End with the Done block and "Next session: /compact".
```

## iOS-20a — Editor financial logic: validation, day-before states, L12 · Opus · After: `/clear`

**Read:** Android v1.1 §8.2, V1, L11–L12; v1.2 §7.2–§7.3, W6.
**Build:** `domain/editor/finance.ts` (pure: financial form state with raw text, §8.2 validation, form ↔ `Finance`,
«قسط بعدی» number, the five day-before line states, L12 "confirm only with unpaid rows"), the financial part of
`EditorDraft`/`validate`/`toReminder`, `useEditor` (`setFin`, `notice`, `nextInstallment`, `offNeedsConfirm`),
`editorText` (day-before line, financial errors).
**Tests:** every v1.1 §8.2 rule; hints never values; five day-before states; L12 only with unpaid rows; `useEditor` financial save.

## iOS-20b — Editor financial section UI & L12 dialog · Opus · After: `/clear`

**Read:** Android v1.1 §11 (Editor), V1, V2; v1.2 §7.2–§7.3, W6.
**Design:** `docs/android/v1.1/design/60`–`69`; `docs/android/v1.2/design/160`–`167`.
**Build:** «یادآور مالی» switch, categories, amount field (live grouping + words), installment
fields (empty with hints, select-all on focus), check fields (direction, number, bank, Sayad ID
grouped, payee/payer), day-before line with switch states, L12 confirm dialog.
**Tests:** editor screen flows per board (installment, check, error board 68, day-before switch, L12 dialog, English).

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-20b from docs/ios/PLAN-iOS.md.
Validation exactly Android v1.1 §8.2; hints never pre-filled. End with the Done block and
"Next session: /clear".
```

## Gate ID — Home and editor

```
[ ] tsc · eslint · jest → green
[ ] Create one reminder of each frequency and each financial category; reopen → all fields kept
[ ] «آخرین روز ماه»: next ring Saturday 30 Aban (or the real month end), card shows the label
[ ] Silent reminder → notification arrives without sound
[ ] Home sections, overdue in red, Paid only from the due day, ✓ + one payment per tap, undo
[ ] Pager: swipe to next month (Persian left→right), dots, tap opens the month
[ ] I-07 day-before notice arrives; per-item switch off → none
[ ] Persian and English, light and dark look right (RTL / LTR)
Then: /clear
```

---

# Group IE — Archive and photos

## iOS-21 — Photo pipeline · Opus · After: `/compact`

**Read:** TECHNICAL-iOS §11; Android v1.2 §6, v1.3 §8/§10, v1.6.1 §3, v1.6.2 §2.3 (launch rule).
**Build:** `photos/importer.ts` (resize ≤ 2048, JPEG 0.85, app copy in `attachments/`),
`photos/store.ts` (INTERNAL / GALLERY with add-only save, fallback snackbar), `photos/janitor.ts`
(orphans at start), `usePhotoLaunchers()` screen-level hook (library with selection limit = free slots,
camera with just-in-time permission, pending target owner kept in state), `AddPhotos` / `RemovePhoto`.
**Tests:** sizing (IM01–IM07 adapted: long side ≤ 2048), limit/positions, janitor selection, launcher
hook keeps the target after a re-render.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-21 — Photo pipeline from docs/ios/PLAN-iOS.md.
Every photo is re-encoded; launchers live at screen level (TECHNICAL-iOS §11, I8); MAX_PHOTOS = 10.
End with the Done block and "Next session: /compact".
```

## iOS-22a — Photos section, add sheet & editor wiring · Sonnet · After: `/compact`

**Read:** TECHNICAL-iOS §11; Android W3. **Design:** `docs/android/v1.2/design/120`–`127`.
**Build:** `PhotosSection` («تصاویر», «n از ۱۰», thumbnails with ✕, add tile disabled at 10, hint), `AddPhotoSheet`
(camera/library requests, «ذخیره در: …»; only requests a launch — the screen launches), `useEditorPhotos`
(Existing owner for saved reminders, Pending owner attached after Save), editor wiring, «در داخل برنامه ذخیره شد»
snackbar, `restorePhotos` on delete-undo.
**Tests:** section presentation (counter, disabled at 10); pending owner attaches after save; undo restores photos.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-22a from docs/ios/PLAN-iOS.md.
The sheet only requests a launch; the screen launches the picker. Match 120–127.
End with the Done block and "Next session: /compact".
```

## iOS-22b — Photo viewer: pager, zoom, share, delete · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §11 (Viewer); Android W3. **Design:** `docs/android/v1.2/design/130`–`133`.
**Build:** `PhotoViewer` (full screen, `viewerBackground`, pager in RTL order, pinch-zoom, share via
`expo-sharing`, delete with the owner wording), opened from the editor thumbnails; packages
`expo-sharing`, `react-native-gesture-handler`, `react-native-reanimated` (+ `react-native-worklets`) in §17.
**Tests:** viewer position/wording per owner; delete; share.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-22b from docs/ios/PLAN-iOS.md.
Match 130–133. End with the Done block and "Next session: /clear".
```

## iOS-23a — Archive: state, range & category filters, tabs · Sonnet · After: `/compact`

Split of iOS-23 (line cap, user's standing decision; see BACKLOG).
**Read:** TECHNICAL-iOS §12 (Archive); Android v1.4 §8, v1.3 §7.2. **Design:** `docs/android/v1.4/design/200`–`207` (header part).
**Build:** `app/archive/index.tsx` shell, `useArchive` (payments, live range, category set, tab), top bar,
range field + month-range dialog, category chips, tabs; Home header archive icon → `/archive`.
**Tests:** range default (v1.3 §7.2), chip filter, range dialog, share disabled when empty.

## iOS-23b — Archive: report tab & empty states · Sonnet · After: `/compact`

**Design:** `200`–`203`. **Build:** «گزارش» tab (total card, by-month and by-category bars, collected
checks), empty states with «نمایش همهٔ دسته‌ها». **Tests:** RX01-free report numbers from fixture G.

## iOS-23c — Archive: payments tab, rows, menu & unmark · Sonnet · After: `/compact`

**Design:** `204`–`211`; v1.6.1 §2, v1.6.2 §3. **Build:** «پرداخت‌ها» tab (month groups, rows with ✓,
late badge, «وصول» wording, 📎, chevron, ⋮), row tap → `/archive/payment/<real id>`, row menu («جزئیات
پرداخت», «علامت پرداخت‌نشده» with confirmation, hidden when the reminder is gone).
**Tests:** RX01, RX04, RX05, UM05.

## iOS-23d — Archive: receipts & share · Sonnet · After: `/compact`

**Design:** `208`–`215`; v1.6.2 §2. **Build:** «افزودن رسید» (menu only requests; the archive screen
owns the launchers and the pending payment id), add sheet header «رسید برای: …», disabled at the limit,
snackbar. **Tests:** RX06, RX09 (mocked launchers).

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-23d from docs/ios/PLAN-iOS.md.
Row taps carry the payment's real id; «افزودن رسید» uses the archive screen's launchers. Match 200–215.
End with the Done block and "Next session: /compact".
```

## iOS-24 — Payment detail · Sonnet · After: `/clear`

**Read:** Android v1.2 §10 (Payment detail), v1.3 §9.3, v1.6.2 §3. **Design:** `docs/android/v1.2/design/134`–`137`.
**Build:** `app/archive/payment/[id].tsx`: facts from the payment snapshot only, late badge,
installment/check facts, `PhotosSection` (PAYMENT owner), top-bar ⋮ with «علامت پرداخت‌نشده» +
confirmation (hidden when the reminder is gone), **nothing at the bottom**.
**Tests:** RX02, RX03, RX10, UM01–UM04.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-24 — Payment detail from docs/ios/PLAN-iOS.md.
Facts only from the payment snapshot; nothing at the bottom of the screen. Match 134–137.
End with the Done block and "Next session: /clear".
```

## iOS-25a — Monthly summary: route, month switch, categories, payments list, empty · Sonnet · After: `/compact`

**Read:** Android v1.1 §6, §11 (Summary). **Design:** `docs/android/v1.1/design/80`–`87`.
**Build:** `app/summary/[ym].tsx` (route, this / next switch, empty state), `useSummary`, category bars
(`CategoryBar`, shared with the archive report), payments list with statuses.
**Tests:** list, switch, empty, English on fixture F.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-25a from docs/ios/PLAN-iOS.md.
```

## iOS-25b — Monthly summary: totals & received-checks cards · Sonnet · After: `/clear`

**Read:** Android v1.1 §6.2 (table), §11. **Design:** `docs/android/v1.1/design/80`, `81`, `84`, `85`.
**Build:** `TotalsCard` (total, progress, paid / remaining / overdue / carried tiles), `ReceivedCard`.
**Tests:** presentation on fixture F (Mehr, Aban).

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-25b from docs/ios/PLAN-iOS.md.
Numbers only from monthSummary. Match 80–87. End with the Done block and "Next session: /clear".
```

## Gate IE — Archive and photos

```
[ ] tsc · eslint · jest → green
[ ] I-09 camera (asks permission once), library (cannot pick more than the free slots), 10 max,
    «۱۰ از ۱۰»; photo saved with location on → app copy and Photos copy show no location;
    GALLERY mode saves a copy to Photos; removing in the app keeps the Photos copy
[ ] Pay a Once check with photos → photos appear in its payment detail; undo moves them back
[ ] I-10 RX-gate: archive → «پرداخت‌ها» → tap a row → detail → receipts → viewer;
    row ⋮ → «افزودن رسید» → library → 📎 +1 and visible in detail
[ ] Unmark only from the top-bar ⋮ (and the row ⋮), always with confirmation
[ ] Summary screen and archive report match a hand sum; collected check on its own line
[ ] I-12 share text in Persian and English
Then: /clear
```

---

# Group IF — Settings and feel

## iOS-26 — Settings · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §12 (Settings), §10 (permission rows), §13 (language switch).
**Design:** `docs/android/v1.4/design/240`–`243` (without sound picker, vibration and overlay rows).
**Build:** `app/settings.tsx`: theme, language (reload notice + reload), default snooze (re-registers
categories), «صدای تأیید», day-before master switch (→ sync), photo storage, permissions + re-check,
version «نسخه ۱٫۰٫۰».
**Tests:** each setting writes its key; language change triggers the reload path; version text fa/en.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-26 — Settings from docs/ios/PLAN-iOS.md.
Changing the default snooze re-registers notification categories; the master switch triggers sync.
End with the Done block and "Next session: /clear".
```

## iOS-27 — Confirmation feedback & finished-loan flows · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §14, §7.5 (PAID), §8 (order); Android v1.6 §6.
**Build:** `feedback/confirm.ts` (chime `playsInSilentMode: false` + success haptic), used by
`PaidButton`, the alarm screen (after the loop stops) and the `PAID` notification response;
`LoanFinishedDialog`, finished section card «پایان», snackbar «یادآور به پایان رسید» + undo.
**Tests:** CF-iOS1–3; FD01–FD07 adapted (FD05 = PAID response with the app opening).

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-27 from docs/ios/PLAN-iOS.md.
The chime never overlaps the alarm loop; the finished dialog never stacks with the undo snackbar.
End with the Done block and "Next session: /clear".
```

## iOS-28 — Motion & Reduce Motion · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §14; Android v1.5 §6.
**Build:** list item enter/exit/layout animations (reanimated layout animations), tab crossfade, bars
grow from 0, onboarding slide, segment fill; Reduce Motion → none (and Paid at once).
**Tests:** Reduce Motion path renders final values immediately; AN tests still green.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-28 — Motion & Reduce Motion from docs/ios/PLAN-iOS.md.
Durations and easing only from ui/theme/motion.ts. End with the Done block and "Next session: /clear".
```

## iOS-29 — iOS 1.0.0 debug: What's new, regression pass · Sonnet · After: `/clear`

**Read:** TECHNICAL-iOS §15, §16.
**Build:** What's new dialog (three lines: «یادآور شمسی با پرداخت‌ها و رسیدها» · «زنگ با اعلان و صفحهٔ
یادآور» · «کاملاً آفلاین»; English equivalents), CHANGELOG `## 1.0.0 — <date> (debug, Expo Go)`,
README (how to run on Windows + iPhone), remove the temporary `__DEV__` test button, `npx expo-doctor`
clean, BACKLOG rows have a Status.
**Tests:** full suite.

**Prompt**
```
Use the roozban-ios skill. Run Phase iOS-29 from docs/ios/PLAN-iOS.md.
No new features. What's new, CHANGELOG, README, remove debug-only UI, expo-doctor clean.
End with the Done block, "Next session: /clear", then print Gate IF.
```

## Gate IF — iOS 1.0.0 debug sign-off

```
[ ] tsc · eslint · jest → green; npx expo-doctor → no errors
[ ] Delete the project's data (Expo Go → clear data or reinstall Expo Go) → fresh start: Persian,
    onboarding, What's new not shown on first install
[ ] I-01 … I-14 from TECHNICAL-iOS §16, all on the iPhone
[ ] I-03 restart the iPhone → notifications still arrive
[ ] I-13 fa ↔ en (app reloads, mirrors), light ↔ dark, Settings → Accessibility → Reduce Motion
[ ] I-14 create many daily reminders → keep-alive notice exists (NW01 on device)
[ ] git log: Phase iOS-01 … iOS-29 (+ Fix Gate commits); nothing pushed
[ ] Send me docs/ios/BACKLOG.md when you want to plan Track B (native build) or the release
```
