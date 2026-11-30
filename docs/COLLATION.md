# Bàn đối chiếu dị bản

`/collation` compares Vietnamese transcriptions supplied by the reader with the imported edition of Nguyễn Du’s _Truyện Kiều_. Each dossier has its own source range, witnesses and editorial decisions.

## Witness preparation and alignment

1. Maintain up to six independent collation dossiers, including parallel investigations of the same passage.
2. Carry the current reading-room excerpt into the dossier form and confirm its source range before creating anything.
3. Assign each witness a distinct siglum and record a bibliographic or archival citation.
4. Enter a multiline transcription or load it from a local TXT file, preserving punctuation, case and internal spacing on nonblank lines.
5. Start a transcription from the source passage and apply known manuscript differences by hand.
6. Preview the proposed line correspondence side by side before saving a witness.
7. Align a whole transcription against the base by ordered sequence matching weighted by shared syllables.
8. Locate witness-only lines before, between or after numbered source lines, without assigning invented edition IDs.
9. Represent omitted source lines explicitly while aligning later text independently of its shifted row number.
10. Override uncertain alignments with ordered pairs of source and witness rows. Removing a pin recalculates the surrounding alignment.
11. Revise a witness transcription within its dossier. Replacing its lines removes outdated row pins and triggers another alignment.

## Comparison

12. Inspect up to four witnesses together at a locus, including their original transcription row numbers and gaps.
13. Read exact diplomatic differences in capitalization, spacing, punctuation and spelling, treating canonically equivalent Unicode text equally.
14. Compare words while disregarding case, punctuation and spacing and retaining Vietnamese diacritics.
15. Run an accent-insensitive comparison to locate broader agreements separately from the diplomatic text.
16. Examine a token-level addition/deletion diff between the base and a chosen witness.
17. Filter for lexical, diacritic, presentation, insertion or omission variants using the original witness readings.
18. Limit review to loci that differ from the base under the active comparison profile.
19. Find places where the witnesses disagree with one another and identify the sigla supporting each reading.
20. Inspect pairwise agreement counts, with double gaps excluded from each denominator.
21. Search the aligned passage by displayed locus, wording, proposed emendation or editorial reasoning.

## Editorial work and publication

22. Select the base or any attested witness reading as the edited text, including a witness omission or insertion.
23. Enter a conjectural emendation where the editor prefers an unattested reading.
24. Leave a locus explicitly unresolved and collect open questions in a review queue.
25. Attach an editorial rationale and reopen individual decisions for reconsideration.
26. Recheck decisions whose aligned evidence has changed. Their explanations survive revision while the working text falls back to the base.
27. Inspect decisions on insertion slots that disappeared after realignment and discard obsolete records individually.
28. Preview and download a critical apparatus with lemma, grouped witness sigla, gaps, decisions, notes and source credits.
29. Assemble a provisional reading edition in source order using current decisions, with base fallback at unanswered, pending or stale loci.
30. Export all aligned readings in a spreadsheet-compatible CSV with witness sigla, source citations and explicit gaps.

The versioned browser store `kieu-collation-v1` holds six dossiers. Each covers up to 40 source lines and four witnesses. Each witness can contain up to 60 nonblank lines of 240 characters each. TXT input is limited to 64,000 bytes. Editing and downloads remain available in memory when storage is blocked.

Alignment is a proposal. The algorithm uses accent-folded lexical overlap to pair source and witness lines in order, and manual pins constrain that pairing. Multiple insertions at the same source boundary are displayed in each witness’s transcription order. An editor can inspect their wording and original row numbers. The supplied transcriptions and citations remain the reader’s responsibility.
