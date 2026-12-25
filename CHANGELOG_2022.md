# 2022 incremental change log

- Added `data/papers/upsc/cse/2022.json` and registered it in `data/papers/index.json`.
- Added one question to `data/questions/prelims.json` (`upsc-cse-2022-gs1-q091`), pending editorial verification.
- Added question 91's link to existing history recall module `HIS-M007` and existing history flashcards, updating `data/recall/history.json`, `data/flashcards/history-question-mappings.json`, and `data/flashcards/history.json`.
- Updated fixed-count expectations in existing regression tests to reflect exactly one new canonical record and one paper catalogue entry.
- Added `tests/cse2022.test.cjs`, `integrate_2022.py`, `sources/UPSC-prelims-2022-Answer-key-with-explanation.pdf`, and 2022 audit/reconciliation reports.
- Preserved every pre-existing canonical ID, answer, explanation, recall module text and flashcard text.
