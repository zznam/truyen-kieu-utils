import { normalize } from './kieu'

export const activities = [
  'Đọc và tìm hiểu',
  'Viết và biên tập',
  'Chuẩn bị cho lớp',
  'Sao lưu và khôi phục',
  'Lập lịch và tập đọc',
] as const
export type Activity = (typeof activities)[number]

export type Destination = { href: string; name: string; description: string; keywords?: string }
export type StudyTool = Destination & { activity: Activity }

export const studyTools: StudyTool[] = [
  {
    href: '/explanations',
    name: 'Giải nghĩa Truyện Kiều',
    description: 'Tra từ khó, đọc diễn nghĩa câu thơ và đối chiếu chú giải bản 1911.',
    activity: 'Đọc và tìm hiểu',
    keywords: 'nghĩa chú thích từ điển',
  },
  {
    href: '/dialogue',
    name: 'Sổ lời thoại Kiều',
    description: 'Gán lời thơ cho từng vai và ghi cách gán khác để đối chiếu.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/research',
    name: 'Bàn tra cứu Kiều',
    description: 'Đối chiếu từ ngữ và tìm dẫn chứng trong nguyên tác.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/atlas',
    name: 'Bản đồ truyện Kiều',
    description: 'Theo dấu nhân vật qua từng cảnh, mở dần cốt truyện theo dòng đang đọc.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/marginalia',
    name: 'Sổ chú giải Kiều',
    description: 'Ghi bên từng cụm thơ và so sánh hai cách đọc.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/prosody',
    name: 'Phòng khảo sát thi luật',
    description: 'Theo dõi vần, thanh và khuôn nhịp trong nguyên tác.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/lexicon',
    name: 'Sổ tay từ Kiều',
    description: 'Lập mục từ, phân nghĩa và đối chiếu cách dùng qua câu thơ.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/sources',
    name: 'Tủ sách tham khảo',
    description: 'Quản lý thư mục, đối chiếu ấn bản và lưu dẫn chứng từ tài liệu.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/word-patterns',
    name: 'Mẫu từ trong Kiều',
    description: 'Tìm cụm từ lặp, khảo sát những tiếng thường đi cùng và so sánh hai đoạn thơ.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/motifs',
    name: 'Sổ mô-típ Kiều',
    description: 'Lần theo một hình ảnh hoặc mô-típ qua nhiều đoạn và ghi lại sự biến đổi.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/narrative-time',
    name: 'Thời gian tự sự trong Kiều',
    description: 'Đối chiếu thứ tự kể và thời điểm của những sự việc trong truyện.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/ebooks',
    name: 'Ấn bản đọc ngoại tuyến',
    description: 'Đóng toàn văn, dấu trang hoặc tuyển tập thành sách EPUB và HTML.',
    activity: 'Đọc và tìm hiểu',
    keywords: 'sách điện tử offline đọc tải về',
  },
  {
    href: '/character-web',
    name: 'Mạng nhân vật Kiều',
    description: 'Nối các nhân vật bằng dẫn chứng và tìm đường liên hệ giữa hai người.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/facsimiles',
    name: 'Bàn đối chiếu ảnh bản Kiều',
    description: 'Gắn vùng trên ảnh trang sách với những dòng thơ trong bản đang đọc.',
    activity: 'Đọc và tìm hiểu',
  },
  {
    href: '/citations',
    name: 'Sổ trích dẫn Kiều',
    description: 'Ghép nhiều đoạn thơ, so bản chép và xuất trích dẫn có nguồn.',
    activity: 'Viết và biên tập',
    keywords: 'nguồn trích thơ',
  },
  {
    href: '/workshop',
    name: 'Sổ viết lục bát',
    description: 'Viết câu thơ của riêng bạn rồi xem lại số tiếng, thanh và vần.',
    activity: 'Viết và biên tập',
  },
  {
    href: '/translation',
    name: 'Xưởng đối dịch Kiều',
    description: 'Viết bản dịch cạnh nguyên tác và soát cách dùng từ qua từng dòng.',
    activity: 'Viết và biên tập',
    keywords: 'song ngữ',
  },
  {
    href: '/collation',
    name: 'Bàn đối chiếu dị bản',
    description: 'Đặt các bản chép cạnh nguyên tác và ghi lại từng chỗ khác nhau.',
    activity: 'Viết và biên tập',
    keywords: 'so sánh văn bản',
  },
  {
    href: '/essay',
    name: 'Bàn lập luận Kiều',
    description: 'Xây dựng luận điểm, chọn dẫn chứng và viết thành bài nghị luận.',
    activity: 'Viết và biên tập',
  },
  {
    href: '/adaptation',
    name: 'Xưởng chuyển thể Kiều',
    description: 'Chuyển đoạn thơ thành cảnh diễn với nhân vật, lời thoại và chỉ dẫn sân khấu.',
    activity: 'Viết và biên tập',
  },
  {
    href: '/erasure',
    name: 'Xưởng thơ lược chữ Kiều',
    description: 'Tạo bài thơ mới bằng cách giữ lại những tiếng đã chọn trong nguyên tác.',
    activity: 'Viết và biên tập',
  },
  {
    href: '/classroom',
    name: 'Phiếu học Kiều',
    description: 'Soạn bài từ câu Kiều và in phiếu học kèm hướng dẫn chấm.',
    activity: 'Chuẩn bị cho lớp',
    keywords: 'giáo viên đề bài đáp án',
  },
  {
    href: '/anthologies',
    name: 'Tuyển tập của tôi',
    description: 'Chọn đoạn thơ, xếp thứ tự và viết lời bình cho tuyển tập.',
    activity: 'Chuẩn bị cho lớp',
  },
  {
    href: '/reading-circle',
    name: 'Vòng đọc Kiều',
    description: 'Cùng nhóm lên lịch đọc, chia lượt thảo luận và giữ biên bản.',
    activity: 'Chuẩn bị cho lớp',
  },
  {
    href: '/study-path',
    name: 'Lộ trình đọc một đoạn Kiều',
    description: 'Xếp hoạt động theo đoạn thơ và chia sẻ trình tự học với bạn đọc.',
    activity: 'Chuẩn bị cho lớp',
  },
  {
    href: '/rubrics',
    name: 'Bảng tiêu chí đọc Kiều',
    description: 'Lập thang đánh giá, đối chiếu hai lượt chấm và soạn phản hồi cho người học.',
    activity: 'Chuẩn bị cho lớp',
  },
  {
    href: '/cloze',
    name: 'Xưởng điền khuyết Kiều',
    description: 'Chọn tiếng cần ẩn trong đoạn thơ để soạn bài tập cho lớp.',
    activity: 'Chuẩn bị cho lớp',
  },
  {
    href: '/jigsaw',
    name: 'Lớp ghép mảnh Kiều',
    description: 'Chia văn bản cho nhóm chuyên gia rồi ghép nhóm để cùng giải thích đoạn thơ.',
    activity: 'Chuẩn bị cho lớp',
  },
  {
    href: '/exit-tickets',
    name: 'Phiếu ra khỏi lớp',
    description: 'Thu phản hồi ẩn danh về đoạn thơ để chuẩn bị bài dạy tiếp theo.',
    activity: 'Chuẩn bị cho lớp',
  },
  {
    href: '/crosswords',
    name: 'Ô chữ Truyện Kiều',
    description: 'Soạn và giải ô chữ từ những tiếng có trong đoạn thơ.',
    activity: 'Chuẩn bị cho lớp',
    keywords: 'trò chơi',
  },
  {
    href: '/peer-review',
    name: 'Góp ý bài đọc ẩn danh',
    description: 'Phân công bạn đọc góp ý, đối chiếu dẫn chứng và trả nhận xét cho người viết.',
    activity: 'Chuẩn bị cho lớp',
  },
  {
    href: '/data-center',
    name: 'Kho dữ liệu của tôi',
    description: 'Sao lưu và chọn công cụ cần khôi phục trên một trình duyệt khác.',
    activity: 'Sao lưu và khôi phục',
    keywords: 'backup phục hồi dữ liệu',
  },
  {
    href: '/reading-plan',
    name: 'Lịch đọc Kiều',
    description: 'Chia đoạn truyện thành từng buổi và xếp lại lịch khi bỏ lỡ một ngày.',
    activity: 'Lập lịch và tập đọc',
    keywords: 'kế hoạch đọc',
  },
  {
    href: '/recitation',
    name: 'Sân tập ngâm Kiều',
    description: 'Tập ngâm theo vai, đánh dấu chỗ lấy hơi và xem lại nhịp đọc.',
    activity: 'Lập lịch và tập đọc',
    keywords: 'đọc diễn cảm',
  },
  {
    href: '/captions',
    name: 'Phụ đề ngâm Kiều',
    description: 'Căn thời gian câu thơ theo bản ngâm và xuất tệp phụ đề.',
    activity: 'Lập lịch và tập đọc',
  },
]

