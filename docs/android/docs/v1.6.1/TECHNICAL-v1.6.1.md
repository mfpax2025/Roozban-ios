# Day-Guardian (روزبان) v1.6.1 — Patch: Archive Detail, Receipts, 10 Photos — Technical Note

App version: **1.6.1** (versionCode 10601) · Database version: **6** (unchanged)

Adds to TECHNICAL v1.0–v1.6; where they differ, this note wins. Plan: `docs/v1.6.1/PLAN-v1.6.1.md`.
New spec/code differences → `docs/v1.7/BACKLOG.md`. No design changes, no new dependency, no new
permission, offline guarantee unchanged.

---

## 1. Scope

| # | Change |
|---|---|
| P1 | Bug: tapping a paid row in the archive «پرداخت‌ها» tab does nothing; receipts are not visible |
| P2 | Photo limit 5 → **10** for payments and reminders |
| P3 | Permanent release-gate check: archive row → payment detail → receipt visible (on the RELEASE APK) |

---

## 2. P1 — The archive bug

### 2.1 Procedure (test first, both builds)

1. Install the **debug** and the **release** APK (signed) on the phone emulator (Pixel, API 34), each
   with data that has paid rows and receipts. Tap a paid row; open a receipt. Capture
   `adb logcat` for each. Report which build fails and the exact cause (stack trace or the line of
   code where the tap is lost).
2. Write the regression tests (§2.3) so they fail on the current code where possible.
3. Fix the root cause; state it in one sentence in the report and in `docs/v1.7/BACKLOG.md`
   (row with Status `Resolved in 1.6.1-01`).

### 2.2 Suspects to check (at least)

| # | Suspect | How to confirm | Allowed fix |
|---|---|---|---|
| a | 1.6-05 list keys (`"row:12"`) — the tap handler derives the payment id from the key | tap handler / navigation call receives a key string or fails to parse | pass the payment's own `id: Long` to the click lambda; keys are for lists only, never parsed |
| b | R8: the `PaymentDetail` route (or its serializer) is outside `com.partertebat.dayguardian.navigation` and is stripped in release | works in debug, fails in release; logcat shows a serializer/class error, or nothing navigates | keep every `@Serializable` route class wherever it lives — `-keep @kotlinx.serialization.Serializable class com.partertebat.dayguardian.** { *; }` and their companion `serializer()` — with a comment naming this bug; or move routes into `navigation/` |
| c | v1.5 motion: the tab `Crossfade` / `animateItem` wrapper or an overlay consumes the click | click reaches no handler in debug too; layout inspector shows the row under another node | apply `clickable` on the row root inside the animated item; no overlay above rows |
| d | Receipts: thumbnails fail to load (ThumbnailLoader / URI / FileProvider in release) | detail opens but thumbnails show the placeholder | fix the loading path; INTERNAL files read via the file path, GALLERY via the stored URI |

More than one may apply; fix every confirmed one. Never fix by weakening a test.

### 2.3 Regression tests — fixed truth

| ID | Case | Expected | Runs |
|---|---|---|---|
| RX01 | archive «پرداخت‌ها» tab, tap row of payment P (fixture G: G2 «اجاره خانه», 2 receipts) | `PaymentDetail(G2.id)` opens, title «اجاره خانه» | Compose UI (instrumented) |
| RX02 | in RX01's detail | two receipt thumbnails visible (not placeholders) | Compose UI |
| RX03 | tap a thumbnail | viewer opens at that photo, «۱ از ۲» | Compose UI |
| RX04 | row ⋮ → «جزئیات پرداخت» | same as RX01 | Compose UI |
| RX05 | click lambda for a row | receives `paymentId: Long` equal to the row's payment id (never derived from the list key) | JVM |

If suspect b is confirmed, also: a release-only smoke check script in the report (install release APK,
`adb shell am start` the app, steps for RX01–RX03) added to the gate checklist (§4).

---

## 3. P2 — Photo limit 10

- `MAX_PHOTOS = 10` (one constant; payments and reminders).
- UI texts take the number from the constant: counter «n از ۱۰», full text «حداکثر ۱۰ تصویر»
  (string with a number argument, Persian digits via `Digits.localize`).
- Picker: `PickMultipleVisualMedia(remaining)` when remaining ≥ 2, `PickVisualMedia` when 1, add
  disabled at 0 (v1.2 rules).
- Archive menu «افزودن رسید» greyed at 10 (v1.4 RC04 with 10).
- No DB change (`position` 0…9).

Updated fixed truth (supersedes the 5-photo numbers):

| ID | Case | Expected |
|---|---|---|
| AT01b | owner has 7, picker returns 3 | positions 7, 8, 9; count 10 |
| AT02b | owner has 10 | add rejected; add tile disabled; «حداکثر ۱۰ تصویر» |
| RC04b | payment has 10 photos | «افزودن رسید» disabled with «حداکثر ۱۰ تصویر» |
| PK01 | remaining 1 | single picker; remaining 9 → multiple picker with max 9 |

---

## 4. P3 — Permanent release-gate check

From v1.6.1 on, every release gate includes, on the **signed RELEASE APK**:

> **RX-gate:** open the archive → «پرداخت‌ها» → tap a paid row → payment detail opens → its receipts
> show as thumbnails → tap one → the viewer opens.

---

## 5. Strings

| Key | Persian | English |
|---|---|---|
| photos_max | حداکثر %s تصویر | Up to %s photos |
| photos_count | %1$s از %2$s | %1$s of %2$s |
| whats_new_item_1 | باز شدن جزئیات پرداخت در بایگانی | Payment details open from the archive |
| whats_new_item_2 | نمایش رسیدها در بایگانی | Receipts show in the archive |
| whats_new_item_3 | تا ۱۰ تصویر برای هر مورد | Up to 10 photos per item |

Replace the fixed «حداکثر ۵ تصویر» / "Up to 5 photos" strings with `photos_max`.

---

## 6. Versioning and release

`appPatch = "1"` → **1.6.1**, versionCode **10601**. DB 6. CHANGELOG `## 1.6.1 — <date>`. Mapping →
`release-archive/1.6.1/`. Permissions = TECHNICAL-v1.4 §14; no INTERNET; exported list unchanged.
Tests on phone emulators only (TECHNICAL-v1.6 §10).

---

## 7. Changes to earlier rules

| Earlier rule | v1.6.1 |
|---|---|
| v1.2 `MAX_PHOTOS = 5`, AT01/AT02, v1.4 RC04 | 10 (§3) |
| v1.2 §9.2 R8 rule for routes (navigation package only) | all `@Serializable` routes kept if suspect b is confirmed (§2.2) |
| Release gates | plus RX-gate (§4) |
| List keys (v1.6 §8 B5) | keys are never parsed for ids; click lambdas get the real id (RX05) |
