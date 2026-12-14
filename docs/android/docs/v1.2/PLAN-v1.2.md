# Day-Guardian (روزبان) — Implementation Plan v1.2.0 — Snooze, Photos, Store Release

19 phases in 6 groups (N–S). One phase = one Claude Code session. A gate closes every group.

`docs/v1.2/TECHNICAL-v1.2.md` = what to build (adds to v1.0 and v1.1) ·
`.claude/skills/day-guardian/SKILL.md` = how to work (with the v1.2 changes merged) ·
`docs/v1.2/design/` = what it looks like · `docs/v1.2/icon/` = the icon files ·
`docs/v1.3/BACKLOG.md` = where spec/code differences go.

---

## Before you start (for you)

1. The v1.2 Step 4 files are unzipped and `SKILL-CHANGES-v1.2.md` is merged (committed).
2. **Close v1.1 and keep its build.** Paste this into Claude Code once:
   ```
   In docs/v1.1/PLAN-v1.1.md set every row that is not "done" to "deferred → v1.3" and add the
   matching lines to docs/v1.3/BACKLOG.md. "deferred → v1.3" counts as done for choosing the active
   plan. Tag the current commit v1.1.0 and build its APK to ~/roozban-apks/roozban-1.1.0.apk
   (Gate S installs it to test the upgrade). Commit: "Docs: close v1.1, defer open items to v1.3".
   ```
3. **Create the release key now** (needed from Gate N on): follow `docs/v1.2/RELEASE-SIGNING.md`
   steps 1–3. Without `keystore.properties` the release APK is unsigned and cannot be installed.
4. Run phases as before: `/model opus` or `/model sonnet`, paste the **Prompt**, wait for `Done:` or
   `ERROR:`, `/clear`, next. At a gate: do the checks, then send `Gate X passed.` + the next prompt.
   Twice failed on Sonnet → once on Opus.

Commits: `Phase 1.2-NN — <title>`. Every phase ≤ 200 lines of production Kotlin. 8 Opus · 11 Sonnet.
From Phase 1.2-03 on, every phase also runs `./gradlew assembleRelease` (shrinking problems show
up early, not at the end).

---

## Status

| # | Phase | Group | Model | Est. LOC | Status |
|---|---|---|---|---|---|
| 1.2-01 | Database v3 & migration | N | Opus | 130 | done — 83 LOC |
| 1.2-02 | Photo model, repository & settings keys | N | Sonnet | 140 | done — 177 LOC |
| 1.2-03 | Release build & manifest hardening | N | Opus | 60 | done — 37 LOC (build script; 0 app Kotlin) |
| — | **Gate N — Foundation & release build** | | | | done |
| 1.2-04 | SnoozeOptions | O | Opus | 120 | done — 113 LOC |
| 1.2-05 | Payability, notice switch rule & LocaleInit | O | Opus | 120 | done — 66 LOC |
| 1.2-06 | ImageSizing & photo ownership | O | Opus | 180 | done — 291 LOC, over budget, approved by user |
| — | **Gate O — Rules** | | | | done |
| 1.2-07 | Snooze sheet v1.2 | P | Sonnet | 170 | done — 611 LOC, over-budget exception approved by user (standing rule) |
| 1.2-08 | Duration picker & custom time | P | Sonnet | 150 | done — 348 LOC, over-budget exception approved by user (standing rule) |
| 1.2-09 | Snooze entry points | P | Opus | 150 | done — 296 LOC, over-budget exception approved by user (standing rule) |
| — | **Gate P — Flexible snooze** | | | | done |
| 1.2-10 | ImageImporter & photo stores | Q | Opus | 190 | done — 364 LOC, over budget, approved by user |
| 1.2-11 | Thumbnails, janitor & PhotosRow | Q | Sonnet | 170 | done — 362 LOC, over-budget exception approved by user (standing rule) |
| 1.2-12 | Add-photo flow (picker, camera, editor) | Q | Opus | 180 | done — 801 LOC, over-budget exception approved by user (standing rule) |
| 1.2-13 | Photo viewer, share & delete | Q | Sonnet | 170 | done — 450 LOC, over-budget exception approved by user (standing rule) |
| 1.2-14 | Payment detail screen | Q | Sonnet | 180 | done — 974 LOC, over-budget exception approved by user (standing rule) |
| 1.2-15 | Attachment badges | Q | Sonnet | 90 | done — 158 LOC |
| — | **Gate Q — Photos** | | | | done |
| 1.2-16 | Paid only from the due day | R | Sonnet | 120 | done — 53 LOC |
| 1.2-17 | Editor: notice switch & installment fields | R | Sonnet | 160 | done — 208 LOC, over-budget exception approved by user (standing rule) |
| 1.2-18 | Language, name & icon | R | Sonnet | 110 | done — 113 LOC |
| — | **Gate R — Financial UX & identity** | | | | done |
| 1.2-19 | Release 1.2.0 | S | Sonnet | 50 | done — 0 app Kotlin LOC (version/strings/docs only) |
| — | **Gate S — Store release 1.2.0** | | | | done |

