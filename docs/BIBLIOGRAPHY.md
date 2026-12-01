# Tủ sách tham khảo

The source desk at `/sources` keeps references used when studying Truyện Kiều. A source describes the external work. An evidence slip records its locator and the writer's transcription, optionally paired with lines from the app’s edition.

## Feature inventory

1. Catalog books, journal articles and websites with fields for the publication venue and edition, issue or version.
2. Correct a catalog record while retaining its evidence, reading status and evaluation.
3. Capture and reopen an online source at its HTTP or HTTPS address.
4. Create a separate edition from an existing description, with fresh reading notes, slips, year and edition information.
5. Compare the descriptions of two editions side by side.
6. Isolate changed fields when checking editions whose titles and authors are the same.
7. Mark a source as queued, in progress or read and retrieve a reading queue by stage.
8. Flag references for verification and find all flagged sources together.
9. Document the grounds for a personal reliability judgment.
10. Keep a shelfmark, folder name or other retrieval cue with a reference.
11. Find sources by accent-insensitive Vietnamese author, title, venue, quotation, locator or retrieval cue.
12. Narrow a bibliography to a publication type.
13. Audit missing bibliographic information, including missing addresses for web sources.
14. Collect multiple quotations from the same reference with individual page, section or paragraph locators.
15. Pair a quotation with a previewed range of up to 40 contiguous entries from the app’s edition, including a range passed in from the reading room.
16. Reopen a slip’s paired passage in the reading room or bring its public line range into the essay writer.
17. Download an evidence slip with both the external reference and the attributed original passage.
18. Generate a short author–year citation with a chosen locator and copy it into a manuscript.
19. Identify the works with collected evidence to assemble a working bibliography.
20. Export the filtered bibliography as alphabetized plain text for a manuscript.
21. Export the filtered records as Unicode RIS for a reference manager.
22. Back up the full private collection as JSON and restore missing sources after validating their metadata, identifiers and edition ranges.

## Data and limits

The versioned browser store `kieu-bibliography-v1` holds up to 60 sources and 12 evidence slips per source. Authors transcribe quotations of up to 600 characters and supply their own credibility assessment. Optional linked Kiều passages always resolve against the imported edition. The year is optional and a supplied year has four digits. The private JSON includes the writer’s evaluation, retrieval cues and quotations. Import accepts files up to 5 MB and preserves current records with matching identifiers. The desk can still export a collection when browser storage is unavailable. Saving catalog changes merges edits to independent fields from different tabs. Concurrent changes to the same field leave the unsaved form available for review. A partial evidence slip stays in memory while moving between records or editing a description during the same visit.

The public TXT and RIS bibliographies include bibliographic metadata only. The evidence slip additionally includes its selected quotation, locator and linked Kiều lines. Short references use a Vietnamese author–year pattern. The writer can adjust citations to a publisher’s required style.
