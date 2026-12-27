# Contributing

Use Node.js 22.x (at least 22.18.0) and the pinned pnpm version. Install with `pnpm install --frozen-lockfile`.
Read [README.md](README.md) for setup, data limitations and privacy behavior.
[AGENTS.md](AGENTS.md) provides concise repository guidance for coding agents and humans.

## Find the owning code

Routes in `app/` compose features; domain modules in `lib/` own scoring, validation and
state transitions. Providers bridge those pure functions to React and browser storage.
Page-specific styles remain beside their routes. Shared UI primitives live in `components/ui/`.

| Concern                                                     | Starting points                                                                               |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Imported text, passages, search and topics                  | `lib/kieu.ts`; preserve `app/data/truyen-kieu.ts`                                             |
| Tool catalog, home directory and quick navigation           | `lib/study-tools.ts`, `lib/quick-navigation.ts`, `components/navigation/`                     |
| Reader URLs, ranges and previews                            | `lib/reader.ts`, `components/reader/`, [reader guide](docs/READER.md)                         |
| Topic browsing, poem generation and optional interpretation | `components/poetry-workshop/`, `components/divination/`, `components/interpretation.tsx`      |
| Bookmarks, reader preferences and persistence               | `components/library-provider.tsx`                                                             |
| Close reading, recall, concordance and private notebook     | `lib/reading-room.ts`, `components/reading-room/`, `hooks/use-read-aloud.ts`                  |
| Classic games, scores, missions and mistake review          | `lib/games.ts`, `lib/game-progress.ts`, `lib/game-journey.ts`, `components/game-provider.tsx` |
| Adventure events, rewards, milestones and backup validation | `lib/gamification.ts`, `components/gamification-provider.tsx`                                 |
| Adventure tab navigation                                    | `app/play/adventure/page.tsx`                                                                 |
| Individual adventure panels and presentation helpers        | `components/adventure/`; `use-profile.ts` retains profile drafts between tabs                 |
| Arcade questions and completed sessions                     | `lib/arcade.ts`, `components/arcade-session.tsx`                                              |
| Flashcards, expeditions and arena rules                     | `lib/studio.ts`, `lib/expeditions.ts`, `lib/arena.ts`                                         |
| Validated browser stores for those learning areas           | `hooks/use-local-store.ts`                                                                    |
| Research queries and evidence, anthology editing            | `lib/research.ts`, `lib/research-shelf.ts`, `lib/anthologies.ts`                              |
| Original verse drafting and written-form feedback           | `lib/workshop.ts`, `lib/workshop-analysis.ts`                                                 |
| Worksheet generation and printable editions                 | `lib/classroom.ts`, `components/classroom/`                                                   |
| Story atlas scenes and spoiler limits                       | `lib/atlas-scenes.ts`, `lib/atlas.ts`                                                         |
| Translation alignment, recitation timing, group discussion  | `lib/translation.ts`, `lib/recitation.ts`, `lib/reading-circle.ts`                            |
| Textual witnesses and word-level annotation                 | `lib/collation.ts`, `lib/marginalia.ts`                                                       |
| Essay evidence and reading schedules                        | `lib/essay.ts`, `lib/reading-plan.ts`                                                         |
| Corpus prosody and word senses                              | `lib/prosody.ts`, `lib/lexicon.ts`, `lib/lexicon-source.ts`                                   |
| Bibliographic sources and excerpt study paths               | `lib/bibliography.ts`, `lib/study-path.ts`                                                    |
| Corpus word patterns, anonymous assessments and scripts     | `lib/word-patterns.ts`, `lib/rubric.ts`, `lib/adaptation.ts`                                  |
| Bookmark exchange and edition-safe collection imports       | `lib/bookmark-exchange.ts`, `components/saved/`                                               |
| Verse captions and teacher-authored cloze activities        | `lib/captions.ts`, `lib/captions-exchange.ts`, `lib/cloze.ts`                                 |
| Motif evidence and quotation recovery                       | `lib/motifs.ts`, `lib/motifs-trail.ts`, `lib/quote-finder.ts`                                 |
| Classroom jigsaw and narrative chronology                   | `lib/jigsaw.ts`, `lib/narrative-time.ts`, `lib/narrative-time-order.ts`                       |
| Offline edition selection, XHTML and EPUB packaging         | `lib/ebook.ts`, `lib/ebook-publication.ts`, `lib/epub-zip.ts`                                 |
| Printable two-sided verse cards                             | `lib/verse-cards.ts`, `lib/verse-cards-print.ts`, `components/ebooks/verse-card-printer.tsx`  |
| Cited character relationships and graph comparisons         | `lib/character-web.ts`, `lib/character-web-graph.ts`                                          |
| Anonymous classroom exit tickets                            | `lib/exit-ticket.ts`, `lib/exit-ticket-handout.ts`                                            |
| Source-based erasure poetry and saved variants              | `lib/erasure.ts`, `components/erasure/`                                                       |
| Facsimile geometry, page identity and manifests             | `lib/facsimile.ts`, `lib/facsimile-image.ts`, `components/facsimiles/`                        |
| Source-based crossword construction and play                | `lib/crossword.ts`, `lib/crossword-grid.ts`, `components/crosswords/`                         |
| Blind peer-review assignments and offline forms             | `lib/peer-review.ts`, `lib/peer-review-form.ts`, `components/peer-review/`                    |
| Public RIS catalog import                                   | `lib/bibliography-import.ts`, `components/sources/ris-import.tsx`                             |
| Edition-checked citations and dialogue attribution          | `lib/citation-ledger.ts`, `lib/dialogue-annotation.ts`, `components/source-workspaces/`       |
| Selected browser backups and restore                        | `lib/data-center.ts`, `lib/data-center-registry.ts`                                           |
| Lẩy Kiều generation and optional Gemini requests            | `app/services/`, `app/api/`                                                                   |
| Source-based poetry composition and saved drafts            | `lib/poetry-workshop.ts`, `components/poetry-workshop/`, `app/lay-kieu/workshop/`             |

