# Day-Guardian (روزبان) — docs index

Start here. Claude Code reads these through `.claude/skills/day-guardian/SKILL.md`.

| Version | Spec | Plan (phases, prompts, gates, status) | Design |
|---|---|---|---|
| 1.0.0 | `TECHNICAL.md` | `PLAN.md` (30 phases, gates A–G) | `design/` |
| 1.1.0 | `v1.1/TECHNICAL-v1.1.md` (adds to 1.0) | `v1.1/PLAN-v1.1.md` (21 phases, gates H–M) | `v1.1/design/` |
| 1.2.0 | `v1.2/TECHNICAL-v1.2.md` (adds to 1.0 and 1.1) | `v1.2/PLAN-v1.2.md` | `v1.2/design/`, `v1.2/icon/`, `v1.2/store/` |
| 1.3.0 | `v1.3/TECHNICAL-v1.3.md` (adds to 1.0–1.2) | `v1.3/PLAN-v1.3.md` | — (no design changes) |
| 1.4.0 / 1.4.1 | `v1.4/TECHNICAL-v1.4.md` (adds to 1.0–1.3; §5 notes the 1.4.1 last-day checkbox) | `v1.4/PLAN-v1.4.md` | `v1.4/design/` |
| 1.5.0 | `v1.5/TECHNICAL-v1.5.md` (adds to 1.0–1.4) | `v1.5/PLAN-v1.5.md` | `v1.5/icon/`, `v1.5/sound/`, `v1.5/store/` |

Spec/code corrections: `v1.3/ALIGNMENT.md`. Postponed issues and spec/code differences:
`v1.3/BACKLOG.md`, `v1.4/BACKLOG.md`, and (newest) `v1.5/BACKLOG.md`.
New differences: `v1.6/BACKLOG.md`.

Current version: 1.4.1 (Room DB version 5).

Order: finish every row of `PLAN.md` (incl. Gate G), keep the 1.0.0 APK, then start `v1.1/PLAN-v1.1.md`.

One session = one phase:
1. `/model opus` or `/model sonnet` as the phase says.
2. Paste the phase's Prompt block.
3. Claude Code ends with `Done:` (committed locally, status updated) or `ERROR:` (read "What I need").
4. `/clear`, next phase. At a gate: do the checklist, then send `Gate X passed.` + next prompt.
