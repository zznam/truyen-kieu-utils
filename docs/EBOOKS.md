# Offline reading editions

Open **Ấn bản đọc ngoại tuyến** at `/ebooks` to prepare a book for a device or browser. The exported files contain the selected text and Nguyễn Du’s attribution. A book stays readable after the original browser’s data is cleared.

1. Download the whole imported edition, including the combined source line, as a reflowable EPUB.
2. Publish an arbitrary consecutive source range. A handoff from the reading room preselects its exact endpoints.
3. Compile the saved shelf into an offline volume in source order, with each bookmarked passage included once.
4. Publish a personal anthology in its curated order, with a chapter for each entry. The export panel in the anthology opens the corresponding local book.
5. Produce a highlights-only edition from the anthology’s starred passages.
6. Include the anthology’s preface and custom chapter headings when the editor selects them. Private annotations and tags are excluded from both file formats.
7. Give the public edition its own title, independently of the private shelf name.
8. Divide the full poem, a source range or a bookmark collection into chapters of approximately 20, 40 or 80 lines. Internal chapter boundaries preserve source couplets.
9. Inspect the full text of any proposed chapter and the final chapter and line counts before exporting.
10. Choose whether source numbers appear beside the verse.
11. Set larger type and wider leading for an accessible reading copy.
12. Use the linked table of contents to open each chapter in the exported book.
13. Include a numerically sorted source index with links to each chapter’s endpoints and every twentieth line within it. Index links also work when line labels are hidden.
14. Export the same edition as one self-contained HTML file with chapter navigation and source anchors. It opens in a browser without network access.

The downloadable EPUB uses a ZIP container, XHTML content documents and a navigation document. It packages its stylesheet and needs no network requests. The EPUB package and HTML reader escape user-provided titles and prefaces before placing them in the markup. [W3C EPUB specification](https://www.w3.org/TR/epub-33/).
