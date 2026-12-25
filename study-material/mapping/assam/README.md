# Assam Interactive Atlas — standalone Parishram module

## What is included

A working responsive Leaflet/OpenStreetMap atlas with 37 educational reference locators (parks, sanctuaries, biosphere reserves, rivers, hills, island, wetland), search, category filters, clickable profiles, study list, a basic map-identification quiz, and the three uploaded illustrative reference maps. All locators are deliberately approximate; the app does **not** claim official protected-area polygons, precise river linework, or a terrain DEM. A live OSM basemap supplies actual cartographic context. The uploaded Survey of India PDF was examined but is **not redistributed**.

## How to run

Do not double-click index.html as file:// may block JSON loading. From this directory run `python -m http.server 8000` and visit `http://localhost:8000`, or upload the directory to GitHub Pages. Internet access is needed for Leaflet and OpenStreetMap tiles. No API keys are needed. External CDN and tile usage must comply with their providers' terms.

## Parishram V6.2 integration (later)

The supplied codebase has `view-study-material` in `index.html`. Its Mapping card currently says "Coming soon". To integrate without changing existing question IDs or other features:

1. Copy this entire folder to `mapping/assam/` inside the Parishram root.
2. In the Study Material Mapping card in `index.html`, replace only the "Coming soon" element with `<a href="./mapping/assam/index.html" class="sm-btn-primary ...">OPEN ASSAM INTERACTIVE ATLAS →</a>` (adjust class styling to existing app).
3. Leave all existing scripts, data, question bank, flashcards and router untouched.
4. Optional: later use an iframe embedded in the Study Material view rather than a separate page. Ensure iframe sizing and browser navigation are tested.
5. The dataset uses stable IDs like `AS_NP_KAZIRANGA`. It does not write to existing Parishram localStorage or modify question bank records.

## Important limitations

This is a usable **first functional module**, not a survey-grade GIS reconstruction. The source illustrations are not georeferenced. No GIS polygons or river polylines were extracted. The feature list is curated, not guaranteed exhaustive. The exact protected-area designations, locations, and factual statements require official cross-check before publication. The map quiz tests approximate location recognition only. Refer to `DATA_QUALITY.md`.


## V2 improvements
See `V2_CHANGELOG.md`. Select Relief terrain, Street map or Satellite from the toolbar. Toggle hillshade, point markers and labels in the Atlas layers dock. Connections shows nearby catalogue locations, not proven ecological corridors. All basemap tiles require connectivity.

## V3: geometry tools
Select a mapped feature, then press **Load OSM geometry**. The app searches OpenStreetMap's Overpass service for nearby matching named ways/relations and displays only appropriately tagged river/protected-area geometries. These are community data, not official legal boundary records. The map keeps approximate reference points when geometry is unavailable. Load each feature individually to avoid public API overload.

**Import GeoJSON** accepts a local GeoJSON file with coordinates in standard WGS84 longitude/latitude. Import verified protected-area datasets you have permission to use. Imported geometry is temporary, does not alter the base dataset, and is not persisted. The atlas remains GitHub Pages-compatible.

For integration, copy `geometry.js` along with the other V3 files. The original Parishram codebase is unchanged.


## V4 enhancements

The `Load visible geometry (up to 12)` button requests OSM geometry for eligible visible features sequentially. Some requests may fail, return no matching geometry, or be rate-limited. Loaded geometries are cached in your browser (localStorage) and can be exported as GeoJSON. Import supports GeoJSON FeatureCollections; browser storage is size-limited. Use **Export geometry GeoJSON** before clearing cache. Community-mapped data is not authoritative legal boundary geometry. See `V4_CHANGELOG.md`.

To integrate, host this entire folder under `study-material/mapping/assam/` or your equivalent static route. Open `index.html` via a local HTTP server during development; do not edit the question-bank records. External Leaflet, Esri and OSM services require internet access and may have usage terms.

## V5
V5 adds bookmarks, visited-feature progress, quiz response history, a JSON export for catalogue and study progress, and a structural data audit. These functions use the browser's localStorage and do not touch Parishram question records. See `V5_CHANGELOG.md`. The atlas remains a reference prototype: protected-area boundaries and hydrological vectors have not been officially certified.


## V5.1 content update
See `HERITAGE_UPDATE.md` for the eighth national park, UNESCO property catalogue, and Charaideo study notes.
