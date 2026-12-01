# Xưởng thơ lược chữ Kiều

At `/erasure`, writers make a new poem by retaining particular word occurrences from one continuous passage of Nguyễn Du’s _Truyện Kiều_. For example, start at `/erasure?from=1&to=2`, choose B and keep the first and third words of line 2. The poem reads “Chữ chữ”, including the capitalization of each occurrence. Selection order does not change the sequence. The editing table shows the original punctuation. The finished poem uses source words and the writer’s chosen line breaks.

## 19 capabilities

1. Choose up to 40 consecutive edition lines by their source IDs or open a passage supplied by the reading room.
2. Toggle individual word occurrences while retaining source spelling, case and sequence.
3. Keep or remove a whole source line in a single reversible edit.
4. Find every occurrence of a word in the passage with tone-sensitive, case-insensitive matching and keep or remove those positions together.
5. Check the retained count per line and the count and percentage for the whole passage.
6. Compose independent A and B variants. A starts with every word and B starts empty.
7. Branch one variant from the other, carrying over the selection and its line breaks.
8. Undo and redo up to 30 selection or layout changes separately for each variant within the editing session.
9. Compare the sound of the poem in its original line grouping and in a continuous single line.
10. Place discretionary line breaks after retained words, including inside an original line.
11. Inspect a masked reading proof showing every removed word as a block in its original position.
12. Read both finished variants side by side and inspect the exact word positions unique to each, shared, or omitted by both.
13. Title the poem and credit the person who made the selection alongside the edition reference and Nguyễn Du’s authorship.
14. Keep private working notes with the project.
15. Print a clean reader copy or download the attributed poem as plain text.
16. Exchange a validated reader JSON file containing a single selected variant. A recipient can open and print it, then return to their own work.
17. Save, reopen and remove individual projects in a browser-local shelf with room for 12 projects.
18. Fork a saved project as a separate shelf entry, including when another tab has changed the original.
19. Download and restore a private editable project containing both variants and the working note, including when browser storage is unavailable.

## Storage and exchange

The shelf uses `kieu-erasure-shelf-v1`. Saving is explicit. The active tab holds undo history until the project is closed or replaced. Updates and deletions compare the previously displayed project with the current stored record. Each portable JSON file identifies its format and edition. The importer validates line ranges, unique word positions, manual breaks and text limits, and accepts at most 240,000 bytes. Opening a reader file keeps the current authoring session available. The public file includes the title and byline exactly as supplied by its author.
