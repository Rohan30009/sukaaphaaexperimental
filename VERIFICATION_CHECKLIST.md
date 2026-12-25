# Batch 6 verification checklist (draft, no legacy edits)

1. Unzip the cumulative Batch 4 ZIP into a clean directory; retain an untouched backup.
2. Confirm `js/state.js`, `js/state-functions.js`, `js/store.js`, `data-loader.js`, and `index.html` have unchanged hashes versus the authorized baseline.
3. Run `node --test tests/state-access-parity.test.cjs` from the project root; require all four tests to pass.
4. Confirm `window.SukaphaStateAccess` has exactly eight getters and rejects duplicate registration.
5. Check classic-script load order: state-access must load after state.js; do not reorder startup scripts.
6. Verify legacy storage keys, question IDs and window SUBJECT_* getters remain intact.
7. In browser, open and navigate between Prelims, Mains, Revision, Mock, Daily Quiz and Analytics; check console for errors.
8. Smoke test backup export/import, progress badges, study/revision toggles, quiz submission and reset, and persisted state after refresh.
9. Confirm `showToast` and `renderApscMainsPaperStrip` side effects still fire in their existing flows.
10. Verify TypeScript draft with `npx tsc --project tsconfig.json --noEmit` only after installing TypeScript locally; do not use this command to convert legacy JS.
11. Do not migrate heavy state mutation paths using snapshots. Review snapshot timing and object identity in each consumer before any future patch.
12. Confirm exact seven-subject taxonomy identifiers and schemas from authoritative taxonomy bundles before finalizing types; the types here are proposed boundaries, not certified source schemas.
