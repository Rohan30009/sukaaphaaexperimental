# Parishram — PYQ paper reconciliation (pilot release)

22 December 2026

## Scope and status

13 supplied files represent 12 distinct APSC CCE preliminary General Studies papers; the two 2013 PDFs are identical by SHA-256. The catalogue includes all 12 unique papers, but **only 2022 Series D and 2023 Series A are playable pilots**. The ten other papers are not complete and their start buttons are disabled. None is certified as a fully verified official answer-key paper.

The master Prelims bank still has all 9,327 existing question IDs, in their original order. No new or duplicate question record was created. OCR candidate IDs are not approved matches. Each candidate was searched against the relevant question-bank year and source text/number evidence; the full cross-year equivalence audit and ingestion of missing items remain outstanding. Low-confidence or missing positions must be compared to the original scan, searched across the whole bank and only then inserted once if genuinely absent.

| Year | Booklet series | Expected positions | Strong OCR candidates / pilot mappings | Any candidate | New QB records | Positions pending paper-level approval | Availability |
|---|---|---:|---:|---:|---:|---:|---|
| 1998 | Unconfirmed | 100 | 50 | 96 | 0 | 100 | Blocked: pending verification |
| 2001 | B | 120 | 73 | 103 | 0 | 120 | Blocked: pending verification |
| 2006 | A | 100 | 53 | 94 | 0 | 100 | Blocked: pending verification |
| 2011 | B | 100 | 66 | 92 | 0 | 100 | Blocked: pending verification |
| 2013 | A | 100 | 50 | 84 | 0 | 100 | Blocked: pending verification |
| 2014 | Unconfirmed | 100 | 29 | 89 | 0 | 100 | Blocked: pending verification |
| 2015 | C | 100 | 77 | 92 | 0 | 100 | Blocked: pending verification |
| 2018 | A | 100 | 74 | 88 | 0 | 100 | Blocked: pending verification |
| 2022 | D | 100 | 100 | 100 | 0 | 0 | Pilot: 99 scored, 1 quarantined |
| 2023 | A | 100 | 100 | 100 | 0 | 0 | Pilot: 99 scored, 1 quarantined |
| 2024 | A | 100 | 96 | 100 | 0 | 100 | Blocked: pending verification |
| 2025 | A | 100 | 87 | 100 | 0 | 100 | Blocked: pending verification |

For the pending papers, even the high-confidence OCR candidates still require source verification, including original option order and full text. Candidate counts are not confirmed matches. Missing reference counts are the difference between the expected positions and any candidate column; these positions are not automatically missing questions in the master bank.

## Answer-key and reconstruction notes

- 2022 (Series D): 100 positions reconstructed; original page images linked. Q15 has an unresolved answer after source transcription correction and is unscored. Existing keys used for other 99 questions; not independently verified as a complete official key.
- 2023 (Series A): 100 positions reconstructed with source page images. Q30 original graph restored; its prior bank key conflicts with source interpretation and is unscored. Existing keys for other 99 questions; 16 were tagged official in the source bank. Neither prior key nor official withdrawal status was independently certified from an official answer-key PDF.
- Both pilots: 120 minutes, nominal 200 marks, +2/−0.5; 198 available practice marks. The original page scans serve as the primary wording and diagram reference; full transcription has not been visually certified question by question.
- 1998, 2001, 2006, 2011, 2013, 2014, 2015, 2018, 2024 and 2025: original sequence/option permutations, missing or ambiguous questions and keys remain pending. Older negative marking rules are not assumed. Confirm duration, marks and booklet series before enabling. 2024 Q88 has an apparent stem/options mismatch in the current bank and requires source reconciliation; Q76 also has an existing source-review flag.
- No official withdrawn questions were inferred. Apply withdrawal policy only after verified official evidence is supplied.
- 34 existing records were corrected in place based on pilot scans (primarily option OCR, two stem edits and a restored graph/QA flag); all original IDs and stored answer letters remain unchanged. See the corrections CSV for field-by-field changes. Revised questions should also receive academic review of associated explanations and derived flashcards.

## Evidence files

- `PAPER_RECONCILIATION.csv`: per-position evidence for all 1,220 positions (candidate IDs, source pages, OCR evidence and status).
- `PAPER_CANONICAL_CORRECTIONS.csv`: canonical data changes, with prior and corrected values.
- `data/papers/index.json`: data-driven inventory; individual mappings in `data/papers/apsc/cce/`.
- `PAPER_QA_REPORT.md`: engineering verification, including limitations.
- `PAPER_INGESTION_GUIDE.md`: future ingestion and release approval workflow.