## Make changes easy to follow

Keep domain logic independent of React and browser globals. Pass time, seeds and state into
calculations so their behavior can be reproduced. Use named constants for domain limits and
clear branches for distinct rules. Extract components around a coherent responsibility;
derive panel-only values inside that panel and keep drafts that survive tab changes in the route.

Reuse `normalize` from `lib/kieu.ts` for accent-insensitive search. Rhyme matching intentionally
preserves vowel quality and has its own normalization in `app/services/lay_kieu.ts`.
Source links and exports must retain attribution to the imported edition.

Treat storage and imported JSON as untrusted inputs. Each store has a versioned key and parser.
Library parsing and preference write guards live in `lib/library.ts`; the provider bridges them to browser storage.
Preserve existing save compatibility and memory-only behavior when storage fails. Adventure,
classic games, bookmarks and the three learning stores have separate backup/reset boundaries;
see the feature inventories before changing their behavior.

## Format and validate

For dependency updates, run `pnpm install --resolution-only --strict-peer-dependencies`
to check all peer ranges, then verify the lockfile with `pnpm install --frozen-lockfile`.
ESLint uses the Next.js Core Web Vitals plugin directly. Its React, Hooks, accessibility
and import rules are configured in `eslint.config.mjs`.

`pnpm format` applies the single `.prettierrc` configuration. `.prettierignore` excludes generated
output, imported verse data and font assets. `pnpm format:check` verifies formatting without writes.

```sh
pnpm check       # Formatting, TypeScript, zero-warning ESLint, domain and component tests
pnpm test:api    # HTTP routes and request validation
pnpm test:ui     # Chromium interactions, persistence and responsive layouts
pnpm build      # Production compilation
```

For a focused browser check, use `pnpm test:ui tests/adventure.spec.ts`. Both browser and API
suites start or reuse a local server on port 3012. Run them sequentially when they share that
server. Install Chromium once with `pnpm exec playwright install chromium`.

Test domain invariants such as reward idempotency, scheduling boundaries, deterministic
questions and corrupt-save handling. Use browser tests for navigation, keyboard focus and
data surviving a reload. A refactor should preserve these observable behaviors.

Include the change's purpose, relevant validation and any remaining limitation in review notes.
Keep feature inventory documentation aligned when behavior changes; readability changes alone
should preserve product copy and reward rules.
