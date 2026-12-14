# Design reference v1.2 — روزبان

Approved in v1.2 Step 2. Same frame (360 × 800 dp), tokens and rules as `docs/design/README.md`
and `docs/v1.1/design/README.md`. Every v1.0 and v1.1 board inside `roozban-design-v1.2.html` is
identical to the earlier files — use their PNGs. `design-corrections-v1.2.md` overrides the boards.

## How to read the HTML

Same structure: `DATA.components["<Name>"].tpl` / `.src`; v1.2 boards are in `DATA.sections` with
`"ver": "1.2"`; props choose the state. Placeholder photo illustrations and sample data are not UI.
The app icon comes from `docs/v1.2/icon/` (already converted), not from this HTML.

## Board index (v1.2 only; light / dark)

| PNG | Component · props | Screen / state |
|---|---|---|
| `100`/`101-snooze-alarm-default` | `SnoozeSheet` · ctx=alarm, sel=m10 | Snooze sheet over the alarm, default 10 min |
| `102`/`103-snooze-alarm-tomorrow` | `SnoozeSheet` · sel=tomorrow | «فردا همین ساعت» + equal note |
| `104`/`105-duration-today` | `DurationPicker` · state=today | 6:30 → «امروز، ۱۴:۳۰» |
| `106`/`107-duration-tomorrow` | `DurationPicker` · state=tomorrow | 22:00 → «فردا، ۰۶:۰۰» |
| `108`/`109-duration-error` | `DurationPicker` · state=error | 24:30 → «حداکثر ۲۴ ساعت» |
| `110`/`111-snooze-from-notification` | `SnoozeSheet` · ctx=notif | Sheet over dimmed Home |
| `112`/`113-snooze-missed` | `SnoozeSheet` · ctx=missed | Missed alarm, presets from 09:20 |
| `120`/`121-editor-photos-empty` | `EditorAtt` · state=empty | Photos section empty |
| `122`/`123-editor-photos-one` | `EditorAtt` · state=one | 1 of 5 (check) |
| `124`/`125-editor-photos-full` | `EditorAtt` · state=full | 5 of 5, add disabled (row scrolls) |
| `126`/`127-add-photo-sheet` | `AddPhotoSheet` | Camera / gallery, «ذخیره در» |
| `130`/`131-photo-viewer` | `PhotoViewer` | Full-screen viewer |
| `132`/`133-photo-viewer-delete` | `PhotoViewer` · confirm | Delete dialog (+ W3) |
| `134`/`135-payment-detail-rent` | `PaymentDetail` · item=rent | Payment detail, 2 receipts |
| `136`/`137-payment-detail-installment` | `PaymentDetail` · item=bank | Installment 11 of 36, 1 receipt |
| `138`/`139-attachment-indicators` | `AttachSheet` | 📎 counts on cards and archive rows |
| `140-app-icon-board` | `IconBoard` | Three concepts; **concept 3 chosen** |
| `150`/`151-english-home` | `EnHome` | English Home, title «روزبان» |
| `152`/`153-english-notification` | `NotifShade` · mode=en | English notifications |
| `154`/`155-name-in-english` | `NameType` | «روزبان» next to English text |
| `160`/`161-editor-prenotice-switch` | `EditorV12` · screen=rentPre | Notice switch in the editor |
| `162`/`163-prenotice-states` | `PreviewStates` | All five switch states |
| `164`/`165-installment-fields-empty` | `EditorV12` · screen=instEmpty | Empty with hints |
| `166`/`167-installment-fields-filled` | `EditorV12` · screen=instFilled | Filled, «قسط بعدی: ۱۲ از ۳۶» |
| `168`/`169-paid-from-due-day` | `CardRules` | Upcoming (no Paid) / due today / overdue |
| `170`/`171-home-after-paid` | `HomeV12` · variant=paid | After Paid on «قبض برق» |
| `172`/`173-daybefore-notification` | `NotifShade` · mode=daybefore | Notice without actions (fa + en) |

## New token

`viewerBackground` #0A0D0E (both themes).
