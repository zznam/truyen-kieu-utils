import type { Lesson } from './crossword'

export const starterLesson: Lesson = {
  version: 1,
  title: 'Từ cõi người đến phương trời',
  entries: [
    {
      id: 'w1',
      line: 1,
      first: 3,
      last: 5,
      clue: 'Ba tiếng cuối câu mở đầu gọi thế giới nơi con người sống.',
      place: { row: 3, col: 2, dir: 'across' },
    },
    {
      id: 'w2',
      line: 162,
      first: 0,
      last: 2,
      clue: 'Trong buổi gặp Kim Trọng, vế nào sóng đôi với “kẻ thiên tài”?',
      place: { row: 3, col: 3, dir: 'down' },
    },
    {
      id: 'w3',
      line: 1068,
      first: 2,
      last: 5,
      clue: 'Thành ngữ bốn tiếng mượn hình ảnh đất nước và bầu trời để ngợi ca nhan sắc.',
      place: { row: 5, col: 3, dir: 'across' },
    },
    {
      id: 'w4',
      line: 2251,
      first: 4,
      last: 5,
      clue: 'Hai tiếng chỉ nơi xa mà ánh mắt người ở lại dõi theo trong câu thơ có chữ “đăm đăm”.',
      place: { row: 4, col: 6, dir: 'down' },
    },
  ],
}
