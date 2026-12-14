# SKILL.md and docs/README.md changes for v1.2 — merge, do not overwrite

`.claude/skills/day-guardian/SKILL.md` and `docs/README.md` may contain local edits made during
v1.0/v1.1. Apply the changes below **into** them; keep everything else as it is.

## A. SKILL.md

### A1. Front-matter description — append to the end of the sentence that lists features
`… and (v1.2) snooze up to 24 hours, photo attachments, and a store-ready release build.`

### A2. "Read for" table — add these rows
| Read for | File |
|---|---|
| v1.2 — snooze, photos, financial UX changes, language/name/icon, release build | `docs/v1.2/TECHNICAL-v1.2.md` |
| What a v1.2 screen looks like | `docs/v1.2/design/` (+ `design-corrections-v1.2.md`); icon files in `docs/v1.2/icon/` |
| Postponed problems and spec/code differences | `docs/v1.3/BACKLOG.md` |

Replace the "phase you are on" row with:
`The active plan is the first of docs/PLAN.md → docs/v1.1/PLAN-v1.1.md → docs/v1.2/PLAN-v1.2.md that still has a row not marked done.`

### A3. Commit step
`v1.2: "Phase 1.2-NN — <title>"`.

### A4. Design-reference bullet about corrections — add
`v1.2 W1–W7 (tomorrow-same-time, name always «روزبان», payment delete wording, snooze confirm
button, "Mark paid", placeholder color, even-odd icon) and the icon choice (concept 3).`

### A5. New hard rules (add a section "### v1.2" after "Money & ledger", continue the numbering)
- **Offline guarantee (O1).** Never add `INTERNET`, analytics, crash reporting, ads, Firebase,
  Google Play services, network modules or downloadable fonts. The merged manifest must not contain
  `android.permission.INTERNET`.
- **Backlog rule.** When the code differs from TECHNICAL v1.0/v1.1, implement against the code,
  add one row to `docs/v1.3/BACKLOG.md`, and stop with ERROR only if the phase cannot be done.
- **Photos only through `ImageImporter`.** Never store the picked/camera file as is (EXIF and
  location must be dropped). Never declare `CAMERA`, `READ_MEDIA_*`, `READ_EXTERNAL_STORAGE`;
  `WRITE_EXTERNAL_STORAGE` only with `maxSdkVersion="28"`.
- **Payment photos are never deleted**; photo moves happen inside the ledger transaction.
- **Release rules.** No ProGuard keep rule without a proven release failure (reason in a comment).
  Never commit `keystore.properties`, `*.jks`, `*.keystore` or `release-archive/`.
- **The name.** `app_name` is untranslatable «روزبان». No user-visible text says "Roozban" or
  "Day-Guardian"; English text uses `\u2068روزبان\u2069`.

### A6. New traps (add to "Traps specific to this project")
- `PickMultipleVisualMedia(maxItems)` requires `maxItems ≥ 2` — use `PickVisualMedia` for 1.
- Declaring `CAMERA` in the manifest makes `ACTION_IMAGE_CAPTURE` require the runtime permission —
  so never declare it.
- `resolveActivity(IMAGE_CAPTURE)` returns null on API 30+ without the `<queries>` entry.
- `MediaStore.MediaColumns.IS_PENDING` and `RELATIVE_PATH` exist only on API 29+.
- The FileProvider authority in code is `BuildConfig.APPLICATION_ID + ".files"` — it must match
  the manifest exactly.
- Decode bitmaps with `inSampleSize` first; never decode a 12-MP photo at full size.
- R8 can break `@Serializable` routes and enum names stored in the database — test the
  **release** APK, not the debug build.
- `setApplicationLocales` recreates the activity: run `LocaleInit` before `setContent` and mark
  `locale_initialized` first, so it never loops.
- Notification actions that open UI must be activity PendingIntents (Android 12 trampolines).

### A7. Definition of done — add
`- [ ] v1.2 phases touching build/manifest: ./gradlew assembleRelease builds and the merged
manifest has no INTERNET permission.`

## B. docs/README.md — add a row to the version table
| 1.2.0 | `v1.2/TECHNICAL-v1.2.md` (adds to 1.0 and 1.1) | `v1.2/PLAN-v1.2.md` | `v1.2/design/`, `v1.2/icon/`, `v1.2/store/` |

And under it: `Postponed issues and spec/code differences: v1.3/BACKLOG.md.`
