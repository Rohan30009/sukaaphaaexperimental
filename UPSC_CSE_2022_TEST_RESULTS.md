# UPSC CSE 2022 validation

- Baseline before migration: 9,444 canonical questions; 37 catalogue entries.
- Post migration: 9,445 canonical questions; 38 catalogue entries.
- Command: `node --test tests/*.test.cjs`
- Result: **42 passed, 0 failed**.
- 2022-specific test checks 100 distinct valid canonical references, 7 unscored records, catalogue registration and runtime `SukaphaPapers.resolve()` output.
- All previous 2023–2026 paper tests remain passing.
- Browser-level interactive test: **not executed**.
- Official UPSC 2022 answer-key comparison: **not performed**. Supplied source is a Vajiram & Ravi secondary answer-and-explanation compilation.
- Full original UPSC booklet text verification: **not performed**.
