import { ADAPTATION_KEY, parseAdaptations } from './adaptation'
import { ANTHOLOGY_KEY, parseShelf as parseAnthologies } from './anthologies'
import { ARENA_STORAGE_KEY, parseArena } from './arena'
import { ATLAS_KEY, parseAtlas } from './atlas'
import { BIBLIOGRAPHY_KEY, parseBibliography } from './bibliography'
import { WEB_KEY, parseWeb } from './character-web'
import { CITATION_KEY, parseCitations } from './citation-ledger'
import { CLOZE_KEY, parseDraft } from './cloze'
import { COLLATION_KEY, parseCollation } from './collation'
import { CREATOR_KEY, PLAYER_KEY, parsePuzzle, parsePlayer } from './crossword'
import { DIALOGUE_KEY, parseDialogue } from './dialogue-annotation'
import { ERASURE_KEY, readShelf as parseErasure } from './erasure'
import { ESSAY_KEY, parseEssays } from './essay'
import { EXPEDITIONS_STORAGE_KEY, parseExpeditions } from './expeditions'
import { COMPARISON_KEY, parseComparison } from './explanation-comparison'
import { EXPLANATION_NOTEBOOK_KEY, parseExplanationNotebook } from './explanation-notebook'
import { GAME_STORAGE_KEY, parseGameProgress } from './game-progress'
import { ADVENTURE_STORAGE_KEY, parseAdventure } from './gamification'
import { LEXICON_KEY, parseLexicon } from './lexicon'
import { canonicalSavedId, LIBRARY_STORAGE_KEY, parseLibrary } from './library'
import { MARGIN_KEY, parseNotebook } from './marginalia'
import { MOTIF_KEY, parseShelf as parseMotifs } from './motifs'
import { TIME_KEY, parseTimeline } from './narrative-time'
import { WORKSHOP_KEY as POETRY_KEY, parseWorkshopState } from './poetry-workshop'
import { PROSODY_KEY, parsePins } from './prosody'
import { CIRCLE_KEY, parseCircle } from './reading-circle'
import { PLAN_KEY, parsePlans } from './reading-plan'
import { READING_ROOM_KEY, parseReadingRoom } from './reading-room'
import { RECITATION_KEY, parseRecitation } from './recitation'
import { SHELF_KEY, parseShelf as parseEvidence } from './research-shelf'
import { RUBRIC_KEY, parseRubrics } from './rubric'
import { STUDIO_STORAGE_KEY, parseStudioState } from './studio'
import { STUDY_PATH_KEY, parsePathBook } from './study-path'
import { TRANSLATION_KEY, parseTranslations } from './translation'
import { WORKSHOP_KEY, parseWorkshop } from './workshop'

export const dataGroups = [
  'Đọc và tra cứu',
  'Viết và biên tập',
  'Lớp học và trình diễn',
  'Tiến độ luyện tập',
] as const
type DataGroup = (typeof dataGroups)[number]
type Definition = {
  key: string
  name: string
  href: string
  group: DataGroup
  parse: (value: unknown) => unknown
  required?: string[]
  migrate?: (value: Record<string, unknown>) => Record<string, unknown>
}

const [read, write, teach, play] = dataGroups

