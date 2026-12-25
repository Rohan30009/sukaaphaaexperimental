# Academic contribution workflow

Subject experts work on academic content without editing application logic. Submit a ZIP containing source references, a question JSON/CSV, taxonomy mapping and quality-review record; maintain deterministic IDs. CEO/product integrates against the latest release, never a stale full codebase.

For each question submit: stable question ID, exam and paper/year/Q number (or authored status), subject, chapter/topic/microtopic IDs, exact stem, ordered options, verified answer and status, explanation, source title/edition/page, reviewer, date, QA status, difficulty and exam eligibility. Do not guess missing keys. Retain quarantined questions for review. Use original authored explanations; do not reproduce textbook chapters verbatim.

For Quant and Reasoning add proposed structured fields: formula_latex, diagram_asset + alt text, table headers/rows, difficulty, solution_methods (method label + ordered steps), prerequisite concepts, time estimate, misconception flags and concept/formula cards. The current renderer does not yet implement these new types; validate and implement renderer support before importing them.

For recall: stable module ID, parent taxonomy ID, concise quick recall, conceptual revision, contrasts/traps, associated question IDs, verified references. For flashcards: one concept per card; concise prompt and accurate answer, rationale, confusion contrast, module ID, source, exam eligibility, related question IDs. Use exact academic mapping and flag uncertain relevance rather than claiming it verified. See existing FLASHCARD_ACADEMIC_SUBMISSION_GUIDE.md and FLASHCARD_CONTENT_STANDARD.md.

Workflow: author → subject HOD review → VP academic quality approval → data validation and source review → CEO integrates approved content → rebuild recall catalogue → seed integrity and regression tests → version and release. Do not change historical IDs or answer keys silently. Maintain source correction log, review status and content version. Existing sample JSON files are the primary data contract.
