# Sukapha Studies — APSC · UPSC · CDSE All-in-One Master Tracker

A static vanilla-JavaScript web application for **APSC CCE**, **UPSC CSE**, and **UPSC CDSE** preparation, refactored with external static JSON datasets for maintainability, modularity, and future database readiness.

## Original previous-year question papers (pilot)

Mock Tests now provides a separate Previous Year Question Papers tab alongside the existing builder. The data-driven authority/exam catalogue uses ordered canonical question IDs and per-paper option permutations; the existing mock engine handles timing, submission, review and history. The supplied APSC CCE 2022 Series D and 2023 Series A papers are available as explicitly labelled pilots (100 positions, one unscored item each). Ten further supplied papers remain locked pending academic verification. No question IDs were added or changed. See `PAPER_RECONCILIATION_REPORT.md`, `PAPER_QA_REPORT.md`, and `PAPER_INGESTION_GUIDE.md`. The full original key and transcription are not certified; browser staging QA is required before student rollout.

## Allied academic expansion and provisional-key reconciliation (partial)

21 APSC Allied draft paper mappings are available in the PYQ catalogue as review-pending. The follow-up added eight APSC-issued provisional keys (750 entries), 76 additional canonical references/candidates, nine new reference-checked Home Guards questions (20 cumulative), and quarantined ten canonical answer conflicts. 1,347 positions remain unmapped. New questions are integrated with existing taxonomy, recall, practice and flashcards. No new complete original paper is released. See ALLIED_OFFICIAL_KEY_PASS_REPORT.md and ALLIED_PAPER_RECONCILIATION.csv for current figures.

## Directory Structure

```text
index.html                  # App shell, styles, responsive navigation & loader overlay
data-loader.js              # Reusable async fetch() loader (caching, deduplication, retry)
logo.jpg                    # Tracker logo image
.nojekyll                   # Disables Jekyll processing on GitHub Pages
README.md                   # Overview & deployment instructions

js/
    app.js                  # Core application logic, Mock Test, Daily Quiz, Mains & Study Hub
    polity-recall.js        # Indian Polity & Governance recall engine (67 modules)
    sukapha-recall.js       # Economy recall engine (72 modules) & unified cross-subject API
    geography-recall.js     # Indian & World Geography recall engine (38 modules)
    subject-recall.js       # Environment (28), Science (32) & History (50) recall engines

data/
    questions/
        prelims.json        # 9,338 Prelims MCQs (1,076 Assam-tagged)
        apsc_mains.json     # 4 APSC Mains papers (92 topics, 400 PYQs)
        upsc_mains.json     # 1,057 UPSC Mains PYQs
        assam_history.json  # 210 curated Assam History MCQs
    recall/
        polity.json         # 67 recall modules
        economy.json        # 72 recall modules
        geography.json      # 38 recall modules
        environment.json    # 28 recall modules
        science.json        # 32 recall modules
        history.json        # 50 recall modules
    sources/
        polity.json         # Source reference index — Polity
        economy.json        # Source reference index — Economy
        geography.json      # Source reference index — Geography
        environment.json    # Source reference index — Environment
        science.json        # Source reference index — Science
        history.json        # Source reference index — History
    taxonomy/
        prelims.json        # Prelims topics, microtopics, years & exam metadata
        assam_history.json  # Assam History chapters taxonomy & audit metadata
        polity.json         # Polity subject & microtopic taxonomy
        economy.json        # Economy subject & microtopic taxonomy
        geography.json      # Geography subject & microtopic taxonomy
        environment.json    # Environment subject & microtopic taxonomy
        science.json        # Science & Technology subject & microtopic taxonomy
        history.json        # History & Culture subject & microtopic taxonomy
```

## Academic Content Included

- **9,338 Prelims MCQs** mapped to the 7 official GS Paper-I syllabus topics (`1,076` Assam-tagged):
  - **APSC CCE Prelims**: 1,166 MCQs
  - **APSC Allied GS Exams**: 3,222 MCQs
  - **UPSC CSE Prelims (1995–2026)**: 2,515 MCQs
  - **UPSC CDSE GK (2007–2026)**: 2,424 MCQs
