# V5 changelog

- Adds a data audit screen: catalogue IDs, coordinate sanity checks, educational content completeness and active OSM geometry structure.
- Adds bookmarks and a per-browser visited-feature tracker, with JSON export for study progress.
- Adds a portable feature-catalogue export with explicit approximate-location and unverified-boundary flags.
- Records map-test answers in the local study-progress export.
- Improves map-test sampling: no repeated correct answer until the filtered pool is exhausted; same-category distractors preferred; unbiased Fisher–Yates shuffle.
- Preserves V4 OSM/Overpass caching and GeoJSON export/import, reference images, map layers, and educational profiles.
- No invented protected-area polygons or river courses.
