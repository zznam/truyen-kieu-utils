# Giải nghĩa Truyện Kiều

Open [Giải nghĩa Truyện Kiều](/explanations) from Bàn học Kiều or from a source line in the full reader. This inventory counts reader workflows. Individual notes are data records.

## Historical archive · 18 features

1. Browse 698 historical footnotes locally, without waiting for an external request.
2. Find the explanation desk through the learning directory or reader sidebar.
3. Open a line-specific explanation link from the selected passage.
4. Expand historical notes for the selected couplet without leaving the full reader.
5. Search historical word forms as transcribed in the 1911 verses with or without accents.
6. Search the wording of the historical explanations themselves.
7. Jump to a numbered footnote using a number or `#number`.
8. Filter to notes with a unique matching line in the app edition.
9. Filter to notes without a unique matching line to study variants and uncertain matches.
10. Read in source order or start from the last notes in the edition.
11. Page through results with a count and clear the current search and filters.
12. Compare the wording of the historical verse with the requested app-edition line.
13. Return from a matched note to that source line in the full reader.
14. Follow a shareable link to a specific footnote and step to adjacent footnotes.
15. Open the transcribed source at the precise footnote and open the scan of the historical edition.
16. Copy an attributed footnote citation.
17. Export current results as an attributed plain-text report.
18. Download the complete versioned explanations database as JSON.

The footnotes are by **Trương Vĩnh Ký** and come from [Kim, Vân, Kiều truyện (1911), Wikisource revision 206466](https://vi.wikisource.org/w/index.php?oldid=206466). The historical edition is marked public domain on [the scanned edition’s source page](https://vi.wikisource.org/wiki/Tập_tin:Kim_Van_Kieu_truyen_Truong_Vinh_Ky.pdf). The snapshot flattens markup and whitespace. It preserves historical spellings and reflects the pinned Wikisource transcription.

Recreate the snapshot with `python3 scripts/download-kieu-notes.py`. The script verifies the published revision and continuous footnote numbering. The app keeps the verse corpus intact and attaches historical notes only where a unique line matches after case, punctuation and hyphenation normalization. The comparison preserves tone. There are 246 matched notes. All 698 remain searchable by their own edition wording, including notes without a unique match. The imported explanations reflect their period and may use unfamiliar or dated wording.

## Modern Vietnamese explanations · 17 features

19. Read an editorial plain-Vietnamese paraphrase for any of 27 selected passages.
20. Look up 90 difficult phrases in the context of their original line.
21. Study classical allusions with a brief account of their origin or image.
22. Compare original verse and plain prose in a parallel layout.
23. Expand the original by two nearby lines on each side where the edition allows.
24. Search original verse, paraphrase, term and allusion text without accents.
25. Focus results on difficult words, passage paraphrases or allusions.
26. Filter explanations by one of three parts of the story.
27. Set a line limit to hide passages that disclose later events.
28. Focus modern and historical explanations on the same line and keep that line when switching sources.
29. Read a short explanation and the couplet's glossary terms in the full reader dialogue.
30. Follow term-level links back to the exact source verse.
31. Open a nearby curated explanation when the requested line falls outside the selection.
32. Share a modern passage by URL and step through adjacent curated passages.
33. Follow an attributed parallel reading through to Phòng đọc with the same range.
34. Copy or download the original, modern explanation and glossary with a citation.
35. Cross-reference modern explanations with links to independently attributed 1911 footnotes.

Modern explanations cover selected passages from the beginning, middle and end of the poem. They are editorial readings keyed to the app edition. The historical notes retain the 1911 wording and attribution.

## Private review notebook · 15 features

36. Save individual glossary terms to the notebook.
37. Save entire modern passage explanations.
38. Save historical footnotes with their independent source references.
39. Reopen an item in its source view from the notebook.
40. Write and update a private memo for each saved item.
41. Star important items and filter the notebook to starred items.
42. Search saved terms, prose, historical notes and private memos without accents.
43. Restrict the notebook to one kind of saved item.
44. Sort the collection by save date, source line or review date.
45. See due counts and filter to items that need review today.
46. Start a recall session from the current selection and reveal answers one at a time.
47. Rate recall, see session results and schedule another review using local calendar days.
48. Remove a saved item with confirmation.
49. Download a versioned JSON backup of the notebook.
50. Preview and merge a validated backup, preserving existing notes and review dates.

Sổ tự ôn lives in the current browser and works in memory if that browser blocks storage. A backup can contain private memos. The import stores missing items and keeps local records for duplicates.

## Explanation comparison · 20 improvements

Open **Đối chiếu lời giải** from the explanations desk.

51. Select any range of up to 40 lines from the imported edition.
52. Start with the exact range of a curated modern explanation.
53. Open a 1911 footnote directly in the comparison view. A uniquely matched note opens on its corresponding line.
54. Read the original verse, the editorial paraphrase and glossary, and the historical commentary in parallel.
55. Scan a coverage table for the number of modern and historical sources attached to every line.
56. Filter to lines covered by both sources, one specified source, or neither source.
57. Search for unmatched 1911 notes by wording or footnote number and inspect them outside the line table.
58. Pin original lines, prose explanations, terms or footnotes as attributed evidence. Copy individual sources with their citations.
59. Mark a source as background, as support for a reading, or as raising a question.
60. Write a private comment on each pinned source.
61. Reorder the evidence for a report or remove a source and its links to findings.
62. Compare any two pinned sources side by side.
63. Find shared and distinctive words with Vietnamese marks preserved or ignored. For a historical footnote, this comparison uses its original quoted verse.
64. Keep up to twelve named dossiers and reopen the last active one from the comparison desk.
65. Duplicate a dossier to develop an independent reading.
66. Record findings, mark their verification status and cite one or more pinned sources for each.
67. Audit unwritten or uncited findings, unused evidence, and historical notes without a unique line match.
68. Share the current range as a URL and take the same excerpt into Phòng đọc.
69. Download an attributed text report or a printable offline HTML edition. Choose whether to publish your findings with the evidence.
70. Download a versioned private JSON dossier, preview a proposed import, and open it as a separate copy.

The workspace stores dossiers in the browser. If storage is unavailable, the open workspace remains usable in memory. Range links carry two edition line numbers. Reports include the dossier title, evidence roles and attributions. Private evidence comments are included only in the JSON backup. A modern paraphrase can cover multiple lines. The table associates it with those lines as a passage-level explanation. Historical notes appear in the table where the 1911 verse has a unique match in the app edition.
