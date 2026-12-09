import { test, expect } from '@playwright/test'

const destinations = [
  ['/explanations', 'Giải nghĩa Truyện Kiều'],
  ['/research', 'Bàn tra cứu Kiều'],
  ['/anthologies', 'Tuyển tập của tôi'],
  ['/workshop', 'Sổ viết lục bát'],
  ['/classroom', 'Phiếu học Kiều'],
  ['/atlas', 'Bản đồ truyện Kiều'],
  ['/translation', 'Xưởng đối dịch Kiều'],
  ['/recitation', 'Sân tập ngâm Kiều'],
  ['/reading-circle', 'Vòng đọc Kiều'],
  ['/reading-plan', 'Lịch đọc Kiều'],
  ['/marginalia', 'Sổ chú giải Kiều'],
  ['/collation', 'Bàn đối chiếu dị bản'],
  ['/essay', 'Bàn lập luận Kiều'],
  ['/prosody', 'Phòng khảo sát thi luật'],
  ['/lexicon', 'Sổ tay từ Kiều'],
  ['/sources', 'Tủ sách tham khảo'],
  ['/study-path', 'Lộ trình đọc một đoạn Kiều'],
  ['/word-patterns', 'Mẫu từ trong Kiều'],
  ['/rubrics', 'Bảng tiêu chí đọc Kiều'],
  ['/adaptation', 'Xưởng chuyển thể Kiều'],
  ['/captions', 'Phụ đề ngâm Kiều'],
  ['/cloze', 'Xưởng điền khuyết Kiều'],
  ['/motifs', 'Sổ mô-típ Kiều'],
  ['/jigsaw', 'Lớp ghép mảnh Kiều'],
  ['/narrative-time', 'Thời gian tự sự trong Kiều'],
  ['/ebooks', 'Ấn bản đọc ngoại tuyến'],
  ['/character-web', 'Mạng nhân vật Kiều'],
  ['/exit-tickets', 'Phiếu ra khỏi lớp'],
  ['/erasure', 'Xưởng thơ lược chữ Kiều'],
  ['/facsimiles', 'Bàn đối chiếu ảnh bản Kiều'],
  ['/crosswords', 'Ô chữ Truyện Kiều'],
  ['/peer-review', 'Góp ý bài đọc ẩn danh'],
  ['/citations', 'Sổ trích dẫn Kiều'],
  ['/dialogue', 'Sổ lời thoại Kiều'],
  ['/data-center', 'Kho dữ liệu của tôi'],
]

// Small groups also exercise a cold local development server, which compiles routes on demand.
for (let start = 0; start < destinations.length; start += 7) {
  const group = destinations.slice(start, start + 7)
  for (const width of [320, 768, 1280]) {
    test(`home links from ${group[0][0]} through ${group[group.length - 1][0]} at ${width}px in dark mode`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 850 })
      const errors: string[] = []
      page.on('pageerror', e => errors.push(e.message))
      await page.goto('/')
      await page.getByRole('button', { name: 'Bật giao diện tối' }).click()
      for (const [path, name] of group) {
        const link = page.locator('#cong-cu').getByRole('link', { name: new RegExp(name) })
        await expect(link).toHaveAttribute('href', path)
        await link.click()
        await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
        await expect(page.locator('html')).toHaveClass(/dark/)
        await page.evaluate(() => document.fonts.ready)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width
        )
        await page.getByRole('contentinfo').getByRole('link', { name: 'Bàn học Kiều' }).click()
        await expect(page.locator('#cong-cu')).toBeInViewport()
      }
      expect(errors).toEqual([])
    })
  }
}

