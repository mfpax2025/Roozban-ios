# SKILL.md and docs/README.md changes for v1.6 — merge, do not overwrite

Apply into `.claude/skills/day-guardian/SKILL.md` and `docs/README.md`; keep everything else
(all v1.2–v1.5 changes, including the v1.5 session rule).

## A. SKILL.md

### A1. Description — append
`… and (v1.6) finished-loan confirmation and the Home month pager (DB v6).`

### A2. "Read for" table — add rows
| Read for | File |
|---|---|
| v1.6 — finished loans, month pager, Paid width, list keys | `docs/v1.6/TECHNICAL-v1.6.md` |
| v1.6 work items (B1–B5) | `docs/v1.6/BACKLOG.md` |
| New differences from v1.6 on | `docs/v1.7/BACKLOG.md` |

Active-plan chain: `… → docs/v1.5/PLAN-v1.5.md → docs/v1.6/PLAN-v1.6.md`.

### A3. Commit step
`v1.6: "Phase 1.6-NN — <title>"`.

### A4. New hard rules (section "### v1.6")
- **A loan ends only by the user's confirmation** (`CompleteInstallments`); nothing switches an
  installment reminder off automatically.
- **Finished = total reached and nothing unpaid** (`InstallmentCompletion`) — never decide it elsewhere.
- **List keys are `"<kind>:<id>"`** in every lazy list — never a bare id.
- **Pager numbers come only from `MonthSummary`.**
- **Instrumented tests and gate checks run on phones** (API 34, ideally also 26/29) — never a watch emulator.

### A5. New traps
- `HorizontalPager` inside a `LazyColumn` header: give the pager a fixed height (both pages equal)
  or it re-measures and jumps while swiping.
- `rememberPagerState` keeps the page across rotation, but a `key` change on the header item resets
  it — keep the header key constant (`header:summary`).
- The final-installment dialog must not stack with the v1.5 undo snackbar for the same payment.
- Manual migration 5→6: the backfill compares stored enum strings — read the real stored values
  for category and status in the code before writing the SQL.

### A6. Definition of done — add
`- [ ] v1.6: new list items use "<kind>:<id>" keys; Done block ends with "Next session: …".`

## B. docs/README.md — add a row
| 1.6.0 | `v1.6/TECHNICAL-v1.6.md` (adds to 1.0–1.5) | `v1.6/PLAN-v1.6.md` | — (no design changes) |
And: `New differences: v1.7/BACKLOG.md.`
