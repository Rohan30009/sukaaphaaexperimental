## Allied answer-key follow-up (2026-12-22)

28 automated tests passed, zero failures; diagnostic sub-suite 28 checks passed. Real-browser regression not performed. See ALLIED_OFFICIAL_KEY_PASS_REPORT.md and ALLIED_ANSWER_KEY_QA.log.

# QA Report — Polity Flashcard V1

## Static & Structural Validation (Executed via Python)
- [PASS] All 67 Polity recall modules (`POL-M001`–`POL-M067`) validated in `data/recall/polity.json`.
- [PASS] 724 Concept Intelligence Flashcards generated and validated in `data/flashcards/polity.json` (minimum >= 8 cards per module).
- [PASS] 1,263/1,263 Polity questions mapped in `data/flashcards/polity-question-mappings.json`.
- [PASS] 106 questions marked `X` excluded from eligible Question Flashcards (`eligible_question_card: false`).
- [PASS] Zero proprietary coaching institute names, PDF filenames, or page numbers in `source_reference`.
- [PASS] `js/flashcard-scheduler.js`, `js/flashcard-engine.js`, `js/flashcard-ui.js` created and wired into `index.html`.
- [PASS] Diagnostic V2 files (`diagnostic.html`, `js/diagnostic-engine.js`, `js/diagnostic-plan.js`) preserved unchanged.

## V1.1 — Integration repair verification
- PASS: syntax checks for modified JS; 3 Node VM functional/structural flashcard test groups, using actual question/flashcard datasets and simulated DOM/localStorage.
- PASS: screenshot question pre-2023-q55 loads original card with answer options, saves recommendations, deduplicates, and updates scheduler.
- PASS: POL-M046 module opens a concept-only picker with all mapped cards and saves/deduplicates them.
- PASS: concurrent loading, exclusion of dropped X original questions, four explicit question rendering hooks, module hook, and removed legacy injection.
- PASS: existing 28 Diagnostic V2 checks.
- PASS: data files and diagnostic code byte-identical to uploaded archive.
- NOT RUN: live Chromium end-to-end and desktop/mobile visual verification. Environment's Chromium executable could not launch. Tests above simulate DOM rather than use a real browser. Confirm through Live Server after extraction.

## V2 QA
- PASS: 724 unique fronts and IDs, no raw misconception dictionaries or generic fact/trap question templates, concise nonempty answers and all mapped card IDs present.
- PASS: simulated DOM tests of card flip and hidden rating controls, saving, deduplication, module selection, and migration of academic content without resetting review state.
- PASS: all 28 existing diagnostic checks and 5 flashcard test groups.
- PASS: byte equality for all other academic datasets and Diagnostic V2 files.
- NOT RUN: visual browser QA (Chromium binary unavailable in previous release environment; only simulated DOM and static CSS inspection performed).
- LIMITATION: no comprehensive independent legal verification of all flashcards. Source-aligned editorial refinement should be followed by review by the VP Academic Content & Quality.

## V3 QA
- PASS: all eight Node test groups (seven flashcard groups, including two new History groups; one diagnostic group containing 28 checks).
- PASS: JavaScript syntax checks for the four modified application scripts.
- PASS: History data covers 50/50 modules; 598 unique prompts/card IDs; 1,952 mappings; 1,826 eligible original cards; safeguards exclude 126 records; all recommended IDs resolve.
- PASS: concurrent History and Polity loading; same personal deck and scheduler; History original-question and concept-card flow; two-sided card review; existing Polity migration and tests.
- LIMITATION: simulated DOM testing only; live desktop/mobile browser verification not performed. Test in Live Server before deployment.
- LIMITATION: source-review spreadsheet contains candidate locations, not complete independent verification. Existing question taxonomy is not automatically corrected; 1,398 broad fallback suggestions require editorial review.

## V4 QA
- PASS: 10 Node test groups (9 flashcard groups and 1 diagnostic group with 28 existing checks); JavaScript syntax checks.
- PASS: 72/72 Economics module coverage, 465 unique card IDs and prompts, 868/868 question mappings, 857 original question cards eligible; all recommended IDs and same-subject relationships resolve.
- PASS: all three independent datasets load concurrently; duplicate loads share promise; subject-specific picker, mixed-subject personal deck, save/de-duplication and review scheduler.
- PASS: original-answer card safety tested against every Economics PYQ including 11 exclusions; existing retained answer keys are not newly certified.
- PASS: prior Polity, History, diagnostic regression groups.
- LIMITATION: simulated DOM only, no live-browser desktop/mobile visual QA; test in Live Server before production deployment.
- LIMITATION: candidate source locations and lexical question mapping are not independent academic verification; 671 broad fallback suggestions require editorial review.

## V5 QA
- PASS: 12 Node test groups (11 flashcard groups, one diagnostic group with 28 existing checks). JavaScript syntax checks for all four changed application scripts.
- PASS: 38/38 Geography modules, 467 unique card IDs and prompts, 1,343/1,343 mappings, all recommended IDs and same-subject relationships resolve.
- PASS: all Geography PYQs tested against original-question safety mapping (1,196 eligible; 147 excluded), including 2025 CCE Q13 with complete options, and flagged answers not offered as original cards.
- PASS: four subjects load concurrently and share one scheduler and a deduplicated deck; module picker, question picker, saving, two-sided review and grading.
- PASS: prior Polity, History, Economics and diagnostic regression test groups.
- LIMITATION: Node simulated DOM and structural checks only; actual desktop/mobile browser not run. Test through Live Server before publication.
- LIMITATION: source page candidates do not constitute complete independent verification; 1,043 broad fallback recommendations require academic review.

## V6 QA (22 December 2026)
Baseline: 12 Node tests passed before edits. Original 40 academic JSON files verified byte-for-byte against source ZIP. New tests cover storage, backup scope and invalid values, seeded full-bank permutations and refresh, lazy loading and deduplication, eligibility, classic-script initialization and mock marking. Existing diagnostic VM test executes 28 internal checks. PostgreSQL seed dry-run validates 403 taxonomy nodes, 775 academic sources/references, 10,994 normalized questions, 287 recall items, 2,254 flashcards, 5,426 question recall mappings, 39,562 card-question links and 2,046 typed relationship edges.

Limitations: fake-DOM/Node tests are not real browser tests; Chromium binary unavailable here. Desktop/mobile visual verification, actual Cloudflare behavior and live Postgres migration/RLS isolation were not tested. Mains, Assam History and essential QB/taxonomies still initialize eagerly for compatibility; full recall and flashcards load on demand. The classic global-script architecture is transitional, not independently importable ES modules. Diagnostic curated test rules and tentative academic flags remain as originally authored; strict unverified/provisional exclusion applies to new QB-origin scored tests and original-question flashcards, not a retroactive diagnostic history rewrite. Unmarked historical answer keys are not certified. No paid entitlement or tenant reporting is implemented. No actual Supabase data transfer occurred.

Final automated result: 18/18 Node tests passed (includes the diagnostic file's 28 checks). The full classic-script startup and actual recycle click handler were exercised in the simulated DOM, including page/focus reset and restoration of standard ordering. No real browser rendering or live PostgreSQL execution was performed.
