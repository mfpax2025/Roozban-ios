# Day-Guardian (روزبان) v1.2 — Snooze, Photos, Store Release — Technical Specification

App version: **1.2.0** (versionCode 10200) · Database version: **3**

This file **adds to** `docs/TECHNICAL.md` (v1.0) and `docs/v1.1/TECHNICAL-v1.1.md`. Where those
files and this one differ, this one wins (§15 lists every change). Where the **existing code**
differs from any spec, see §3 (backlog rule). Design: `docs/v1.2/design/`. Plan:
`docs/v1.2/PLAN-v1.2.md`.

---

## Contents

1. Scope
2. Locked decisions
3. Backlog rule
4. Database v3 and settings
5. Flexible snooze
6. Photo attachments
7. Financial UX changes
8. Language, name and icon
9. Release build
10. UI
11. Strings
12. Versioning
13. Testing
14. Allowed classes added and removed
15. Changes to v1.0 / v1.1 rules

---

## 1. Scope

| # | Feature |
|---|---|
| 1 | Snooze up to 24 h: 10 presets, custom duration, custom time; from the alarm screen, the ringing notification and the missed notification |
| 2 | Up to 5 photos per reminder or per archived payment; camera or photo picker; stored in the app or in the gallery |
| 3 | Store-ready release: R8 + resource shrinking, rules, log stripping, backup policy, signing, AAB + APK |
| 4 | Database v3, version 1.2.0 |
| 5 | App icon: concept 3 «خورشید‌ـ‌ساعت» (sun with clock hands) |
| 6 | Persian is the language on first launch, whatever the phone language |
| 7 | App name «روزبان» everywhere, also inside English text |
| 8 | Per-item switch for the day-before notice (Settings switch stays as master) |
| 9 | Installment number fields start empty with hints |
| 10 | «پرداخت شد» only from the due day; no paying early |

**Out of scope:** video/PDF attachments, OCR, cropping/editing, photo backup/export, app lock,
screenshot blocking, root/tamper detection, Play Integrity, store listing graphics and privacy-policy
hosting. The v1.1 deviation report and the archive bug are in `docs/v1.3/BACKLOG.md`.

---

## 2. Locked decisions

| # | Decision |
|---|---|
| O1 | **Offline guarantee.** No `INTERNET` permission (removed with `tools:node="remove"`), no analytics, crash reporting, ads, Firebase, Google Play services, downloadable fonts or network modules. Checked in the merged manifest at every gate |
| G1 | **No new dependency** in v1.2. Photo picker (activity), pager and zoom (Compose foundation), `android.media.ExifInterface` (framework) |
| G2 | Database v3 through one AutoMigration 2 → 3 |
| G3 | Photos are resized to ≤ 2048 px (long side) and re-encoded as JPEG 85 %: all metadata, including location, is dropped |
| G4 | No `CAMERA`, `READ_MEDIA_*` or `READ_EXTERNAL_STORAGE` permission. `WRITE_EXTERNAL_STORAGE` only with `maxSdkVersion="28"` |
| G5 | Payment photos are never deleted; photos of a Once financial item move to its payment when paid |
| G6 | «پرداخت شد» exists only when `isPayable` (§7.1) is true; paying early is removed |
| G7 | Android 12+: cloud backup off, device-to-device transfer on. Android 8–11: backup off |
| G8 | Release: minify + shrinkResources, signing key outside the repository, v2 + v3 signatures, AAB and APK |
| G9 | Design corrections W1–W7 (`docs/v1.2/design/design-corrections-v1.2.md`) are binding |

---

## 3. Backlog rule

v1.2 is specified against TECHNICAL v1.0/v1.1. The code may differ (known: notes in
`docs/TECHNICAL.md` about KSP2, live clock, wall clock, `app_language`, inexact alarms; the archive
bug). For every difference a phase meets:

1. Implement v1.2 against the **code as it is**, keeping v1.2's intent.
2. Add one line to `docs/v1.3/BACKLOG.md`:
   `| Phase 1.2-NN | spec says … | code does … | file(s) |`.
3. Stop with `ERROR` only if the difference makes the phase impossible.

