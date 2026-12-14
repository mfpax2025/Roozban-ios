# Design corrections v1.2 — binding

Agreed after the v1.2 design review. Where a board and this file differ, **this file wins**.
v1.0 C1–C4 and v1.1 V1–V4 still apply.

## Icon choice
Concept 3 «خورشید‌ـ‌ساعت» (sun with clock hands). Use the files in `docs/v1.2/icon/` exactly.
Concept 1 is shown as "selected" in board 140 — ignore that label.
Fallback (only with the user's approval at Gate V10): a 4-ray notification silhouette if the 8-ray
one is unreadable in the status bar. The launcher icon never changes.

## W1 — «فردا همین ساعت»
Means the reminder's original time on the day after the original ring (board 112 shows 08:00
while the other presets count from 09:20). Hidden when that time has already passed.

## W2 — The name is always «روزبان» in Persian script
Also inside English sentences, wrapped in U+2068 … U+2069. Never "Roozban" or "Day-Guardian" in
any user-visible text (board 154 is right).

## W3 — Delete wording on the payment screen
In payment detail the viewer's delete dialog says «این تصویر از پرداخت حذف شود؟».
The gallery note stays.

## W4 — Snooze sheet confirm button
Select an option, then «تعویق تا ساعت …» / «تعویق تا فردا، …». The default is pre-selected.

## W5 — English Paid label
"Mark paid" (English only). Persian stays «پرداخت شد» / «وصول شد».

## W6 — Hint colors
«مثلاً ۳۶» / «مثلاً ۱۱» are placeholders in `onSurfaceVariant` (Material 3), never shown as values.

## W7 — Monochrome icon
`fillType="evenOdd"` (already set in `docs/v1.2/icon/ic_launcher_monochrome.xml` and
`ic_notification.xml`).
