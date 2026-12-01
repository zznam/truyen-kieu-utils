# Sổ chú giải Kiều

At `/marginalia`, two readers can annotate the same passage independently, compare which words caught their attention, and download evidence for discussion. Each annotation identifies a line and the inclusive positions of its first and last words in the app’s edition.

## Feature inventory

1. Open a study excerpt of up to 40 consecutive edition entries by its endpoints.
2. Bring the reading room’s selected excerpt directly into the annotation workspace.
3. Anchor a note to an exact word occurrence, including the second occurrence of a repeated word.
4. Extend or shorten the selection across several words and preview the original punctuation between its endpoints.
5. Select the whole line for a comment about its structure.
6. Classify a reading as imagery, narrative voice, rhythm, diction, figurative language or a question.
7. Write a private interpretation alongside the anchored text.
8. Keep overlapping readings and apply different labels to the same words.
9. Reselect a saved note’s endpoints or revise its label and interpretation in context.
10. Keep two independent annotation layers. Working in one layer initially displays that reader’s notes.
11. Highlight annotated words across the passage and switch to a clean reading view.
12. See distinct-word and annotated-line coverage for the active layer. Overlapping notes count each word once.
13. Jump to the next unannotated line and wrap around the excerpt.
14. Find other occurrences of the selected word sequence across the poem with its Vietnamese tones intact.
15. Open a matching occurrence for annotation at its precise endpoints, including matches outside the current excerpt.
16. Expand the notebook index from the displayed excerpt to annotations anywhere in the edition.
17. Search recorded wording, a personal interpretation or an exact line number with accent-insensitive input.
18. Isolate a literary device or collect open questions with the category filter.
19. Mark a reading as reviewed and reopen it for another pass.
20. Retrieve the outstanding or completed review queue, intersected with the other notebook filters.
21. Open any indexed note at its source position and resume editing it in the correct layer.
22. Compare both readers’ work, distinguishing identical spans and labels, different labels on one span, partial overlap and an unpaired selection.
23. Filter the comparison by agreement type to discuss only disputed or independently observed passages.
24. Assemble an index of repeated annotated expressions, ranked by distinct source lines, with links to the evidence.
25. Download an attributed handout of all matching annotations, including source lines, word positions and classifications across result pages.
26. Include personal interpretations in the handout by explicit choice.
27. Package one complete layer, including its comments and review status, for a second reader.
28. Preview a peer’s file and merge its annotations into either layer. Import validates quotations against the edition, preserves existing notes and applies the size limit before writing.

## Persistence and exchange

The versioned `kieu-marginalia-v1` notebook holds up to 500 marks. An individual comment may contain up to 1,200 characters. Two layers on one device share browser storage. Individual readers can also work on separate devices and exchange a layer as JSON. A layer file contains the reader’s own comments. The text handout includes comments when its inclusion control is checked. Both outputs use the current edition’s source IDs.

Comparison reports agreement on annotation boundaries and labels. It leaves the interpretation of each note to the readers. See `tests/marginalia.test.ts` and `tests/marginalia.spec.ts` for anchor, comparison, privacy and interchange coverage.
