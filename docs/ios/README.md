# روزبان for iPhone — docs index

| What | File |
|---|---|
| Specification (iOS 1.0.0, Track A) | `docs/ios/TECHNICAL-iOS.md` |
| Plan: 29 phases, prompts, gates, status | `docs/ios/PLAN-iOS.md` |
| Spec/code differences | `docs/ios/BACKLOG.md` |
| Assets (icon B 1024, confirmation chime, in-app alarm loop) | `docs/ios/assets/` |
| How Claude Code works here | `.claude/skills/roozban-ios/SKILL.md` |
| Android rules, fixed tables, designs, strings, fonts (read-only) | `docs/android/` |

Run on the iPhone: `npx expo start --lan` → scan the QR code with the iPhone camera → Expo Go.

Assets:
- `icon-1024.png` — iOS app icon (icon B, opaque, full-bleed; iOS rounds the corners). Used in Track B builds.
- `confirm_chime.m4a` / `.wav` — the approved cue1 chime (0.38 s). `.wav` is kept for Track B notification sounds.
- `alarm_loop.m4a` / `.wav` — soft three-note loop (2.0 s) played on the in-app alarm screen.
