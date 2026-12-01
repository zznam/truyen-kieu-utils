import { excerpt } from './reading-room'
import { publicBriefSchema, type PublicBrief } from './peer-review'

function esc(s: string) {
  return s.replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
  )
}
function textField(name: string, label: string, max: number, required = true) {
  return (
    '<label>' +
    label +
    '<textarea name="' +
    name +
    '" maxlength="' +
    max +
    '" ' +
    (required ? 'required' : '') +
    '></textarea></label>'
  )
}
const handler = `
const form = document.querySelector('form');
const brief = JSON.parse(form.dataset.brief);
form.addEventListener('input', event => {
  if (event.target.setCustomValidity) event.target.setCustomValidity('');
  document.querySelector('[role="status"]').textContent = '';
});
form.addEventListener('submit', event => {
  event.preventDefault();
  for (const field of form.querySelectorAll('textarea[required]')) {
    if (!field.value.trim()) {
      field.setCustomValidity('Hãy viết nội dung trước khi tải tệp.');
      field.reportValidity();
      return;
    }
  }
  const data = new FormData(form);
  const line = Number(data.get('line'));
  const value = name => String(data.get(name)).trim();
  const writing = brief.kind === 'kieu-peer-write-v1';
  const file = writing
    ? {format:'kieu-peer-reading-v1',brief,reading:{line,body:value('body')}}
    : {format:'kieu-peer-feedback-v1',brief,feedback:{line,strength:value('strength'),suggestion:value('suggestion'),question:value('question')}};
  const url = URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}));
  const link = document.createElement('a');
  link.href=url;
  link.download=(writing ? 'bai-doc-' : 'gop-y-') + brief.token.slice(0,12) + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  document.querySelector('[role="status"]').textContent = 'Đã tạo tệp JSON. Hãy chuyển tệp cho giáo viên.';
});`

export function studentForm(input: PublicBrief) {
  // Project through the public schema before embedding the packet in a student file.
  const brief = publicBriefSchema.parse(input)
  const writing = brief.kind === 'kieu-peer-write-v1'
  const title = writing ? 'Viết bài đọc ngắn' : 'Góp ý cho một bài đọc'
  const lines = excerpt(brief.range)
  const source = lines.map(l => '<p><small>' + l.id + '</small> ' + esc(l.text) + '</p>').join('')
  const focus =
    brief.kind === 'kieu-peer-review-v1'
      ? '<h2>Bài đọc được giao</h2><p>Dẫn dòng ' +
        brief.reading.line +
        '</p><blockquote>' +
        esc(brief.reading.body) +
        '</blockquote>'
      : ''
  const fields = writing
    ? textField('body', 'Cách hiểu của em', 500)
    : textField('strength', 'Điểm thuyết phục trong cách đọc', 240) +
      textField('suggestion', 'Một gợi ý sửa cụ thể', 240) +
      textField('question', 'Điều muốn hỏi người viết (không bắt buộc)', 160, false)
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>*{box-sizing:border-box}body{margin:0 auto;padding:clamp(12px,4vw,32px);max-width:46rem;color:#19342b;background:#fffdf7;font:1rem/1.6 system-ui,sans-serif;overflow-wrap:anywhere}h1,h2{font-family:Georgia,serif;line-height:1.2}blockquote{margin:1rem 0;padding:.5rem 1rem;border-inline-start:3px solid #926c47;font:1.1rem/1.6 Georgia,serif;white-space:pre-wrap}blockquote p{margin:.15rem 0}small{font:.8rem system-ui}label,textarea,select{display:block;width:100%;margin:.4rem 0}label{margin-bottom:1rem}select,textarea,button{min-height:44px;font:inherit;padding:.5rem;border:1px solid #64766c;border-radius:.4rem}textarea{min-height:5rem}button{background:#244f3c;color:white}</style></head><body><main><h1>${title}</h1>
<p>Giữ ẩn danh khi viết. Tránh ghi tên, mã bút hoặc dấu hiệu nhận diện vào nội dung.</p>
<h2>Đề đọc</h2><p>${esc(brief.instruction)}</p><blockquote>${source}</blockquote><p>Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.</p>${focus}
<form data-brief="${esc(JSON.stringify(brief))}"><label>Dòng dẫn chứng<select name="line" required><option value="">Chọn dòng thơ</option>${lines.map(l => '<option value="' + l.id + '">Dòng ' + l.id + '</option>').join('')}</select></label>${fields}
<button type="submit">${writing ? 'Tải bài đọc của tôi' : 'Tải góp ý đã viết'}</button><p role="status"></p></form><noscript>Hãy bật JavaScript để tải bài viết thành tệp.</noscript></main><script>${handler}</script></body></html>`
}
