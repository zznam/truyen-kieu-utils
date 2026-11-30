# Sân tập ngâm Kiều

At `/recitation`, readers can direct and time a spoken performance of the application’s edition of Nguyễn Du’s _Truyện Kiều_.

## Prepare a performance

1. Assemble a rehearsal script from nonconsecutive source ranges. Appending skips lines already in the script and preserves the order of new lines.
2. Change the running order independently of source order and remove unwanted cues.
3. Assign a speaking part to each cue for a two-voice performance.
4. Distribute alternating lines to voices A and B in one action before refining the cast.
5. Mark a breath after a chosen syllable and see its position on the prompter.
6. Give a line its own closing hold of up to five seconds, included in its time budget.
7. Attach private stage directions that appear with the relevant cue during rehearsal.
8. Mark difficult cues in the script and rehearse just those lines.
9. Export the script as attributed text with speaking assignments, breath positions, holds and directions.
10. Keep a named script and its timing settings between visits in a validated browser-local store.

## Plan and run a rehearsal

11. Isolate one speaking part to practice that performer’s lines in their programmed order.
12. Start partway through a selected part or script to rehearse from a pickup cue.
13. Set a target pace in syllables per minute. Each line’s budget uses its actual syllable count.
14. Program up to three passes through the selected sequence.
15. Preview the overall running time including count-in, repetitions and line-specific holds.
16. Begin with an optional visual count-in that leaves measured reading time untouched.
17. Run an automatic teleprompter that advances through the script at the programmed pace.
18. Time a self-paced take by explicitly advancing each completed line.
19. Follow a syllable-by-syllable pacing underline and a closing-hold countdown.
20. Preview the next performer and line on the prompter, with a control to conceal the preview.
21. Mirror the projected cue text horizontally for a reflector while keeping the controls readable.
22. Suspend and resume the rehearsal clock, including during count-in. Hiding the browser tab suspends the clock until an explicit resume.
23. Restart a line’s take while tracking the count and duration of discarded attempts separately.
24. Flag difficulty during the performance and launch a one-pass drill of flagged, restarted or unfinished cues from its report.

## Review a take

25. End a run early and retain a distinctly marked partial take alongside earlier completed cues.
26. Inspect every cue’s measured duration and signed difference from its target.
27. See active practice time and achieved syllables per minute, plus a one-pass drill of completed cues more than 20% off target.
28. Compare active time with the previous completed run using the same cue sequence, passes, timing targets and advance mode.
29. Reopen the twelve most recent reports after a reload.
30. Export a performance report with source quotations, attribution, per-cue splits, retries and partial-take markers.

## Reading-room handoff

31. Open a reading-room excerpt in the rehearsal editor with both source endpoints prefilled. Append it explicitly to the current script.

The independent `kieu-recitation-v1` store holds one script of up to 24 unique source lines, 160-character stage directions, and twelve reports. Each run can cover up to 72 cue presentations. A report drill uses the current script’s timing and directions, with default cue settings for source lines removed since the report. A reload ends an active run. Saving is local and blocked storage allows practice and export for the current session.

Measurements come from the prompter clock and manual advance controls. Automatic-mode reports describe the programmed timing. The tool uses no microphone, speech recognition, external AI service or XP awards.
