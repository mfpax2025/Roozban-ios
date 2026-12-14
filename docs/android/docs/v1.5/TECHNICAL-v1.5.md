# Day-Guardian (روزبان) v1.5 — Motion, Confirmation Sound, Icon B — Technical Specification

App version: **1.5.0** (versionCode 10500) · Database version: **5** (unchanged)

This file **adds to** TECHNICAL v1.0–v1.4. Where they differ, this file wins (§12). No design
boards: assets are in `docs/v1.5/icon/`, `docs/v1.5/store/`, `docs/v1.5/sound/`.
Plan: `docs/v1.5/PLAN-v1.5.md`. Backlog source: `docs/v1.5/BACKLOG.md` rows R1–R10 (row order).
New differences → `docs/v1.6/BACKLOG.md`.

---

## Contents

1. Scope · 2. Locked decisions · 3. Docs corrections R1–R9 · 4. Icon B (R10) ·
5. Confirmation feedback · 6. Motion · 7. Settings · 8. Strings · 9. Versioning and release ·
10. Session rule · 11. Testing · 12. Changes to earlier rules · 13. Allowed classes

---

## 1. Scope

| # | Change | Source |
|---|---|---|
| M1 | Docs corrections for backlog R1–R9 (no code) | backlog |
| M2 | Launcher icon gradient option B; store icon regenerated | item 3, R10 |
| M3 | Confirmation chime + haptic on «پرداخت شد» / «وصول شد»; «صدای تأیید» setting | item 2 |
| M4 | Motion: Paid ✓, list items, screen transitions, tabs, bars, onboarding | item 2 |

Out of scope: per-action sounds, sound choice for the cue, animation libraries (Lottie etc.), sounds
on other buttons, alarm sound/vibration changes.

---

## 2. Locked decisions

| # | Decision |
|---|---|
| P1 | No new dependency, no DB change, no new permission; offline guarantee unchanged |
| P2 | Icon files and the chime are copied from `docs/v1.5/` exactly — never redrawn or re-encoded |
| P3 | The chime never plays in vibrate/silent mode or with the setting off; the haptic tick always runs |
| P4 | Paid is recorded 350 ms after the tap (immediately with animations off); one tap = one payment |
| P5 | Decorative motion is skipped when the system animator scale is 0 |
| P6 | Each phase runs in a new session; each phase names `/compact` or `/clear` for the session it ends (§10) |

---

## 3. Docs corrections R1–R9

Each correction is added as `> ⚠ v1.5: superseded — see docs/v1.5/TECHNICAL-v1.5.md §3 (Rn)`
under the matching older section; the old text stays.

| Row | Old spec | Correction |
|---|---|---|
| R1 | TECHNICAL-v1.4 §7.1 ("OS01–OS09 apply with N = 4") | With N = 4, OS03 ends on step 4 (OVERLAY), not on Home; onboarding ends only after step 4 (OS10/OS11) |
| R2 | TECHNICAL-v1.4 §7.1 / Y2 | Every step uses the board-248 layout: the step's own icon in a `primaryContainer` circle, segmented bar with unfilled segments in `surfaceContainerHighest` |
| R3 | TECHNICAL-v1.4 §16 | Allowed: `domain/repository/SoundLibrary` (+ `SystemSound`) port, implemented by `alarm/DeviceSoundLibrary`, bound in `DataModule`; `ui/settings/SoundPickerRow.kt` |
| R4 | TECHNICAL-v1.4 §4.3 ("default stored as null") | The default may also be stored as the alias `content://settings/system/alarm_alert` (from v1.0–v1.3); both mean "system default" and play the same sound. No migration |
| R5 | TECHNICAL-v1.4 §4.3 ("picked file on top") | The file row exists only while the saved choice is that file; choosing another sound releases its grant. An unreadable saved file shows «فایل در دسترس نیست — صدای پیش‌فرض» as its row title |
| R6 | PLAN-v1.4 (picker entry in 1.4-15) | Already resolved: the Settings sound row opens `SoundPickerSheet` |
| R7 | TECHNICAL-v1.4 §16 | Allowed: `ui/settings/SettingsSoundRowViewModel` |
| R8 | TECHNICAL-v1.4 §11 | Settings rows have leading icons; `ic_theme`, `ic_language`, `ic_music` are allowed drawables |
| R9 | TECHNICAL-v1.4 §5, boards 220/221, design-corrections-v1.4 | User decision 2026-11-04: «آخرین روز ماه» is a **checkbox below** the 1–31 grid; picking 31 ticks it, other days untick it; no divider, no special day-31 look. Stored value 31. Also add this note to `docs/v1.4/design/design-corrections-v1.4.md` |

---

## 4. Icon B (R10)

