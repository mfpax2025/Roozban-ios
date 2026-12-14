# Design corrections v1.4 — binding

Agreed after the v1.4 design review. Where a board and this file differ, this file wins.
All earlier corrections (C1–C4, V1–V4, W1–W7) still apply.

## Y1 — Sound picker selects on tap
No confirm button: tapping a row selects and saves it; ▶ previews (alarm volume, one at a time).
The preview stops when the sheet closes or the app goes to the background. System sound names are
shown as the phone provides them (may be English).

## Y2 — Onboarding counter style
Every onboarding step (also in re-check mode) uses «مرحلهٔ n از N» with the segmented progress bar
of board 248 (replaces v1.3's plain «n از N»). The overlay step exists only on Android 10+.

## Y3 — Deleted-reminder note on archive rows
A paid row whose reminder no longer exists shows «یادآورِ این پرداخت حذف شده است», and its menu has
no «علامت پرداخت‌نشده».

## Y4 — Version text
Persian: «نسخه ۱٫۴٫۰» (dot → «٫»). English: "1.4.0".

## Y5 — Silent alarm keeps the long-press
Board 230 draws Dismiss as the v1.0 button; the 1-second long-press (C1) still applies. Only the
sound is off.

> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (R9). User decision 2026-11-04: «آخرین
> روز ماه» is a checkbox below the 1–31 grid; picking 31 ticks it, other days untick it; no divider,
> no special day-31 look. Stored value unchanged (31).
