# V3 changelog

- Added live, per-feature OpenStreetMap geometry retrieval through Overpass for selected named rivers and protected areas, with a strict category-tag filter.
- Added explicit GIS geometry toggle and provenance/status messages.
- Added browser-side GeoJSON import for verified user-supplied polygons and linework, with size and feature limits.
- Loaded geometry can be inspected via popups; no fabricated polygons are included.
- Existing 37 educational locators, quiz, reference maps, basemaps, hillshade and standalone Parishram integration retained.

## Caveats
Overpass may rate-limit or fail, some features have no matching OSM geometry, and OSM relation members may not be assembled into legal polygons. MultiLineString relation outlines are display aids, **not verified protected-area boundaries**. A successful lookup does not certify a legal boundary. GeoJSON imports are in-memory, not saved to disk or shared across sessions.