---

# Group N — Foundation & release build

## Phase 1.2-01 — Database v3 & migration · Opus

**Read:** TECHNICAL-v1.2 §3, §4.1, §4.2; SKILL trap "Room AutoMigration and NOT NULL".
**Build:** `reminders.preNoticeEnabled` (default 1), `AttachmentEntity`, `AttachmentDao` (§4.2),
`AppDatabase` version 3 + `AutoMigration(2, 3)`, mapper for `preNoticeEnabled`. Commit `3.json`.
**Tests:** androidTest `Migration2To3Test` (§4.2), `AttachmentDaoTest` (order by position, counts,
moveOwner, deleteFor). JVM mapper test extended.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-01 — Database v3 & migration from docs/v1.2/PLAN-v1.2.md.
Follow TECHNICAL-v1.2.md §4.1–§4.2. AutoMigration 2→3 only, never destructive; commit 3.json.
Apply the backlog rule (§3) to any difference with the existing code. End with the Done/ERROR block.
```

## Phase 1.2-02 — Photo model, repository & settings keys · Sonnet

**Read:** TECHNICAL-v1.2 §4.3, §6.1, §14.
**Build:** `domain/model` Attachment, AttachmentOwnerType, PhotoStorage, `MAX_PHOTOS`;
`domain/repository/AttachmentRepository` + `data/repository/RoomAttachmentRepository`; settings
`photo_storage`, `locale_initialized`, extended `snooze_minutes` values; DI bindings.
**Tests:** settings repository test for the new keys; repository mapping test.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-02 — Photo model, repository & settings keys
from docs/v1.2/PLAN-v1.2.md. AttachmentRepository is the only new interface (TECHNICAL-v1.2 §14).
End with the Done/ERROR block.
```

## Phase 1.2-03 — Release build & manifest hardening · Opus

**Read:** TECHNICAL-v1.2 §2 (O1, G7, G8), §9 (all); `docs/v1.2/RELEASE-SIGNING.md`.
**Build:** `app/build.gradle.kts` release block, signing config from `keystore.properties`,
`dependenciesInfo`, packaging excludes (§9.1); `proguard-rules.pro` (§9.2); manifest: INTERNET
removal, `allowBackup="false"`, `dataExtractionRules`, `usesCleartextTraffic="false"`, explicit
`exported` on every component (§9.3); `res/xml/data_extraction_rules.xml`; `.gitignore` entries.
Do **not** add the FileProvider, `<queries>` or storage permission yet (Phase 1.2-12/1.2-10).
**Tests:** `./gradlew assembleRelease` and `bundleRelease` succeed; print the merged-manifest
permission list in the report.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-03 — Release build & manifest hardening
from docs/v1.2/PLAN-v1.2.md. TECHNICAL-v1.2.md §9 exactly. Never commit keystore.properties or a
keystore. Add no ProGuard rule beyond §9.2 unless the release build fails, and say why.
Report the merged-manifest permissions and exported components. End with the Done/ERROR block.
```

## Gate N — Foundation & release build

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease bundleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → Migration2To3Test, AttachmentDaoTest green
[ ] Install the RELEASE APK over 1.1.0 → app opens, reminders kept, create/edit/delete works,
    an alarm 2 minutes ahead rings, summary and archive open (R8 smoke test)
[ ] aapt2 dump badging app-release.apk → no android.permission.INTERNET, not debuggable
[ ] apksigner verify -v app-release.apk → v2 true, v3 true
[ ] git status → keystore.properties and *.jks not tracked
```

