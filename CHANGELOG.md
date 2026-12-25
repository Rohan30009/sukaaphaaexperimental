# Changelog

## V6.2 — Allied official provisional key reconciliation (partial, 2026-12-22)
- Added eight series-specific APSC provisional key files and original PDF evidence; 750 position-level official provisional answers.
- Added 76 additional canonical refs/candidates (67 existing-ID refs and nine newly identified Home Guards questions). Existing permanent IDs retained.
- Added five concept cards; reused four, linked nine new questions to eight existing modules.
- Quarantined ten conflicts without overwriting canonical answers; removed two disputed IDs from diagnostic verified practice.
- Updated paper catalogue, source verification metadata, and tests. All 21 Allied papers remain review-gated.

## V6.2 — Allied academic expansion (partial, 2026-12-22)
- Added 21 review-gated APSC Allied draft paper mappings and source evidence.
- Added 11 academically reference-checked canonical GS questions, linked to 10 existing recall modules and 11 concept-card mappings; nine new cards.
- Added narrow Science astronomy flashcard support using the existing engine and scheduler.
- All previous 9,327 canonical records preserved; no duplicate IDs.

## V6.2 — Original PYQ pilot (2026-12-22)
- Added data-driven paper catalogue and shared mock-engine fixed-paper mode, original booklet option permutations, source imagery and attempt identity.
- Added 12 APSC CCE paper mappings: two playable pilots and ten review-gated drafts.
- Retained all 9,327 existing Prelims question IDs; documented 34 targeted canonical source corrections.
- Added per-position academic reconciliation and separate engineering QA reports, ingestion guide and automated tests.

## V1.1 — Flashcard integration repair (2026-12-21)
- Direct flashcard controls in Prelims List/Focus and submitted Daily Quiz/Mock Test review.
- Correct dataset lookup; removed broken DOM injection and added module-level concept card selection.
- Flashcard Centre opens without hiding the underlying page; card picker overlays recall reader.
- Original-question cards retain options; concurrent loads share a promise; save errors are reported.
- Academic datasets and Diagnostic V2 are unchanged.

## V1.0 — Polity Flashcard & Spaced-Repetition Engine (2026-12-21)
- Upgraded all 67 Polity recall modules in `data/recall/polity.json` (`schema_version: 2.1.0`) with generic further-reading guidance.
- Created `data/flashcards/polity.json` (724 Concept Intelligence Flashcards).
- Created `data/flashcards/polity-relationships.json` (133 adjacent-concept links).
- Created `data/flashcards/polity-question-mappings.json` (1,263 Polity questions mapped; 1,157 eligible question flashcards).
- Added universal client-side modules: `js/flashcard-scheduler.js`, `js/flashcard-engine.js`, `js/flashcard-ui.js`.
- Integrated Flashcard CSS and script tags into `index.html`.
- Added `FLASHCARD_ENGINE_README.md`, `POLITY_ACADEMIC_EXPANSION_REPORT.md`, `FLASHCARD_MAPPING_AUDIT.csv`, `FLASHCARD_ACADEMIC_SUBMISSION_GUIDE.md`, and `QA_REPORT.md`.
- Preserved Diagnostic V2 (`diagnostic.html`, `js/diagnostic-engine.js`, `js/diagnostic-plan.js`) untouched.

## V2 — Academic flashcard refinement and two-sided visual design
- Specific prompts across 724 concept cards, readable misconception corrections, focused comparisons and compact answers.
- Responsive card picker with per-card answer preview; full-size two-sided review with concealed answer and rating controls until flipped.
- Source references on card backs; academic content refreshed for saved concept cards without losing review history.
- No changes to other data files or Diagnostic V2.

## V3 — History & Culture flashcards
- Added 598 original concept cards across all 50 existing History & Culture microtopics, including Assam/Northeast history.
- Added module relationships and mappings for all 1,952 existing History PYQs; exclude 126 unsafe or unavailable original-answer cards.
- Generalised lazy loading and shared flashcard interface across Polity and History without changing Polity academic datasets or scheduler.
- Integrated History concept cards in Recall and PYQ flows, and labelled broad fallback recommendations.
- Included source-review CSV and academic report; no full source PDFs reproduced or shipped.

