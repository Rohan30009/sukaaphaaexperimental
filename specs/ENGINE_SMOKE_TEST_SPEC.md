# Batch 4: one future engine smoke-test specification (not executed)

## Scenario: one competency, two observations, unchanged legacy state

**Fixture:** A normalized taxonomy with one subject, one topic, one microtopic and one reviewed competency ID; two distinct question IDs mapped to that competency. One learner. Valid BKT parameters `pL0=0.50`, `pT=0.10`, `pG=0.20`, `pS=0.10`. First observation incorrect, second correct. All identifiers must be fixture-local and must not collide with production IDs.

**Steps:**
1. Snapshot existing legacy localStorage keys (`apsc_mains_master_tracker_v1`, `PRE_QUIZ_KEY`) and legacy progress/attempt state before invocation.
2. Validate fixture shape, unique IDs, link referential integrity and probability bounds.
3. Call the future pure assessment engine twice with the identical frozen input.
4. Require identical outputs; exactly one estimate; finite `pLearned` in [0,1]; `observations === 2`; input objects remain unchanged.
5. Confirm legacy localStorage values and facade snapshots are unchanged. Confirm no `window.*` registrations or DOM changes.
6. Negative cases: reject a probability outside [0,1], a missing competency link, a duplicate ID and a malformed taxonomy envelope.
7. Separately confirm the legacy app still loads and its existing quiz/progress persistence works in a browser.

**Gate:** This is a specification, not an executable test. Mark PASS only after an engine implementation and automated test exist and browser regression checks have been performed. No numerical mastery expectation is asserted until BKT update-order conventions are documented.
