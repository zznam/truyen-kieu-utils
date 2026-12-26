# Reading, practice and local data roadmap

The app has one edition, dozens of separate tools and no account. The work below connects those tools while keeping a reader’s data on their device.

| Area           | Reader outcome                                                                             | Acceptance checks                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Navigation     | Find any study tool without returning to the home page. Jump to a line or search the poem. | All 35 study tools come from one catalog. Vietnamese searches accept missing accents. Check keyboard navigation, Escape, focus return, short screens and both themes.             |
| Home           | Resume at a visible line number and reach the daily passage before the full directory.     | Verify that opening a saved location, changing the day and filtering the directory work independently. Keep the directory links available without preloading dozens of routes.    |
| Reader         | Read and search a selected range, share it and open it in another tool.                    | Round-trip search mode, bounds and page. Cover invalid and final lines, preserve the saved position during previews and keep partial pages out of full-page rewards.              |
| Practice       | See a useful next activity and compare recent progress.                                    | Derive recommendations from existing daily and review state, handle empty and completed days and make historical links describe their actual destination. Keep rewards unchanged. |
| Browser data   | Keep working after a failed save and identify which records can be backed up.              | Exercise blocked reads and writes, delayed tab updates, older valid formats, unknown fields, and recovery of unreadable records. Preserve explicit backup and restore selection.  |
| Adventure      | Protect adventure progress from invalid or newer records.                                  | Use the same persistence safeguards as other tools and preserve the existing expired achievement migration. Test updates from another tab and score changes with storage blocked. |
| Edition lookup | Avoid rescanning the edition for every bookmark and line.                                  | Compare passage boundaries across the full edition, including the joined line. Retain the original data file, order, attribution, tone rules and IDs.                             |

## Release checks

Run the repository checks, a production build and the local HTTP and Chromium suites on the integrated tree. Use synthetic storage for failure cases. Keep the imported text, private drafts and external AI service out of test writes.
