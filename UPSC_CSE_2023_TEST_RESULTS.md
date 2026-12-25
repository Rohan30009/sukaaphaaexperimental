# UPSC CSE 2023 integration test results

Executed from application root:

- `node --test tests/*.test.cjs`: 41 passed, 0 failed (9.5 s).
- `python validate_2023.py`: passed; all 100 references resolve; 98 canonical IDs reused, 2 new; 1 officially dropped and unscored.
- `python tests/test_upsc_cse_2023_finish.py`: passed.
- Direct `SukaphaPapers.resolve` execution in Node VM: returned 100 questions; performed before final change to score newly transcribed Q3 and Q61. Structural tests were rerun after that change.

No real-browser UI smoke test executed. PDF is a ForumIAS Series B transcription rather than a UPSC-original booklet scan. No independent official-site authentication of the supplied key scan. No character-by-character independent editorial signoff on all 100 stems/options. This is a playable pilot, not a certified original-paper release.
