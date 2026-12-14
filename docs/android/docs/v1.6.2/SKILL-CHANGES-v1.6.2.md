# SKILL.md changes for v1.6.2 — merge, do not overwrite

## A. SKILL.md
- **"Read for" table — add:** `| v1.6.2 — receipt from the row menu, safer unmark | docs/v1.6.2/TECHNICAL-v1.6.2.md |`
- **Active-plan chain:** `… → docs/v1.6.1/PLAN-v1.6.1.md → docs/v1.6.2/PLAN-v1.6.2.md`.
- **Commit step:** `v1.6.2: "Phase 1.6.2-NN — <title>"`.
- **New hard rules (section "### v1.6.2"):**
  - Activity-result launchers (photo picker, camera, file picker) live at **screen level**, never
    inside a menu, dialog or sheet that can leave composition; the target id goes into `SavedStateHandle`.
  - Actions that change a record's paid state ask for confirmation, and no such action sits at the
    bottom edge of a screen.
- **New trap:** test result-based flows with Developer options → "Don't keep activities" on; a
  dropped result shows no error, only a missing outcome.

## B. docs/README.md — add a row
| 1.6.2 | `v1.6.2/TECHNICAL-v1.6.2.md` | `v1.6.2/PLAN-v1.6.2.md` | — |
