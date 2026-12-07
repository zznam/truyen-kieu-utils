"""Download the historic footnotes from a pinned Vietnamese Wikisource revision."""

import argparse
import html
import json
import re
import urllib.request
from pathlib import Path


SOURCE = "https://vi.wikisource.org/w/index.php?oldid=206466"
OUTPUT = Path(__file__).resolve().parents[1] / "app/data/kieu-notes-1911.json"
EXPECTED_NOTES = 698


def plain_text(markup):
    return " ".join(html.unescape(re.sub(r"<[^>]*>", "", markup)).split())


def extract_notes(document):
    # The pinned revision transcludes ProofreadPage blocks. Each verse is a
    # <br>-delimited row within a poem block; the notes themselves live in a
    # numbered list at the end. Only text and note numbers enter the snapshot.
    verses = {}
    for poem in re.findall(r'<div class="poem">(.*?)</div>', document, re.S):
        for row in re.split(r"<br\s*/?>", poem):
            readable = plain_text(re.sub(r"<sup\b[^>]*>.*?</sup>", "", row, flags=re.S))
            for number in re.findall(r'href="#cite_note-(\d+)"', row):
                if number in verses:
                    raise ValueError(f"Repeated reference {number}")
                verses[number] = readable

    notes = []
    for number, body in re.findall(
        r'<li id="cite(?:_|&#95;)note-(\d+)">.*?<span class="reference-text">(.*?)</li>',
        document,
        re.S,
    ):
        note = plain_text(body).removeprefix("—").strip()
        if not note or not verses.get(number):
            raise ValueError(f"Missing footnote text or verse for note {number}")
        notes.append({"number": int(number), "verse": verses[number], "note": note})
    if [row["number"] for row in notes] != list(range(1, EXPECTED_NOTES + 1)):
        raise ValueError("Unexpected note numbers in the pinned historical edition")
    return notes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--html", type=Path, help="Use a saved copy of the pinned page")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    if args.html:
        document = args.html.read_text()
    else:
        request = urllib.request.Request(SOURCE, headers={"User-Agent": "TruyenKieuUtils/1.0 (github.com/zznam/truyen-kieu-utils)"})
        with urllib.request.urlopen(request, timeout=40) as response:
            document = response.read().decode("utf-8")
    if '"wgRevisionId":206466' not in document:
        raise ValueError("Unexpected source revision")
    notes = extract_notes(document)
    args.output.write_text(json.dumps(notes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Extracted {len(notes)} footnotes into {args.output}")


if __name__ == "__main__":
    main()
