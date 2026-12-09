'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { normalize } from '@/lib/kieu'

const tools = [
  [
    '/explanations',
    'Giải nghĩa Truyện Kiều',
    'Tra từ khó, đọc diễn nghĩa câu thơ và đối chiếu chú giải bản 1911.',
  ],
  [
    '/citations',
    'Sổ trích dẫn Kiều',
    'Ghép nhiều đoạn thơ, so bản chép và xuất trích dẫn có nguồn.',
  ],
  ['/dialogue', 'Sổ lời thoại Kiều', 'Gán lời thơ cho từng vai và ghi cách gán khác để đối chiếu.'],
  [
    '/data-center',
    'Kho dữ liệu của tôi',
    'Sao lưu và chọn công cụ cần khôi phục trên một trình duyệt khác.',
  ],
  ['/research', 'Bàn tra cứu Kiều', 'Đối chiếu từ ngữ và tìm dẫn chứng trong nguyên tác.'],
  [
    '/anthologies',
    'Tuyển tập của tôi',
    'Chọn đoạn thơ, xếp thứ tự và viết lời bình cho tuyển tập.',
  ],
  [
    '/workshop',
    'Sổ viết lục bát',
    'Viết câu thơ của riêng bạn rồi xem lại số tiếng, thanh và vần.',
  ],
  ['/classroom', 'Phiếu học Kiều', 'Soạn bài từ câu Kiều và in phiếu học kèm hướng dẫn chấm.'],
  [
    '/atlas',
    'Bản đồ truyện Kiều',
    'Theo dấu nhân vật qua từng cảnh, mở dần cốt truyện theo dòng đang đọc.',
  ],
  [
    '/translation',
    'Xưởng đối dịch Kiều',
    'Viết bản dịch cạnh nguyên tác và soát cách dùng từ qua từng dòng.',
  ],
  [
    '/recitation',
    'Sân tập ngâm Kiều',
    'Tập ngâm theo vai, đánh dấu chỗ lấy hơi và xem lại nhịp đọc.',
  ],
  [
    '/reading-circle',
    'Vòng đọc Kiều',
    'Cùng nhóm lên lịch đọc, chia lượt thảo luận và giữ biên bản.',
  ],
  [
    '/reading-plan',
    'Lịch đọc Kiều',
    'Chia đoạn truyện thành từng buổi và xếp lại lịch khi bỏ lỡ một ngày.',
  ],
  ['/marginalia', 'Sổ chú giải Kiều', 'Ghi bên từng cụm thơ và so sánh hai cách đọc.'],
  [
    '/collation',
    'Bàn đối chiếu dị bản',
    'Đặt các bản chép cạnh nguyên tác và ghi lại từng chỗ khác nhau.',
  ],
  [
    '/essay',
    'Bàn lập luận Kiều',
    'Xây dựng luận điểm, chọn dẫn chứng và viết thành bài nghị luận.',
  ],
  ['/prosody', 'Phòng khảo sát thi luật', 'Theo dõi vần, thanh và khuôn nhịp trong nguyên tác.'],
  ['/lexicon', 'Sổ tay từ Kiều', 'Lập mục từ, phân nghĩa và đối chiếu cách dùng qua câu thơ.'],
  [
    '/sources',
    'Tủ sách tham khảo',
    'Quản lý thư mục, đối chiếu ấn bản và lưu dẫn chứng từ tài liệu.',
  ],
  [
    '/study-path',
    'Lộ trình đọc một đoạn Kiều',
    'Xếp hoạt động theo đoạn thơ và chia sẻ trình tự học với bạn đọc.',
  ],
  [
    '/word-patterns',
    'Mẫu từ trong Kiều',
    'Tìm cụm từ lặp, khảo sát những tiếng thường đi cùng và so sánh hai đoạn thơ.',
  ],
  [
    '/rubrics',
    'Bảng tiêu chí đọc Kiều',
    'Lập thang đánh giá, đối chiếu hai lượt chấm và soạn phản hồi cho người học.',
  ],
  [
    '/adaptation',
    'Xưởng chuyển thể Kiều',
    'Chuyển đoạn thơ thành cảnh diễn với nhân vật, lời thoại và chỉ dẫn sân khấu.',
  ],
  ['/captions', 'Phụ đề ngâm Kiều', 'Căn thời gian câu thơ theo bản ngâm và xuất tệp phụ đề.'],
  ['/cloze', 'Xưởng điền khuyết Kiều', 'Chọn tiếng cần ẩn trong đoạn thơ để soạn bài tập cho lớp.'],
  [
    '/motifs',
    'Sổ mô-típ Kiều',
    'Lần theo một hình ảnh hoặc mô-típ qua nhiều đoạn và ghi lại sự biến đổi.',
  ],
  [
    '/jigsaw',
    'Lớp ghép mảnh Kiều',
    'Chia văn bản cho nhóm chuyên gia rồi ghép nhóm để cùng giải thích đoạn thơ.',
  ],
  [
    '/narrative-time',
    'Thời gian tự sự trong Kiều',
    'Đối chiếu thứ tự kể và thời điểm của những sự việc trong truyện.',
  ],
  [
    '/ebooks',
    'Ấn bản đọc ngoại tuyến',
    'Đóng toàn văn, dấu trang hoặc tuyển tập thành sách EPUB và HTML.',
  ],
  [
    '/character-web',
    'Mạng nhân vật Kiều',
    'Nối các nhân vật bằng dẫn chứng và tìm đường liên hệ giữa hai người.',
  ],
  [
    '/exit-tickets',
    'Phiếu ra khỏi lớp',
    'Thu phản hồi ẩn danh về đoạn thơ để chuẩn bị bài dạy tiếp theo.',
  ],
  [
    '/erasure',
    'Xưởng thơ lược chữ Kiều',
    'Tạo bài thơ mới bằng cách giữ lại những tiếng đã chọn trong nguyên tác.',
  ],
  [
    '/facsimiles',
    'Bàn đối chiếu ảnh bản Kiều',
    'Gắn vùng trên ảnh trang sách với những dòng thơ trong bản đang đọc.',
  ],
  ['/crosswords', 'Ô chữ Truyện Kiều', 'Soạn và giải ô chữ từ những tiếng có trong đoạn thơ.'],
  [
    '/peer-review',
    'Góp ý bài đọc ẩn danh',
    'Phân công bạn đọc góp ý, đối chiếu dẫn chứng và trả nhận xét cho người viết.',
  ],
]
const pathsByActivity = {
  'Đọc và tìm hiểu': [
    '/explanations',
    '/dialogue',
    '/research',
    '/atlas',
    '/marginalia',
    '/prosody',
    '/lexicon',
    '/sources',
    '/word-patterns',
    '/motifs',
    '/narrative-time',
    '/ebooks',
    '/character-web',
    '/facsimiles',
  ],
  'Viết và biên tập': [
    '/citations',
    '/workshop',
    '/translation',
    '/collation',
    '/essay',
    '/adaptation',
    '/erasure',
  ],
  'Chuẩn bị cho lớp': [
    '/classroom',
    '/anthologies',
    '/reading-circle',
    '/study-path',
    '/rubrics',
    '/cloze',
    '/jigsaw',
    '/exit-tickets',
    '/crosswords',
    '/peer-review',
  ],
  'Sao lưu và khôi phục': ['/data-center'],
  'Lập lịch và tập đọc': ['/reading-plan', '/recitation', '/captions'],
}
type Activity = keyof typeof pathsByActivity | ''
export function LearningDirectory() {
  const [activity, setActivity] = useState<Activity>('')
  const [query, setQuery] = useState('')
  const phrase = normalize(query.trim()).replace(/\s+/g, ' ')
  const visible = tools.filter(([href, name, description]) => {
    const text = normalize(name + ' ' + description)
    return (!activity || pathsByActivity[activity].includes(href)) && text.includes(phrase)
  })
  return (
    <section className="home-learning" id="cong-cu" aria-labelledby="learning-title">
      <h2 id="learning-title">Bàn học Kiều</h2>
      <div className="learning-filters">
        <label>
          Tìm công cụ
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Tên công cụ hoặc việc muốn làm"
          />
        </label>
        <label>
          Hoạt động
          <select value={activity} onChange={e => setActivity(e.target.value as Activity)}>
            <option value="">Tất cả hoạt động</option>
            {Object.keys(pathsByActivity).map(a => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        {(activity || query) && (
          <button
            className="text-button"
            onClick={() => {
              setQuery('')
              setActivity('')
            }}
          >
            Xóa bộ lọc
          </button>
        )}
      </div>
      <p className="muted small" role="status">
        {visible.length ? visible.length + ' công cụ' : 'Chưa tìm thấy công cụ phù hợp.'}
      </p>
      <div className="home-learning-grid">
        {visible.map(([href, name, description]) => (
          <Link href={href} key={href} className="home-learning-link">
            <h3>
              {name} <ArrowUpRight size={16} aria-hidden="true" />
            </h3>
            <p>{description}</p>
          </Link>
        ))}
      </div>
    </section>
  )
}
