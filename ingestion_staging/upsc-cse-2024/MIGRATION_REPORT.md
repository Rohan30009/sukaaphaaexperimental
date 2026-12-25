# UPSC CSE 2024 Series A: evidence-preserving staging report

**Status: NOT INTEGRATED.** This is a source and review package, not a functioning 2024 mock.

- Source question paper: scanned Series A, 23 PDF pages; question positions 1–100. The source contains a repeated scan page, so the page locator in the CSV is provisional and must be manually checked.
- Supplied answer key: UPSC CSP-2024 GS Paper I key, four series. Series A is on PDF page 1. It identifies 3 dropped questions (20, 52, 57), 97 questions taken for scoring. Key transcription has **not** been completed.
- Existing canonical bank: 9,440 records. Existing UPSC CSE paper maps: 2025 Series A and 2026 Series D. No 2024 map existed.
- Reconciled against bank: **0/100**. This does not mean 100 are absent; none has been safely matched yet.
- New canonical records: **0**. Existing question IDs or data modified: **0**.
- Recall/flashcard relationships modified: **0**. No unverified references were inserted.
- Existing paper index modified: **no**. This avoids exposing a non-functional or incorrectly scored paper.
- Answer-key conflicts: **not yet assessed**; canonical IDs and displayed option permutations remain unresolved.
- Competency taxonomy: unchanged.

## Files changed
Only files in `ingestion_staging/upsc-cse-2024/` were added: source PDFs, source_manifest.json, reconciliation_pending.csv and this report. Existing application files were not modified.

## Regression test execution
`node --test tests/*.test.cjs`: **38 passed, 0 failed**. These are existing tests, not 2024 integration tests. They cannot validate a 2024 paper that has not yet been integrated.

## Release blocker
Complete visual transcription and source verification of 100 question stems, statements, tables, options and official Series A key; exact/fuzzy bank reconciliation with manual review; preserve source option order; then create a 100-position mapping, register it and run new integration tests. No paper is declared ready without these steps.
