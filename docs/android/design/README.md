# Design reference — روزبان / Day-Guardian

Approved in Step 2. Phone frame 360 × 800 dp. Every screen exists in light and dark.

## Files

| File | What it is |
|---|---|
| `roozban-design.html` | The approved design, self-contained. Open in a browser to see all boards |
| `*.png` | Screenshots of each board (rendered with Vazirmatn) — **the visual target** |
| `design-corrections.md` | Four binding corrections + rules for screens that have no board. **Read it; it overrides the boards where they differ** |

## How to read the HTML

The page stores every board in one `const DATA = {...}` object:

- `DATA.components["<Name>"].tpl` — the markup: exact Persian strings, sizes (`font-size`,
  `height`, `padding`, `border-radius`, `gap`) and which color role each element uses
  (`{{c.primary}}`, `{{c.surfaceLow}}` …).
- `DATA.components["<Name>"].src` — a small JS class with the color tables (`L` = light,
  `D` = dark) and the sample data / state switches for that board.
- Boards named `X-Dark`, `X-Empty`, `X-Edit` … are the same component with different props
  (`dark`, `variant`, `screen`).

Rules: 1 CSS px = 1 dp (sp for text). Read values and strings; **never port HTML, CSS or JS**.
Build with Compose Material 3. Sample data (titles, times, dates) is not UI text — never copy it
into `strings.xml`. Color hex values live only in `ui/theme/Color.kt` (TECHNICAL.md §11).

## Board index

| PNG | Component · props | Screen / state |
|---|---|---|
| `00-palette-typography.png` | `Palette` | Color roles (light/dark) with contrast, typography |
| `01-flow-map.png` | `Flow` | Navigation between screens |
| `02-time-picker-component.png` | `TimePicker` | Time picker component alone |
| `10-home-light.png` / `11-home-dark.png` | `Main` · variant=list | Home list: Today / Upcoming / Disabled |
| `12-home-empty-light.png` / `13-…-dark` | `Main` · variant=empty | Empty state |
| `14-home-undo-light.png` / `15-…-dark` | `Main` · variant=undo | Undo snackbar after delete |
| `16-home-snoozed-light.png` / `17-…-dark` | `Main` · variant=snoozed | Card of a snoozed reminder |
| `20-editor-once-light.png` / `21-…-dark` | `Editor` | New reminder, Once |
| `22-editor-daily-light.png` / `23-…-dark` | `Editor` · daily | Daily (time + start date) |
| `24-editor-weekly-light.png` / `25-…-dark` | `Editor` · weekly | Weekly (weekday chips) |
| `26-editor-monthly-light.png` / `27-…-dark` | `Editor` · monthly | Day-of-month sheet |
| `30-editor-edit-light.png` / `31-…-dark` | `Editor` · screen=edit | Edit mode with delete icon |
| `32-editor-error-light.png` / `33-…-dark` | `Editor` · error | Empty-title error |
| `34-date-picker-light.png` / `35-…-dark` | `Editor` · datepicker | Jalali date picker (Aban 1405) |
| `36-time-picker-light.png` / `37-…-dark` | `Editor` · timepicker | 24-hour time picker dialog |
| `40-alarm-light.png` / `41-alarm-dark.png` | `Alarm` · screen=ringing | Full-screen alarm |
| `42-alarm-snooze-light.png` / `43-…-dark` | `Alarm` · screen=snooze | Snooze sheet |
| `44-alarm-custom-light.png` / `45-…-dark` | `Alarm` · screen=custom | Snooze to a custom time |

Which phase uses which board is written in each phase of `docs/PLAN.md`.

## Screens without a board

Settings, Permissions onboarding, Notifications, English (LTR) Home, delete confirmation dialog
and What's new dialog: standard Material 3 components with the tokens in TECHNICAL.md §11.
Specified in TECHNICAL.md §9.3 and §10.2.
