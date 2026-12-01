# Phòng khảo sát thi luật

Open `/prosody` to study how Nguyễn Du’s Truyện Kiều uses tones and written rhymes. The lab uses the imported edition’s IDs and display text. For example, line 129 stays one entry with fourteen tokens. The analysis treats a letter token as a tiếng and compares written endings with the same vowel-preserving key used by Lẩy Kiều. Historical pronunciation, vần thông and individual readings need literary judgment.

## 22 reading and practice capabilities

| #   | What readers can do                                                                                                                                                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Open a reading-room excerpt with its first source line selected and the corpus search limited to that excerpt.                                                                                |
| 2   | Scan the numbered syllable strip to identify each tiếng, its written tone and its bằng/trắc family.                                                                                           |
| 3   | Inspect even positions against the 2-bằng, 4-trắc, 6-bằng and, for octaves, 8-bằng reference. Differences point to the specific source word.                                                  |
| 4   | Compare the sounds at positions 6 and 8 in an octave, including whether its two level tones alternate between ngang and huyền.                                                                |
| 5   | Trace vần lưng from the sixth tiếng of a six-token line to the sixth of the next eight-token line.                                                                                            |
| 6   | Trace vần chân across pairs from the final tiếng of an octave to the final tiếng of the following six-token line. Both link views show the words, their endings and the corresponding source. |
| 7   | Locate all lines outside the six- and eight-token forms and inspect their complete text and token sequence.                                                                                   |
| 8   | Search within an inclusive range of edition IDs and restrict the search to six- or eight-token lines.                                                                                         |
| 9   | Match an entire line against a pattern using B, T and the single-position wildcard ?.                                                                                                         |
| 10  | Search for one of the six written tones at a chosen syllable position.                                                                                                                        |
| 11  | Enter a sample syllable to find matching written endings at the end of lines.                                                                                                                 |
| 12  | Find lines with a departure from the even-position reference or octaves whose sixth and eighth syllables carry the same level tone.                                                           |
| 13  | Find adjacent links with matching or differing written endings, or lines without an eligible following partner. The partner is read from the original sequence.                               |
| 14  | Read the distribution of all six tones over the filtered lines.                                                                                                                               |
| 15  | Measure the share of lines with a bằng tone at a chosen position. The denominator includes only lines reaching that position.                                                                 |
| 16  | Inspect the eight most frequent final written endings in a filtered selection.                                                                                                                |
| 17  | Align two source lines side by side and inspect identical tones, different tones in the same family, different families and unpaired positions.                                               |
| 18  | Save up to 40 distinct source lines in a comparison shelf and reopen them in either column.                                                                                                   |
| 19  | Download the selected line’s attributed scan sheet with its full pattern, named tones, endings and following rhyme link.                                                                      |
| 20  | Practise naming the written tone of a selected source syllable.                                                                                                                               |
| 21  | Practise classifying a source syllable as bằng or trắc.                                                                                                                                       |
| 22  | Identify the partner syllable of a rhyme link, then review the source, answer and position explanation.                                                                                       |

The three drills draw up to five distinct questions from the current filtered selection. Their immediate explanations and end-of-round source links are available in the current session. Pinned edition IDs persist under the validated browser key `kieu-prosody-pins-v1`. If storage is blocked, pins remain available in memory.

## Validation

`tests/prosody.test.ts` covers canonical Unicode equivalence, the reference scan, both adjacent-link types, the combined source line, corpus queries, distribution denominators, alignment, pin validation, export attribution and all three drills. `tests/prosody.spec.ts` exercises the range handoff, combined filtering, practice feedback, comparison shelf, downloaded report, storage fallback and narrow-screen layout.
