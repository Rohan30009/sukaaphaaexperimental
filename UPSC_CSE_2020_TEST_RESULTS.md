# Executed Node tests

Command: node --test tests/*.test.cjs
Exit code: 0

```
TAP version 13
# Subtest: every subject progress key survives export, clear, restore
ok 1 - every subject progress key survives export, clear, restore
  ---
  duration_ms: 6.812971
  type: 'test'
  ...
# Subtest: every recall progress key named in the code is allowlisted
ok 2 - every recall progress key named in the code is allowlisted
  ---
  duration_ms: 13.193555
  type: 'test'
  ...
# Subtest: a backup made before the fix restores and leaves newer progress alone
ok 3 - a backup made before the fix restores and leaves newer progress alone
  ---
  duration_ms: 1.479308
  type: 'test'
  ...
# Subtest: 2022 secondary pilot has 100 unique canonical references and 7 quarantined
ok 4 - 2022 secondary pilot has 100 unique canonical references and 7 quarantined
  ---
  duration_ms: 23.412373
  type: 'test'
  ...
# Subtest: 2023 Series B is pilot with editorial safeguards with 100 positions and official dropped Q14
ok 5 - 2023 Series B is pilot with editorial safeguards with 100 positions and official dropped Q14
  ---
  duration_ms: 366.35607
  type: 'test'
  ...
# PASS apsc all correct score
# PASS apsc all wrong score
# PASS apsc no attempts
# PASS apsc correct = maintenance
# PASS apsc all wrong = misconception
# PASS apsc guessing = fragile
# PASS apsc slow correct = speed gap
# PASS apsc distinct plans
# PASS apsc plan IDs unique; 9 assignments
# PASS apsc missing practice fallback
# PASS apsc render all profiles without exception
# PASS apsc attempt-specific checklist
# PASS apsc question render hides difficulty annotations
# PASS adre all correct score
# PASS adre all wrong score
# PASS adre no attempts
# PASS adre correct = maintenance
# PASS adre all wrong = misconception
# PASS adre guessing = fragile
# PASS adre slow correct = speed gap
# PASS adre distinct plans
# PASS adre plan IDs unique; 9 assignments
# PASS adre missing practice fallback
# PASS adre render all profiles without exception
# PASS adre attempt-specific checklist
# PASS adre question render hides difficulty annotations
# PASS all 90 mappings and resource links
# PASS practice records present in original and verified; diagnostic excluded
# 28 checks passed (node VM; no real browser)
# Subtest: /mnt/data/work2020/tests/diagnostic.test.cjs
ok 4 - /mnt/data/work2020/tests/diagnostic.test.cjs
  ---
  duration_ms: 994.331107
  type: 'test'
  ...
# Subtest: question ID from screenshot loads, saves and reviews without legacy global
ok 7 - question ID from screenshot loads, saves and reviews without legacy global
  ---
  duration_ms: 35.9205
  type: 'test'
  ...
# Subtest: module-only picker offers every mapped concept and saves with deduplication
ok 8 - module-only picker offers every mapped concept and saves with deduplication
  ---
  duration_ms: 36.284953
  type: 'test'
  ...
# Subtest: concurrent data loading, excluded X answer and rendered entry points
ok 9 - concurrent data loading, excluded X answer and rendered entry points
  ---
  duration_ms: 61.808857
  type: 'test'
  ...
# Subtest: revised academic cards have unique, specific fronts; no raw trap dicts; mappings remain complete
ok 10 - revised academic cards have unique, specific fronts; no raw trap dicts; mappings remain complete
  ---
  duration_ms: 46.754158
  type: 'test'
  ...
# Subtest: two-sided reviewer hides answer and ratings until flipped, and refreshes saved legacy text without losing schedule
ok 11 - two-sided reviewer hides answer and ratings until flipped, and refreshes saved legacy text without losing schedule
  ---
  duration_ms: 41.982013
  type: 'test'
  ...
# Subtest: History data cover all 50 modules with unique cards, complete safe PYQ mappings and same-subject links
ok 12 - History data cover all 50 modules with unique cards, complete safe PYQ mappings and same-subject links
  ---
  duration_ms: 55.664389
  type: 'test'
  ...
# Subtest: History question opens two-sided cards with a safe original PYQ, preserves Polity, updates one deck
ok 13 - History question opens two-sided cards with a safe original PYQ, preserves Polity, updates one deck
  ---
  duration_ms: 71.170054
  type: 'test'
  ...
# Subtest: Economics bank covers all 72 modules; question mappings, category statistics and safe original cards resolve
ok 14 - Economics bank covers all 72 modules; question mappings, category statistics and safe original cards resolve
  ---
  duration_ms: 63.543269
  type: 'test'
  ...
# Subtest: Economics picker, three-subject lazy load, shared deck, schedule and original exclusion
ok 15 - Economics picker, three-subject lazy load, shared deck, schedule and original exclusion
  ---
  duration_ms: 54.473977
  type: 'test'
  ...
# Subtest: Geography bank covers all 38 modules; unique prompts, same-subject links and safe original cards
ok 16 - Geography bank covers all 38 modules; unique prompts, same-subject links and safe original cards
  ---
  duration_ms: 57.516998
  type: 'test'
  ...
# Subtest: Four-subject independent loading and mixed deck, Geography original options, recall picker, scheduling and safety
ok 17 - Four-subject independent loading and mixed deck, Geography original options, recall picker, scheduling and safety
  ---
  duration_ms: 89.918091
  type: 'test'
  ...
# Subtest: reference-checked new question cohort uses existing module links, original cards and shared scheduler
ok 18 - reference-checked new question cohort uses existing module links, original cards and shared scheduler
  ---
  duration_ms: 87.834442
  type: 'test'
  ...
# Subtest: repository round trip, scope, existing progress and incomplete backup
ok 19 - repository round trip, scope, existing progress and incomplete backup
  ---
  duration_ms: 5.001653
  type: 'test'
  ...
# Subtest: recycle complete subject groups; stable subsets and across browser refresh
ok 20 - recycle complete subject groups; stable subsets and across browser refresh
  ---
  duration_ms: 579.470947
  type: 'test'
  ...
# Subtest: essential loader defers full recalls; deduplicates and validates
ok 21 - essential loader defers full recalls; deduplicates and validates
  ---
  duration_ms: 178.4769
  type: 'test'
  ...
# Subtest: explicitly provisional, dropped or unverified items are excluded from new scored pools
ok 22 - explicitly provisional, dropped or unverified items are excluded from new scored pools
  ---
  duration_ms: 4.157072
  type: 'test'
  ...
# Subtest: ordered feature scripts register the QB recycle handler and initialize in classic script context
ok 23 - ordered feature scripts register the QB recycle handler and initialize in classic script context
  ---
  duration_ms: 418.871754
  type: 'test'
  ...
# Subtest: existing mock marking values unchanged
ok 24 - existing mock marking values unchanged
  ---
  duration_ms: 3.384009
  type: 'test'
  ...
# Subtest: catalogue references valid unique IDs without copying question text
ok 25 - catalogue references valid unique IDs without copying question text
  ---
  duration_ms: 202.996757
  type: 'test'
  ...
# Subtest: full Series A pilot resolves every source position without changing canonical bank order
ok 26 - full Series A pilot resolves every source position without changing canonical bank order
  ---
  duration_ms: 6.477803
  type: 'test'
  ...
# Subtest: option permutation retains canonical answer and canonical telemetry letter; rejects malformed mappings
ok 27 - option permutation retains canonical answer and canonical telemetry letter; rejects malformed mappings
  ---
  duration_ms: 6.22299
  type: 'test'
  ...
# Subtest: 2022 Series D pilot resolves all 100 positions, with one unresolved answer quarantined
ok 28 - 2022 Series D pilot resolves all 100 positions, with one unresolved answer quarantined
  ---
  duration_ms: 4.06169
  type: 'test'
  ...
# Subtest: new Allied papers are review gated and added cohort is eligible for shared practice
ok 29 - new Allied papers are review gated and added cohort is eligible for shared practice
  ---
  duration_ms: 20.096603
  type: 'test'
  ...
# Subtest: official provisional evidence is series-specific, review gated, and conflicts cannot be scored
ok 30 - official provisional evidence is series-specific, review gated, and conflicts cannot be scored
  ---
  duration_ms: 93.51804
  type: 'test'
  ...
# Subtest: Home Guards and Soil Conservation Ranger include all 200 positions and protect disputed answers
ok 31 - Home Guards and Soil Conservation Ranger include all 200 positions and protect disputed answers
  ---
  duration_ms: 1125.551316
  type: 'test'
  ...
# Subtest: five CCE demo papers resolve all 500 positions and show answer provenance
ok 32 - five CCE demo papers resolve all 500 positions and show answer provenance
  ---
  duration_ms: 22.097671
  type: 'test'
  ...
# Subtest: UPSC CSE 2025 A and 2026 D full-length pilots reuse canonical IDs, preserve source order, and gate key conflicts
ok 33 - UPSC CSE 2025 A and 2026 D full-length pilots reuse canonical IDs, preserve source order, and gate key conflicts
  ---
  duration_ms: 1583.677487
  type: 'test'
  ...
# Subtest: UPSC CSE 2024 Series A preserves 100 original positions and official drops
ok 34 - UPSC CSE 2024 Series A preserves 100 original positions and official drops
  ---
  duration_ms: 13.029677
  type: 'test'
  ...
# Subtest: UPSC CSE 2024 pilot resolves and quarantines official drops, conflicts and new editorial records
ok 35 - UPSC CSE 2024 pilot resolves and quarantines official drops, conflicts and new editorial records
  ---
  duration_ms: 4.77755
  type: 'test'
  ...
# Subtest: recall index holds every registry subject with the same module IDs as its full bank
ok 36 - recall index holds every registry subject with the same module IDs as its full bank
  ---
  duration_ms: 55.412859
  type: 'test'
  ...
# Subtest: seeds every subject
ok 37 - seeds every subject
  ---
  duration_ms: 3771.545317
  type: 'test'
  ...
# Subtest: fails on a data file it does not know about
ok 38 - fails on a data file it does not know about
  ---
  duration_ms: 1622.51956
  type: 'test'
  ...
# Subtest: fails and names a broken reference
ok 39 - fails and names a broken reference
  ---
  duration_ms: 1871.472642
  type: 'test'
  ...
# Subtest: Paar is pinned to English→Assamese; sentence boundaries and token limits
ok 40 - Paar is pinned to English→Assamese; sentence boundaries and token limits
  ---
  duration_ms: 22.129058
  type: 'test'
  ...
# Subtest: Numerals, percentages and dates are guarded and formulas retain English
ok 41 - Numerals, percentages and dates are guarded and formulas retain English
  ---
  duration_ms: 1.083348
  type: 'test'
  ...
# Subtest: Both entry pages load shared UI; no model is requested until translation
ok 42 - Both entry pages load shared UI; no model is requested until translation
  ---
  duration_ms: 3.542258
  type: 'test'
  ...
# Subtest: 2020 Set A pilot maps all 100 distinct canonical IDs
ok 43 - 2020 Set A pilot maps all 100 distinct canonical IDs
  ---
  duration_ms: 21.0797
  type: 'test'
  ...
# Subtest: new 2020 questions and conflicts are quarantined
ok 44 - new 2020 questions and conflicts are quarantined
  ---
  duration_ms: 3.201903
  type: 'test'
  ...
# Subtest: 2020 pilot resolves via existing paper engine
ok 45 - 2020 pilot resolves via existing paper engine
  ---
  duration_ms: 10.825259
  type: 'test'
  ...
1..45
# tests 45
# suites 0
# pass 45
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 8981.107284


```

Browser-level smoke test not executed.