Never "fix" an earlier version's behavior inside a v1.2 phase unless the phase says so.

---

## 4. Database v3 and settings

### 4.1 `reminders` — new column

| Column | Type | Default |
|---|---|---|
| preNoticeEnabled | INTEGER NOT NULL | `@ColumnInfo(defaultValue = "1")` |

### 4.2 `attachments` — new table

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #18

```kotlin
@Entity(tableName = "attachments", indices = [Index(value = ["ownerType", "ownerId"])])
data class AttachmentEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val ownerType: String,      // "REMINDER" | "PAYMENT"
    val ownerId: Long,          // no foreign key (payments outlive reminders)
    val storage: String,        // "INTERNAL" | "GALLERY"
    val location: String,       // INTERNAL: file name "<uuid>.jpg" in files/attachments; GALLERY: content:// URI
    val width: Int, val height: Int, val sizeBytes: Long,
    val position: Int,          // 0..4, order shown
    val createdAt: Long,
)
```

`AttachmentDao`: `observeFor(ownerType, ownerId): Flow` · `countFor(ownerType, ownerId)` ·
`observeCounts(ownerType): Flow<List<OwnerCount>>` (for 📎 badges) · `insert` · `deleteById` ·
`deleteFor(ownerType, ownerId)` · `moveOwner(fromType, fromId, toType, toId)` · `allInternalLocations()`.

Migration test (instrumented): v2 database with reminders (financial and not) and payments →
migrate to 3 → all v2 data unchanged, `preNoticeEnabled = 1` everywhere, `attachments` empty.
Commit `app/schemas/.../3.json`.

### 4.3 Settings (DataStore)

| Key | Type | Default |
|---|---|---|
| `snooze_minutes` | Int, one of 5, 10, 15, 30, 60, 120, 180, 360, 720, 1440 | unchanged (10) |
| `photo_storage` | `INTERNAL` / `GALLERY` | `INTERNAL` |
| `locale_initialized` | Boolean | false |

---

## 5. Flexible snooze

### 5.1 `domain/schedule/SnoozeOptions.kt` (pure)

Input: `now: ZonedDateTime`, `originalAt: ZonedDateTime` (the ring time of the alarm being
snoozed; for a missed alarm its due time), `nextRegular: ZonedDateTime?`, `defaultMinutes`.

| Option | Target |
|---|---|
| Presets 5, 10, 15, 30, 60, 120, 180, 360, 720 min | `now + minutes` |
| «فردا همین ساعت» (W1) | `originalAt.toLocalDate() + 1 day` at `originalAt.toLocalTime()`; **hidden** if `≤ now` |
| Custom duration | `now + h·60 + m`, 5 … 1440 min (UI steps of 5); > 1440 → error «حداکثر ۲۴ ساعت» |
| Custom time (v1.0 C3) | today at that time, or tomorrow if `≤ now` |

Every target must satisfy `now < target ≤ now + 24 h` (checked again in `Snooze`).
Note line: target `== nextRegular` → «زنگ عادیِ بعدی هم … است» (they ring once, v1.0 60-s rule);
target `> nextRegular` → «زنگ عادیِ بعدی زودتر است: …»; otherwise none. The preset equal to
`defaultMinutes` is pre-selected; the confirm button reads «تعویق تا ساعت ۰۸:۱۰» or
«تعویق تا فردا، ۰۸:۰۰» (W4).

### 5.2 Test vectors — fixed truth (zone `Asia/Tehran`)

