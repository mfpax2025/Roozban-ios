# Day-Guardian (روزبان) — Implementation Plan v1.4.0 — Archive Tabs, Receipts, Sound, Overlay

16 phases in 4 groups (W–Z). One phase = one Claude Code session. A gate closes every group.

`docs/v1.4/TECHNICAL-v1.4.md` = what to build (adds to v1.0–v1.3) ·
`docs/v1.4/design/` = what it looks like (+ `design-corrections-v1.4.md`) ·
`docs/v1.4/BACKLOG.md` = rows L1–L4 · `docs/v1.5/BACKLOG.md` = new differences ·
`.claude/skills/day-guardian/SKILL.md` = how to work (v1.4 changes merged).

---

## Before you start (for you)

1. **v1.3 is finished:** every row of `docs/v1.3/PLAN-v1.3.md` is `done`, including Gate V.
2. Paste into Claude Code once:
   ```
   Tag the current commit v1.3.0 (if not tagged) and copy the signed 1.3.0 release APK to
   ~/roozban-apks/roozban-1.3.0.apk. Add a "Status" column to docs/v1.4/BACKLOG.md (empty for all
   rows). Commit: "Docs: prepare v1.4".
   ```
3. The v1.4 Step 4 files are unzipped and `SKILL-CHANGES-v1.4.md` is merged (committed).
4. Release key and `keystore.properties` in place (gates test the signed release APK).
5. Phones for Gate X if you have them: one Android 10–12, one Android 13, one Android 14/15
   (a Xiaomi is a bonus).
6. Run phases as before: `/model …`, paste the **Prompt**, `Done:`/`ERROR:`, `/clear`, next.
   At a gate: checks, then `Gate X passed.` + next prompt. Twice failed on Sonnet → once on Opus.

Commits: `Phase 1.4-NN — <title>`. Every phase ≤ 200 lines of production Kotlin and runs
`./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease`. 6 Opus · 10 Sonnet.

---

## Status

| # | Phase | Group | Model | Item | Est. LOC | Status |
|---|---|---|---|---|---|---|
| 1.4-01 | Database v5 & blank → NULL | W | Opus | K4 data, L3 | 90 | done |
| 1.4-02 | Collected checks in the archive and share text | W | Sonnet | L1 | 110 | done |
| 1.4-03 | Undo with a deleted reminder & import fix | W | Sonnet | L2, L4 | 50 | done |
| 1.4-04 | SoundSource & AlarmPlayer | W | Opus | K4, K6 core | 120 | done |
| — | **Gate W — Data, backlog, sound core** | | | | | done |
| 1.4-05 | Overlay permission & direct alarm launch | X | Opus | K8 | 120 | done |
| 1.4-06 | Onboarding: overlay step & counter style | X | Opus | K8, Y2 | 130 | done — 373 LOC, over-budget exception approved by user (standing rule) |
| 1.4-07 | Re-check mode & Settings permissions section | X | Sonnet | K5 | 150 | done — 263 LOC, over-budget exception approved by user (standing rule) |
| — | **Gate X — Permissions and overlay** | | | | | done |
| 1.4-08 | Receipts: tests first (RC01/RC02) | Y | Opus | K2 | 80 | done — 5 LOC; RC01/RC02 already pass on 480d949 (JVM ran; Compose UI compile-only, no device) |
| 1.4-09 | Archive tabs & «گزارش» tab | Y | Sonnet | K7 | 180 | done — 427 LOC, over-budget exception approved by user (standing rule) |
| 1.4-10 | «پرداخت‌ها» tab & rows | Y | Sonnet | K7, K2 | 170 | done — 99 LOC |
| 1.4-11 | Row menu & add receipt | Y | Sonnet | K2, Y3 | 140 | done — 590 LOC, over-budget exception approved by user (standing rule) |
| — | **Gate Y — Archive and receipts** | | | | | done |
| 1.4-12 | Last day of the month | Z | Sonnet | K3 | 80 | done — 201 LOC, over-budget exception approved by user (standing rule) |
| 1.4-13 | Silent reminders in the editor, cards and alarm | Z | Sonnet | K4 | 120 | done — 213 LOC, over-budget exception approved by user (standing rule) |
| 1.4-14 | Reminder sound picker | Z | Opus | K6, Y1 | 190 | done — 695 LOC, over-budget exception approved by user (standing rule) |
| 1.4-15 | Settings v1.4 | Z | Sonnet | K6, Y4 | 120 | done — 157 LOC |
| 1.4-16 | Release 1.4.0 | Z | Sonnet | — | 30 | done |
| — | **Gate Z — Release 1.4.0** | | | | | done |

