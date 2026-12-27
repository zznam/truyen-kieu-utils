# Kiều — Một di sản, vạn cảm hứng

A Vietnamese reading and discovery app for Nguyễn Du’s Truyện Kiều, built with Next.js, React and TypeScript.

For the current product goals and acceptance checks, see the [roadmap](docs/ROADMAP.md).
For code navigation, conventions and checks, read [CONTRIBUTING.md](CONTRIBUTING.md).
Coding agents can start with the repository-wide [AGENTS.md](AGENTS.md).

## Run locally

Use Node.js 22.18.0 or later in the 22.x line for compatibility with the lint tools. Corepack uses the project's pinned pnpm 10.28.2.

`pnpm typecheck` runs TypeScript 7.1.2 through the `typescript7` alias. The `typescript` alias provides TypeScript 6 for Next.js 16 and ESLint compatibility.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000. A different port can be selected with `pnpm dev --port 3012`.

## Features

- Responsive literary design with light and dark themes, keyboard navigation, and reduced-motion support.
- **Mở nhanh** opens from the header or with ⌘ K / Ctrl K outside text fields. Type a tool name, a phrase to look up in the poem, or a line such as `dòng 129`. Use ↑ and ↓ to choose, Enter to open, and Escape to return. A poem search puts the chosen phrase in the reader URL. The finder keeps no separate history.
- Self-hosted Noto Serif and Noto Sans with Vietnamese glyph coverage and real italics; no external font service is needed at runtime or build time.
- [Paginated reader](docs/READER.md) with accent-insensitive Vietnamese search, exact line lookup, four text sizes, and a remembered reading position. Search links retain the query, range, result page and matching mode. Readers can match whole words with or without Vietnamese diacritics and see every matching occurrence highlighted. Previewing a range or search leaves the saved position intact. Use **Đọc tiếp từ dòng** to return to it or save a new position in the passage dialog.
- Browser-local passage bookmarks, collections searchable by text or source line, text export, copy and direct source links. Either line of a couplet resolves to one saved passage.
- [Giải nghĩa Truyện Kiều](docs/EXPLANATIONS.md) at `/explanations` provides attributed historical footnotes, word lookup and a downloadable database.
- [Explanation comparison](docs/EXPLANATIONS.md#explanation-comparison--20-improvements) lines up modern and 1911 readings against the imported edition. Readers can compare wording, build private evidence dossiers and publish attributed reports.
- A daily passage based on the reader’s local date, with a seven-day archive and an attributed text download. Today refreshes on focus or within 30 seconds of midnight.
- Phòng đọc (`/reading-room`): [14 close-reading additions](READING-ROOM.md), including custom excerpts, context, focus view, guided reading, memorization, written recall, Vietnamese read-aloud, comparison, word concordance and a private notebook with validated backup recovery.
- Topic discovery with Vietnamese words matched without conflating tones.
- Bói Kiều: random original couplets, optional reflection prompt, and the last five draws in the current session.
- Lẩy Kiều: generated 6/8-syllable pairs with source links. Matching uses the last syllable of the six-syllable line and the sixth syllable of the eight-syllable line, preserving vowel quality when stripping tone marks.
- Xưởng Lẩy Kiều (`/lay-kieu/workshop`): a [14-feature composition workspace](POETRY-WORKSHOP.md) for selecting original lines, exploring rhymes, assembling seeded poems, keeping chosen stanzas, revising with undo/redo and saving private drafts with portable backups.
- Chơi cùng Kiều (`/play`): missing-word, next-verse and verse-order games, plus a deterministic daily mixed challenge. Five-question sessions include hints, answer review, source links and bookmarks. Local XP, levels, best scores, completion streaks and four badges reward progress. Daily rewards are granted once per local date; replays are for practice.
- Daily missions on `/play`: complete a session, answer ten questions correctly, and finish two distinct practice modes to claim a 20 XP bonus once per local day.
- Mistake notebook (`/play/review`): revisit up to five missed or skipped questions from completed games. Start with the oldest five or choose up to five by game and opening line across filters. Answer correctly without a hint to remove a question. A delayed review cannot reinsert a question cleared in another tab. Review awards no XP and does not affect streaks or missions.
- Journey journal (`/play/journey`): a seven-day activity view, review shortcut and the last 20 recorded sessions with scores and replay links.
- Vườn tri âm (`/play/adventure`): daily/weekly quests, six campaign chapters, achievements, collections, earned cosmetics, goals, activity reports and backup/restore. See [the 60-addition feature inventory](GAMIFICATION.md).
- Poetry arcade (`/play/arcade`): ten new learning games, an optional no-hint contract, focus view, combos and reward-free targeted retries.
- Reading quests (`/full`) and spaced practice (`/play/mastery`): explicitly confirm pages read, complete pause-aware focus sessions, and revisit learned lines across different days to build mastery.
- Personal flashcard studio (`/play/studio`), evidence-based expeditions (`/play/expeditions`) and an eight-mechanic challenge arena (`/play/arena`): [54 additional features](GAMIFICATION-EXPANSION.md) for self-directed learning and close reading.
- **Bàn học Kiều** on the home page opens thirty-five tools, searchable by purpose and Vietnamese wording. The first four offer 126 documented capabilities:
  - [Corpus research desk](docs/RESEARCH.md) at `/research` for comparing Vietnamese words, inspecting distribution across the poem and keeping cited evidence.
  - [Personal anthologies](docs/ANTHOLOGIES.md) at `/anthologies` for arranging and annotating passages, presenting collections and printing attributed reader editions.
  - [Original verse notebook](docs/WORKSHOP.md) at `/workshop` for writing lục bát, checking syllables and written rhymes, and comparing saved drafts.
  - [Printable worksheets](docs/CLASSROOM.md) at `/classroom` for generating exercises and teacher keys from selected passages and editing them for a class.
- Four additional tools offer 117 new capabilities:
  - [Story atlas](docs/ATLAS.md) at `/atlas` for following characters across 17 sourced scenes, limiting plot spoilers, and practising chronology.
  - [Parallel translation studio](docs/TRANSLATION.md) at `/translation` for aligning literal and poetic translations, reviewing terminology, and exporting bilingual editions or translation memory.
  - [Recitation rehearsal](docs/RECITATION.md) at `/recitation` for casting two voices, marking breaths and holds, and timing a performance with a visual prompter.
  - [Facilitated reading circles](docs/READING-CIRCLE.md) at `/reading-circle` for timed meetings, speaking turns, a second-screen projector, and public minutes or a private debrief.
- Four more tools provide 122 capabilities for planning and close reading:
  - [Reading calendar](docs/READING-PLAN.md) at `/reading-plan` for scheduling an edition range around available days, recording partial progress and exporting an all-day calendar.
  - [Word-level annotations](docs/MARGINALIA.md) at `/marginalia` for marking exact words, exchanging independent readings and finding where two readers’ selections overlap.
  - [Textual collation](docs/COLLATION.md) at `/collation` for aligning separately attributed witnesses, reviewing added or omitted lines and exporting editorial decisions.
  - [Literary essays](docs/ESSAY.md) at `/essay` for developing an argument, answering objections and assembling a manuscript with source-checked quotations.
- Four tools add 77 capabilities for studying and teaching a passage:
  - [Prosody lab](docs/PROSODY.md) at `/prosody` for examining written tones, comparing rhyme links and practising with examples from the imported edition.
  - [Personal lexicon](docs/LEXICON.md) at `/lexicon` for distinguishing attested spellings, comparing senses and publishing a glossary with cited examples.
  - [Bibliography desk](docs/BIBLIOGRAPHY.md) at `/sources` for comparing editions, recording quotations and locators, and exporting references as text or RIS.
  - [Shareable study paths](docs/STUDY-PATH.md) at `/study-path` for sending a class through an ordered sequence of tools with the same excerpt, a printable activity sheet and individual progress.
- Three study tools and the saved collection add 71 capabilities:
  - [Word patterns](docs/WORD-PATTERNS.md) at `/word-patterns` for discovering recurring phrases, comparing their distribution in two passages, and examining their neighboring words.
  - [Assessment rubrics](docs/RUBRICS.md) at `/rubrics` for scoring anonymous work samples on weighted criteria, comparing two marking passes and issuing individual feedback.
  - [Stage adaptations](docs/ADAPTATION.md) at `/adaptation` for turning a passage into scenes, writing dialogue and stage directions, and printing a script or one actor’s cues.
  - [Bookmark exchange](docs/BOOKMARK-EXCHANGE.md) at `/saved` for sharing selected passages, downloading attributed excerpts and restoring bookmarks from another browser.
- The next 69 capabilities support teaching, performance and source verification.
  - [Verse captions](docs/CAPTIONS.md) at `/captions` for timing source-aligned cues against local audio, auditioning a cue and exchanging SRT, WebVTT and editable timing projects.
  - [Cloze authoring](docs/CLOZE.md) at `/cloze` for choosing individual words to blank, distributing a pupil exercise, retrying missed words and printing a teacher key.
  - [Motif trails](docs/MOTIFS.md) at `/motifs` for grounding motifs in exact words, comparing their appearances and sharing an attributed route through the poem.
  - [Quotation finder](docs/QUOTE-FINDER.md) in `/full` for recovering multiline quotations, checking a possible transcription error or an omission, and downloading the original wording with a citation.
- Three more tools add 58 capabilities for teaching, interpreting narrative time and reading offline.
  - [Classroom jigsaw](docs/JIGSAW.md) at `/jigsaw` divides a passage among expert groups and home groups, checks coverage, and exchanges pupil packets and cited responses.
  - [Narrative time](docs/NARRATIVE-TIME.md) at `/narrative-time` distinguishes the order in which events are told from a reader’s proposed chronology. Readers can inspect simultaneous events, missing relations and contradictions.
  - [Offline reading editions](docs/EBOOKS.md) at `/ebooks` exports the full poem, source ranges, bookmarks or a personal anthology as a navigable EPUB or standalone HTML book.
- Three tools and the offline edition printer add 67 capabilities for reading groups and creative writing.
  - [Character relationships](docs/CHARACTER-WEB.md) at `/character-web` connects reader-defined characters with cited evidence and traces a path between them.
  - [Exit tickets](docs/EXIT-TICKETS.md) at `/exit-tickets` gives pupils an offline form and helps teachers review cited responses and plan the following lesson.
  - [Erasure poetry](docs/ERASURE.md) at `/erasure` turns selected words from the original passage into a poem and compares two versions side by side.
  - [Two-sided verse cards](docs/EBOOKS.md#two-sided-paper-cards) in `/ebooks` produces printable recall, source-location and close-reading cards for the selected passages.
- Three study tools and the bibliography importer add 67 capabilities for source work and classroom practice.
  - [Facsimile alignment](docs/FACSIMILES.md) at `/facsimiles` connects regions of a local page image to the original verse and lets a reader follow them in reading order.
  - [Source-based crosswords](docs/CROSSWORDS.md) at `/crosswords` builds interlocking clues from the poem. Each cell holds one Vietnamese syllable, including its tone marks.
  - [Blind peer review](docs/PEER-REVIEW.md) at `/peer-review` distributes cited readings for review and lets a teacher release approved feedback to each writer.
  - [RIS import](docs/BIBLIOGRAPHY.md#importing-a-ris-bibliography) at `/sources` previews a reference file, identifies duplicates and adds selected records to the private catalog.
- Three source and data workspaces add [60 capabilities](docs/SOURCE-WORKSPACES.md).
  - [Citation ledger](docs/SOURCE-WORKSPACES.md#citation-ledger) at `/citations` checks a pasted quotation against the imported edition and publishes selected citations in four formats.
  - [Dialogue notebook](docs/SOURCE-WORKSPACES.md#dialogue-notebook) at `/dialogue` tracks speakers, disputed attributions and alternative readings.
  - [Browser data center](docs/SOURCE-WORKSPACES.md#browser-data-center) at `/data-center` exports selected data and previews a restore across 36 browser stores.
- Optional server-side Gemini interpretation with validated inputs, timeouts and useful unavailable/error states.

## Data and privacy

The original `app/data/truyen-kieu.ts` is preserved. It contains 3,257 entries, including a combined line and numbering inconsistencies. Display normalization only fixes spacing around punctuation. The app labels references as lines in this imported edition, not canonical verse numbers. Consult a verified scholarly edition for formal citations.

Rhyme suggestions compare written rhyme endings. They do not claim to fully validate Vietnamese poetic tone rules or the meaning of a generated pairing.

Bookmarks, reading position and font size use the versioned `kieu-library-v1` browser storage key. They are not uploaded or synced to an account. If browser storage is unavailable, reading still works and changes remain in memory for the session. Export collections before clearing browser data.

The reading room keeps excerpt queues, positions and private reflections in its separate `kieu-reading-room-v1` store. Its export/import controls affect only that notebook. Typed recall stays in memory and awards no XP. Read-aloud requires a Vietnamese device voice and starts only after a click; network-backed browser voices may send poem text to their speech service. Reflections are never supplied to speech or AI. See [reading room behavior and limits](READING-ROOM.md).

The poetry workshop uses the independent `kieu-workshop-v1` store for explicitly saved compositions. Drafts contain source IDs, titles, private reflections and editing metadata. Share links contain only source pairs; exported files may contain reflections. Workshop editing awards no XP and makes no AI requests. Existing Lẩy Kiều generation and adventure rewards keep their original behavior.

Library changes are shared with other tabs on the same browser. Updates reread the latest saved library, and clearing it in another tab is respected instead of restoring old bookmarks on the next preference change. Simultaneous writes remain best effort.

Game progress uses the separate `kieu-games-v1` browser storage key. Only completed sessions count; unfinished games restart on leaving the page. A correct answer earns 10 XP (5 with a hint); the first daily completion earns another 10 XP. A streak counts consecutive local dates with a completed session and remains active through the following day. Progress stays in memory if storage is unavailable or an existing save cannot be read without losing fields. New results respect clears and updates from other tabs. The same storage key also holds up to 100 review questions (mode and source ID only), the last 90 active dates of mission counters, and 20 recent results. Older XP, badges and streaks are preserved; detailed history and missions start with new completions. The mission bonus must be claimed that day and is separate from game scores. These are personal practice scores, not a verified or synced leaderboard.

The Bói Kiều reflection stays in memory. Requesting an AI interpretation sends only the poem to Google Gemini by default. To include a reflection, check **Gửi kèm tâm sự của tôi** before requesting an interpretation. Editing the reflection or drawing another passage clears that choice. **Dừng chờ** stops waiting for the response. It cannot retract a request already sent. AI responses do not load embedded images. No API keys or prompts are logged, and no AI key is bundled into client code.

The adventure uses its own `kieu-adventure-v1` storage key and XP rules, documented in [GAMIFICATION.md](GAMIFICATION.md). New classic-game completions and successful reviews also contribute to adventure goals; old classic scores are preserved separately. Adventure export, import and reset affect only adventure data, not bookmarks or classic scores.

Flashcard decks, notes and schedules, expedition routes and checkpoint history, and arena personal bests stay in the separate versioned browser stores described in [the expansion inventory](GAMIFICATION-EXPANSION.md). They are independent of adventure backup/reset. Self-rated flashcard recall and expedition claims add no scored XP; completed arena runs follow the adventure scoring rules.

An active expedition can be stopped after confirmation to choose another route. This discards only the unfinished attempt and its checkpoints; completed attempts, reading activity and XP remain intact.

The research evidence shelf, anthologies and original verse notebook each have an independent browser store. Research links reproduce the search settings. Evidence text exports, anthology JSON and full verse-notebook backups can include private notes. Classroom worksheets stay in memory until you print or download a copy. These four tools run locally in the browser and award no XP.

The atlas, translation studio, rehearsal tool and reading circle each use their own versioned browser storage. Reading-room handoffs carry only the selected edition line numbers. Translation project JSON includes private annotations. Reading-circle minutes include public outcomes and parked questions, and the separate facilitator debrief includes private notes and participation details. Recitation uses visual timing and manual feedback, with no microphone or audio upload.

The reading calendar, annotation notebook, collation dossiers and essay desk use separate browser stores. Their reading-room links contain the public source range. Calendar exports omit session notes. Annotation exchange files include the selected layer’s comments, and editable essays include the writer’s revision assignments. Consult each feature inventory for the contents of its public and editable exports.

Prosody pins, lexicon entries, bibliographies and study-path checklists are stored separately in this browser. Shareable study paths carry only edition line IDs and activity choices. Lexicon and bibliography backups include private research material. You can select a glossary or bibliographic export when preparing material for others.

Word-pattern analysis uses the bundled edition. Assessment and adaptation projects use independent browser stores. Editable backups include private teacher or writer notes. Learner reports, performance scripts and actor cue sheets have separate exports. Bookmark links and files carry edition references, and opening one previews the proposed additions before modifying the collection.

Caption timing stays in the tab. Export the editable project before leaving and choose the audio file again when restoring it. Cloze teacher drafts and motif notebooks use separate browser stores. The cloze pupil file excludes teacher notes and previous responses. Public motif trails carry positional references and relationship types. The quotation finder works locally and keeps pasted text out of links.

Jigsaw classrooms stay in the current tab and can be saved to a private class file. Narrative-time notebooks use their own versioned browser store. Offline editions contain original verse and attribution. A reader can explicitly add an anthology’s preface and chapter headings when publishing it.

Character networks and saved erasure drafts have separate versioned stores. Teachers can download their exit-ticket project before closing the tab. Pupil forms and verse-card print sheets open offline. The teacher’s aggregate report contains prompt totals and cited line counts; individual answers and teaching notes belong to the private backup.

Facsimile images are opened locally. To reopen an alignment, choose the original image again. The public manifest includes its fingerprint and the selected source regions. A peer-review round stays in the teacher’s tab until saved to a private backup. Crossword creator drafts and learner progress use separate local stores. A pupil crossword includes its source references, which can be used to recover the answers.

The citation ledger and dialogue notebook keep private notes in their own browser stores. Citation exports contain the selected original text and edition credit. Dialogue downloads can include project and cast names, source wording, and attributions. The data center exports explicitly selected browser stores as an unencrypted JSON file that can contain private notes, drafts, and activity. A restore replaces only selected stores and can be undone during the same visit if those stores have stayed the same.

## Optional AI configuration

Set the following **server-only** values in `.env.local` or your hosting environment:

```dotenv
GEMINI_API_KEY=your-api-key
GEMINI_MODEL=your-supported-model-id
```

Choose a currently available text-generation model for your Google project. Both values are required. No AI configuration is needed for reading, search, saving, discovery, or Lẩy Kiều generation. Without it, the AI endpoint returns a descriptive HTTP 503; it does not pretend an error is a successful interpretation.

The previous configuration exposed `GEMINI_API_KEY` through Next.js `env` and logged request URLs. If that version was deployed with a real key, rotate that key and review its usage before re-enabling AI.

## Validation

```sh
pnpm check      # Formatting, TypeScript, zero-warning ESLint, and core regression tests
pnpm test:api   # HTTP route and validation tests; starts/reuses a local dev server
pnpm test:ui    # Chromium typography, responsive layout and interaction stress tests
pnpm build     # Production compilation and type checking. Run pnpm check for lint.
pnpm start     # Serve a completed production build
```

API tests use port 3012 by default. For an existing server, set `TEST_BASE_URL`. Tests assume AI is unconfigured; set `TEST_AI_CONFIGURED=1` to skip that specific test against a configured server. Do not run API tests against production.

UI tests also use port 3012. Install their browser once with `pnpm exec playwright install chromium`. The suite covers 320–1280px layouts, the largest reading size, long queries, Vietnamese search, keyboard focus, bookmarks and reading preferences after reload, repeated draws, and maximum-size generated poems. Typography checks inspect the actual rendered fonts for all Vietnamese vowel/tone combinations in both NFC and NFD Unicode forms. Font files and OFL licenses are bundled in `public/fonts`; custom subsets retain combining marks that the standard web subsets omit. See `public/fonts/README.md` for source checksums and regeneration instructions.

Core tests cover Vietnamese search, source numbering, couplet integrity, daily selection, topics, rhyme matching, corrupt local-data validation and export attribution. HTTP tests cover all primary routes, valid and invalid generation counts, invalid AI requests, missing AI configuration and 404 recovery.
