# Original paper feature — QA report

**Result:** automated engineering checks pass; paper content release restricted to two explicitly labelled pilots. Not a production academic sign-off.

## Automated testing

Command: `node --test tests/*.test.cjs` — 25 tests passed, zero failed.

- Data integrity: 9,327 unique original IDs preserved, 12 distinct catalogue entries, all candidate references resolve to existing records; no duplicated references within individual mappings, no duplicated question text in mappings.
- Both pilot papers resolve all 100 positions, retain original option mapping and quarantine one unresolved answer each; available practice maximum 198.
- Permutation logic maps selected displayed letters back to canonical answer letters for shared telemetry, rejects invalid orders, incomplete mappings and review-pending papers.
- VM integration in foundation test uses the real shared mock engine to start a pilot, submit, persist original-paper identity and question IDs, and reopen the attempt. Tests check duplicate-submission protection and unscored state.
- Existing regression tests cover loader, storage, question-bank eligibility/recycling and integration, mock marking, Diagnostic V2 (APSC/ADRE), flashcard scheduler, four-subject recall/flashcard content and shared decks, and translation.
- Existing Daily Quiz, Revision, Recall and remaining features have not received a complete manual browser end-to-end regression. Their existing implementation is retained except shared source-figure integration.
- No successful browser E2E run: the installed Chromium wrapper referred to an absent executable. Mobile visual layout, timer over real elapsed time, and actual browser persistence should be tested on the deployed staging build before student rollout.

## Academic gate

OCR and targeted source inspection are not equivalent to a full academic review. The pilot labels do not imply full verbatim transcription, official answer-key verification or verified withdrawal policy. Ten pending mappings cannot start. All 34 canonical record modifications are logged; discrepancies are not silently made into new question IDs. See the reconciliation report.

## Staging smoke steps

Serve the repository over HTTP; open Mock Tests, switch between Builder and Previous Year Question Papers, select APSC → CCE. Start 2022 and 2023 separately; check 100-question palette, original source pages, option order, review mark, submit and reopen. Check that the unresolved question is unscored and the attempt is distinguishable. Try the locked papers; no start. Run a normal generated mock and daily quiz, browse the QB, launch a diagnostic, open a recall module, a revision module and flashcard centre. Repeat at phone width.
