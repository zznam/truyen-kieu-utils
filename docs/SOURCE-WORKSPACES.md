# Truyện Kiều source and data workspaces

Open the tools from **Bàn học Kiều**. Line numbers refer to the edition bundled with the app. Search in the private notebooks accepts Vietnamese queries without diacritics. Quotation checking preserves tones and spelling.

## Citation ledger

Build a quotation in **Sổ trích dẫn Kiều** (`/citations`) or open the ledger from a passage in the full reader.

1. Send the reader’s selected couplet or single line directly into a citation draft.
2. Select an exact first and last source line for each excerpt.
3. Assemble up to eight non-overlapping excerpts into one quotation.
4. Set the excerpts’ display order before publishing.
5. Distinguish omitted source lines from excerpts presented out of source order.
6. Expand two lines of context before and after each excerpt.
7. Open any quoted line in the full reader.
8. Send one excerpt to the reading room with its boundaries intact.
9. Compare pasted wording against the expected edition one line at a time.
10. Distinguish typography and Unicode differences from changes to wording or Vietnamese tones.
11. Inspect the expected and pasted text for each mismatch, including missing or extra lines.
12. Mark a citation as personally checked. Changes to its excerpts clear the mark.
13. File each citation by writing purpose, tags and a private note.
14. Search by text, title, tag, note or any line inside the quoted spans.
15. Combine purpose and verification filters to find work that still needs review.
16. Preview the published wording and edition locator for each saved citation.
17. Export selected citations as verse blocks, inline quotations, Markdown, or locator-only notes.
18. Copy multiple selected citations at once with their Nguyễn Du and edition credit.
19. Download selected citations together in a file that omits notebook titles, notes and tags.
20. Send a saved single excerpt to the dialogue notebook for speaker analysis.

The ledger stores saved entries in this browser. The pasted text is used in the current editor session. When a line is added or omitted, matching lines after it stay aligned. A citation's review mark records the reader’s own check. If another tab changes a citation during editing, saving preserves the other tab’s work and leaves the current draft visible. Reopen the entry to load the saved revision.

## Dialogue notebook

Open **Sổ lời thoại Kiều** (`/dialogue`) to make and compare speaker assignments. A source handoff can prefill the project’s range.

1. Create a saved project for a range of up to 40 original lines.
2. Find projects by title or by any cast member’s name.
3. Create a named cast specific to each reading.
4. Rename a cast member across all of that project’s attributions.
5. Link an assignment to an exact passage and preview its original wording.
6. Attribute an assignment to a speaker and optionally a listener.
7. Distinguish dialogue, monologue and narration.
8. Record how certain the assignment is.
9. Record an alternative speaker for an uncertain assignment.
10. Document the reason for an attribution in a private note.
11. Keep assignments inside the project range and prevent overlapping turns.
12. See the timeline in source order even when turns were entered in another order.
13. Locate and prefill a draft for each contiguous gap in the assignments.
14. Isolate uncertain turns or lines that have no attribution.
15. Filter the timeline by a cast member’s spoken and addressed turns.
16. Inspect each cast member’s speaking turns, assigned lines and addressed turns.
17. Duplicate a project to develop an independent interpretation of the same passage.
18. Compare two readings line by line and download their speaker differences with the original verse.
19. Download an attributed transcript or a cast member’s speaking and listening cues. Both omit private reasons.
20. Open any turn as a citation draft with its exact source boundaries.

Speaker assignments are a reader’s interpretation. Names and public attribution details appear in transcript and cue downloads.

## Browser data center

Use **Kho dữ liệu của tôi** (`/data-center`) to move browser-local work. The versioned JSON archive can contain private notes, study activity and settings. Keep it in a trusted location. Work held only in an open tab, uploaded audio and images, and the browser’s theme setting are outside the archive.

1. Inspect 36 registered stores across reading, writing, classroom and practice tools.
2. Search by tool name, filter by activity group and show only populated stores.
3. See the number and combined byte size of populated stores.
4. Identify individual empty stores, their byte sizes or unreadable data and open the owning tools.
5. Refresh inventory from browser storage and see changes made by another tab.
6. Select individual stores or select the currently visible valid stores in bulk.
7. Export a dated backup containing every selected store. If one changes, disappears or becomes unreadable before download, the browser identifies it and asks you to review the selection. The same check protects recovery copies.
8. Validate a store with its own domain parser before export or restore.
9. Move supported older saves forward through their existing parser defaults. A library with bookmarks and a reading position but no font size uses 22. Bookmarks saved against either line of a couplet resolve to the same passage.
10. Preview the creation date and validated contents of an archive before applying it.
11. Report unknown store versions and malformed individual records while keeping supported records available.
12. Reject duplicate archive keys, unsupported archive versions and files larger than 12 MB.
13. Compare each incoming store with its local counterpart and skip identical content.
14. Preselect missing stores, let the reader deselect any of them and leave conflicting stores unselected.
15. Block overwriting local data that cannot be validated.
16. Download a separate recovery copy for the selected stores being replaced.
17. Confirm replacements and recheck that each selected store still has the value shown when it was selected. If a refresh detects a change to a selected store, the affected backup or restore selection is cleared. Reverting the change does not reselect it.
18. Restore only selected stores and attempt to roll back earlier writes if the batch fails.
19. Update open tools in the current browser after recovery so they can display the restored data.
20. Undo the most recent restore during the same visit if the affected stores have stayed the same.

### Checking a backup

Select **Sẵn sàng**, **Cần kiểm tra** or **Còn trống** to filter by storage health. The download button includes selections hidden by a filter. Their names appear next to the selected byte count, which measures the saved data before JSON packaging.

If a store contains malformed JSON or a version this app cannot preserve, **Giữ lại dữ liệu chưa đọc được** offers a private plain-text copy for manual recovery. This action rechecks the original before download. The text file cannot be automatically restored. Other stores remain available for backup. If browser permissions prevent reading a store, the app cannot copy it or tell if it is empty, so the restore preview leaves it disabled. Grant access and choose **Kiểm tra lại** to check again.

The restore preview compares incoming and local sizes for conflicts. After writing, the app verifies the complete batch. A failed write triggers a best-effort rollback that skips values changed by another tab. A changed value or even one failed read during undo retires that action, including when the next refresh succeeds.

### Edits that stay in the tab

When a tool using the shared browser store cannot read a save without dropping fields, any usable values can be shown in memory while the saved bytes remain untouched. Legacy bookmark IDs can still be repaired. A first visit alone no longer creates an empty library.

After a temporary write failure, the next edit retries all pending changes if the original saved value is unchanged. If another tab changes that value first, this tab retains its edits in memory and leaves the other copy alone. The browser archive contains only persisted data. Export in-memory work from the tool itself, where supported, before leaving or reloading the page.

Restoring an existing store replaces its complete value. To combine specific projects, use the individual tool’s exchange workflow where one is available.
