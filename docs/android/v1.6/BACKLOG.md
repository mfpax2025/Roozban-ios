# v1.6 backlog

Differences between the specs and the code found while building v1.5 (and later). Claude Code adds
one row per difference. Nothing here is fixed in v1.5.

| Found in | Spec says | Code does | File(s) | Status |
|---|---|---|---|---|
| 1.5-04 | §13 allowed classes do not list a way for composables to reach `ConfirmFeedback` | `ui/feedback/LocalConfirmFeedback` (CompositionLocal `(View) -> Unit`, provided in MainActivity, no-op default) | ui/feedback/LocalConfirmFeedback.kt, MainActivity.kt | Docs in 1.6-05 (B1) |
| 1.5-04 | §6.2 Paid button: label crossfades to ✓ | the Home pay pill shrinks to the ✓ width while pending (width follows content) | ui/components/FinancialCardParts.kt, PaidButton.kt | Resolved in 1.6-05 (B2) |
| 1.5-04 | — | androidTest `EditorTestFixtures` did not implement `setConfirmSoundEnabled` (1.5-03), so androidTest did not compile; fixed | androidTest/ui/editor/EditorTestFixtures.kt | Resolved in 1.5-04 |
| Gate 5B | connectedDebugAndroidTest should be green | On the only available emulator (Wear OS watch6, API 30): Migration1To2..4To5 tests fail with AbstractMethodError in kotlinx.serialization GeneratedSerializer (test-classpath version mismatch); Editor/Archive UI tests fail because the round watch screen hides nodes. AN01/02/04 pass. Needs a phone/emulator re-run | androidTest/ | Resolved in ee557cd (47/47 green on watch6) |
| Post-1.5.0 | Home keys cards by `id`, assumed unique | `HomeCardData.id` is a payment-row id (PAYMENT_ROW) or a reminder id (REMINDER); a collision crashed Home on scroll (`Key "3" was already used`). Now `homeCardKey` = kind + id | ui/home/HomeFinanceFormat.kt, HomeSectionList.kt | Resolved in c39f9c0; Docs in 1.6-05 (B5) |
| 1.6-05 | §8 B4 — test devices (§10) | instrumented tests and gate checks run on phones (API 34, ideally 26/29), never a watch emulator; documented rule only | docs/v1.6/TECHNICAL-v1.6.md §10 | Docs in 1.6-05 (B4) |
