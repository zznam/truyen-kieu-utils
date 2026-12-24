# Exchanging saved passages

On **Đã lưu** (`/saved`), readers can send part of a collection to someone else or move their bookmarks to a different browser.

1. Pick individual passages across multiple searches. A changed search preserves the selection.
2. Add all current search results to the selection in one action.
3. Download the selected poems with Nguyễn Du’s attribution and the imported edition’s actual line references.
4. Save a full or selected set of bookmark IDs as a portable, versioned JSON file.
5. Share up to 40 selected passages with one link. The receiver can inspect the list and open a passage directly in the reader.
6. Preview a shared list or file before importing. The preview distinguishes new passages from those already on the shelf.
7. Merge validated bookmarks into the current shelf. Repeated imports and links to either line of the same couplet resolve to one bookmark.

Bookmark files carry the format, version, edition identifier and source IDs. A share link contains only source IDs in its fragment. Reading position, text size and game progress stay with the receiving browser. Importing does not grant XP. A file with an unsupported edition, an unknown line, or a size over 64 KiB is rejected as a unit.

## Removing and recovering passages

Remove one bookmark from its card or use the selection controls to remove a group after confirmation. The count includes selections outside the current search. **Hoàn tác bỏ lưu** restores the last removal in its original order during the same visit, even from an empty collection. Undo leaves reading preferences and XP alone and stops if the bookmark list has changed.
