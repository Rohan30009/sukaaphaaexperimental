# Assam Atlas V5.1 integration report

Integrated into Parishram V6.2 under Study Material → Mapping → Assam.

## Architecture
The standalone atlas is copied into `study-material/mapping/assam/` and presented in a same-origin iframe. Parent and child communicate only a validated resize message. All original atlas resources and documentation are retained.

## Modified existing files
- `index.html`: replaces the Mapping placeholder with a live card and adds Mapping hub and Assam atlas views.
- `js/study-material-ui-functions.js`: extends subview routing and adds focused display and resize notifications.

## Added files
- Complete V5.1 atlas folder, including all scripts, `data/features.json`, three WebP reference maps, and documentation.

## Compatibility
No academic data or existing storage keys were modified. The atlas uses its own isolated styles and JavaScript. All paths are relative and compatible with repository subpath hosting. Leaflet and external map/geometry services require network access.

## Known limitations
Actual third-party tile and OSM geometry availability depends on external providers and network conditions. Mobile behaviour and browser interaction require manual testing.