---

# Group W — Data, backlog, sound core

## Phase 1.4-01 — Database v5 & blank → NULL · Opus

**Read:** TECHNICAL-v1.4 §3; SKILL trap "Room manual migration 4→5".
**Build:** `ReminderEntity.soundEnabled` (`defaultValue = "1"`), domain `Reminder.soundEnabled`,
mapper (blank → null in both tables), `MIGRATION_4_5` exactly as §3, version 5, commit `5.json`;
DataStore: stop reading `vibrate`, remove the key once at start-up. BACKLOG L3 → `Resolved in 1.4-01`.
**Tests:** androidTest `Migration4To5Test` (MV01–MV04); JVM mapper tests (blank → null).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-01 — Database v5 & blank → NULL from
docs/v1.4/PLAN-v1.4.md. Manual Migration(4,5) exactly as TECHNICAL-v1.4 §3; keep earlier
migrations; commit 5.json. MV01–MV04 are fixed truth. End with the Done/ERROR block.
```

## Phase 1.4-02 — Collected checks in the archive and share text · Sonnet

**Read:** TECHNICAL-v1.4 §10 (L1), §12 (fixture G, share text). **Design:** `204`/`205` (collected row).
**Build:** fixture G test helper; archive row dates line «سررسید … · وصول …» + tag «وصول‌شده» for
collected checks; `ReportText` lists collected checks per month, month header = expense total,
«پرداختی ثبت نشده» only for months with no rows. BACKLOG L1 → `Resolved in 1.4-02`.
**Tests:** §12 share text character for character; the "only a collected check" month case; English.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-02 — Collected checks in the archive and share text from
docs/v1.4/PLAN-v1.4.md. The §12 share text on fixture G is fixed truth (ZWNJ, «٬», Persian digits).
End with the Done/ERROR block.
```

## Phase 1.4-03 — Undo with a deleted reminder & import fix · Sonnet

**Read:** TECHNICAL-v1.4 §10 (L2, L4).
**Build:** `UndoPaid` (both paths) returns `ReminderGone` and changes nothing when the reminder is
missing; Home shows «یادآور حذف شده است»; replace the deprecated `hiltViewModel` import in
`ui/photos`. BACKLOG L2, L4 → `Resolved in 1.4-03`.
**Tests:** UN01; existing UndoPaid tests stay green.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-03 — Undo with a deleted reminder & import fix from
docs/v1.4/PLAN-v1.4.md. UN01 is fixed truth; photos must never be orphaned by undo.
End with the Done/ERROR block.
```

## Phase 1.4-04 — SoundSource & AlarmPlayer · Opus

**Read:** TECHNICAL-v1.4 §4.1, §4.2; SKILL v1.4 rule "Vibration always runs".
**Build:** `domain/schedule/SoundSource.kt` (SF01–SF06); `AlarmPlayer` always vibrates, plays sound
only for a non-none source; platform helpers for `isReadable(uri)` and the two defaults; the
ringing service passes `soundEnabled`.
**Tests:** SF01–SF06; a test that vibration starts for `soundEnabled = false`.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-04 — SoundSource & AlarmPlayer from docs/v1.4/PLAN-v1.4.md.
SF01–SF06 are fixed truth. Vibration always runs; a missing or unreadable sound must never stop
the alarm. End with the Done/ERROR block.
```

