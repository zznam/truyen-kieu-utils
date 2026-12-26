# Reading and searching a passage

Open **Chọn khoảng dòng** in `/full`. The two fields start with the current page when reading the whole poem. During a search they start with the limits of the edition. Enter the first and last line IDs, then press Enter or **Áp dụng khoảng dòng**. Both endpoints count. A single line, the combined entry at 129 and ranges spanning multiple pages all work.

## Search and navigation

- Type a word, phrase or exact edition line ID. **Cách tìm** offers partial words, whole words with folded accents, and whole words with the original diacritics. Matches appear on pages of 40 lines.
- Clear the query to read the selected range in order. **Bỏ giới hạn** keeps the query and searches the entire edition again. An empty result offers both actions. The separate [quotation finder](QUOTE-FINDER.md) always searches the whole edition.
- **Đến dòng thơ** leaves the range and saves the chosen line. **Đọc tiếp từ dòng** returns to the saved position. Browsing pages or opening a passage inside a range or search leaves that position unchanged unless you explicitly save a new one in the passage dialog.
- The passage dialog shows the source couplet, even when only one of its lines is in the results. Both lines share a bookmark. Reading quests and timers are available on regular full-text pages only.

## Sharing and study

For example, `/full?from=128&to=130&q=long&match=word` searches those three entries. **Sao chép liên kết trang này** includes the range, search terms, matching mode and page. Check your terms before sharing. If clipboard access fails, the reader shows a selectable link. Quotation drafts, bookmarks and saved progress stay out of the link.

**Tải đoạn thơ có nguồn** downloads the full selection with Nguyễn Du’s credit and the edition line numbers. A search filter does not remove lines from this download. Ranges of at most 40 lines also open in [Phòng đọc](../READING-ROOM.md) or the [citation ledger](SOURCE-WORKSPACES.md#citation-ledger). These links carry only the two source IDs.

If either endpoint is missing, repeated, out of order or outside the edition, the reader explains the problem and falls back to the full text. Invalid form entries leave the current selection intact. Line references belong to the imported text and may differ from other editions.
