# Design reference v1.1 — روزبان / Day-Guardian

Approved in v1.1 Step 2. Same frame (360 × 800 dp), tokens and rules as `docs/design/README.md`.
The v1.0 boards inside `roozban-design-v1.1.html` are identical to `docs/design/` — use v1.0's
PNGs for them. `design-corrections-v1.1.md` overrides the boards where they differ.

## How to read the HTML

Same structure as v1.0: `DATA.components["<Name>"].tpl` (markup, strings, sizes, color roles) and
`.src` (color tables `L` / `D`, sample data). v1.1 boards are listed in `DATA.sections` with
`"ver": "1.1"`; their props (`variant`, `screen`, `dark`) choose the state.
Sample data is not UI text. Never port HTML/CSS/JS.

## Board index (v1.1 only)

| PNG (light / dark) | Component · props | Screen / state |
|---|---|---|
| `50-home-v11-top-light` / `51-…-dark` | `HomeV11` · variant=top | Summary card, «معوق» section |
| `52-home-v11-scrolled-light` / `53-…-dark` | `HomeV11` · variant=scrolled | «امروز» and «پیش‌رو» with financial + normal cards |
| `54-home-v11-paid-undo-light` / `55-…-dark` | `HomeV11` · variant=undo | After «پرداخت شد»: snackbar, updated card |
| `56-fin-card-sheet-light` / `57-…-dark` | `FinSheet` (uses `FinCard`) | All financial card states (8) with notes |
| `60-editor-fin-installment-light` / `61-…` | `EditorFin` · screen=inst | Installment fields (+ correction V1) |
| `62-editor-fin-check-light` / `63-…` | `EditorFin` · screen=check | Check: direction, number, bank, Sayad ID, payee |
| `64-editor-fin-rent-light` / `65-…` | `EditorFin` · screen=rent | Rent + both preview lines |
| `66-editor-fin-general-light` / `67-…` | `EditorFin` · screen=general | General expense; notice «ندارد — کمتر از یک روز…» |
| `68-editor-fin-error-light` / `69-…` | `EditorFin` · screen=error | Empty amount, Sayad ID 15/16 |
| `70-alarm-fin-light` / `71-alarm-fin-dark` | `AlarmFin` | Financial alarm, dismiss held ~40 % |
| `80-summary-this-light` / `81-…` | `Summary` · screen=this | This month: totals, received, categories |
| `82-summary-this-list-light` / `83-…` | `Summary` · screen=thisList | This month, payments list |
| `84-summary-next-light` / `85-…` | `Summary` · screen=next | Next month projection |
| `86-summary-empty-light` / `87-…` | `Summary` · screen=empty | Empty month |
| `90-archive-list-light` / `91-…` | `Archive` · screen=list | Filters and totals |
| `92-archive-menu-light` / `93-…` | `Archive` · screen=menu | Row overflow «علامت پرداخت‌نشده» |
| `94-archive-empty-light` / `95-…` | `Archive` · screen=empty | Empty filter result |

Phase-to-board mapping is in `docs/v1.1/PLAN-v1.1.md`.

## New token

`overdueContainer` — light #FFEDEA, dark #33191A (TECHNICAL-v1.1 §11).