| ID | now | originalAt | Option | Expected |
|---|---|---|---|---|
| SN01 | 1405-07-25 08:00 | 07-25 08:00 | presets | 08:05, 08:10, 08:15, 08:30, 09:00, 10:00, 11:00, 14:00, 20:00 |
| SN02 | 1405-07-25 08:00 | 07-25 08:00 | tomorrow | 1405-07-26 08:00; nextRegular 07-26 08:00 → "equal" note |
| SN03 | 1405-07-25 09:20 | 07-25 08:00 | presets | 09:25, 09:30, 09:35, 09:50, 10:20, 11:20, 12:20, 15:20, 21:20 |
| SN04 | 1405-07-25 09:20 | 07-25 08:00 | tomorrow | 1405-07-26 08:00 (22 h 40 m) |
| SN05 | 1405-07-26 08:30 | 07-25 08:00 | tomorrow | hidden (07-26 08:00 ≤ now) |
| SN06 | 1405-07-25 08:00 | — | duration 6:30 | 1405-07-25 14:30 «امروز» |
| SN07 | 1405-07-25 08:00 | — | duration 22:00 | 1405-07-26 06:00 «فردا» |
| SN08 | 1405-07-25 08:00 | — | duration 24:00 | 1405-07-26 08:00 (allowed) |
| SN09 | 1405-07-25 08:00 | — | duration 24:05 | error «حداکثر ۲۴ ساعت» |
| SN10 | 1405-07-25 08:00 | — | duration 0:00 | invalid (confirm disabled) |
| SN11 | 1405-07-25 08:00 | — | time 07:59 | 1405-07-26 07:59 |
| SN12 | 1405-07-25 08:00 | — | time 08:00 | 1405-07-26 08:00 (rollover, = 24 h) |
| SN13 | 1405-07-25 08:00 | 07-25 08:00 | 12 h, nextRegular 07-25 18:00 | 20:00, note «زنگ عادیِ بعدی زودتر است: ۱۸:۰۰» |

### 5.3 Entry points

| From | Opens |
|---|---|
| Alarm screen «تعویق…» | `SnoozeSheet` (boards 100–103) |
| Ringing notification «تعویق…» | `PendingIntent.getActivity` → `AlarmActivity` with `EXTRA_OPEN_SNOOZE = true` (boards 110/111) |
| Missed notification «تعویق…» | `PendingIntent.getActivity` → `MainActivity` with `EXTRA_SNOOZE_REMINDER_ID`; Home shows the sheet over a scrim (boards 112/113) |

Notification actions that open UI must be activity PendingIntents (Android 12 trampoline rule).
Snoozing a missed Once reminder sets `enabled = true` (v1.1 rule). The ledger is not touched.

---

## 6. Photo attachments

### 6.1 Model

```kotlin
enum class AttachmentOwnerType { REMINDER, PAYMENT }
enum class PhotoStorage { INTERNAL, GALLERY }
data class Attachment(val id: Long, val ownerType: AttachmentOwnerType, val ownerId: Long,
    val storage: PhotoStorage, val location: String, val width: Int, val height: Int,
    val sizeBytes: Long, val position: Int, val createdAt: Instant)
const val MAX_PHOTOS = 5
```

### 6.2 Adding

> ⚠ v1.3: superseded — see docs/v1.3/TECHNICAL-v1.3.md §11 (B6)

1. Remaining = `5 − count`. Remaining 0 → add tile disabled («حداکثر ۵ تصویر»).
2. **Picker:** remaining ≥ 2 → `PickMultipleVisualMedia(remaining)`; remaining 1 →
   `PickVisualMedia`. Type `ImageOnly`. No Google Play services backport entry in the manifest.
   The androidx contract falls back to the system document picker where no photo picker exists.
3. **Camera:** `TakePicture` into `cacheDir/camera/<uuid>.jpg` through `FileProvider`
   (authority `${applicationId}.files`). Shown only if an app resolves
   `MediaStore.ACTION_IMAGE_CAPTURE` (manifest `<queries>` entry for that action). No `CAMERA`
   permission declared. The temp file is deleted after import.
4. Every source URI goes through `ImageImporter`, then to the store chosen in Settings.

### 6.3 `ImageImporter` + `core/image/ImageSizing.kt` (sizing is pure)

- Read bounds (`inJustDecodeBounds`). `sampleSize`: start 1; while `longSide / (sample·2) ≥ 2048`
  → `sample·2`. Decode with it.
- Orientation from `android.media.ExifInterface(InputStream)`; rotate/flip accordingly.
- If the long side > 2048 → scale so long side = 2048, other side `round(other · 2048 / long)`.
- Compress `JPEG, 85`. The output has no EXIF at all (re-encoded bitmap).
- Runs on `Dispatchers.IO`; one photo at a time; recycle bitmaps.

