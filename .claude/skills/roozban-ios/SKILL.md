---
name: "roozban-ios"
description: Rules and workflow for building روزبان for iPhone — an offline Persian (Solar Hijri) reminder and payment-tracking app in Expo (React Native) + TypeScript, developed on Windows and tested in Expo Go on a real iPhone, ported from the Android app (Day-Guardian 1.6.2). Use for every session that adds, changes, tests or reviews code in this repository — it defines the one-phase-per-session loop, the rules that must never be broken (offline, Expo Go-only libraries, Jalali math, notification window, RTL, Persian text, phase size), where the Android reference docs are, and what "Done" means.
---

# Working on روزبان for iPhone

You are implementing **one phase** per session.

| Read for | File |
|---|---|
| What the iOS app is (wins over Android docs) | `docs/ios/TECHNICAL-iOS.md` |
| The phase you are on | `docs/ios/PLAN-iOS.md` (first row not `done`) |
| Behaviour rules and fixed test tables | `docs/android/…` (read-only copy of the Android docs; the TECHNICAL-iOS §5 port map says where) |
| Screens | Android design boards in `docs/android/**/design/` + all corrections files |
| Persian/English texts | `docs/android/strings/values/strings.xml`, `values-en/strings.xml`, design HTML |
| Spec/code differences | `docs/ios/BACKLOG.md` |

---

## The loop, every session

1. Read `docs/ios/PLAN-iOS.md`; find the first phase not `done`. If the prompt names another phase, stop and ask.
2. Read the TECHNICAL-iOS sections and the Android sections the phase names.
3. UI phase: open the named Android PNGs and the matching component in the design HTML first.
4. Read every existing file the phase touches.
5. Implement only that phase.
6. Run: `npx tsc --noEmit`, `npx eslint .`, `npx jest` — all green.
7. Report, as the last thing you say, exactly one of:

   ```
   Done: Phase iOS-NN — <title>
   Files: <path (lines)>, …
   Production LOC this phase: <n> / 200
   Checks: tsc OK · eslint 0 errors · jest <n> passed
   Design: <PNG names> light + dark; differences: <none | list>     (UI phases only)
   Try on iPhone: <one line: what to tap in Expo Go to see this phase, or "nothing visible">
   Next: Phase iOS-NN — <title>
   Next session: /compact      (or /clear — from the plan's After column)
   ```

   ```
   ERROR: Phase iOS-NN — <title>
   What failed: <test / command and message>
   What I tried: <…>
   What I need: nothing — retrying next session / OR: a decision on <question>
   ```

   Never report Done with a failing, skipped or unwritten test, a type or lint error, or a `TODO`.
8. Commit: `git add -A && git commit -m "Phase iOS-NN — <title>"`. Local only. **Never push.**
9. Set the phase's Status in `docs/ios/PLAN-iOS.md` to `done`.

At a **gate**: print the gate checklist and **stop** until the user writes `Gate X passed.`

---

## Hard rules

### Platform and scope
1. **Expo Go only (Track A).** Only packages listed in TECHNICAL-iOS §17, installed with
   `npx expo install` (never plain `npm install` for expo/RN packages). No custom native code, no
   config plugins that need a native build, no `expo prebuild`.
2. **Offline.** No `fetch`, `XMLHttpRequest`, `WebSocket`, network or analytics library, remote URL,
   remote font or OTA update in app code. ESLint enforces it (`no-restricted-globals`/`-imports`).
3. **No new dependency** beyond §17 without asking.
4. **A phase adds/changes ≤ 200 lines of production TypeScript/TSX** (tests, i18n string files,
   assets excluded). **Every file ≤ 200 lines.** Report the number.
5. Minimal code: no base classes, no state library, no generic wrappers beyond what the phase names.

