# Lịch đọc Kiều

At `/reading-plan`, choose an inclusive range from the imported edition and decide when to read it. Plans use civil calendar dates. Today follows the reader's local date. Each source entry belongs to exactly one scheduled session.

## Build a schedule

1. Keep independent named reading plans and switch between them. Each open tab retains its own plan; a new visit opens the last selected plan.
2. Select an inclusive source range, including a range suggested by the reading room. Opening a suggested range drafts a new schedule without changing existing plans.
3. Schedule the whole imported edition in one action.
4. Set the earliest date for reading to start.
5. Choose any combination of weekdays for reading.
6. Exclude individual holiday or rest dates, including otherwise eligible weekdays.
7. Divide the source into a fixed number of lines per session, with a shorter final session when necessary.
8. Work backward from a finish date by balancing the reading load across eligible days.
9. Preview session count, first and last reading dates and the first three dated excerpts before creating the plan.

## Follow the agenda

10. Browse scheduled sessions chronologically.
11. Find a session by any source line inside it.
12. Isolate today's agenda.
13. Find unfinished sessions that are already overdue.
14. Look ahead to upcoming unfinished sessions.
15. Return to partially read sessions.
16. Inspect completed sessions separately.
17. Browse a month grid showing scheduled sessions, completed sessions and individual rest dates.
18. Jump directly to a calendar month or return to the current month.
19. Open a dated assignment from the calendar to inspect its excerpt and progress.
20. Open the earliest unfinished session directly.
21. Resume the full poem at the first unread line of an assignment.
22. Open the exact assigned range in the reading room with its cursor on the first unread line.

## Track and adjust

23. Save partial progress to an exact source line and resume after reloading.
24. Mark a session complete and record its actual completion date.
25. Reopen a completed assignment or correct its stopping line.
26. Track completion across the whole plan by lines and by sessions.
27. See the exact backlog in unread lines after subtracting partially completed work.
28. Keep private notes on an individual assignment.
29. Move one unfinished assignment to a free eligible date while preserving its progress.
30. Preview and apply a catch-up schedule from a chosen date. It reflows unfinished assignments in source order around completed sessions and rest dates.
31. Rename or remove one plan independently of the rest of the shelf.

## Take the agenda elsewhere

32. Download an all-day iCalendar schedule with exclusive end dates, stable per-assignment event identifiers and direct excerpt links.
33. Export just the unfinished assignments to a calendar.
34. Download a plain-text agenda with credited source ranges and progress for each date.

The versioned `kieu-reading-plans-v1` store supports eight plans, 400 sessions per plan, 40 lines per session and 40 individual rest dates per plan. Each session note supports 500 characters. The finish-date planner supports a horizon of 3,650 days. A schedule extending beyond the session limit can be shortened or built with larger assignments.

Agenda and iCalendar exports exclude private notes.

## Transfer an editable plan

Open **Chuyển một lịch đọc** to download the current plan as JSON. This includes dates, rest days, the source range, partial progress and completion dates. Private notes are excluded by default. Select **Kèm ghi chú riêng đã lưu** for a personal backup with saved notes. Unsaved edits stay in the editor.

Open a file up to 2 MiB to preview its range, progress and note count. **Thêm một bản mới** adds an independent copy with a fresh identifier. Matching titles receive a numeric suffix. The current plan stays open so its draft is preserved. Use **Lịch đang mở** to switch. Invalid files and imports that would exceed eight plans leave the shelf unchanged.

## Browser storage

Simultaneous edits to distinct sessions use the latest stored plan. When two tabs edit the same note, the editor keeps the local draft and shows the newer saved text for comparison. When browser storage is unavailable, the current page supports planning, reading updates and export in memory.