| ID | Source (w×h, EXIF orientation) | sample | Output |
|---|---|---|---|
| IM01 | 4000×3000, 1 | 1 | 2048×1536 |
| IM02 | 8000×6000, 1 | 2 | 2048×1536 |
| IM03 | 12000×9000, 1 | 4 | 2048×1536 |
| IM04 | 1600×1200, 1 | 1 | 1600×1200 (no scaling) |
| IM05 | 3000×4000, 1 | 1 | 1536×2048 |
| IM06 | 4000×3000, 6 (rotate 90°) | 1 | 1536×2048 |
| IM07 | 2048×100, 1 | 1 | 2048×100 |

Instrumented test: a JPEG with GPS EXIF and orientation 6 → output has no GPS tags and is portrait.

### 6.4 Storing

| Storage | API 29+ | API 26–28 |
|---|---|---|
| INTERNAL | `filesDir/attachments/<uuid>.jpg` | same |
| GALLERY | `MediaStore.Images` insert, `RELATIVE_PATH = "Pictures/Roozban"`, `IS_PENDING` 1 → write → 0; location = returned URI | needs `WRITE_EXTERNAL_STORAGE` (runtime, rationale string §11); file in `Pictures/Roozban`, inserted into MediaStore with `DATA`; denied → save INTERNAL + snackbar «در داخل برنامه ذخیره شد» |

Display name `roozban_<yyyyMMdd_HHmmss>.jpg` (Gregorian, Latin digits — a file name, not UI).

### 6.5 Showing and sharing

- `ThumbnailLoader`: decodes with `inSampleSize` to the requested pixel size, `LruCache` (1/8 of
  max memory), on IO. Missing file / revoked URI → placeholder «تصویر در دسترس نیست» with remove.
- Viewer: `HorizontalPager` (RTL order), pinch-zoom via `transformable`, full-res decode limited to
  2× screen size, background token `viewerBackground` #0A0D0E in both themes.
- Share: INTERNAL → `FileProvider` URI + `FLAG_GRANT_READ_URI_PERMISSION`; GALLERY → its URI;
  `Intent.createChooser(ACTION_SEND, "image/jpeg")`.
- FileProvider paths (`res/xml/file_paths.xml`): `<cache-path name="camera" path="camera/"/>`
  and `<files-path name="attachments" path="attachments/"/>` only. `exported="false"`,
  `grantUriPermissions="true"`.

### 6.6 Ownership rules

> ⚠ v1.3: superseded — see docs/v1.3/TECHNICAL-v1.3.md §8 (B4: AT09 also deletes rows whose owner is missing)

| ID | Event | Effect on photos |
|---|---|---|
| AT01 | Add to an owner with 2 photos, picker returns 3 | positions 2, 3, 4; count 5 |
| AT02 | Add when count is 5 | rejected; add tile disabled |
| AT03 | Remove one | row deleted; INTERNAL file deleted; GALLERY item untouched; positions re-packed 0…n-1 |
| AT04 | Pay a **Once** financial reminder (L05 or due-today L06) | all its REMINDER photos move to the new/updated PAYMENT row, same transaction, order kept |
| AT05 | Undo AT04 (L07/L08) | photos move back to the reminder |
| AT06 | Pay a row of a **recurring** reminder | reminder photos stay; the payment starts with none |
| AT07 | Delete reminder | its REMINDER photos removed as AT03; PAYMENT photos of its paid rows kept |
| AT08 | Reminder delete undo | photos restored only if INTERNAL files still exist (deletion of files happens when the snackbar ends) |
| AT09 | App start (`AttachmentJanitor`) | delete files in `files/attachments` that no row references; never touches GALLERY |

AT08 detail: `DeleteReminder` removes rows at once but defers INTERNAL file deletion until the undo
snackbar is dismissed (or on next start through AT09). Rows are re-inserted on undo.

---

## 7. Financial UX changes

### 7.1 `domain/finance/Payability.kt` (pure)

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #15

