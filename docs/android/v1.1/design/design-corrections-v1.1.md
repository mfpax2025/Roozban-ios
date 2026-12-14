# Design corrections v1.1 — binding

Agreed with the user after the v1.1 design review. Where a board and this file differ,
**this file wins**. The HTML and PNGs are not edited. v1.0 corrections C1–C4
(`docs/design/design-corrections.md`) still apply.

## V1 — Field «اقساط پرداخت‌شده تا امروز»

Boards 60/61 show «قسط بعدی: ۱۲ از ۳۶» without a way to know how many were already paid.
Add an optional numeric field directly after «تعداد کل اقساط — اختیاری», same outlined style:

- Label: «اقساط پرداخت‌شده تا امروز — اختیاری» / "Installments already paid — optional". Default 0.
- Must be less than the total when a total is set
  («تعداد پرداخت‌شده باید کمتر از تعداد کل باشد»).
- The helper «قسط بعدی: n از N» = paid-before + rows + 1 (TECHNICAL-v1.1 §4.1 L03).

## V2 — Received checks use «وصول شد»

As the card sheet (56/57, card 6) shows: received checks have «وصول شد» instead of
«پرداخت شد» (card, notice action, alarm, ringing notification). In the archive they are labelled
«وصول‌شده» and summed on their own line, never in the payments total. They follow the same
overdue rule (red after the due day).

## V3 — Financial alarm layout

Boards 70/71 are accepted for **financial** alarms only: filled «پرداخت شد» / «وصول شد» (single tap),
tonal «تعویق…», outlined `LongPressButton` «بستن زنگ» (1 s, start-edge fill) with the permanent
hint «برای بستن زنگ، دکمه را ۱ ثانیه نگه دارید». Non-financial alarms keep v1.0 boards 40/41 + C1.
A mistaken Paid is reversed from the archive («علامت پرداخت‌نشده»).

## V4 — Gaps filled

- The Home summary card is hidden when the user has no financial reminders.
- Archive category chips scroll horizontally (`LazyRow`); none is cut without scrolling.
- The day-before setting row and the notice notification have no board: standard Material 3 and the
  system notification style (texts in TECHNICAL-v1.1 §5.2, §12).
- Month range field opens a standard M3 dialog with two Jalali month selectors (from / to).
- Editor preview line for DAILY financial items: «یادآوری پیش از سررسید: ندارد — یادآور روزانه».
