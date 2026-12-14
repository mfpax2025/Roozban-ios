# Day-Guardian (روزبان) v1.6.2 — Patch: Receipt from the Row Menu, Safer Unmark — Technical Note

App version: **1.6.2** (versionCode 10602) · Database version: **6** (unchanged)

Adds to TECHNICAL v1.0–v1.6.1; where they differ, this note wins. Plan: `docs/v1.6.2/PLAN-v1.6.2.md`.
New spec/code differences and root causes → `docs/v1.7/BACKLOG.md`. No design changes, no new
dependency, no new permission, offline guarantee unchanged. Tests on phone emulators only.

---

## 1. Scope

| # | Change |
|---|---|
| Q1 | Bug: archive row ⋮ → «افزودن رسید» → picked/taken photo is not attached to the payment |
| Q2 | «علامت پرداخت‌نشده» moves from the bottom of payment detail to the top-bar ⋮ menu, with a confirmation dialog (also from the archive row menu) |
| Q3 | RX-gate extended: receipt added **from the row menu** must appear in the payment's details |

---

## 2. Q1 — Receipt from the row menu

### 2.1 Procedure (test first)

1. On the Pixel API 34 emulator, with the **debug** and the **signed release** APK: archive →
   «پرداخت‌ها» → row ⋮ → «افزودن رسید» → (a) gallery, (b) camera → confirm. Repeat (a) with
   Developer options → **"Don't keep activities"** on. Capture `adb logcat`. Report the exact cause
   (which suspect, which line) before changing code.
2. Write RX06–RX10 (§2.4); report which fail on the current code.
3. Fix (§2.3); record the root cause in `docs/v1.7/BACKLOG.md` (Status `Resolved in 1.6.2-01`).

### 2.2 Suspects (check at least)

| # | Suspect | Sign |
|---|---|---|
| a | The picker/camera launcher lives inside the ⋮ menu or its sheet; the menu leaves composition while the system picker is open, so the result callback is gone | no AddPhotos call after the picker returns |
| b | The sheet is opened with a `PhotoOwner.Pending` owner (attach-after-Save mode) instead of `Existing(PAYMENT, id)` | a file is stored but no attachment row; the start-up cleanup removes it |
| c | Wrong id: reminder id or a list key instead of the payment id | an attachment row exists with the wrong owner |
| d | Release-only (R8 / FileProvider path) | debug works, release fails |

### 2.3 Required design of the fix

- `ArchiveScreen` owns the gallery and camera launchers (`rememberLauncherForActivityResult` at
  screen level, always in composition); the ⋮ menu and the add sheet only **request** a launch.
- The target payment id is kept in the archive ViewModel's `SavedStateHandle`
  (`pendingReceiptPaymentId`) before launching; it survives recreation and process death.
- On a result: `AddPhotos(PhotoOwner.Existing(PAYMENT, pendingReceiptPaymentId), uris)` through the
  shared photo component's importer path (same rules: importer, storage choice, `MAX_PHOTOS`), then
  clear the pending id, update the 📎 count, snackbar «رسید اضافه شد». Cancelled result → clear
  the pending id, nothing else.
- Camera: the temp file path is also kept in `SavedStateHandle` (as in the shared component).
- The add sheet header stays «رسید برای: <title> · <month>»; «افزودن رسید» stays disabled at
  `MAX_PHOTOS`.

### 2.4 Regression tests — fixed truth

Use a test `ActivityResultRegistry` (via `LocalActivityResultRegistryOwner`) to return results.
Fixture G: payment G1 «قسط وام رسالت», 0 photos.

| ID | Case | Expected | Runs |
|---|---|---|---|
| RX06 | ⋮ → «افزودن رسید» → gallery returns 1 image | attachment owner PAYMENT(G1.id); row «📎 ۱»; snackbar «رسید اضافه شد» | Compose UI |
| RX07 | as RX06, but the screen is recreated between launch and result | same as RX06 (pending id restored) | Compose UI |
| RX08 | ⋮ → «افزودن رسید» → camera returns `true` | attached to PAYMENT(G1.id) | Compose UI |
| RX09 | picker cancelled | nothing attached, no snackbar, pending id cleared | Compose UI |
| RX10 | after RX06, open G1's payment detail | one receipt thumbnail visible | Compose UI |