`isPayable(row)` = `row.status == UNPAID && row.dueEpochDay ≤ today`.
`isPayable(reminder)` = financial, enabled, `nextTriggerAt != null`,
`epochDay(nextTriggerAt) == today` (pay before the alarm on the due day → v1.1 L06, alarm skipped).

Fixture F (TECHNICAL-v1.1 §4.3), `now` = 1405-07-25 10:00:

| ID | Item | Expected |
|---|---|---|
| PY01 | P4, P5, P6 (overdue rows) | payable |
| PY02 | R5 (next today 12:00) | payable |
| PY03 | R1 (next 1405-08-01) | not payable — card has **no** Paid button |
| PY04 | R2 (next 1405-07-30) at `now` | not payable |
| PY05 | R2 at 1405-07-29 23:59 | not payable |
| PY06 | R2 at 1405-07-30 00:00 | payable |
| PY07 | R6 received (next 1405-08-05) | not payable |
| PY08 | R5 disabled by the user | not payable |

Removed: `PaymentActionReceiver`, `ACTION_PAY_EARLY`, the notice's action button. The day-before
notice is information only; tap → MainActivity. Alarm screen and ringing notification Paid remain
(they only exist on the due day).

### 7.2 Per-item day-before switch

Notice scheduled only if v1.1 §5.1 conditions **and** `preNoticeEnabled` **and** master
`pre_notice_enabled`. Editor states (boards 160–163):

| State | Switch | Line |
|---|---|---|
| on | on, enabled | «یادآوری پیش از سررسید: پنج‌شنبه ۳۰ مهر، ۰۹:۰۰» |
| off | off, enabled | same text dimmed «خاموش — …» |
| daily | disabled | «ندارد — یادآور روزانه» |
| less than a day | disabled | «ندارد — کمتر از یک روز تا سررسید» |
| master off | disabled | «در تنظیمات خاموش است» |

Vectors: PN13 `preNoticeEnabled = false` on R1 → none; PN14 master off + item on → none;
PN15 both on → v1.1 PN01 result.

### 7.3 Installment fields

State holds the raw text. Empty total → `installmentTotal = null`; empty paid-before → 0.
Placeholders «مثلاً ۳۶» / «مثلاً ۱۱» in `onSurfaceVariant` (W6). On focus with a value, select all
(`TextFieldValue(selection = TextRange(0, text.length))`). Number keyboard; Persian and Latin digits
via `AmountText.parse`-style digit parsing.

---

## 8. Language, name and icon

### 8.1 First-launch language (`core/locale/LocaleInit.kt`, decision is pure)

| ID | `locale_initialized` | App locales (AppCompat) | Action |
|---|---|---|---|
| LG01 | false | empty | set `fa`, mark initialized |
| LG02 | false | `en` | keep `en`, mark initialized |
| LG03 | false | `fa` | keep, mark initialized |
| LG04 | true | anything | nothing |
| LG05 | false (upgrade from 1.1), empty | empty | set `fa` (the user never chose) |

Runs in `MainActivity.onCreate` before `setContent` (AppCompat applies it with a recreate).
If v1.0 stores the language elsewhere (`app_language`), use that as "the user chose" (§3).

### 8.2 Name

- `values/strings.xml`: `<string name="app_name" translatable="false">روزبان</string>`;
  remove `app_name` from `values-en`.
- Inside English strings the name is written `\u2068روزبان\u2069`
  (e.g. `About \u2068روزبان\u2069 · version %s`). Never "Roozban" or "Day-Guardian" in UI text (W2).
- Report title (v1.1 §7.2) English: `\u2068روزبان\u2069 payment report`.

### 8.3 Icon (concept 3)

Ready files in `docs/v1.2/icon/` (generated from the design SVG paths; copy, do not redraw):

| File | Goes to |
|---|---|
| `ic_launcher.xml`, `ic_launcher_round.xml` | `res/mipmap-anydpi-v26/` |
| `ic_launcher_background.xml`, `ic_launcher_foreground.xml`, `ic_launcher_monochrome.xml` | `res/drawable/` |
| `ic_notification.xml` | `res/drawable/` (replaces the v1.0 one) |

