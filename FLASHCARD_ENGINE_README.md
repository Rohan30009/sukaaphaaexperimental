# Sukapha's Parishram — Flashcard Engine README (V1)

A deterministic, zero-AI, client-side spaced-repetition and concept-intelligence flashcard engine designed for GitHub Pages static deployment.

## Architecture
- `js/flashcard-scheduler.js`: Universal V1 spaced-repetition scheduler (`[1, 3, 7, 14, 30, 60]` day intervals), safe `localStorage` persistence (`sukapha_flashcards_v1`), Anki TSV export, and backup/restore.
- `js/flashcard-engine.js`: Subject-agnostic JSON dataset loader with error/retry handling, 6-tier deterministic recommendation hierarchy, performance-based ordering, deduplication, and `getRelatedPYQsForCards()`.
- `js/flashcard-ui.js`: Responsive Parishram-styled UI providing the `+ Flashcard` button helper, Flashcard Creation Modal, and Personal Flashcard Centre.

## Data Files (Polity Reference Implementation)
- `data/flashcards/polity.json`: 724 curated Concept Intelligence Flashcards across all 67 Polity recall modules.
- `data/flashcards/polity-relationships.json`: Structured Polity knowledge map with 133 adjacent-concept links.
- `data/flashcards/polity-question-mappings.json`: Deterministic mappings for all 1,263 Polity questions (1,157 eligible question flashcards; 106 marked `X` excluded).

## Learning Loop
Attempt → Mistake → Concept Recall → Flashcard → Spaced Revision → Fresh PYQ → Reassessment.

## V3 — History & Culture

History loads independently from Polity on demand. Both subjects share the existing scheduler and personal Flashcard Centre, with stable card IDs and uninterrupted legacy Polity review state. The original question card, concept picker and two-sided review are available for History in question list/focus, completed mock/daily tests and History Recall modules. Use Review → Flashcard Centre to revise saved cards.

- `data/flashcards/history.json`: 598 original question-and-answer concept cards, 50 History & Culture recall modules.
- `data/flashcards/history-question-mappings.json`: all 1,952 existing History PYQs, of which 1,826 have eligible existing keys for on-demand original-question cards. Eligibility is not a new answer-key verification.
- `data/flashcards/history-relationships.json`: History module relationships.
- `HISTORY_FLASHCARD_ACADEMIC_REPORT.md`: academic scope, review limitations and next steps.
- `HISTORY_FLASHCARD_SOURCE_REVIEW.csv`: editorial source-location candidates; not certified references.

Question recommendations use the existing recall taxonomy. Lexical-ranked matches are suggestions, not verified semantic links; broader module fallbacks are labelled in the picker. The separate 210-question Assam History study-material bank is not modified. No diagnostic interventions have been added.

## V4 — Economics and Social Development

Economics is the third independently lazy-loaded subject (`ECO`), following the same two-sided reviewer, scheduler and localStorage deck as Polity and History. It adds 465 concept cards, all 72 Economics recall modules, and mappings for all 868 Economics PYQs. Original question cards are generated from 857 eligible existing answer keys, not a fresh answer-key verification. Use the existing Practice question flashcard button or the Economics Recall dialog's **+ Concept Flashcards** button. All three subjects appear in the same Flashcard Centre, Anki export and personal review schedule. See `ECONOMY_FLASHCARD_ACADEMIC_REPORT.md` and `ECONOMY_FLASHCARD_SOURCE_REVIEW.csv`. No new API or backend is necessary.

## V5 — Geography

Geography is the fourth independently lazy-loaded subject (`GEO`), using the same two-sided card picker, reviewer, scheduler and existing localStorage deck. It adds 467 original concept cards, all 38 Geography recall modules and mappings for all 1,343 Geography PYQs. Original question cards are generated from 1,196 structurally eligible existing answer keys (not independently reverified); 147 unsafe/unavailable records are excluded. Open a Geography question or its Recall dialog, choose cards using **+ Flashcard** or **+ Concept Flashcards**, then review from the common Flashcard Centre. See `GEOGRAPHY_FLASHCARD_ACADEMIC_REPORT.md` and `GEOGRAPHY_FLASHCARD_SOURCE_REVIEW.csv`. No additional deployment services required.
