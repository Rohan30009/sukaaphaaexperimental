# V6 foundation architecture

## Running
Serve the archive root with VS Code Live Server or `python -m http.server 5500`. Open index.html over HTTP. No npm installation, build, backend, credentials or authentication are required. GitHub Pages project-relative paths are retained. Existing Tailwind/Chart.js CDN dependencies remain.

## Boundaries
- index.html: markup; css/main.css: original five style blocks in order.
- store.js: sole raw localStorage/HTTP adapter. Sync getItem/setItem/removeItem preserve legacy callers; asynchronous get/set/remove/fetchJSON provide the migration seam. Keys and stored JSON structures are unchanged. No remote sync or authentication yet.
- data-loader.js: data manifest, validation, normal HTTP caching, in-flight deduplication and retry. Essential bank, taxonomies, mains, Assam History and generated recall catalogue load first. Full recall bank and source index load by subject when a reader opens; flashcard files remain lazily loaded by their engine. Rebuild the catalogue with scripts/build_recall_index.py after any change. Bump DATA_VERSION on academic release. In-session updates require reload.
- app.js: final startup. Feature-specific classic scripts share the pre-existing global lexical state; each feature has a declarations file (-functions.js) and an ordered initialization file so former hoisting and state ordering are preserved. This is a transitional split, not independent ES modules; do not reorder APP_SCRIPTS without dependency checks. Two shadowed duplicate declarations were removed.
- state/router, mains-ui, mains-upsc-ui, quiz-ui, mock-ui, daily-quiz-ui, revision-ui, prelims-ui, revision-bank-ui, analytics-ui, study-material-ui: feature boundaries. Some adjacent legacy responsibilities remain together; further separation requires browser regression testing.
- dedicated recall, diagnostic and flashcard engines retained.
- eligibility.js: new scored practice and original-question flashcards exclude explicitly invalid, provisional, unverified and flagged records; untagged legacy keys are not independently certified. Curated diagnostic scoring remains unchanged; flags and targeted verified practice checks retain their specific semantics.
- exam-config.js: existing mock modes, duration, marking and target counts. New exam configurations must define subject distribution, eligibility, competency mapping, and approved marking/duration; do not infer these from a different test.

## Recycle questions
SukaphaRecycle persists a seed and sort mode in sukapha_prelims_order_v1. Fisher–Yates independently permutes each subject's complete canonical bank, computes ranks, and applies ranks to filtered results before pagination. All Subjects preserves original subject slots, while each subject's relative order follows its permutation. The same order is used by Focus/List, different sources and microtopic filters; refresh retains selected mode. Default restores paper order; frequency sorts override. Existing historical attempts and reset buttons remain separate.

## Backup and deployment
V4 adds a raw, allowlisted storage snapshot with validation and rollback on write errors (best effort if quota prevents rollback), while retaining legacy export fields. Restore merges included keys, leaves absent keys unchanged and reloads. Included keys replace that key's prior payload; this is not record-level sync. V1–V3 remain accepted. Storage is origin-specific: export before changing domains. Keep backups private.

Cloudflare _headers revalidates current unversioned assets/JSON; only a reserved /versioned/* path permits immutable caching. Deploy hashed content there in a later release and update references. The current JS/CSS are not hashed. GitHub Pages does not use _headers.

## Future work
No cloud database, billing, authentication, tenant analytics, server-side authorization, or secure entitlement enforcement is implemented. The remote adapter cannot be substituted by changing one function until synchronous callers become async and user identity, caching, failures and conflict resolution are designed. Use a staging branch and conduct real browser/device checks before production.