---

# Group O — Rules (pure, fully tested)

## Phase 1.2-04 — SnoozeOptions · Opus

**Read:** TECHNICAL-v1.2 §5.1, §5.2; design-corrections W1, W4.
**Build:** `domain/schedule/SnoozeOptions.kt` (+ result types: target, day word today/tomorrow,
note kind, validity); `Snooze` use case enforces `now < target ≤ now + 24 h`.
**Tests:** SN01–SN13 exactly; `Snooze` rejects 24 h + 1 min.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-04 — SnoozeOptions from docs/v1.2/PLAN-v1.2.md.
SN01–SN13 in TECHNICAL-v1.2 §5.2 are fixed truth. Pure Kotlin, time from the Clock.
End with the Done/ERROR block.
```

## Phase 1.2-05 — Payability, notice switch rule & LocaleInit · Opus

**Read:** TECHNICAL-v1.2 §7.1, §7.2, §8.1; TECHNICAL-v1.1 §4.3 fixture, §5.1.
**Build:** `domain/finance/Payability.kt`; `PreNoticeRule` honours `preNoticeEnabled` + master;
`core/locale/LocaleInit.kt` (pure decision returning SET_FA / KEEP / NOTHING + mark flag).
**Tests:** PY01–PY08 on fixture F, PN13–PN15, LG01–LG05.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-05 — Payability, notice switch rule & LocaleInit
from docs/v1.2/PLAN-v1.2.md. PY01–PY08, PN13–PN15 and LG01–LG05 are fixed truth.
Reuse the fixture-F test helper. End with the Done/ERROR block.
```

## Phase 1.2-06 — ImageSizing & photo ownership · Opus

**Read:** TECHNICAL-v1.2 §6.3 (sizing), §6.6, TECHNICAL-v1.1 §4.1 (L05–L09).
**Build:** `core/image/ImageSizing.kt` (sample size, output size, orientation swap);
`domain/usecase/AddPhotos`, `RemovePhoto`, `MovePhotos`; ledger use cases call `MovePhotos` for
Once items inside the transaction (AT04/AT05); `DeleteReminder` defers internal-file deletion
(AT07/AT08) through a `PhotoFiles` port passed in (no Android in domain).
**Tests:** IM01–IM07; AT01–AT09 with fakes.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-06 — ImageSizing & photo ownership from
docs/v1.2/PLAN-v1.2.md. IM01–IM07 and AT01–AT09 are fixed truth. Photo moves happen inside the
ledger transaction; payment photos are never deleted. End with the Done/ERROR block.
```

## Gate O — Rules

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] Test report: SN01–SN13, PY01–PY08, PN13–PN15, LG01–LG05, IM01–IM07, AT01–AT09 all passing
[ ] grep domain/ core/image core/locale for "android." → nothing
```

---

# Group P — Flexible snooze

## Phase 1.2-07 — Snooze sheet v1.2 · Sonnet

**Read:** TECHNICAL-v1.2 §5, §10 (snooze rows); W1, W4. **Design:** `100`–`103`, `110`–`113`;
component `SnoozeSheet`.
**Build:** rewrite `ui/components/SnoozeSheet.kt` (or `ui/alarm/SnoozeSheet.kt`, wherever it lives):
two-column presets from `SnoozeOptions`, pre-selected default, «مدت دلخواه…» / «ساعت دلخواه…» rows,
note line, confirm button text, optional header (title + time, missed chip) for boards 110–113.
**Tests:** none new (logic in 1.2-04); previews for alarm / notification / missed, light and dark.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-07 — Snooze sheet v1.2 from docs/v1.2/PLAN-v1.2.md.
Match 100–103 and 110–113 PNGs; every time shown comes from SnoozeOptions.
End with the Done/ERROR block + Design line.
```

## Phase 1.2-08 — Duration picker & custom time · Sonnet

**Read:** TECHNICAL-v1.2 §5.1, §10. **Design:** `104`–`109`; component `DurationPicker`.
**Build:** `ui/components/DurationPickerDialog.kt` (two steppers, hours 0–24, minutes step 5,
live result «امروز/فردا»، error «حداکثر ۲۴ ساعت», confirm disabled when invalid); custom time keeps
the v1.0 dialog but its result goes through `SnoozeOptions`.
**Tests:** none new.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-08 — Duration picker & custom time from
docs/v1.2/PLAN-v1.2.md. Match 104–109 PNGs. Validity and result text come from SnoozeOptions.
End with the Done/ERROR block + Design line.
```

