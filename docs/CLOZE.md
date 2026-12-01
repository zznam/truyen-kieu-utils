# Xưởng điền khuyết Kiều

At `/cloze`, a teacher chooses the exact occurrences to hide in an activity. The classroom worksheet generator and the missing-word game choose their targets automatically.

## Feature inventory

1. Compose an activity from up to six nonoverlapping ranges in the app’s imported edition.
2. Preview a range passed from the reading room and add it explicitly.
3. Reorder passages while keeping each blank attached to its original word.
4. Select individual word occurrences directly in the poem, including repeated words in one line.
5. Remove a passage and just its associated blanks and clues.
6. Name the exercise and write pupil-facing directions.
7. Choose accent-sensitive or accent-insensitive answer checking.
8. Enable first-letter hints or withhold hints throughout the activity.
9. Supply an individual clue for a chosen blank and reveal it on request.
10. Include a Vietnamese-alphabetized word bank containing the required words with their multiplicities.
11. Try the pupil version against a snapshot of the exercise as authored.
12. Enter free-text answers in context with the original spacing, punctuation and source order.
13. Track filled blanks and review a submitted result distinguishing wrong, unanswered and correct responses, with a count of hints used.
14. Compare a missed response with its source word, complete original line and a link into the reader.
15. Retry only the missed items, retaining their original numbers, or start a fresh full round.
16. Print or download a blank pupil worksheet with the source attribution and the configured word bank.
17. Print or download a separate teacher key with the correct word and source line for each numbered blank.
18. Transfer an authored activity as a public JSON file. Opening it starts an independent pupil session and preserves the recipient’s own draft.
19. Adopt a received activity as an editable draft after confirmation.
20. Back up or restore the private working draft, including an incomplete exercise and the teacher’s planning note.

## Storage and exchange

The versioned browser store `kieu-cloze-author-v1` contains one working draft. It supports up to 48 blanks across six ranges, each covering up to 40 contiguous edition entries. Numbering follows the chosen section order and the position of each word. Editing the title, word positions, instructions, clues and marking options updates the draft. Use the private JSON copy before starting another activity or if storage is unavailable.

Public activity files contain the title, instructions, marking options, range IDs, selected word indices and authored clues. The recipient reconstructs the exercise from the same bundled edition. Private notes and pupil responses stay out of the public file. An attempt lives in the current visit; leaving it clears the answers. Private files carry the complete draft. Import validates the edition for public activities, the file size (120 KB), field limits, nonoverlapping ranges, valid word positions and unique blanks before use. Restoring a private draft or adopting a public one requires confirmation. Learner sessions print a blank worksheet. In the author view the teacher chooses the worksheet or the key.

Marking trims surrounding spaces, normalizes Unicode and ignores letter case. Exact mode preserves Vietnamese diacritics. The optional loose mode uses the app’s accent-insensitive normalization. Hints are available on request in the interactive version. The public source ranges allow learners to consult the original. Results support practice and award no XP.