Delete the template's `mipmap-*/ic_launcher*.webp` files. Manifest keeps `@mipmap/ic_launcher` and
`@mipmap/ic_launcher_round`. Store icon: `docs/v1.2/store/icon-512.png` (512 × 512, opaque,
upload to Play / Bazaar / Myket; not packaged in the app).

---

## 9. Release build

### 9.1 `app/build.gradle.kts`

```kotlin
import java.util.Properties

val keystoreProps = Properties().apply {
    rootProject.file("keystore.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
}

android {
    signingConfigs {
        create("release") {
            if (keystoreProps.isNotEmpty()) {
                storeFile = file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
                enableV1Signing = false
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            isDebuggable = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (keystoreProps.isNotEmpty()) signingConfig = signingConfigs.getByName("release")
        }
    }
    dependenciesInfo { includeInApk = false; includeInBundle = false }
    packaging { resources { excludes += setOf("DebugProbesKt.bin", "kotlin-tooling-metadata.json") } }
}
```

`.gitignore` adds `keystore.properties`, `*.jks`, `*.keystore`, `release-archive/`.
Signing guide: `docs/v1.2/RELEASE-SIGNING.md`.

### 9.2 `app/proguard-rules.pro`

```
-keep @kotlinx.serialization.Serializable class com.partertebat.dayguardian.navigation.** { *; }
-keepclassmembers enum com.partertebat.dayguardian.** {
    <fields>;
    public static **[] values();
    public static ** valueOf(java.lang.String);
}
-assumenosideeffects class android.util.Log {
    public static int v(...);
    public static int d(...);
    public static int i(...);
}
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
```

Add a rule only after a release-build failure proves it is needed; write the reason in a comment
above it.

### 9.3 Manifest

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #19

> ⚠ v1.3: superseded — see docs/v1.3/TECHNICAL-v1.3.md §11 (B3)

```xml
<uses-permission android:name="android.permission.INTERNET" tools:node="remove" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />
<queries>
    <intent><action android:name="android.media.action.IMAGE_CAPTURE" /></intent>
</queries>
<application
    android:allowBackup="false"
    android:dataExtractionRules="@xml/data_extraction_rules"
    android:usesCleartextTraffic="false" … >
    <provider
        android:name="androidx.core.content.FileProvider"
        android:authorities="${applicationId}.files"
        android:exported="false"
        android:grantUriPermissions="true">
        <meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/file_paths" />
    </provider>
```

`res/xml/data_extraction_rules.xml` (Android 12+; `allowBackup="false"` turns cloud backup off and
keeps device transfer on, these rules make both explicit):

```xml
<data-extraction-rules>
    <cloud-backup>
        <exclude domain="root" path="." />
        <exclude domain="file" path="." />
        <exclude domain="database" path="." />
        <exclude domain="sharedpref" path="." />
        <exclude domain="external" path="." />
    </cloud-backup>
    <device-transfer>
        <include domain="database" path="." />
        <include domain="file" path="." />
        <include domain="sharedpref" path="." />
    </device-transfer>
</data-extraction-rules>
```

Exported audit: `MainActivity` (launcher) and `SystemEventsReceiver` only. Everything else
`exported="false"` explicitly.

### 9.4 Outputs and checks

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #20

> ⚠ v1.3: superseded — see docs/v1.3/TECHNICAL-v1.3.md §11 (B3)

| Item | Command / place |
|---|---|
| AAB (Google Play) | `./gradlew bundleRelease` → `app/build/outputs/bundle/release/app-release.aab` |
| APK (Bazaar, Myket) | `./gradlew assembleRelease` → `app/build/outputs/apk/release/app-release.apk` |
| Mapping | copy `app/build/outputs/mapping/release/mapping.txt` to `release-archive/1.2.0/` (keep a backup) |
| No internet, not debuggable | `aapt2 dump badging app-release.apk` → no `android.permission.INTERNET`, no `application-debuggable` |
| Signatures | `apksigner verify -v --print-certs app-release.apk` → v2 true, v3 true |
| Exported | `apkanalyzer manifest print app-release.apk` → only the two components above exported |
| Lint | `lintVitalRelease` runs with the release build; 0 errors |

---

## 10. UI