## Gate W — Data, backlog, sound core

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → Migration4To5Test green; 5.json committed
[ ] Install the RELEASE APK over 1.3.0 → data kept; an alarm rings with sound and vibrates
[ ] Share the archive with a collected check → «وصول» wording, check listed under its month
[ ] Settings no longer affects vibration (the old switch may still be visible until Phase 1.4-15)
```

---

# Group X — Permissions and overlay

## Phase 1.4-05 — Overlay permission & direct alarm launch · Opus

**Read:** TECHNICAL-v1.4 §6; SKILL v1.4 rule "full-screen notification is always posted".
**Build:** manifest `SYSTEM_ALERT_WINDOW`; `PermissionChecker` overlay status (re-read on resume);
`domain/alarm/LaunchPolicy.kt`; ringing service: post the notification as now, then direct
`startActivity` when `shouldLaunchDirectly` (catch and log failures, never stop ringing).
**Tests:** OV01–OV05.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-05 — Overlay permission & direct alarm launch from
docs/v1.4/PLAN-v1.4.md. OV01–OV05 are fixed truth. The direct launch is only an extra; the
full-screen notification and ringing never depend on it. End with the Done/ERROR block.
```

## Phase 1.4-06 — Onboarding: overlay step & counter style · Opus

**Read:** TECHNICAL-v1.4 §7.1; TECHNICAL-v1.3 §5.3; Y2. **Design:** `248`/`249`; component `PermStep`.
**Build:** OVERLAY step (Android 10+, last, chip «اختیاری», reason, vendor note, «اجازه دادن» →
overlay settings, «بعداً»); counter «مرحلهٔ n از N» with segmented bar on every step; step list per
OB01–OB07.
**Tests:** OB01–OB07; OS01–OS11 (N = 4 on API 34).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-06 — Onboarding: overlay step & counter style from
docs/v1.4/PLAN-v1.4.md. Match 248/249. All v1.3 one-by-one rules stay; OB01–OB07 and OS01–OS11
are fixed truth. End with the Done/ERROR block + Design line.
```

## Phase 1.4-07 — Re-check mode & Settings permissions section · Sonnet

**Read:** TECHNICAL-v1.4 §7.2, §11 (دسترسی‌ها). **Design:** `242`/`243`, `250`/`251`.
**Build:** route `Onboarding(mode = RECHECK)`; Settings permissions section with the overlay row
(«خاموش · اختیاری» / «فعال», «تنظیم») and the «بررسی دوباره دسترسی‌ها» button; dialog
«همه دسترسی‌ها فعال است»; re-check ends/back → Settings.
**Tests:** RK01–RK05.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-07 — Re-check mode & Settings permissions section from
docs/v1.4/PLAN-v1.4.md. Match 242/243 and 250/251. RK01–RK05 are fixed truth; re-check never
changes onboarding_done. End with the Done/ERROR block + Design line.
```

## Gate X — Permissions and overlay

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] On the RELEASE APK:
[ ] Z9 fresh install on Android 14: steps «مرحلهٔ ۱ از ۴» … «۴ از ۴»; overlay step optional;
    deny or «بعداً» on any step never skips the next
[ ] Z8 grant overlay, open another app, let an alarm come due → the alarm screen opens by itself
    (try Android 10–12, 13, 14/15). Without the permission → heads-up as before. Screen off →
    full-screen as before. On a Xiaomi: note whether its pop-up setting was needed
[ ] Z7 Settings → «بررسی دوباره دسترسی‌ها»: all granted → dialog; revoke exact alarms in system
    settings → re-check shows only that step and returns to Settings
[ ] Merged manifest permissions = TECHNICAL-v1.4 §14 list; no INTERNET
```

---

# Group Y — Archive and receipts

## Phase 1.4-08 — Receipts: tests first (RC01/RC02) · Opus

**Read:** TECHNICAL-v1.4 §9; TECHNICAL-v1.3 §10.
**Build:** Compose UI test RC01 (row tap opens `PaymentDetail(paymentId)`) and test RC02 (photo added
in payment detail → owner PAYMENT, count 1) against the current code; report which fail and why;
fix only what is needed for them to pass.
**Tests:** RC01, RC02.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-08 — Receipts: tests first from docs/v1.4/PLAN-v1.4.md.
Write RC01 and RC02 first and report which fail on the current code. Fix only what they need.
End with the Done/ERROR block.
```

## Phase 1.4-09 — Archive tabs & «گزارش» tab · Sonnet