| File (from `docs/v1.5/`) | Goes to | Content |
|---|---|---|
| `icon/ic_launcher_background.xml` | `res/drawable/` (replace) | linear gradient (0,0) → (108,108): #36ADB9 · #13636F (0.5) · #06323A |
| `icon/ic_launcher_foreground.xml` | `res/drawable/` (replace) | 8 white rays; dial with radial gradient centre (48,47), radius 22: #FFFFFF → #90C9D3; hands #13636F |
| `store/icon-512.png` | store listings (not packaged) | 512 × 512, 16.6 KB (256-colour PNG, dithered) — Bazaar, Myket |
| `store/icon-512-rgba.png` | store listings (not packaged) | 512 × 512 32-bit PNG, 43 KB — use for Google Play if it rejects the palette PNG |

Unchanged: `ic_launcher_monochrome.xml`, `ic_notification.xml`, `mipmap-anydpi-v26/*.xml`.
Gradients use `aapt:attr` (`xmlns:aapt="http://schemas.android.com/aapt"`), supported from API 24.

---

## 5. Confirmation feedback

### 5.1 Sound asset

`docs/v1.5/sound/confirm_chime.ogg` → `res/raw/confirm_chime.ogg` (0.38 s, mono, Vorbis, 5.3 KB,
synthesized for this app — no licence obligations).

### 5.2 `ui/feedback/ConfirmFeedback` (singleton, Hilt)

- `SoundPool` (`maxStreams = 1`, `AudioAttributes` `USAGE_ASSISTANCE_SONIFICATION` +
  `CONTENT_TYPE_SONIFICATION`); load `R.raw.confirm_chime` once at app start on IO; not loaded yet →
  skip the sound (never wait).
- `confirm(view)`: haptic always — `view.performHapticFeedback(HapticFeedbackConstants.CONFIRM)` on
  API 30+, `KEYBOARD_TAP` below; sound if `ConfirmPolicy.shouldPlay(...)`.
- `confirmFromBackground(context)` (notification action): haptic only —
  `VibrationEffect.createPredefined(EFFECT_TICK)` on API 29+, `createOneShot(20, DEFAULT_AMPLITUDE)`
  below.

### 5.3 `domain/feedback/ConfirmPolicy` (pure) — fixed truth

| ID | Setting «صدای تأیید» | Ringer mode | Sound | Haptic |
|---|---|---|---|---|
| CF01 | on | NORMAL | yes | yes |
| CF02 | on | VIBRATE | no | yes |
| CF03 | on | SILENT | no | yes |
| CF04 | off | NORMAL | no | yes |

### 5.4 Where

| Place | Feedback |
|---|---|
| Home card «پرداخت شد» / «وصول شد» | `confirm` at the tap (with the ✓, §6.2) |
| Financial alarm screen Paid | send `ACTION_PAID`, wait for the service's ringing to stop (`ringingId` changes), then `confirm` — the chime never overlaps the alarm sound |
| Ringing notification Paid action | `confirmFromBackground` (haptic only) |
| Undo, any other button | none |

---

## 6. Motion

### 6.1 Tokens (`ui/theme/Motion.kt`)

```kotlin
object Motion {
    const val SHORT2 = 100; const val SHORT3 = 150; const val SHORT4 = 200
    const val MEDIUM1 = 250; const val MEDIUM2 = 300
    const val PAID_COMMIT_DELAY = 350
    val Emphasized = CubicBezierEasing(0.2f, 0f, 0f, 1f)
    val EmphasizedDecelerate = CubicBezierEasing(0.05f, 0.7f, 0.1f, 1f)
    val EmphasizedAccelerate = CubicBezierEasing(0.3f, 0f, 0.8f, 0.15f)
}
```

`LocalReduceMotion`: `Settings.Global.getFloat(contentResolver, ANIMATOR_DURATION_SCALE, 1f) == 0f`,
re-read on `ON_RESUME`, provided at the app root. When true, every spec below becomes `snap()` and
`PAID_COMMIT_DELAY` becomes 0. All motion uses only Compose (animation, foundation) APIs.

### 6.2 Specs

| Where | Spec |
|---|---|
| Paid / Collected button | tap → button enters "pending": label crossfades to a ✓ icon (`SHORT3`), icon scales 0.8 → 1 (`Emphasized`); clicks ignored while pending; `confirm()`; after `PAID_COMMIT_DELAY` the pay action runs |
| Home, archive «پرداخت‌ها», summary list | `Modifier.animateItem(fadeInSpec = tween(SHORT4), placementSpec = tween(MEDIUM1, easing = Emphasized), fadeOutSpec = tween(SHORT4))`, stable keys (reminder id / payment id) |
| Screen transitions (NavHost) | enter `slideIntoContainer(SlideDirection.Start, tween(MEDIUM1, easing = EmphasizedDecelerate)) + fadeIn(tween(MEDIUM1))`; exit `fadeOut(tween(SHORT4))`; pop uses `SlideDirection.End`. `Start/End` follow the layout direction (RTL in Persian) |
| Archive tabs | `Crossfade(tab, animationSpec = tween(SHORT4))` |
| Summary progress bar, report bars | `animateFloatAsState(target, tween(MEDIUM2, easing = EmphasizedDecelerate))`, starting from 0 on first show |
| Onboarding steps | `AnimatedContent` slide toward the travel direction (`MEDIUM1`); current bar segment fills with `animateFloatAsState(SHORT4)` |
| Alarm screen | unchanged |