test('a reader bookmark supplies the same cited passage to an anthology and a classroom handout', async ({
  page,
}) => {
  await page.goto('/full?line=1')
  await page.getByRole('button', { name: 'Lưu đoạn dòng 1', exact: true }).click()
  await page.locator('.saved-link').click()
  await page.getByRole('link', { name: /Biên soạn tuyển tập/ }).click()
  await page.getByLabel('Tên tuyển tập mới').fill('Dẫn chứng cho lớp')
  await page.getByRole('button', { name: 'Tạo tuyển tập', exact: true }).click()
  await page.getByRole('button', { name: 'Thêm từ dấu trang (1)', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Đoạn dòng 1', exact: true })).toContainText(
    'Trăm năm'
  )
  await page.goto('/classroom')
  await page.getByLabel('Chỉ lấy từ dấu trang của tôi').check()
  await page.getByRole('button', { name: 'Tạo phiếu từ lựa chọn' }).click()
  const questions = page.locator('.classroom-paper li')
  await expect(questions).toHaveCount(1)
  await expect(questions.getByRole('link')).toHaveAttribute('href', '/full?line=1')
})

test('readers can narrow the learning directory by activity and Vietnamese search together', async ({
  page,
}) => {
  await page.goto('/#cong-cu')
  const directory = page.locator('#cong-cu')
  await directory.getByRole('combobox', { name: 'Hoạt động' }).selectOption('Viết và biên tập')
  await expect(directory.getByRole('link')).toHaveCount(7)
  await expect(directory.getByRole('link', { name: /Sổ trích dẫn Kiều/ })).toHaveAttribute(
    'href',
    '/citations'
  )
  await directory.getByRole('searchbox', { name: 'Tìm công cụ' }).fill('di ban')
  await expect(directory.getByRole('link')).toHaveAttribute('href', '/collation')
  await directory.getByRole('searchbox', { name: 'Tìm công cụ' }).fill('12345')
  await expect(directory.getByRole('status')).toContainText('Chưa tìm thấy')
  await directory.getByRole('button', { name: 'Xóa bộ lọc' }).click()
  await expect(directory.getByRole('link')).toHaveCount(destinations.length)
})

test('study tool handoffs carry the selected edition references', async ({ page }) => {
  await page.goto('/research?from=129&to=132')
  await expect(page.getByRole('link', { name: /Khảo sát các mẫu từ lặp/ })).toHaveAttribute(
    'href',
    '/word-patterns?from=129&to=132'
  )
  await page.goto('/classroom')
  await page.getByRole('button', { name: 'Hướng dẫn chấm' }).click()
  const question = page.locator('.classroom-paper li').first()
  const source = await question.getByRole('link', { name: /^Dòng / }).innerText()
  const [from, to] = source.replace('Dòng ', '').split('–')
  await expect(question.getByRole('link', { name: /Chấm bài theo tiêu chí/ })).toHaveAttribute(
    'href',
    '/rubrics?from=' + from + '&to=' + to
  )
  await page.goto('/reading-room?from=129&to=129')
  await page.getByText('Dùng đoạn dòng 129–129 cho hoạt động khác').click()
  for (const [name, route] of [
    ['Tra mẫu từ trong đoạn', 'word-patterns'],
    ['Đánh giá bài đọc về đoạn', 'rubrics'],
    ['Chuyển đoạn thành cảnh diễn', 'adaptation'],
    ['Căn phụ đề cho đoạn ngâm', 'captions'],
    ['Soạn bài điền khuyết từ đoạn', 'cloze'],
    ['Ghi mô-típ từ đoạn này', 'motifs'],
    ['Chia đoạn cho lớp ghép mảnh', 'jigsaw'],
    ['Đặt sự việc lên trục thời gian', 'narrative-time'],
    ['Đóng đoạn thành sách điện tử', 'ebooks'],
    ['Nối nhân vật bằng dẫn chứng trong đoạn', 'character-web'],
    ['Soạn phiếu ra khỏi lớp từ đoạn', 'exit-tickets'],
    ['Lược chữ thành bài thơ mới', 'erasure'],
    ['Đối chiếu đoạn với ảnh trang sách', 'facsimiles'],
    ['Soạn ô chữ từ đoạn thơ', 'crosswords'],
    ['Giao đoạn cho nhóm góp ý', 'peer-review'],
  ]) {
    await expect(page.getByRole('link', { name })).toHaveAttribute(
      'href',
      '/' + route + '?from=129&to=129'
    )
  }
})

test('an atlas scene, worksheet source and rehearsal range open the corresponding new tools', async ({
  page,
}) => {
  await page.goto('/atlas')
  const atlasLink = page.getByRole('link', { name: 'Ghi mô-típ của cảnh' }).first()
  const target = await atlasLink.getAttribute('href')
  expect(target).toMatch(/^\/motifs\?from=\d+&to=\d+$/)
  await expect(
    page.getByRole('link', { name: 'Khảo sát liên hệ nhân vật trong cảnh' }).first()
  ).toHaveAttribute('href', target!.replace('/motifs', '/character-web'))
  await atlasLink.click()
  await expect(page.getByRole('heading', { level: 1, name: 'Sổ mô-típ Kiều' })).toBeVisible()
  await page.goto('/classroom')
  await page.getByRole('button', { name: 'Hướng dẫn chấm' }).click()
  const firstQuestion = page.locator('.classroom-paper li').first()
  const rubricUrl = await firstQuestion
    .getByRole('link', { name: /Chấm bài theo tiêu chí/ })
    .getAttribute('href')
  await expect(firstQuestion.getByRole('link', { name: /Soạn bài điền khuyết/ })).toHaveAttribute(
    'href',
    rubricUrl!.replace('/rubrics', '/cloze')
  )
  await expect(firstQuestion.getByRole('link', { name: /Soạn phiếu ra khỏi lớp/ })).toHaveAttribute(
    'href',
    rubricUrl!.replace('/rubrics', '/exit-tickets')
  )
  await expect(firstQuestion.getByRole('link', { name: /Giao bài góp ý/ })).toHaveAttribute(
    'href',
    rubricUrl!.replace('/rubrics', '/peer-review')
  )
  await page.goto('/recitation?from=129&to=130')
  await expect(page.getByRole('link', { name: 'Soạn phụ đề cho đoạn đã chọn' })).toHaveAttribute(
    'href',
    '/captions?from=129&to=130'
  )
  await page.getByRole('spinbutton', { name: 'Đến dòng', exact: true }).fill('99999')
  await expect(page.getByRole('link', { name: 'Soạn phụ đề cho đoạn đã chọn' })).toHaveCount(0)
})
