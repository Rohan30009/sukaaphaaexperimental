# Step 03 — Batch 3: Read-only service bridge and verification

## Bridge decision
No global `window` bridge is required: the React island is the only current consumer of the service. Keep the service as an ES-module import. Do not modify legacy `js/` files.

Import from `src/islands/CompetencyDashboard.tsx`:

```ts
import { loadMathsTaxonomy } from '../../engine/taxonomy-service';
```

The service itself wraps `engine/maths-taxonomy-adapter.ts`. It does not write student state or localStorage. Its browser fetch default is `./data/taxonomy-v2/mathematics.json`.

## Windows PowerShell verification
Run from the extracted project root (install dependencies with `npm install` first if `node_modules` is missing):

```powershell
npm run typecheck
npm test
npm run dev
# In the browser: open the Vite URL; inspect Network and Console.
# Confirm mathematics.json returns HTTP 200, no console errors or 404s,
# the read-only React island displays topics/microtopics/competencies,
# and all legacy app tabs continue working identically.
# Stop dev server with Ctrl+C before continuing.
npm run build
```

## Scope
No edits to `js/`, `css/`, `data/`, `assets/`, `tests/`, existing adapter/type contracts, or the React island in this batch. No global bridge added. Verification results should be recorded honestly; browser behavior requires manual inspection.
