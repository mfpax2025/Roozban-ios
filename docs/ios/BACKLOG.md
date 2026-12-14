# iOS backlog

Differences between `docs/ios/TECHNICAL-iOS.md` (or the Android rules it ports) and the iOS code,
found while building Track A. Claude Code adds one row per difference; it implements against the
spec unless the difference blocks the phase (then ERROR). Reviewed before Track B.

| Found in | Spec says | Code does | File(s) | Status |
|---|---|---|---|---|
| iOS-01 | §17 lists expo-router but not its required peers | installs `expo-constants` and `expo-linking` (expo-doctor requires them; both are in Expo Go) | package.json | open — add to §17 |
| iOS-01 | §17 has no react-dom | pins `react-dom` 19.3.0 (web peer of expo-router; npm auto-installed 19.3.1, which needs react ^19.3.1 and breaks installs) | package.json | open — add to §17 |
| iOS-01 | §17 dev list has no type packages | adds `@types/jest` (dev); `@types/node` is used transitively for the lint test | package.json, tsconfig.json | open — add to §17 |
| iOS-02 | §13: language and `locale_initialized` live in settings | `src/i18n/bootstrap.ts` reads/writes the two keys directly via `expo-sqlite/kv-store` (sync) until the settings repository exists | src/i18n/bootstrap.ts | resolved in iOS-06b (bootstrap reads/writes them via `src/data/settings.ts`) |
| iOS-02 | Phase cap 200 production lines | 237 non-blank lines, of which ~95 are token tables (colors, type scale, shapes) copied from Android §11; logic is ~140 | src/ui/theme/ | accepted by user 2026-12-14 (copied token/data tables count as data) |
| iOS-02 | §13: Persian strings as keyed dictionary | Android names kept; string-arrays become `<name>_<index>` keys (jalali_months_0 …); `app_name` only in fa (en falls back); generated per XML file into src/i18n/strings/{fa,en}/ | src/i18n/ | accepted |
| iOS-06 | one phase | split into 06a/06b by user decision (line cap) | PLAN-iOS.md | done |
| iOS-07 | §7.6 "max 24 per reminder" (L13) does not say what happens after 24 | the rest stays pending (`nextTriggerAt` still past) and the next catch-up continues — no row is skipped; `Dismiss` = catch-up (fire time on iOS); `Table.restore` added for undo with the same id | src/domain/usecase/catchUp.ts, reminders.ts, src/domain/repositories.ts | open — confirm |
| iOS-08 | LV3/LV4 pay early R1 on 1405-07-25 (v1.1); no paying early (v1.2 §7.1) | LV3/LV4 run on the due day (1405-08-01 08:00, same expected rows/next); on 07-25 the pay is a no-op (PY03). LV1 here checks only the ledger part («معوق» P4 36 · P5 5 · P6 2, R4/R7 finished); full sections in iOS-16. L09 "due > today → L08" branch not built (unreachable without paying early); `materializeDue` returns `{ id, last }` and takes `paidAt` for the due-today path | src/domain/usecase/ledger.ts, materializeDue.ts | open — confirm |
| iOS-09 | PN09 catch-up (v1.3 ALIGNMENT #14) and "a sent notice stays sent across a zone change" (ALIGNMENT #3) | `preNoticeRule.ts` exports the PN09 catch-up helper but nothing calls it yet; the zone-change rule is not built | src/domain/finance/preNoticeRule.ts, src/domain/usecase/catchUp.ts | open — wire in iOS-11 |
