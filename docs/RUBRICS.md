# Bảng tiêu chí đọc Kiều

The assessment desk at `/rubrics` helps an educator assess anonymous close-reading work with weighted criteria. The classroom worksheet tool generates questions and answer keys. This desk records how an individual work sample meets the teacher’s criteria.

## Feature inventory

1. Create named rubrics for distinct assignments.
2. Reuse a rubric’s criteria in a new assignment with an empty set of samples.
3. Add, rename and remove assessment criteria.
4. Set independent integer weights from one to ten.
5. Write a performance descriptor for each of the four levels of each criterion.
6. Reorder the criteria for scoring and print.
7. Register an anonymous sample by a unique code, without a student account.
8. Freeze the assignment title, criteria, level descriptors, order and weights when a sample is created.
9. Keep an optional excerpt of the submitted work alongside the scores, locking the excerpt while either pass has marks.
10. Score criteria independently and distinguish an explicit zero from an unassessed criterion.
11. Track scoring coverage and calculate the weighted fraction and percentage when a pass is complete.
12. Record a second set of marks against the same sample and frozen rubric.
13. Compare the two marks for each criterion and isolate disagreements for moderation.
14. Carry matching marks into the moderated review and record a teacher-selected resolution for differing marks.
15. Reopen a previous resolution when either underlying mark changes.
16. Write criterion-level feedback and a separate next step for the learner.
17. Preview, attach or remove a specific edition range as evidence for a criterion, including a range suggested by the reading room.
18. Reopen an attached range in context in the reading room.
19. Keep private teacher notes alongside the reviews.
20. Print or download a blank rubric with all descriptors and spaces to score an assignment.
21. Return a printable or downloadable learner report for a selected pass or the moderated review. The report includes linked verse with attribution and shared feedback.
22. Export an editable private assessment file and import a validated independent copy alongside the existing rubrics.

## Data and scoring

The `kieu-reading-rubrics-v1` browser store holds eight rubrics, eight criteria per rubric and twelve anonymous samples per rubric. A sample can be scored from paper or contain up to 2,400 characters of submitted work. Reports display earned points divided by the sum of maximum points; each criterion contributes its level (0–3) times its frozen weight. Percentages are rounded to the nearest integer. Incomplete reviews show which criteria have yet to be assessed.

The editable JSON includes work excerpts, both marking passes, moderation decisions and private notes. The learner report contains only the sample code, frozen assignment information, selected levels and feedback, source ranges and next step. A blank rubric uses the current design. Import accepts files up to 2 MB and validates identifiers, score ranges, source ranges and the alignment between criteria and marks before adding a separate copy. Download remains available in a memory-only session.
