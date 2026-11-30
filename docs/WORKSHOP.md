# Sổ viết lục bát

At `/workshop`, writers compose their own poems and consult examples from the imported edition. The notebook uses the versioned browser key `kieu-original-verse-v1`. With storage blocked, the current visit supports writing and file export. Writers can keep 24 drafts, each with up to 6,000 characters of verse and five saved versions.

## Feature inventory

1. Compose a multiline original poem, preserving punctuation and stanza breaks.
2. Name and rename each poem.
3. Resume the last open draft with its autosaved text.
4. Write in a focused editor that hides the portfolio and analysis controls.
5. Cycle through original writing exercises to start a poem.
6. Keep private planning notes alongside individual drafts.
7. Set a personal goal of one to twenty couplets and track pairs whose lines meet both syllable counts.
8. Check the syllable count of each nonblank line against its alternating six- or eight-syllable position.
9. Isolate lines with a surplus or deficit and see how many syllables to revise.
10. Read a suggested two-syllable beat division for each line.
11. Inspect even-position tones against the conventional bằng/trắc pattern.
12. Check the written rhyme from the end of a six-syllable line to position six of the next line.
13. Check the linking rhyme from position eight of a bát line into the following lục line.
14. Find the most frequent repeated syllables in the draft, preserving Vietnamese tone distinctions.
15. Look up other words with the same written rhyme in the imported edition.
16. Restrict rhyme examples to lục endings or bát sixth positions.
17. Open each example's original line in the complete reader.
18. Capture named snapshots of a draft's wording.
19. Compare a selected snapshot with the current lines by position.
20. Resume a previous version as a separate draft, retaining the current poem.
21. Remove a selected snapshot after confirmation to free a version slot.
22. Create and switch between poems in a local portfolio.
23. Duplicate a current draft with its notes and goal to explore an alternative.
24. Flag favorite poems and browse just the favorites.
25. Mark a draft finished and filter by writing or finished status.
26. Search across titles, verse and notes without entering Vietnamese accents.
27. Order the portfolio by last edit or Vietnamese title.
28. Remove a poem and its versions after confirmation.
29. Preview just the title and poem in a reading layout.
30. Copy the clean poem to the clipboard.
31. Download the title and poem as a text file, keeping notes private.
32. Back up the entire notebook including notes and versions as JSON.
33. Recover a validated notebook file after confirming replacement of the local collection.

Blank lines preserve stanza spacing in the poem. The meter view skips them when determining alternating positions. Letter groups provide the syllable estimate. Rhyme checks use the existing written-ending matcher and tone checks show a conventional pattern. These guides support revision and leave literary judgment to the writer. Source examples identify Nguyễn Du, Truyện Kiều and the line in the app's imported edition.

Regression coverage lives in `tests/workshop.test.ts` and `tests/workshop.spec.ts`.