**Read:** TECHNICAL-v1.4 §8 (tabs, «گزارش»), §12. **Design:** `200`–`203`; component `Archive14`.
**Build:** `PrimaryTabRow` under the chips (default «گزارش», tab in `SavedStateHandle`);
`ArchiveReportTab`: total card, «بر اساس ماه» and «بر اساس دسته» single-column lists with
proportional bars, collected-checks line, empty state; share disabled when empty.
**Tests:** ViewModel/presentation test on fixture G (totals, bar fractions 1.0 and 19.2/26.9).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-09 — Archive tabs & «گزارش» tab from
docs/v1.4/PLAN-v1.4.md. Match 200–203. One column, no two-column grids. Numbers from fixture G.
End with the Done/ERROR block + Design line.
```

## Phase 1.4-10 — «پرداخت‌ها» tab & rows · Sonnet

**Read:** TECHNICAL-v1.4 §8 («پرداخت‌ها»), §10 L1. **Design:** `204`–`207`; component `ArchiveRow14`.
**Build:** `ArchivePaymentsTab`: month groups with expense total, rows newest due first, paid badge,
secondary line, dates line (collected wording), «📎 n», chevron, ⋮ button (menu content in 1.4-11),
empty state; row tap → payment detail (RC01 stays green).
**Tests:** presentation test of row texts on fixture G.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-10 — «پرداخت‌ها» tab & rows from docs/v1.4/PLAN-v1.4.md.
Match 204–207. Keep RC01 green. End with the Done/ERROR block + Design line.
```

## Phase 1.4-11 — Row menu & add receipt · Sonnet

**Read:** TECHNICAL-v1.4 §9 (RC03–RC05); Y3. **Design:** `208`–`215`; component `ReceiptSheet`.
**Build:** `ArchiveRowMenu` («افزودن رسید», «جزئیات پرداخت», «علامت پرداخت‌نشده» hidden when the
reminder is gone); «افزودن رسید» opens the shared `PhotosSection` add sheet for PAYMENT(id) with the
header; snackbar «رسید اضافه شد»; disabled with «حداکثر ۵ تصویر» at 5; deleted-reminder note on the row.
**Tests:** RC03 (UI test), RC04, RC05.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-11 — Row menu & add receipt from docs/v1.4/PLAN-v1.4.md.
Match 208–215. Use the shared photo component only — no new photo glue. RC03–RC05 are fixed truth.
End with the Done/ERROR block + Design line.
```

## Gate Y — Archive and receipts

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → RC01, RC03 green
[ ] On the RELEASE APK:
[ ] Z1 two tabs; report calm, one column; list with chevron, 📎 and ⋮; empty states
[ ] Z2 ⋮ → «افزودن رسید» → camera/gallery → 📎 count and photo in payment detail; at 5 the item is greyed
[ ] Z3 collected check reads «وصول» on screen and in the shared text
[ ] Delete a paid item's reminder → its row shows the note and no «علامت پرداخت‌نشده»
```

---

# Group Z — Editor, settings, release

## Phase 1.4-12 — Last day of the month · Sonnet

**Read:** TECHNICAL-v1.4 §5. **Design:** `220`–`223`, `228`/`229` (chip); component `Editor14`.
**Build:** «آخرین روز ماه» option at the top of the day sheet (stores 31; cell 31 shown as
equivalent); `dayOfMonthLabel(31)` used by the editor field, cards and the alarm chip.
> Note (1.4.1): superseded in the UI — «آخرین روز ماه» is now a checkbox under the day grid;
> every day 1–31 is selectable, picking 31 ticks it. Storage (31) and `NextOccurrence` unchanged.
**Tests:** LD01–LD06.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-12 — Last day of the month from docs/v1.4/PLAN-v1.4.md.
Day 31 = last day; no new value or logic. LD01–LD06 are fixed truth. Match 220–223.
End with the Done/ERROR block + Design line.
```

## Phase 1.4-13 — Silent reminders in the editor, cards and alarm · Sonnet

**Read:** TECHNICAL-v1.4 §4.1; Y5. **Design:** `224`–`231`; components `Editor14`, `HomeV14`, `AlarmSilent`.
**Build:** editor «صدای زنگ» row (helpers on/off) bound to `soundEnabled`; muted-bell icon on Home
cards; alarm chip «بی‌صدا · فقط لرزش»; long-press dismiss unchanged.
**Tests:** editor ViewModel saves `soundEnabled`; Home card model exposes the silent flag.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-13 — Silent reminders in the editor, cards and alarm from
docs/v1.4/PLAN-v1.4.md. Match 224–231. Vibration is never optional. End with the Done/ERROR block +
Design line.
```