### Correctness
6. `src/core/**` and `src/domain/**` import nothing from `react`, `react-native`, `expo-*`.
7. **Time is injected** (`Clock`). No `Date.now()` / `new Date()` without the clock outside `src/core/clock.ts`.
8. **Android fixed test tables are truth** (TECHNICAL-iOS §5, §7). Never change a test to fit code.
9. **Jalali and digits** only through `src/core` — never `Intl` for them.
10. **Amounts** are integer Toman (`Number.isSafeInteger`); no fractional math; format via `amountText`.
11. **Paid rows are never deleted** by deleting/editing a reminder; ledger writes in one transaction;
    received checks are never expenses; overdue by local epoch day.
12. **Notifications only through `notify/scheduler.sync()`**; never schedule a notification directly.
    Never more than 60 pending. Every write that changes reminders, payments or settings calls `sync()`.
13. **Catch-up runs before** any notification response is handled and on every app activation.
14. **Pickers** (photo library, camera) are launched from screen-level code only; the target owner
    id lives in screen state — never launched inside a menu, dialog or sheet.
15. **List keys** are `"<kind>:<id>"`; never parse an id from a key; click handlers get the real id.
16. **Photo limit** is the single constant `MAX_PHOTOS = 10`; photos are always re-encoded (no EXIF).

### UI and text
17. Colors, type, spacing, motion only from `src/ui/theme`. No hex colors or raw font sizes in screens.
18. Every visible string in **both** `i18n/fa.ts` and `i18n/en.ts` in the same phase. Persian copied
    from the Android strings/design (ی U+06CC, ک U+06A9, ZWNJ) — never retyped.
19. Layout uses `start`/`end` (`marginStart`, `paddingEnd`, `start`, `end`) — never `left`/`right`.
    Check every UI phase in Persian (RTL) and English (LTR), light and dark.
20. The name is always «روزبان»; in English text `⁨روزبان⁩`.
21. Dismiss on the alarm screen is the 1-second long-press with its accessibility action.
22. Respect Reduce Motion everywhere.

---

## Traps specific to this project

- **JS does not run when a notification fires.** Anything Android did "at fire time" happens in
  catch-up (TECHNICAL-iOS §7.6). Do not try to run code from a scheduled notification.
- **64-notification limit.** The plan keeps ≤ 60; tests NW01–NW08 guard it.
- **Expo Go runs one SDK.** If Expo Go on the iPhone updated and the app shows an SDK mismatch, stop
  with ERROR "Expo Go SDK changed" — the user decides on an upgrade phase.
- **`I18nManager.forceRTL` needs a reload** to take effect; set it before the first render and reload
  only when it differs.
- **iOS ignores vibration patterns**; `Vibration.vibrate(1000, true)` repeats ~1 s pulses.
- **No API for the silent switch.** The chime uses `playsInSilentMode: false`; the alarm loop `true`.
- **`expo-media-library` add-only access cannot read photos back** — always keep the app copy.
- **`react-native-pager-view` direction** must be set from the language (`layoutDirection`).
- **Hermes `Intl`** is incomplete — never use it for Persian digits or the calendar.
- **Windows:** use `npx expo start --lan`; if the iPhone cannot connect, the Windows firewall blocks
  Node.js on Private networks. Paths in scripts must work on Windows (use `path.join`, no `rm -rf`).
- **ی/ک vs ي/ك**, ZWNJ in «پیش‌رو», «یک‌بار», «پنج‌شنبه», «سه‌شنبه», «می‌شود».
- **Fake timers** for Paid motion tests (AN01–AN04): `jest.useFakeTimers()` and advance 350 ms.

---

## Definition of done, per phase

- [ ] Only this phase's work; ≤ 200 production lines; every file ≤ 200 lines.
- [ ] `tsc`, `eslint`, `jest` green; no skipped tests added.
- [ ] New logic has a test that would fail without it; fixed tables untouched.
- [ ] UI phase: compared with the named PNGs, light + dark, Persian + English.
- [ ] Strings in both languages; no hex colors / left-right in screens.
- [ ] PLAN status updated; one local commit; Done block with "Try on iPhone" and "Next session".