## V4 — Economics and Social Development flashcards
- Added 465 original Economics concept cards covering all 72 Economics modules, including Assam economic development.
- Mapped all 868 existing Economics PYQs, with 857 eligible original-question cards and 11 exclusions.
- Added Economics to independent dataset loading, shared two-sided review, saved-card refresh, question picker, and Economics recall dialog.
- Preserved Polity, History, Economics recall, original question bank and diagnostics datasets. Scheduler and visual CSS unchanged.
- Included card-level source-review CSV, academic report and two Economics automated test groups.

## V5 — Geography flashcards
- Added 467 original Geography concept cards covering all 38 microtopics, including 73 Assam/Northeast cards.
- Added Geography concept relationships and mappings for all 1,343 Geography PYQs, with 1,196 eligible original-question cards and 147 exclusions.
- Integrated Geography into the independent lazy loader, four shared question hooks, dedicated Geography Recall modal, shared two-sided review and saved-card refresh.
- Preserved prior Polity, History and Economics bank files, all question/recall data, scheduler, CSS and diagnostics.
- Included source-review CSV, academic report and two new Geography regression test groups.

## V5.1 — Diagnostic media optimisation
- Resized the owl emblem to 450 × 600 and encoded WebP with lossless compression at the resized resolution.
- Resized the examination preparation cartoon to 840 × 1120 and encoded high-quality WebP (quality 92).
- Preserved original display sizing, alt text and cartoon lazy loading; added intrinsic dimensions to reduce layout shifts.
- Removed the obsolete PNG and updated the diagnostic HTML reference.

## V6 Foundation Architecture (22 December 2026)
- Pulled five index style blocks into css/main.css.
- Split core classic scripts into ordered feature-specific declarations and initializers; retained two effective duplicate-function definitions only.
- Centralized browser storage and HTTP; V4 backup covers all known application keys, including diagnostic plans, recall, and flashcards.
- Added generated quick-recall catalogue and subject-specific lazy full-reader loads; added dataset version query and script retry tracking.
- Added persisted, subject-local Recycle Questions with independent reset and sort controls.
- Added shared question eligibility checks and mock exam settings, without altering source data or existing mock scoring.
- Added Cloudflare revalidation rules and draft Supabase schema, seed validator, architecture and academic submission documentation.
- All 40 original academic JSON files remain byte-identical. Optimized assets preserved.

## V6.2 — On-demand Assamese translation
- Lazy shared Paar model worker, English retained, bilingual reading panel, visible choices only.
- IndexedDB sentence cache, sentence length and numeral safeguards, explicit fallback.
- Added coverage for diagnostic practice/review, question bank and flashcards without changing academic datasets, scoring or student state.

## 22 December 2026 — Home Guards / Soil Conservation Ranger pilot
See HOME_SOIL_RELEASE_REPORT.md. 200 paper positions reconstructed, 82 new master IDs, 165 concept cards and 21 recall modules. Pilot scores exclude 25 reviewed/unresolved items.

## UPSC CSE 2023 Series B pilot integration (December 2026)
- Registered playable 2023 paper under UPSC/CSE, 100 positions, with official key Series B and dropped Q14 excluded from scoring.
- Reused 98 canonical IDs; added 2 new canonical records Q3 and Q61 with no invented explanations.
- Preserved all 9,442 pre-existing canonical records without modification.
- Linked two new records to existing History concept flashcards; existing card content untouched.
- Added 2023 reconciliation, answer audit, migration and test reports and deterministic scripts.
- Updated baseline-count and 2023 regression tests; all 41 Node tests pass.


## Assam Interactive Atlas V5.1 integration (2026-12-24)
- Activated Study Material → Mapping → Assam.
- Added isolated Atlas V5.1 with reference maps, study and heritage modules.
- Preserved existing academic datasets and IDs.