## Phase 1.4-14 — Reminder sound picker · Opus

**Read:** TECHNICAL-v1.4 §4.3; Y1; SKILL v1.4 traps (persisted URI, cursor, previews).
**Design:** `244`–`247`; component `SoundPicker`.
**Build:** `SoundPickerSheet` + `SoundPickerViewModel`: system alarm list (default row = null), tap
selects and saves, ▶/■ preview at alarm volume (one at a time; stops on dismiss and ON_STOP),
«انتخاب فایل از گوشی…» with `OpenDocument("audio/*")`, persisted read permission (release the old
one), playability check («این فایل پخش نمی‌شود»), chosen file on top, fallback note.
**Tests:** ViewModel: select system sound, select file (fake resolver), unplayable file not saved,
old permission released.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-14 — Reminder sound picker from docs/v1.4/PLAN-v1.4.md.
Match 244–247 and design-corrections-v1.4 Y1. Persist the file permission and release the old one.
No network, no new library. End with the Done/ERROR block + Design line.
```

## Phase 1.4-15 — Settings v1.4 · Sonnet

**Read:** TECHNICAL-v1.4 §11; Y4. **Design:** `240`–`243`; component `Settings14`.
**Build:** section layout per §11; «صدای یادآور» row (title / file name / missing-file text) opening
the picker; vibration switch and its strings removed; version «نسخه ۱٫۴٫۰» (Persian «٫»).

> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (R6). Already resolved: the Settings
> sound row opens `SoundPickerSheet`.

**Tests:** version formatting (fa/en); settings presentation without the vibration item.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-15 — Settings v1.4 from docs/v1.4/PLAN-v1.4.md.
Match 240–243. Remove the vibration switch completely. End with the Done/ERROR block + Design line.
```

## Phase 1.4-16 — Release 1.4.0 · Sonnet

**Read:** TECHNICAL-v1.4 §13 (whats_new), §14, §15.1.
**Build:** `appMinor = "4"` → 1.4.0 (10400); What's new (three lines); CHANGELOG; README;
`bundleRelease` + `assembleRelease`; `mapping.txt` → `release-archive/1.4.0/`; every v1.4 BACKLOG
row has a Status; report the merged-manifest permission list.
**Tests:** full suite.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.4-16 — Release 1.4.0 from docs/v1.4/PLAN-v1.4.md.
No new features. Bump to 1.4.0, What's new, CHANGELOG, AAB + APK, archive mapping.txt, check the
permission list against TECHNICAL-v1.4 §14. End with the Done/ERROR block, then print Gate Z.
```

## Gate Z — Release 1.4.0

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleRelease bundleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → green
[ ] Z10 install roozban-1.3.0.apk with reminders, paid items and photos → install the 1.4.0 RELEASE
    APK over it → data kept, every reminder has sound on, vibration on, What's new once
[ ] Z4 «آخرین روز ماه»: saved, card label, next ring 30 Aban (optionally set the phone date near a
    month end to see it ring)
[ ] Z5 silent reminder: vibrates, no sound, chip shown
[ ] Z6 sound picker: preview, system sound, an MP3 from the phone; delete the MP3 → default sound
    plays and Settings shows «فایل در دسترس نیست — صدای پیش‌فرض»
[ ] Z11 release checks (§14 permission list, no INTERNET, v2+v3, exported list) + regression
    M1, M3, M9, F4–F7, V1, V5, X2, X3, Z1, Z8
[ ] Settings shows «نسخه ۱٫۴٫۰»; release-archive/1.4.0/mapping.txt saved and backed up
[ ] docs/v1.4/BACKLOG.md all rows have a Status; send me docs/v1.5/BACKLOG.md for v1.5
[ ] git log: Phase 1.4-01 … 1.4-16 (+ Fix Gate commits); nothing pushed
```
