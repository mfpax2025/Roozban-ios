# Design reference v1.4 — روزبان

Approved in v1.4 Step 2. Same frame (360 × 800 dp), tokens and rules as the earlier design READMEs.
All v1.0–v1.2 boards inside `roozban-design-v1.4.html` are identical to the earlier files.
`design-corrections-v1.4.md` overrides the boards. No new color tokens.

v1.4 boards are in `DATA.sections` with `"ver": "1.4"`; props choose the state. Sample data is not UI.

| PNG (light / dark) | Component · props | Screen / state |
|---|---|---|
| `200`/`201-archive-report` | `Archive14` · tab=report | «گزارش» tab |
| `202`/`203-archive-report-empty` | `Archive14` · tab=report, empty | report empty state |
| `204`/`205-archive-payments` | `Archive14` · tab=list | «پرداخت‌ها» tab |
| `206`/`207-archive-payments-empty` | `Archive14` · tab=list, empty | list empty state |
| `208`/`209-archive-row-menu` | `Archive14` · menu=full | row ⋮ menu |
| `210`/`211-archive-row-menu-deleted` | `Archive14` · menu=deleted | reminder deleted: no unmark + note |
| `212`/`213-receipt-sheet` | `ReceiptSheet` | add-receipt sheet with header |
| `214`/`215-receipt-added` | `Archive14` · added | «📎 ۱» + snackbar «رسید اضافه شد» |
| `220`/`221-day-sheet-last-day` | `Editor14` · screen=daySheet | «آخرین روز ماه» option (1.4.1: now a checkbox under the grid; mockup outdated) |
| `222`/`223-day-field-last-day` | `Editor14` · screen=dayField | field «آخرین روز هر ماه», next ring |
| `224`/`225-editor-sound-on` | `Editor14` · screen=soundOn | «صدای زنگ» on |
| `226`/`227-editor-sound-off` | `Editor14` · screen=soundOff | off: «بی‌صدا — فقط لرزش» |
| `228`/`229-home-silent-lastday` | `HomeV14` | muted-bell card, last-day chip |
| `230`/`231-alarm-silent` | `AlarmSilent` | silent alarm chip |
| `240`/`241-settings-top` | `Settings14` · part=top | Settings top (no vibration switch) |
| `242`/`243-settings-bottom` | `Settings14` · part=bottom | permissions, re-check, about |
| `244`/`245-sound-picker-system` | `SoundPicker` · file=false | system sounds, preview playing |
| `246`/`247-sound-picker-file` | `SoundPicker` · file=true | chosen file on top |
| `248`/`249-permission-overlay-step` | `PermStep` | onboarding step 4 of 4 (optional) |
| `250`/`251-permissions-all-granted` | `Settings14` · dialog | re-check: all granted |

Phase-to-board mapping: `docs/v1.4/PLAN-v1.4.md`.
