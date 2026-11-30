# Bàn lập luận Kiều

The literary essay desk at `/essay` lets a reader build a personal interpretation of Truyện Kiều from a thesis, ordered arguments and quotations selected from the imported edition. The writer supplies every claim, objection and explanation. The default essay starts with two blank close-reading sections.

## Feature inventory

1. Start a close reading, comparison or debate with a corresponding editable section outline.
2. Frame the essay with a guiding question and keep that prompt in the editorial outline.
3. State a central thesis and carry it into both the outline and the manuscript.
4. Compose a separate introduction and conclusion around the argument sequence.
5. Set a length target for the writer’s own prose and track the remaining amount.
6. Add and name argument sections independently of their position in the final paper.
7. Develop a claim and record the reasoning that connects it to the thesis.
8. Draft an opposing interpretation with a distinct rebuttal.
9. Write a transition from one argument to the next.
10. Move an argument with its interpretations and sources, recalculating manuscript citation order.
11. Remove a section while retaining its cited material in the essay’s evidence bank.
12. Bring a reading-room range into the quotation picker, preview it and explicitly decide whether to save it.
13. Search the original by wording or line ID and select the corresponding edition passage.
14. Bring a pinned research-desk line into an essay without copying private research notes.
15. Collect a contiguous range of imported lines as one source-grounded quotation.
16. Limit a quote to an exact phrase verified against the cited text, including its accents and punctuation.
17. Find collected evidence by accent-insensitive text or an interior source line ID and reopen its original range.
18. Attach the same quotation to different arguments with an independent interpretation for each use.
19. Cast a source as support for the claim or evidence for the opposing interpretation, positioning it accordingly in the manuscript.
20. Track unused quotations in the evidence bank and remove unattached sources.
21. Record revision assignments per section and filter the outline to the sections that need work.
22. Sign off a section after checking its reasoning, evidence and response. Later changes to its content reopen the review.
23. Identify missing structural components and jump from the review list to the argument that needs revision.
24. Audit source usage across the paper, including evidence repeated across multiple arguments.
25. Distinguish the length of original prose from the length of quoted material, counting each use in the manuscript.
26. Assemble and preview a continuous manuscript in outline order with the writer’s byline and the edition credit.
27. Switch between inline line references and numbered endnotes, reusing the note number for repeated citations of the same quotation.
28. Export the manuscript as TXT or copy it while keeping the writer’s revision assignments private.
29. Export a separate editorial outline containing claims, counterarguments, evidence references and revision assignments.
30. Package an editable essay as JSON and recover it alongside other essays after checking its source text, links, limits and review states.

## Storage and limits

The versioned store is `kieu-literary-essays-v1`. The shelf holds 12 essays. Each essay holds up to 16 argument sections and 32 quotations. Each section holds up to eight evidence links. Source ranges cover 1–40 contiguous entries from the app’s edition. A shortened quote can contain up to 500 characters. Each prose field holds up to 1,600 characters. Editable project imports accept files up to 2 MB. When browser storage is blocked, the current visit still supports writing and downloading the manuscript or editable file.

The length display counts letter groups, labelled as tiếng. Structural review checks for the presence of writing and linked source evidence. The writer judges the argument’s interpretation and quality. Titles, private planning prompts, section labels and revision assignments have separate roles in the manuscript and editorial outline. Source line IDs refer to the imported edition.

Domain regression tests are in `tests/essay.test.ts`. Chromium flows covering citation, review, export and file recovery are in `tests/essay.spec.ts`.
