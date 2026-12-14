# Design corrections — binding

Agreed with the user after the design review (Step 2). Where a board and this file differ,
**this file wins**. The HTML and PNGs are not edited.

## C1 — Dismiss is a 1-second long-press

Boards 40/41 show «بستن زنگ» as a normal filled button. Keep its look, but:

- Dismiss requires holding for **1000 ms**; a fill-progress animation grows from the start edge.
- Releasing early cancels; the fill animates back. A tap shows the hint «برای بستن، نگه دارید».
- «تعویق…» stays a normal tap.
- TalkBack: a custom accessibility action dismisses directly.

Spec: TECHNICAL.md §10.3.

## C2 — Monthly helper text

Boards 26/27 say Esfand has 29 days. Esfand has 29 or 30 days (leap years). The string is:

> مهر تا بهمن ۳۰ روزه‌اند و اسفند ۲۹ یا ۳۰ روزه (سال کبیسه)؛ در این ماه‌ها یادآور روز آخر ماه زنگ می‌زند.

English: "Mehr to Bahman have 30 days and Esfand has 29 or 30 (leap year); in these months the
reminder rings on the last day of the month."

## C3 — Custom snooze rolls over to tomorrow

Boards 44/45 pick a time only. If the chosen time is not after now, the snooze is set for the same
time **tomorrow**, and the confirmation line says «زنگ دوباره: فردا، …» instead of «امروز، …».

## C4 — Weekly and Monthly have no start date

Boards 24–27 show no start-date field for Weekly and Monthly. That is intended: they count from the
moment the reminder is saved. Daily keeps its start-date field (boards 22/23).

---

## Clarifications (gaps filled, no design change)

- **Snooze presets** are the five on boards 42/43: 5, 10, 15, 30 minutes and 1 hour. The default
  snooze setting offers the same five values (default 10).
- **Minute selection** in the time picker: boards 36/37 show the hour grid. When the minute box is
  selected, the grid shows 00–55 in steps of 5; the keyboard mode accepts any minute 00–59.
- **Screens without boards** (Settings, Onboarding, Notifications, English Home, delete dialog,
  What's new): standard Material 3 with the existing tokens — see TECHNICAL.md §9.3, §10.2.
