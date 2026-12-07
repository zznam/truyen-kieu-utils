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