## Phase 1.2-09 — Snooze entry points · Opus

**Read:** TECHNICAL-v1.2 §5.3; SKILL trap "Notification actions that open UI".
**Build:** AlarmScreen «تعویق…» opens the new sheet; ringing notification «تعویق…» →
`PendingIntent.getActivity(AlarmActivity, EXTRA_OPEN_SNOOZE)`; missed notification gets «تعویق…» →
`MainActivity` with `EXTRA_SNOOZE_REMINDER_ID` → Home shows the sheet over a scrim; snooze writes
through `Snooze`; Settings default-snooze list extended to the ten values.
**Tests:** JVM test of the Home ViewModel handling the snooze extra (opens once, consumes it).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-09 — Snooze entry points from docs/v1.2/PLAN-v1.2.md.
Actions that open UI are activity PendingIntents. Missed-alarm snooze re-enables a Once reminder.
End with the Done/ERROR block.
```

## Gate P — Flexible snooze

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] V1 on the RELEASE APK: snooze from the alarm screen, from the ringing notification and from the
    missed notification; «فردا همین ساعت»; 6 h 30 m and 22 h durations; 24 h 30 m shows the error
[ ] A snooze of 12 h on a daily 08:00 reminder → it rings at 20:00 and again at the regular time
[ ] Sheets match 100–113 PNGs in light and dark
```

---

# Group Q — Photos

## Phase 1.2-10 — ImageImporter & photo stores · Opus

**Read:** TECHNICAL-v1.2 §6.3, §6.4; SKILL traps (IS_PENDING, inSampleSize).
**Build:** `data/photos/ImageImporter.kt` (uses ImageSizing, ExifInterface, JPEG 85),
`InternalPhotoStore`, `GalleryPhotoStore` (API 29+ MediaStore pending insert; API 26–28 path with
`WRITE_EXTERNAL_STORAGE`, `maxSdkVersion="28"` in the manifest; denied → INTERNAL + result flag).
**Tests:** androidTest `ImageImporterTest` (bundled test JPEG with GPS + orientation 6 → portrait,
no GPS tags, long side ≤ 2048); `InternalPhotoStoreTest`.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-10 — ImageImporter & photo stores from
docs/v1.2/PLAN-v1.2.md. Every photo is re-encoded (no EXIF survives). WRITE_EXTERNAL_STORAGE only
with maxSdkVersion 28; never CAMERA or READ_MEDIA_*. End with the Done/ERROR block.
```

## Phase 1.2-11 — Thumbnails, janitor & PhotosRow · Sonnet

**Read:** TECHNICAL-v1.2 §6.5, §6.6 (AT09), §10. **Design:** `120`–`125`; component `EditorAtt`.
**Build:** `data/photos/ThumbnailLoader.kt` (LruCache, IO, unavailable placeholder),
`AttachmentJanitor` (called once from `DayGuardianApp`), `ui/components/PhotosRow.kt`
(«تصاویر», «n از ۵», thumbnails with ✕, add tile, disabled at 5).
**Tests:** JVM test of the janitor's orphan selection (pure part).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-11 — Thumbnails, janitor & PhotosRow from
docs/v1.2/PLAN-v1.2.md. Match 120–125 PNGs. The janitor never touches gallery photos.
End with the Done/ERROR block + Design line.
```

## Phase 1.2-12 — Add-photo flow · Opus