---

## 3. Q2 — Safer «علامت پرداخت‌نشده»

- Payment detail: remove the bottom button; nothing is placed at the bottom of the screen. Add a
  top-bar `IconButton` ⋮ (end side) with a `DropdownMenu` containing «علامت پرداخت‌نشده» (hidden when
  the reminder is gone — v1.3 OR02).
- Confirmation `AlertDialog` (payment detail **and** archive row menu):
  title «این پرداخت به پرداخت‌نشده برگردد؟», text «پرداخت از بایگانی خارج می‌شود و دوباره در
  صفحهٔ اصلی نمایش داده می‌شود.», confirm «برگرداندن», dismiss «انصراف».
- Confirm → `MarkUnpaid` (v1.1 L09 / v1.3 rules) → payment detail closes → archive shows snackbar
  «پرداخت به پرداخت‌نشده برگشت».

| ID | Case | Expected | Runs |
|---|---|---|---|
| UM01 | open payment detail | no button at the bottom; top-bar ⋮ has «علامت پرداخت‌نشده» | Compose UI |
| UM02 | choose it → «انصراف» | no change, detail stays open | Compose UI |
| UM03 | choose it → «برگرداندن» | `MarkUnpaid` once; detail closes; snackbar on archive; row gone from the archive | Compose UI |
| UM04 | reminder deleted | ⋮ menu has no «علامت پرداخت‌نشده» (menu may be hidden if empty) | Compose UI |
| UM05 | archive row ⋮ → «علامت پرداخت‌نشده» | same dialog; confirm behaves as UM03 | Compose UI |

---

## 4. Q3 — RX-gate (extended, every release from now on)

On the **signed RELEASE APK**: archive → «پرداخت‌ها» → tap a paid row → detail opens → receipts
visible → viewer opens; **and** row ⋮ → «افزودن رسید» → gallery → confirm → «📎» count +1 → the new
receipt is visible in that payment's details.

---

## 5. Strings

| Key | Persian | English |
|---|---|---|
| unmark_confirm_title | این پرداخت به پرداخت‌نشده برگردد؟ | Mark this payment as unpaid? |
| unmark_confirm_text | پرداخت از بایگانی خارج می‌شود و دوباره در صفحهٔ اصلی نمایش داده می‌شود. | It leaves the archive and shows on Home again. |
| unmark_confirm_ok | برگرداندن | Mark unpaid |
| unmark_done | پرداخت به پرداخت‌نشده برگشت | Payment marked as unpaid |
| whats_new_item_1 | افزودن رسید از منوی بایگانی درست شد | Adding a receipt from the archive menu works |
| whats_new_item_2 | «علامت پرداخت‌نشده» به منوی بالای صفحه رفت | "Mark unpaid" moved to the top menu |
| whats_new_item_3 | بهبودهای کوچک و پایداری بیشتر | Small improvements and more stability |

Reuse existing keys for «انصراف», «علامت پرداخت‌نشده», «رسید اضافه شد».

---

## 6. Versioning and release

`appPatch = "2"` → **1.6.2**, versionCode **10602**. DB 6. CHANGELOG `## 1.6.2 — <date>`. Mapping →
`release-archive/1.6.2/`. Permissions = TECHNICAL-v1.4 §14; no INTERNET; exported list unchanged.

---

## 7. Changes to earlier rules

| Earlier rule | v1.6.2 |
|---|---|
| v1.4 §9 receipt from the row menu (sheet launches the picker) | launchers owned by `ArchiveScreen`, pending id in `SavedStateHandle` (§2.3) |
| v1.2 §10 / boards 134–137 bottom «علامت پرداخت‌نشده» | top-bar ⋮ menu + confirmation (§3) |
| v1.4 §9 row menu unmark (immediate) | confirmation dialog (§3) |
| v1.6.1 §4 RX-gate | extended (§4) |
