# Xưởng đối dịch Kiều

At `/translation`, a translator selects an excerpt, writes one or two target renderings for each source line and assembles a bilingual edition. The initial English project starts with the first two source lines and empty target fields. A project contains only translations and commentary its writer enters. Reading, editing and terminology checks run locally.

## Feature inventory

1. Frame a project by two imported source IDs and preview its length and endpoints before creating it.
2. Maintain independent editions of a passage in different target languages, including language tags with region or script subtags.
3. Each open tab keeps its own project and source line while edits are shared. A new visit resumes at the remembered project and line. Each row links to its location in the full reader.
4. Consult adjacent lines as context, including lines just outside the project's excerpt.
5. Draft a literal rendering and a poetic rendering side by side for each source line.
6. Seed an empty alternate rendering from the wording of its counterpart.
7. Choose the rendering used in the final edition independently for each line.
8. Approve the wording shown in the editor. If another tab changes that wording or selects a different rendering before approval, the editor asks for another review. Later changes to the selected rendering also reopen approval.
9. Flag lines with unresolved editorial questions for a separate discussion queue.
10. Attach private commentary to an individual source line and preserve it in project exchange files.
11. Switch between untranslated, awaiting review and approved line queues.
12. Move to the next unapproved line in source order, wrapping at the end of the passage.
13. Search source wording, both target renderings and line IDs across the excerpt.
14. Monitor coverage separately for literal renderings, poetic renderings and approved lines.
15. Align pasted multiline target text by source position, with a row-by-row preview that fills only empty slots of the selected rendering.
16. Maintain a project glossary of preferred translations for words and phrases attested in the source.
17. Navigate directly to every source line containing a selected glossary phrase.
18. See the relevant glossary entries beside the current source line while translating.
19. Audit the chosen rendering for missing preferred terminology and filter the excerpt to the affected lines.
20. Compare the chosen translation from another project covering the same source line, including editions in other languages.
21. Reuse an existing translation for the identical source line from a project with the same target language.
22. Credit the translator by name or pen name alongside Nguyễn Du and the imported source edition.
23. Preview or download a parallel edition showing source and target together for each translated line.
24. Produce a target-only reading edition with source line references and credit.
25. Select just approved lines for preview, text editions and translation-memory export.
26. Export aligned source/target pairs as TMX translation units with language tags, source IDs and attribution.
27. Package a complete editable project, including both wordings, its glossary and review decisions, into a portable JSON file.
28. Import a validated exchange file as an independent project for further editing alongside the original.
29. Carry a selected reading-room excerpt into the new-project form through a source-range link and confirm its endpoints before creating a project.

## Storage and limits

The versioned store is `kieu-parallel-translation-v1`. Each device can hold up to 12 projects. Each project covers 1–40 contiguous entries from the imported edition and supports 60 glossary entries. A line can hold 1,500 characters per rendering and 800 characters of commentary. A glossary expression is limited to 80 characters per language. Project imports accept up to 2 MB. When browser storage is unavailable, the editing session and file downloads remain available.

The terminology audit matches normalized Vietnamese word sequences with their tones intact. It checks translated lines for the preferred target wording, ignoring case and respecting word boundaries. The audit uses the configured target language's word segmentation where available. Writers can use another valid translation and choose whether to revise or approve it. TXT and TMX exports omit empty renderings and private commentary. The project JSON includes commentary and both variants.

Domain and browser regression coverage lives in `tests/translation.test.ts` and `tests/translation.spec.ts`.