**Read:** TECHNICAL-v1.2 §6.2, §6.5 (FileProvider), §9.3 (provider, queries), §10 (Add-photo sheet,
Settings row). **Design:** `126`, `127`; component `AddPhotoSheet`.
**Build:** `ui/components/AddPhotoSheet.kt`; picker contracts (multiple vs single); `TakePicture`
with FileProvider `cache/camera`; manifest provider + `res/xml/file_paths.xml` + `<queries>`;
camera option hidden without a camera app; Android 8–9 gallery permission request with rationale;
`PhotosRow` wired into the editor (REMINDER owner); Settings row «محل ذخیرهٔ تصاویر» + note.
**Tests:** none new on the JVM; build and lint; manual in the gate.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-12 — Add-photo flow (picker, camera, editor) from
docs/v1.2/PLAN-v1.2.md. Match 126/127 PNGs. PickMultipleVisualMedia only when ≥ 2 remain; no Google
Play services backport entry; FileProvider limited to cache/camera and files/attachments.
End with the Done/ERROR block + Design line.
```

## Phase 1.2-13 — Photo viewer, share & delete · Sonnet

**Read:** TECHNICAL-v1.2 §6.5, §10; W3. **Design:** `130`–`133`; component `PhotoViewer`.
**Build:** `ui/components/PhotoViewer.kt` (HorizontalPager in RTL order, transformable zoom,
`viewerBackground`, «n از N», source line, share chooser, delete dialog with gallery note and the
reminder/payment wording); opened from PhotosRow.
**Tests:** none new.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-13 — Photo viewer, share & delete from
docs/v1.2/PLAN-v1.2.md. Match 130–133 PNGs; delete wording per design-corrections-v1.2 W3.
End with the Done/ERROR block + Design line.
```

## Phase 1.2-14 — Payment detail screen · Sonnet

**Read:** TECHNICAL-v1.2 §10 (Payment detail), TECHNICAL-v1.1 §4.1 (L09). **Design:** `134`–`137`;
component `PaymentDetail`.
**Build:** `ui/archive/PaymentDetailViewModel.kt`, `PaymentDetailScreen.kt` (facts, late badge,
installment/check rows, PhotosRow with PAYMENT owner, «علامت پرداخت‌نشده»); route
`PaymentDetail(paymentId)`; archive row tap opens it.
**Tests:** ViewModel test (facts for fixture P1 late and P3 installment; unmark).

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-14 — Payment detail screen from docs/v1.2/PLAN-v1.2.md.
Match 134–137 PNGs. Photos here belong to the PAYMENT owner. End with the Done/ERROR block + Design line.
```

## Phase 1.2-15 — Attachment badges · Sonnet

**Read:** TECHNICAL-v1.2 §10 (📎 indicators). **Design:** `138`, `139`; component `AttachSheet`.
**Build:** `ui/components/AttachmentBadge.kt`; counts from `observeCounts` into Home (financial
and normal cards) and archive rows.
**Tests:** Home and archive ViewModel tests include counts.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-15 — Attachment badges from docs/v1.2/PLAN-v1.2.md.
Match 138/139 PNGs. Counts come from one observed query, not one query per card.
End with the Done/ERROR block + Design line.
```

## Gate Q — Photos

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → ImageImporterTest and store tests green
[ ] On the RELEASE APK:
[ ] V2 camera opens with no permission dialog; picker limited to the remaining count; 5/5 disables add
[ ] V3 gallery storage: Android 10+ no prompt, photo in Pictures/Roozban; Android 8/9 prompt, deny → saved inside the app
[ ] V4 photo taken with location on → saved file has no GPS data
[ ] V5 pay a Once item with photos → photos in its payment detail; undo moves them back
[ ] V6 delete a reminder with an in-app and a gallery photo → gallery copy still in the gallery
[ ] Viewer swipe/zoom/share work; 📎 counts correct on Home and archive
```

---

# Group R — Financial UX & identity

## Phase 1.2-16 — Paid only from the due day · Sonnet

**Read:** TECHNICAL-v1.2 §7.1, §15. **Design:** `168`–`173`; components `CardRules`, `HomeV12`,
`NotifShade` (daybefore).
**Build:** Home cards and actions use `Payability`; upcoming cards have no Paid button; remove
`PaymentActionReceiver`, `ACTION_PAY_EARLY` and its manifest entry; day-before notice without
actions (tap → MainActivity).
**Tests:** Home ViewModel: R1 has no pay action, R5 has, overdue rows have; after pay → card gone.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-16 — Paid only from the due day from
docs/v1.2/PLAN-v1.2.md. Payability decides every Paid button. Remove the pay-early receiver and
the notice action completely. End with the Done/ERROR block + Design line.
```

## Phase 1.2-17 — Editor: notice switch & installment fields · Sonnet

