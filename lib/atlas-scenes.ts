// These are editorial waypoints in the imported edition, not canonical chapter boundaries.
export const people = {
  kieu: 'Thúy Kiều',
  van: 'Thúy Vân',
  quan: 'Vương Quan',
  ong: 'Vương ông',
  dam: 'Đạm Tiên',
  kim: 'Kim Trọng',
  thuc: 'Thúc Sinh',
  hoan: 'Hoạn Thư',
  giac: 'Giác Duyên',
  tu: 'Từ Hải',
} as const
export const motifs = {
  home: 'Gia đình',
  meeting: 'Gặp gỡ',
  vow: 'Lời hẹn',
  choice: 'Lựa chọn',
  separation: 'Chia xa',
  shelter: 'Nương tựa',
  gratitude: 'Ân nghĩa',
  music: 'Tiếng đàn',
} as const
export const acts = ['Cửa nhà và cuộc gặp', 'Những bước lưu lạc', 'Ngày trở về'] as const
export type Person = keyof typeof people
export type Motif = keyof typeof motifs
export type Scene = {
  id: number
  end: number
  act: 0 | 1 | 2
  title: string
  summary: string
  question: string
  cast: Person[]
  motifs: Motif[]
}

export const scenes: Scene[] = [
  {
    id: 11,
    end: 18,
    act: 0,
    title: 'Ba chị em họ Vương',
    summary: 'Người kể giới thiệu Vương Quan, rồi đến hai chị em Thúy Kiều và Thúy Vân.',
    question:
      'Vì sao sau khi nói “một người một vẻ”, người kể lại đặt cả hai chị em vào cùng một câu?',
    cast: ['kieu', 'van', 'quan', 'ong'],
    motifs: ['home'],
  },
  {
    id: 55,
    end: 66,
    act: 0,
    title: 'Nấm mộ bên đường',
    summary: 'Từ ngọn cỏ trên nấm đất, một câu hỏi mở ra chuyện Đạm Tiên qua lời Vương Quan.',
    question: 'Tìm một từ tả cảnh làm bước chuyển từ cảnh thanh minh sang chuyện đời Đạm Tiên.',
    cast: ['kieu', 'quan', 'dam'],
    motifs: ['meeting', 'separation'],
  },
  {
    id: 140,
    end: 149,
    act: 0,
    title: 'Khách xuống ngựa',
    summary:
      'Vương Quan ra chào người quen. Hai chị em nép dưới hoa, rồi người kể mới xướng tên Kim Trọng.',
    question: 'Trật tự cử chỉ, ánh nhìn và lời giới thiệu làm chậm cuộc gặp như thế nào?',
    cast: ['kieu', 'van', 'quan', 'kim'],
    motifs: ['meeting'],
  },
  {
    id: 446,
    end: 451,
    act: 0,
    title: 'Lời thề dưới trăng',
    summary:
      'Kim và Kiều cùng thảo lời thề. Mái tóc chia đôi và vầng trăng cùng chứng cho lời hẹn.',
    question: 'Chọn một vật trong đoạn và giải thích vật ấy khiến lời hứa trở nên cụ thể ra sao.',
    cast: ['kieu', 'kim'],
    motifs: ['vow', 'choice'],
  },
  {
    id: 600,
    end: 609,
    act: 1,
    title: 'Giữa tình và hiếu',
    summary:
      'Trước tai biến của gia đình, Kiều cân nhắc lời thề và ơn sinh thành rồi ngỏ ý bán mình chuộc cha.',
    question: 'Lời kể chuyển thành lời quyết định của Kiều ở dòng nào?',
    cast: ['kieu', 'ong'],
    motifs: ['home', 'choice', 'vow'],
  },
  {
    id: 726,
    end: 739,
    act: 1,
    title: 'Cậy em chịu lời',
    summary:
      'Kiều nhờ Vân nối duyên với chàng Kim. Kỉ vật đặt trong tay em vẫn được gọi là của chung.',
    question: 'Đọc cạnh nhau tiếng “cậy” và cụm “của chung”. Chúng cho thấy điều gì khó trao đi?',
    cast: ['kieu', 'van', 'kim'],
    motifs: ['home', 'vow', 'separation'],
  },
  {
    id: 1036,
    end: 1049,
    act: 1,
    title: 'Trước lầu Ngưng Bích',
    summary:
      'Giữa khoảng trời rộng, nỗi nhớ của Kiều hướng về người dưới trăng rồi về người tựa cửa.',
    question: 'Hai hình ảnh gợi hai nỗi nhớ khác nhau thế nào?',
    cast: ['kieu', 'kim', 'ong'],
    motifs: ['home', 'separation', 'vow'],
  },
  {
    id: 1278,
    end: 1285,
    act: 1,
    title: 'Thiếp hồng của khách họ Thúc',
    summary: 'Người khách họ Thúc nghe danh Kiều, gửi thiếp đến rồi gặp mặt nàng ở Lâm Tri.',
    question:
      'Những chi tiết nào thuộc về lai lịch người khách, những chi tiết nào dẫn vào cuộc gặp?',
    cast: ['kieu', 'thuc'],
    motifs: ['meeting'],
  },
  {
    id: 1520,
    end: 1529,
    act: 1,
    title: 'Một vầng trăng chia đôi',
    summary:
      'Lời hẹn ngày gặp lại nối sang cảnh Thúc Sinh lên ngựa. Một vầng trăng soi cả người ở lẫn người đi.',
    question: 'Hai vế “người về” và “kẻ đi” ứng với hai nửa vầng trăng thế nào?',
    cast: ['kieu', 'thuc'],
    motifs: ['separation', 'vow'],
  },
  {
    id: 1532,
    end: 1541,
    act: 1,
    title: 'Tin đến nhà họ Hoạn',
    summary:
      'Hoạn Thư nghe tin từ ngoài, còn trong nhà lại bặt tin. Lời kể diễn tả cơn ghen bị nén xuống.',
    question: 'Cặp ý “miệng người” và “tin nhà” tạo ra sự chênh lệch thông tin nào?',
    cast: ['hoan', 'thuc'],
    motifs: ['home', 'separation'],
  },
  {
    id: 2038,
    end: 2045,
    act: 1,
    title: 'Cửa am Chiêu Ẩn',
    summary: 'Kiều gõ cửa am. Giác Duyên mời vào và hỏi chuyện người khách áo nâu.',
    question:
      'Động từ nào cho thấy lòng hiếu khách trước khi Giác Duyên biết rõ lai lịch người đến?',
    cast: ['kieu', 'giac'],
    motifs: ['meeting', 'shelter'],
  },
  {
    id: 2168,
    end: 2181,
    act: 1,
    title: 'Người khách biên đình',
    summary: 'Sau bức chân dung Từ Hải, người kể đưa hai nhân vật đến khoảnh khắc nhìn nhau.',
    question: 'Lời kể chuyển từ dáng vóc Từ Hải sang sự đồng điệu của hai người ở đâu?',
    cast: ['kieu', 'tu'],
    motifs: ['meeting'],
  },
  {
    id: 2318,
    end: 2335,
    act: 1,
    title: 'Mời người cũ giữa trung quân',
    summary: 'Từ Hải trao quyền xử việc cho Kiều. Nàng mời Thúc Sinh đến để tạ nghĩa cũ.',
    question:
      'So sánh lời Từ Hải trao quyền và lời Kiều chào người cũ. Ai đang quyết định điều gì?',
    cast: ['kieu', 'tu', 'thuc'],
    motifs: ['choice', 'gratitude'],
  },
  {
    id: 2358,
    end: 2381,
    act: 1,
    title: 'Lời thưa của Hoạn Thư',
    summary:
      'Trước lời trách của Kiều, Hoạn Thư giãi bày. Kiều cân nhắc cách ứng xử sau khi nghe lời ấy.',
    question:
      'Hoạn Thư dùng việc riêng nào để xin Kiều xét lại, ngoài lời nói về thói ghen thường tình?',
    cast: ['kieu', 'hoan'],
    motifs: ['choice', 'gratitude'],
  },
  {
    id: 2698,
    end: 2713,
    act: 1,
    title: 'Đợi ở sông Tiền Đường',
    summary:
      'Giác Duyên cho chuẩn bị thuyền lưới bên sông. Khi ngư ông vớt được người, sư nhận ra Kiều.',
    question: 'Tìm các việc làm cụ thể cho thấy cuộc cứu người đã được chuẩn bị từ trước.',
    cast: ['kieu', 'giac'],
    motifs: ['shelter', 'gratitude'],
  },
  {
    id: 3022,
    end: 3037,
    act: 2,
    title: 'Nắm tay sau mười lăm năm',
    summary:
      'Trong buổi đoàn viên, cha mẹ cầm tay con, hai em hỏi han. Cả nhà lạy tạ trước Phật đài.',
    question: 'Chọn hai cử chỉ đoàn tụ và chỉ ra cảm xúc riêng của từng cử chỉ.',
    cast: ['kieu', 'ong', 'van', 'quan', 'kim'],
    motifs: ['home', 'meeting', 'gratitude'],
  },
  {
    id: 3210,
    end: 3227,
    act: 2,
    title: 'Cuốn dây đàn',
    summary:
      'Kim hỏi vì sao khúc đàn nay đổi khác. Kiều nói lời giã đàn, rồi câu chuyện chuyển sang nếp sống cầm thơ.',
    question:
      'Đặt lời hỏi về khúc đàn cạnh hình ảnh “cuốn dây”. Mỗi người nhìn tiếng đàn như thế nào?',
    cast: ['kieu', 'kim'],
    motifs: ['music', 'choice', 'vow'],
  },
]