| Screen / part | Boards | Notes |
|---|---|---|
| Snooze sheet | 100–103 | two-column preset grid, default pre-selected, rows «مدت دلخواه…» / «ساعت دلخواه…», note line, confirm button |
| Duration picker | 104–109 | two steppers (hours 0–24, minutes step 5), live result, error |
| Snooze from notification / missed | 110–113 | header with title + time; missed chip «یادآور از دست رفته، ساعت ۰۸:۰۰» |
| Editor photos | 120–125 | section «تصاویر», counter, `LazyRow` of thumbnails with ✕, add tile; full → disabled |
| Add-photo sheet | 126–127 | «دوربین» (hidden without a camera app), «انتخاب از گالری», «ذخیره در: …» + «تغییر» → Settings |
| Photo viewer | 130–133 | close, «n از N», source line, share, delete; dialog per W3 |
| Payment detail | 134–137 | route `PaymentDetail(paymentId)` from an archive row; facts, photos, «علامت پرداخت‌نشده» |
| 📎 indicators | 138–139 | on Home cards (financial and normal) and archive rows, from `observeCounts` |
| English UI | 150–155 | title «روزبان» in Persian script; notification header «روزبان» |
| Financial changes | 160–173 | per-item switch states, empty installment fields, Paid only from due day, notice without actions |
| Settings | none | new row «محل ذخیرهٔ تصاویر» (داخل برنامه / گالری گوشی) + note; snooze default list extended |
| Icon | 140 | see §8.3 |

New token: `viewerBackground` #0A0D0E (light and dark) in `ExtendedColors`. The placeholder photo
colors in the design are illustrations only — never implement them.

---

## 11. Strings

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #17

> ⚠ v1.3: superseded — see docs/v1.3/TECHNICAL-v1.3.md §11 (B9)

> ⚠ v1.3: superseded — see docs/v1.3/TECHNICAL-v1.3.md §11 (B10)

Copy every string that appears in the v1.2 design HTML. Additional strings:

| Key | Persian | English |
|---|---|---|
| snooze_note_equal | زنگ عادیِ بعدی هم %s است | The next regular ring is also %s |
| snooze_note_earlier | زنگ عادیِ بعدی زودتر است: %s | The next regular ring comes first: %s |
| snooze_max | حداکثر ۲۴ ساعت | Maximum 24 hours |
| photo_delete_payment | این تصویر از پرداخت حذف شود؟ | Remove this photo from the payment? |
| photo_unavailable | تصویر در دسترس نیست | Photo not available |
| photo_saved_internal | در داخل برنامه ذخیره شد | Saved inside the app |
| photo_gallery_rationale | برای ذخیرهٔ تصویر در گالری گوشی، اجازهٔ دسترسی به حافظه لازم است. | Storage permission is needed to save photos to the gallery. |
| settings_photo_storage | محل ذخیرهٔ تصاویر | Where photos are saved |
| settings_photo_internal | داخل برنامه | Inside the app |
| settings_photo_gallery | گالری گوشی | Phone gallery |
| settings_photo_note | با حذف برنامه، تصاویر داخل برنامه هم حذف می‌شوند. | Photos saved inside the app are removed when the app is uninstalled. |
| mark_paid (en only change) | پرداخت شد | Mark paid |
| about_version | درباره روزبان · نسخهٔ %s | About \u2068روزبان\u2069 · version %s |
| whatsnew_120 | تعویق تا ۲۴ ساعت · تصویر رسید و چک · آیکن تازه | Snooze up to 24 hours · Receipt and check photos · New icon |

---

## 12. Versioning

> ⚠ v1.3: superseded — see docs/v1.3/TECHNICAL-v1.3.md §11 (B9)

`appMinor = "2"` → 1.2.0, versionCode 10200. CHANGELOG `## 1.2.0 — <date>`. What's new shows
`whatsnew_120` once after updating. Room version 3. Mapping archived per §9.4.

---

## 13. Testing

