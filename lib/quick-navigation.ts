import { normalize, verses } from './kieu'
import { findDestinations, studyTools, type Destination } from './study-tools'

const destinations: Destination[] = [
  {
    href: '/full',
    name: 'Đọc Truyện Kiều',
    description: 'Đọc tiếp, tra dòng hoặc tìm câu thơ trong toàn văn.',
  },
  {
    href: '/reading-room',
    name: 'Phòng đọc',
    description: 'Đọc thành tiếng, học thuộc và ghi chép theo đoạn.',
  },
  { href: '/saved', name: 'Đã lưu', description: 'Mở bộ sưu tập và chia sẻ dấu trang.' },
  { href: '/#cong-cu', name: 'Bàn học Kiều', description: 'Xem tất cả công cụ theo hoạt động.' },
  {
    href: '/#hom-nay',
    name: 'Mỗi ngày một câu Kiều',
    description: 'Xem đoạn thơ hôm nay và bảy ngày gần đây.',
  },
  { href: '/play', name: 'Chơi cùng Kiều', description: 'Thử tài qua các trò chơi và nhiệm vụ.' },
  { href: '/divination', name: 'Bói Kiều', description: 'Gieo một duyên thơ.' },
  { href: '/lay-kieu', name: 'Lẩy Kiều', description: 'Ghép câu theo vần và chủ đề.' },
  {
    href: '/lay-kieu/workshop',
    name: 'Xưởng Lẩy Kiều',
    description: 'Chỉnh sửa những cặp lục bát và mở bản nháp.',
  },
  { href: '/play/daily', name: 'Thử thách hôm nay', description: 'Trả lời năm câu hỏi mỗi ngày.' },
  {
    href: '/play/review',
    name: 'Ôn câu chưa nhớ',
    description: 'Mở sổ ôn những câu đã bỏ qua hoặc trả lời sai.',
    keywords: 'sổ lỗi',
  },
  {
    href: '/play/journey',
    name: 'Dấu chân cùng Kiều',
    description: 'Xem nhật ký và kết quả luyện tập.',
  },
  {
    href: '/play/adventure',
    name: 'Vườn tri âm',
    description: 'Theo dõi hành trình, thành tích và phần thưởng.',
  },
  {
    href: '/play/mastery',
    name: 'Ôn theo nhịp nhớ',
    description: 'Luyện lại những dòng thơ đã học theo lịch.',
  },
  { href: '/play/arcade', name: 'Mười cách thử tài', description: 'Thử các trò chơi với câu chữ.' },
  { href: '/play/studio', name: 'Tủ thẻ của bạn', description: 'Tạo thẻ ghi nhớ và tự ôn tập.' },
  {
    href: '/play/expeditions',
    name: 'Chuyến du hành',
    description: 'Chọn lộ trình và vượt qua từng chặng.',
  },
  { href: '/play/arena', name: 'Đấu trường câu chữ', description: 'Chọn vùng thơ và cách chơi.' },
  { href: '/about', name: 'Về dự án', description: 'Tìm hiểu về Truyện Kiều và bản văn.' },
  ...studyTools,
]

// Only an explicit choice opens a search URL. No query history is stored.
export function quickChoices(input: string): Destination[] {
  const query = input.trim()
  const number = normalize(query).match(/^(?:dong\s*|#)?(\d+)$/)
  if (number) {
    const verse = verses.find(item => item.id === Number(number[1]))
    if (!verse) return []
    return [
      { href: '/full?line=' + verse.id, name: 'Đến dòng ' + verse.id, description: verse.text },
    ]
  }
  if (!query) return destinations
  const matches = findDestinations(destinations, query)
  const search = {
    href: '/full?' + new URLSearchParams({ q: query }),
    name: 'Tìm trong bản văn',
    description: '“' + query + '”',
  }
  return [...matches, search]
}