// These are the app's local data stores. Feature owners also validate and load
// each payload when their own route opens, including legacy default fields.
export const dataStores: Definition[] = [
  {
    key: LIBRARY_STORAGE_KEY,
    name: 'Dấu trang và cỡ chữ',
    href: '/saved',
    group: read,
    parse: parseLibrary,
    required: ['saved', 'progress', 'fontSize'],
    migrate: value => {
      // Early libraries stored either line of a passage. Both IDs point to the
      // same bookmark, but unknown IDs must still fail lossless validation.
      if (!Array.isArray(value.saved)) return value
      const passages = new Set<number>()
      for (const id of value.saved) {
        const passage = typeof id === 'number' ? canonicalSavedId(id) : null
        if (passage === null) return value
        passages.add(passage)
      }
      return { ...value, saved: [...passages] }
    },
  },
  {
    key: READING_ROOM_KEY,
    name: 'Phòng đọc',
    href: '/reading-room',
    group: read,
    parse: parseReadingRoom,
  },
  { key: ATLAS_KEY, name: 'Bản đồ truyện Kiều', href: '/atlas', group: read, parse: parseAtlas },
  {
    key: SHELF_KEY,
    name: 'Bàn tra cứu Kiều',
    href: '/research',
    group: read,
    parse: parseEvidence,
  },
  {
    key: EXPLANATION_NOTEBOOK_KEY,
    name: 'Sổ ôn diễn nghĩa',
    href: '/explanations',
    group: read,
    parse: parseExplanationNotebook,
  },
  {
    key: COMPARISON_KEY,
    name: 'Đối chiếu chú giải',
    href: '/explanations',
    group: read,
    parse: parseComparison,
  },
  {
    key: MARGIN_KEY,
    name: 'Sổ chú giải Kiều',
    href: '/marginalia',
    group: read,
    parse: parseNotebook,
  },
  {
    key: TIME_KEY,
    name: 'Thời gian tự sự',
    href: '/narrative-time',
    group: read,
    parse: parseTimeline,
  },
  { key: WEB_KEY, name: 'Mạng nhân vật', href: '/character-web', group: read, parse: parseWeb },
  { key: MOTIF_KEY, name: 'Sổ mô-típ Kiều', href: '/motifs', group: read, parse: parseMotifs },
  { key: PROSODY_KEY, name: 'Ghim thi luật', href: '/prosody', group: read, parse: parsePins },
  { key: LEXICON_KEY, name: 'Sổ tay từ Kiều', href: '/lexicon', group: read, parse: parseLexicon },
  { key: PLAN_KEY, name: 'Lịch đọc Kiều', href: '/reading-plan', group: read, parse: parsePlans },
  {
    key: CITATION_KEY,
    name: 'Sổ trích dẫn',
    href: '/citations',
    group: write,
    parse: parseCitations,
  },
  {
    key: DIALOGUE_KEY,
    name: 'Sổ lời thoại',
    href: '/dialogue',
    group: write,
    parse: parseDialogue,
  },
  {
    key: ANTHOLOGY_KEY,
    name: 'Tuyển tập của tôi',
    href: '/anthologies',
    group: write,
    parse: parseAnthologies,
  },
  {
    key: BIBLIOGRAPHY_KEY,
    name: 'Tủ sách tham khảo',
    href: '/sources',
    group: write,
    parse: parseBibliography,
  },
  { key: ESSAY_KEY, name: 'Bàn lập luận Kiều', href: '/essay', group: write, parse: parseEssays },
  {
    key: COLLATION_KEY,
    name: 'Bàn đối chiếu dị bản',
    href: '/collation',
    group: write,
    parse: parseCollation,
  },
  {
    key: TRANSLATION_KEY,
    name: 'Xưởng đối dịch Kiều',
    href: '/translation',
    group: write,
    parse: parseTranslations,
  },
  {
    key: WORKSHOP_KEY,
    name: 'Sổ viết lục bát',
    href: '/workshop',
    group: write,
    parse: parseWorkshop,
  },
  {
    key: POETRY_KEY,
    name: 'Xưởng Lẩy Kiều',
    href: '/lay-kieu/workshop',
    group: write,
    parse: parseWorkshopState,
  },
  {
    key: ERASURE_KEY,
    name: 'Xưởng thơ lược chữ',
    href: '/erasure',
    group: write,
    parse: parseErasure,
  },
  {
    key: STUDY_PATH_KEY,
    name: 'Lộ trình học',
    href: '/study-path',
    group: teach,
    parse: parsePathBook,
  },
  {
    key: RECITATION_KEY,
    name: 'Sân tập ngâm Kiều',
    href: '/recitation',
    group: teach,
    parse: parseRecitation,
  },
  {
    key: CIRCLE_KEY,
    name: 'Vòng đọc Kiều',
    href: '/reading-circle',
    group: teach,
    parse: parseCircle,
  },
  {
    key: RUBRIC_KEY,
    name: 'Bảng tiêu chí đọc Kiều',
    href: '/rubrics',
    group: teach,
    parse: parseRubrics,
  },
  {
    key: ADAPTATION_KEY,
    name: 'Xưởng chuyển thể',
    href: '/adaptation',
    group: teach,
    parse: parseAdaptations,
  },
  { key: CLOZE_KEY, name: 'Xưởng điền khuyết', href: '/cloze', group: teach, parse: parseDraft },
  {
    key: CREATOR_KEY,
    name: 'Bản soạn ô chữ',
    href: '/crosswords',
    group: teach,
    parse: parsePuzzle,
  },
  {
    key: PLAYER_KEY,
    name: 'Tiến độ giải ô chữ',
    href: '/crosswords',
    group: play,
    parse: parsePlayer,
  },
  {
    key: GAME_STORAGE_KEY,
    name: 'Trò chơi và sổ lỗi',
    href: '/play',
    group: play,
    parse: parseGameProgress,
    required: ['xp', 'sessions', 'correct', 'dates'],
  },
  {
    key: ADVENTURE_STORAGE_KEY,
    name: 'Vườn tri âm',
    href: '/play/adventure',
    group: play,
    parse: parseAdventure,
    migrate: value => {
      // Keep the raw fields for lossless validation. Only an expired habit pin
      // that the adventure parser itself cleared may change.
      if (value.pinnedAchievement === 'habit' && parseAdventure(value)?.pinnedAchievement === null)
        return { ...value, pinnedAchievement: null }
      return value
    },
  },
  {
    key: ARENA_STORAGE_KEY,
    name: 'Đấu trường',
    href: '/play/arena',
    group: play,
    parse: parseArena,
  },
  {
    key: EXPEDITIONS_STORAGE_KEY,
    name: 'Chuyến khảo cứu',
    href: '/play/expeditions',
    group: play,
    parse: parseExpeditions,
  },
  {
    key: STUDIO_STORAGE_KEY,
    name: 'Xưởng thẻ nhớ',
    href: '/play/studio',
    group: play,
    parse: parseStudioState,
  },
]
export const storeByKey = new Map(dataStores.map(store => [store.key, store]))
