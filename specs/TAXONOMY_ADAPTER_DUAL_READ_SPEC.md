# Batch 4: taxonomy adapter dual-read specification (design only)

## Observed legacy source shapes
- `history.json`, `environment.json`, `geography.json`, `economy.json`, `polity.json`, `science.json`: objects with `subject_code`, `parent_topics[]`, and nested `microtopics[]`; microtopic records are not competency records.
- `aptitude.json`, `current.json`: `subject_code` and `parent_topics[]`, without the same version fields.
- `assam_history.json`: `STUDY_MATERIAL_AH_TAX[]` chapter/topic/microtopic hierarchy; microtopics reference source question `ids[]`.
- `prelims.json`: a bundle of `PRELIMS_TOPICS`, `PRELIMS_MICROTOPICS`, exam metadata and other arrays, not a subject taxonomy.

## Contract and dual-read rollout
1. Keep `data/taxonomy/*.json` immutable and keep all existing legacy loaders and `window.*` names. Do not alter storage keys, question IDs or classic-script order.
2. Create an **additive**, opt-in adapter in a later batch. Its input is `unknown`, output is `TaxonomyAdapterResult` in `engine/types.ts`; validate input shape before transforming. Never cast raw JSON directly to `SubjectTaxonomy`.
3. Preserve original identifiers in `sourceIdMap`. Do not silently invent competencies. If a legacy microtopic lacks competencies, emit an empty `competencies` array and a review warning; assessment readiness must remain **false** until a verified competency registry is mapped.
4. The adapter must reject duplicate IDs, broken references, missing required identifiers and unrecognized shapes. Any derived IDs require an explicit deterministic rule, a recorded source path and review status. Avoid deriving IDs from mutable titles.
5. During dual-read, the existing UI continues using the legacy loader. Independently load and normalize the same source into a shadow structure, then compare subject/topic/microtopic counts, original IDs and coverage. Log discrepancies without changing user-visible behavior.
6. Enable the new engine read path only after zero unexplained discrepancies, a reviewed competency mapping, stable question links and browser sign-off. Never switch writes to the adapter; state persistence is a separate migration.
7. Validate BKT probabilities at runtime as finite values in [0,1], enforce nonnegative integer observation counts and reject unlinked question/competency IDs. These are proposed engine requirements, not claims about existing JSON.

## Rollback
Disable the shadow adapter; legacy loader remains the sole authoritative runtime path. No data migration or storage conversion should be necessary.

## Out of scope
No implementation of the adapter, BKT, mastery persistence, assessment scoring, taxonomy rewriting or React conversion in Batch 4.