function searchableWords(text: string) {
  return normalize(text)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

// Short phrases match even when the reader types the words in another order.
// Prefer the displayed title over a mention in another tool's description.
export function findDestinations<T extends Destination>(items: T[], query: string): T[] {
  if (!query.trim()) return items
  const phrase = searchableWords(query)
  if (!phrase) return []
  const tokens = phrase.split(' ')
  const matches = []
  for (const item of items) {
    const title = searchableWords(item.name)
    const text = title + ' ' + searchableWords(item.description + ' ' + (item.keywords ?? ''))
    // In "dị bản", the first word should not match "dịch" in "bản dịch".
    if (!text.includes(phrase)) {
      const words = new Set(text.split(' '))
      if (!tokens.every(token => words.has(token))) continue
    }
    // After folding accents, “thơ” also matches the start of “thời”.
    // Prefer whole words and still accept a partially typed tool name.
    let rank = 5
    if (title === phrase) rank = 0
    else if ((' ' + title + ' ').includes(' ' + phrase + ' ')) rank = 1
    else if (title.startsWith(phrase)) rank = 2
    else if (title.includes(phrase)) rank = 3
    else if (tokens.every(token => title.includes(token))) rank = 4
    matches.push({ item, rank })
  }
  return matches.sort((a, b) => a.rank - b.rank).map(match => match.item)
}
