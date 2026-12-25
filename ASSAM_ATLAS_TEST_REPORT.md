# Assam Atlas test report

## Passed (static/integrity checks)
- Both input ZIPs extracted successfully.
- All original atlas files copied to nested path.
- Atlas HTML retains five mode controls and references to scripts, assets, and data.
- Mapping placeholder replaced with a functional navigation target.
- New subviews are referenced by matching IDs and handlers.
- Existing academic and other application files retain identical SHA-256 hashes.
- Relative atlas resource paths resolve inside the ZIP.

## Not executed / requires browser QA
- Clicking through all navigation and returning to dashboard.
- Leaflet tile and GIS geometry network loading.
- Feature popups, filters, search, Study, Map Test, Connections, Reference Maps.
- Fullscreen/focus and responsive mobile interactions.
- Existing Practice, Mock Tests, PYQs, Recall, Flashcards, Daily Quiz and Analytics end-to-end regression.
- Browser console inspection.

No claim of browser-tested functionality is made without a browser run.
