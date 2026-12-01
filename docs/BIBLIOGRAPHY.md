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

## Importing a RIS bibliography

1. Read a local UTF-8 RIS file or paste tagged records directly into the catalog.
2. Preview books, journal articles and web references with authors in input order, folded title lines, publication years, volume and issue. A DOI supplies a resolver link when the reference has no URL.
3. Find a malformed record by its starting line, correct the editable RIS text and preview it again. Other complete records in the same file remain available.
4. See which tags have no destination in the catalog before importing, including notes or attachments. Only the displayed bibliographic fields enter the shelf.
5. Choose individual references from a mixed bibliography, select all available references, or clear the selection.
6. Identify records already on the shelf and duplicates within the same file. Different editions and case-sensitive URL paths remain distinct.
7. Add the selection together, with a fresh capacity and duplicate check against the current shelf. Re-importing adds only missing metadata and preserves private evaluations and evidence slips.

The importer accepts up to 120 records and 256 KiB per batch. It recognizes BOOK, JOUR, ELEC and WEB. The catalog joins repeated author fields in their original order using a semicolon followed by a space (`Nguyễn An; Lê Bình`). This sequence is reserved as the author separator. RIS export writes one `AU` line per author. Commas within names stay intact.

Folded bibliographic text continues its preceding field. Recognizable note, attachment and custom fields retain their own continuations even when pasted with indentation, lowercase tags or a compact hyphen. When a replacement file is oversized, unreadable or contains no importable record, the desk keeps the previous text and checked rows. Clear the text first to open a wholly malformed UTF-8 file for correction. Fix an unsupported URL or an overlong field in the editable preview. The supported mappings include the app’s own RIS export and common title, author, journal and date aliases. [Zotero’s RIS translator](https://github.com/zotero/translators/blob/master/RIS.js)