| Area | Tests | Runs |
|---|---|---|
| SnoozeOptions | SN01–SN13 | JVM |
| ImageSizing | IM01–IM07 | JVM |
| Ownership | AT01–AT09 with fakes | JVM |
| Payability | PY01–PY08 on fixture F | JVM |
| Notice switch | PN13–PN15 | JVM |
| LocaleInit | LG01–LG05 | JVM |
| Migration 2→3, AttachmentDao | §4.2 | instrumented, gate |
| ImageImporter | GPS removed, orientation applied | instrumented, gate |

### 13.1 Manual checklist v1.2

| ID | Check |
|---|---|
| V1 | Snooze from the alarm screen, the ringing notification and the missed notification; «فردا همین ساعت»; 24 h limit |
| V2 | Camera opens with **no permission dialog**; picker allows only the remaining number; 5/5 disables add |
| V3 | Gallery storage on Android 10+: no prompt, photo in Pictures/Roozban. Android 8/9: prompt; deny → «در داخل برنامه ذخیره شد» |
| V4 | A photo taken with location on → the saved file has no GPS (check file details on the phone or with exiftool) |
| V5 | Pay a Once item with photos → payment detail shows them; undo moves them back |
| V6 | Delete a reminder with an in-app and a gallery photo → gallery copy remains |
| V7 | Per-item notice switch and master switch (all five editor states) |
| V8 | Paid button absent before the due day, present from 00:00; notice has no buttons |
| V9 | Fresh install on a phone set to English → app opens in Persian; switching to English keeps «روزبان» |
| V10 | Icon in circle/squircle launcher, themed icon on Android 13+, status-bar icon readable (else W-fallback with approval) |
| V11 | Upgrade 1.1.0 → 1.2.0: data kept, notices still on, language rule LG05 |
| V12 | Release APK: §9.4 checks pass; full regression (M1–M12, F1–F12, V1–V11) on the **release** APK |

---

## 14. Allowed classes added and removed

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #11

> ⚠ v1.3: superseded — see docs/v1.3/ALIGNMENT.md #12

> ⚠ v1.3: superseded — see docs/v1.3/TECHNICAL-v1.3.md §11 (B6)

Added: `domain/model`: Attachment, AttachmentOwnerType, PhotoStorage ·
`domain/schedule`: SnoozeOptions (+ result types) · `domain/finance`: Payability ·
`domain/repository`: AttachmentRepository (interface) · `domain/usecase`: AddPhotos, RemovePhoto,
MovePhotos (used by ledger use cases) · `core/image`: ImageSizing · `core/locale`: LocaleInit ·
`data/db`: AttachmentEntity, AttachmentDao · `data/repository`: RoomAttachmentRepository ·
`data/photos`: ImageImporter, InternalPhotoStore, GalleryPhotoStore, ThumbnailLoader,
AttachmentJanitor · `ui/components`: SnoozeSheet (rewritten), DurationPickerDialog, PhotosRow,
AddPhotoSheet, PhotoViewer, AttachmentBadge · `ui/archive`: PaymentDetailScreen,
PaymentDetailViewModel.
Removed: `alarm/PaymentActionReceiver` and its manifest entry; `ACTION_PAY_EARLY`.

---

## 15. Changes to v1.0 / v1.1 rules

| Earlier rule | v1.2 |
|---|---|
| v1.0 §8.1 snooze presets 5/10/15/30/60 | ten presets + duration + time, max 24 h (§5) |
| v1.0 §8.1 ringing notification «تعویق» = default minutes | opens the snooze sheet (§5.3) |
| v1.0 missed notification: tap only | plus «تعویق…» action (§5.3) |
| v1.0 §12 `app_name` translated | untranslatable «روزبان»; English text uses the isolated Persian name (§8.2) |
| v1.0 §12 language follows the device | Persian on first launch (§8.1) |
| v1.0 §3.2 dependencies | unchanged — no additions (G1) |
| v1.1 §4.1 L06 pay early | only when the due day is today (§7.1) |
| v1.1 §5.2 notice action «پرداخت شد» | removed; notice is information only |
| v1.1 §5.1 global switch only | plus per-item `preNoticeEnabled` (§7.2) |
| v1.1 §9 database 2 | 3 (§4) |
| v1.1 §11 card "upcoming" with outlined Paid | no Paid button (§7.1) |