### 6.3 Test vectors — fixed truth

| ID | Case | Expected |
|---|---|---|
| AN01 | double tap on Paid within 100 ms | pay action invoked exactly once |
| AN02 | reduce motion on, tap Paid | pay action invoked immediately (no delay); no animation |
| AN03 | Paid, then undo from the snackbar | card returns to its section |
| AN04 | tap Paid, advance the clock 200 ms | ✓ visible, pay action not yet invoked; at 350 ms invoked once |

AN01, AN02, AN04: Compose UI tests with `mainClock.autoAdvance = false`. AN03: ViewModel test.

---

## 7. Settings

New row in the «زنگ» section, under «صدای یادآور» / default snooze: switch «صدای تأیید» with summary
«صدای کوتاه هنگام «پرداخت شد»». DataStore key `confirm_sound` (Boolean, default true). Standard M3
row with leading icon (reuse `ic_music`).

---

## 8. Strings

| Key | Persian | English |
|---|---|---|
| settings_confirm_sound | صدای تأیید | Confirmation sound |
| settings_confirm_sound_sub | صدای کوتاه هنگام «پرداخت شد» | A short sound when you mark something paid |
| whats_new_item_1 | انیمیشن‌های نرم و صدای کوتاه تأیید | Smooth animations and a short confirmation sound |
| whats_new_item_2 | آیکن تازه با رنگ‌های زنده‌تر | A refreshed, more vivid icon |
| whats_new_item_3 | بهبودهای کوچک و پایداری بیشتر | Small improvements and more stability |

---

## 9. Versioning and release

`appMinor = "5"` → 1.5.0, versionCode 10500. DB 5. CHANGELOG `## 1.5.0 — <date>`. Mapping →
`release-archive/1.5.0/`. Permission list = TECHNICAL-v1.4 §14 exactly (no new permission); never
INTERNET; exported list unchanged. Store icons per §4.

---

## 10. Session rule (user request, v1.5)

Every phase runs in a **new Claude Code session**. When a phase reports `Done:`, the plan says what to
do with that finished session before starting the next phase:

- **`/compact`** — the next phase directly continues the same code and benefits from a summary.
- **`/clear`** — the next phase does not need it (all context comes from the docs).

The `Done:` report ends with the line `Next session: /compact` or `Next session: /clear` taken from
the plan's **After** column.

---

## 11. Testing

| Area | Tests | Runs |
|---|---|---|
| ConfirmPolicy | CF01–CF04 | JVM |
| Paid motion | AN01, AN02, AN04 | instrumented (Compose UI) |
| Undo | AN03 | JVM |
| Reduce motion | `LocalReduceMotion` false/true mapping | JVM |

### 11.1 Manual checklist v1.5 (RELEASE APK)

| ID | Check |
|---|---|
| Q1 | Launcher icon B in circle/squircle launchers; looks like `docs/v1.5/store/icon-512.png`; themed icon (Android 13+) unchanged |
| Q2 | Paid on a Home card: ✓ appears, chime + haptic, card leaves smoothly; undo brings it back |
| Q3 | Phone on vibrate / silent → no chime, haptic still; «صدای تأیید» off → no chime |
| Q4 | Financial alarm → Paid: alarm stops, then the chime (no overlap) |
| Q5 | Ringing-notification Paid: haptic only |
| Q6 | Fast double tap on Paid → one payment in the archive |
| Q7 | Screen transitions slide in the RTL direction in Persian and LTR in English; tabs crossfade; bars grow |
| Q8 | Developer options → "Remove animations" (or animator scale off): no motion, Paid recorded at once |
| Q9 | Upgrade 1.4.x → 1.5.0: data kept; What's new once; release checks (permissions, no INTERNET, signatures, exported list) |
| Q10 | Regression: M1, M3, M9, F4–F7, V1, V5, X2, Z1, Z5, Z8 |

---

## 12. Changes to earlier rules

| Earlier rule | v1.5 |
|---|---|
| TECHNICAL-v1.2 §8.3 / v1.4 R10 icon background and foreground | §4 (option B) |
| TECHNICAL-v1.1 Paid action (immediate) | recorded after `PAID_COMMIT_DELAY` with ✓ and double-tap guard (§6.2) |
| TECHNICAL-v1.4 R1–R9 rows | §3 |
| Backlog target | `docs/v1.6/BACKLOG.md` |
| Session handling (all plans: `/clear` after each phase) | §10 (`/compact` or `/clear` per phase) |

---

## 13. Allowed classes

Added: `ui/feedback/ConfirmFeedback` · `domain/feedback/ConfirmPolicy` · `ui/theme/Motion` ·
`LocalReduceMotion` (in `ui/theme`) · a `PaidButton` composable in `ui/components` (shared by Home
cards and the alarm screen). Plus R3, R7, R8 classes/drawables now listed as allowed.