- **Mains PYQ Trackers**: Unified **APSC Mains** tracker (4 papers, 92 topics, 400 PYQs) + **UPSC Mains** tracker (1,057 PYQs)
- **Assam History Curated Bank**: 210 MCQs across 7 chapters with recall reading & progress tracking
- **6 Subject Recall Banks**: **287 modules** across Polity (67), Economy (72), Geography (38), Environment (28), Science (32), and History (50) with separate source reference indexes
- **Interactive MOCK TEST Builder** (fresh random shuffle, 2-hour auto-submit timer, full **Review & Recall** page):
  - **APSC Prelims Mock**: 100 Qs · 33% Assam (33 Assam + 67 General) · `+2 / −0.5` (Max 200)
  - **UPSC Prelims Mock**: 100 Qs · 0% Assam · `+2 / −0.667` (Max 200)
  - **CDSE GK Mock**: 120 Qs · 0% Assam · `+0.833 / −0.278` (Max 100)
- **Progress Persistence**: Saved automatically in browser `localStorage` using the original keys (Backup, Restore & Reset Answers fully preserved).

## Data-Loading Architecture

`data-loader.js` uses `fetch()` with relative paths (`./data/...`) so the app works identically at a root domain (`https://user.github.io/`) or a GitHub Pages project subpath (`https://user.github.io/repo-name/`):

- Eagerly loads all 24 JSON files in parallel during startup with a progress indicator.
- Retains parsed datasets in memory for the session and deduplicates repeat/concurrent calls.
- Relies on standard browser HTTP caching (no service worker, IndexedDB, or custom persistent cache).
- Prevents partial initialization: if any file fails to load or contains invalid JSON, an error screen lists the failed files with a **Retry Loading** button (retrying fetches only the missing/failed files).
- Application scripts (`js/*.js`) are injected sequentially only after all datasets are loaded and verified.

## Local Development

Because browsers block `fetch()` requests to `file://` URLs, serve the folder over a local HTTP server:

```bash
# Python 3
python3 -m http.server 8000
# Then open http://localhost:8000/
```

## Host on GitHub Pages

1. Create or open your public repository on GitHub.
2. Upload **all files and folders** preserving the directory layout (`index.html`, `data-loader.js`, `logo.jpg`, `.nojekyll`, `README.md`, `js/`, and `data/`) to the repository root on the `main` branch.
   - *Note*: GitHub's web uploader may skip dotfiles like `.nojekyll`—use Git or create an empty `.nojekyll` file via **Add file → Create new file**.
   - *Note*: `data/questions/prelims.json` is ~11.1 MB, well under GitHub's 100 MB file limit.
3. Go to **Settings → Pages**.
4. Set **Source** to **Deploy from a branch**, branch **`main`**, folder **`/ (root)`**, and click **Save**.
5. Open your published URL (`https://<username>.github.io/<repo-name>/`). All relative `./data/...` and `./js/...` paths work automatically.

## Diagnostic V2

Open `diagnostic.html` or use the portal's Diagnostics Test button. Individual question academic prescriptions are in `data/diagnostic/academic_interventions.json`; eligible targeted practice is in `data/diagnostic/verified_practice.json`. Both are static, and recall content is fetched on demand. See CHANGELOG.md, DIAGNOSTIC_ACADEMIC_MAPPING_REPORT.md, and QA_REPORT.md. Run `node tests/diagnostic.test.cjs` for the dependency-free simulated DOM checks.

## Home Guards and Soil Conservation Ranger (2026)
Open Mock Tests → Previous Year Question Papers → APSC → Home Guards or Soil Conservation Ranger. Both Series A papers include 100 positions and explanations; pilot score excludes disputed items. See HOME_SOIL_RELEASE_REPORT.md and HOME_SOIL_RECONCILIATION.csv.

## UPSC CSE demo extension
Open Practice → Mock Test → Previous Year Question Papers → UPSC → CSE. The 2025 Set A and 2026 Set D GS-I papers each contain 100 positions. The supplied 2025 secondary key agrees with 96 bank answers; four conflicts are unscored. 2026 has 99 estimated answers from the existing bank and one unscored question (the supplied document contains no identifiable answer key). See UPSC_CSE_DEMO_RELEASE_REPORT.md and UPSC_CSE_DEMO_RECONCILIATION.csv. The current bank contains 9,440 unique Prelims questions and 2,638 concept/application flashcards. Run `node --test tests/*.test.cjs` and `python scripts/seed_postgres.py` before publishing.