**Read:** TECHNICAL-v1.2 §7.2, §7.3; W6. **Design:** `160`–`167`; components `EditorV12`,
`PreviewStates`.
**Build:** notice line with Switch and the five states (bound to `preNoticeEnabled`, master
setting, PreNoticeRule); scheduler respects `preNoticeEnabled`; installment fields as text state,
empty with placeholders, select-all on focus, empty → null/0.
**Tests:** Editor ViewModel: five switch states; empty fields save as null/0; «قسط بعدی» helper.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-17 — Editor: notice switch & installment fields
from docs/v1.2/PLAN-v1.2.md. Match 160–167 PNGs. Placeholders in onSurfaceVariant, never pre-filled 0.
End with the Done/ERROR block + Design line.
```

## Phase 1.2-18 — Language, name & icon · Sonnet

**Read:** TECHNICAL-v1.2 §8 (all); W2, W5, W7; icon choice in design-corrections-v1.2.
**Design:** `140` (concept 3 only), `150`–`155`.
**Build:** `LocaleInit` wired in `MainActivity` before `setContent`; `app_name` untranslatable,
removed from `values-en`; every English string that names the app uses `\u2068روزبان\u2069`;
English Paid label "Mark paid"; copy the six files from `docs/v1.2/icon/` to the listed folders,
delete the template `mipmap-*/ic_launcher*.webp`, keep manifest icon references.
**Tests:** none new (LocaleInit tested in 1.2-05); grep for "Roozban" / "Day-Guardian" in `res/`
→ nothing.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-18 — Language, name & icon from docs/v1.2/PLAN-v1.2.md.
Copy the icon files from docs/v1.2/icon/ exactly (concept 3) — do not redraw. No user-visible
"Roozban" or "Day-Guardian" anywhere. End with the Done/ERROR block + Design line.
```

## Gate R — Financial UX & identity

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleDebug assembleRelease → green
[ ] On the RELEASE APK:
[ ] V7 notice switch: all five editor states; switch off → no notice the day before
[ ] V8 no Paid button before the due day; present from 00:00; day-before notice has no buttons
[ ] V9 uninstall, set the phone to English, install → app opens in Persian; switch to English in
    Settings → title and notifications still «روزبان»
[ ] V10 icon in circle and squircle launchers; themed icon on Android 13+; status-bar icon readable
    (if not readable, tell me before approving the 4-ray fallback)
```

---

# Group S — Store release

## Phase 1.2-19 — Release 1.2.0 · Sonnet

**Read:** TECHNICAL-v1.2 §9.4, §11 (whatsnew_120), §12, §13.1; `RELEASE-SIGNING.md` step 6.
**Build:** `appMinor = "2"` → 1.2.0 (10200); What's new 1.2.0; CHANGELOG `## 1.2.0 — <date>`;
README features; `./gradlew bundleRelease assembleRelease`; copy `mapping.txt` to
`release-archive/1.2.0/`; report file paths and sizes of the AAB and APK.
**Tests:** full suite.

**Prompt**
```
Use the day-guardian skill. Run Phase 1.2-19 — Release 1.2.0 from docs/v1.2/PLAN-v1.2.md.
No new features. Bump to 1.2.0, What's new, CHANGELOG, build AAB + APK, archive mapping.txt.
End with the Done/ERROR block, then print the Gate S checklist.
```

## Gate S — Store release 1.2.0

```
[ ] ./gradlew testDebugUnitTest lintDebug assembleRelease bundleRelease → green
[ ] ./gradlew connectedDebugAndroidTest → green
[ ] V11 uninstall → install roozban-1.1.0.apk → add reminders, a paid item, notices on →
    install the 1.2.0 RELEASE APK over it → data kept, notices still on, What's new once
[ ] V12 §9.4 checks on the final APK: no INTERNET, not debuggable, v2+v3 signatures,
    only MainActivity and SystemEventsReceiver exported
[ ] Full regression on the RELEASE APK: v1.0 M1–M12, v1.1 F1–F12, v1.2 V1–V10
[ ] release-archive/1.2.0/mapping.txt exists and is backed up; keystore backed up in two places
[ ] Settings → About shows «نسخهٔ ۱.۲.۰»
[ ] docs/v1.3/BACKLOG.md reviewed (send it to me to start v1.3)
[ ] git log: Phase 1.2-01 … 1.2-19 (+ Fix Gate commits); nothing pushed
```
