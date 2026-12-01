# Bàn tra cứu Kiều

Open `/research` to study recurring language in the application's edition of Nguyễn Du’s _Truyện Kiều_. The desk searches the displayed poem locally. All line references follow the imported edition.

## Query and comparison

1. Find a consecutive phrase of whole written syllables across the poem, including phrases separated by punctuation within a line.
2. Search by the beginning of the final syllable to explore possible completions of a phrase.
3. Switch between accent-sensitive and accent-insensitive matching, including Vietnamese đ.
4. Find occurrences specifically at the opening or ending of a line.
5. Limit a search to measured six-syllable, eight-syllable or other-length lines, including the edition’s combined entry.
6. Restrict a study to an inclusive source range with either endpoint optional.
7. Exclude lines containing a specified whole phrase anywhere in the line.
8. Compare two phrases using the union, intersection or either directional difference of their line sets.
9. Copy a reproducible query link that reopens both terms and all search conditions.

## Analysis

10. Examine each phrase’s line count alongside its total occurrences, including repeated occurrences within one line.
11. Compare normalized frequencies per 1,000 eligible source lines across differently sized selections.
12. Measure the number of lines where the two phrases occur together.
13. Inspect a distribution table divided into up to eight consecutive, nearly equal source spans, with line counts for each term and their overlap.
14. Drill into a distribution row to rerun the query within that span.
15. Rank the preceding or following syllables of a phrase by occurrence frequency.
16. Inspect actual spellings matched by a prefix or accent-insensitive query, ranked by frequency.
17. Read an occurrence-level concordance with the matched expression between its original left and right context. Repeated occurrences get separate rows.
18. Sort the concordance by the immediately preceding or following syllable to bring similar constructions together.

## Working with results

19. Identify the matching syllables in each source line, with distinct markings for the two phrases and their overlap.
20. Rank matching lines by number of occurrences, or read them in forward or reverse edition order.
21. Expand the context of a hit with a configurable radius of one, two or four source lines on each side.
22. Open that context as a bounded reading-room excerpt already focused on the matching line.
23. Follow an individual research result to its precise position in the full reader.
24. Copy an individual quotation with Nguyễn Du’s name, the work, the source line and the edition qualification.
25. Download every result of the applied query as CSV with source text, per-term hit counts, query path and attribution.

## Evidence notebook

26. Pin up to 80 distinct lines across different searches into a browser-local evidence notebook.
27. Write and edit a private note of up to 600 characters on each pinned line.
28. Retrieve evidence by an exact source number or accent-insensitive search of quotation and note text.
29. Export the complete annotated collection as readable, attributed text, even while filtering the notebook.
30. Remove a quotation from the collection, with confirmation when it contains a note.

The versioned `kieu-research-v1` store retains only imported source IDs and notes. Blocked storage allows in-memory use and text export for the current page session. Shared query links include the applied terms and filters. The notebook is separate from those links and the app’s other local stores.

The statistics use Unicode letter tokens and count repeated and overlapping occurrences. Filtering by line length or an exclusion phrase changes the eligible-line denominator. The distribution and comparative totals cover all eligible lines. The word-frequency tables and concordance operate on the selected result set. Each word-frequency table shows its 12 most frequent entries.
