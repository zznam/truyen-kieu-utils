import { excerpt } from './reading-room'
import { EDITION, levelLabels, levels, type Issued } from './exit-ticket'

function html(text: string) {
  return text.replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
  )
}

// The same standalone form is previewed in the desk and opened directly without a network.
const pupilScript = `
const form = document.querySelector('form');
const status = document.querySelector('[role="status"]');
function newCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
}
let submissionId = newCode();
form.addEventListener('input', e => {
  if (e.target.setCustomValidity) e.target.setCustomValidity('');
  status.textContent = '';
});
form.addEventListener('submit', e => {
  e.preventDefault();
  const data = new FormData(form);
  const answers = [];
  for (let i = 0; i < Number(form.dataset.prompts); i++) {
    const field = form.elements.namedItem('answer-' + i);
    if (!field.value.trim()) {
      field.setCustomValidity('Hãy viết một ý trả lời.');
      field.reportValidity();
      return;
    }
    answers.push({ line: Number(data.get('line-' + i)), answer: field.value.trim(), level: data.get('level-' + i) });
  }
  const answer = {
    format: 'kieu-exit-return-v1', edition: form.dataset.edition,
    ticketId: form.dataset.ticket, issueId: form.dataset.issue, revision: Number(form.dataset.revision),
    submissionId, answers, design: JSON.parse(form.dataset.design), question: String(data.get('question')).trim()
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(answer, null, 2)], {type: 'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'phieu-cuoi-gio-' + answer.revision + '-' + submissionId.slice(0, 12) + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Đã tạo tệp trả lời. Hãy chuyển tệp JSON này cho giáo viên.';
});
document.querySelector('#next-pupil').addEventListener('click', () => {
  document.querySelector('#confirm-next').hidden = false;
  document.querySelector('#keep-writing').focus();
});
document.querySelector('#keep-writing').addEventListener('click', () => {
  document.querySelector('#confirm-next').hidden = true;
  document.querySelector('#next-pupil').focus();
});
document.querySelector('#start-new').addEventListener('click', () => {
  document.querySelector('#confirm-next').hidden = true;
  form.reset();
  for (const field of form.querySelectorAll('textarea')) field.setCustomValidity('');
  submissionId = newCode();
  status.textContent = 'Đã mở lượt trả lời mới.';
  form.querySelector('select').focus();
});`
export function pupilHandout(ticket: Issued) {
  const lines = excerpt(ticket.range)
  const title = html(ticket.title)
  const design = html(
    JSON.stringify({ title: ticket.title, range: ticket.range, prompts: ticket.prompts })
  )
  const lineOptions = lines
    .map(line => '<option value="' + line.id + '">Dòng ' + line.id + '</option>')
    .join('')
  const levelOptions = levels
    .map(level => '<option value="' + level + '">' + levelLabels[level] + '</option>')
    .join('')
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>*{box-sizing:border-box}body{margin:0 auto;padding:clamp(12px,3vw,28px);max-width:44rem;color:#1a3029;background:#fffdf7;font:1rem/1.55 system-ui,sans-serif;overflow-wrap:anywhere}h1,h2{font-family:Georgia,serif;line-height:1.25}blockquote{margin:1rem 0;padding:.4rem 1rem;border-inline-start:3px solid #736244;font:1.1rem/1.55 Georgia,serif}blockquote p{margin:.2rem 0}small{font:0.82rem system-ui;color:#444}fieldset{min-width:0;margin:1rem 0;border:1px solid #b3b8ae;border-radius:.4rem;padding:.75rem}legend{max-width:100%;font-weight:650}label{display:block;margin:.65rem 0}select,textarea,button{font:inherit;padding:.6rem;border:1px solid #7a837c;border-radius:.3rem}select,textarea{display:block;width:100%;background:white;color:#172d23}button{background:#214a39;color:white;cursor:pointer;margin:0 .3rem .4rem 0}button[type=button]{background:#fff;color:#214a39}textarea{min-height:4rem}</style></head><body>
<header><p>Phiếu ra khỏi lớp · Lần phát ${ticket.revision}</p><h1>${title}</h1><p>Trả lời từng câu và chọn mức hiểu của em. Hãy để trống tên và thông tin cá nhân.</p></header>
<main><h2>Đoạn thơ</h2><blockquote>${lines.map(l => '<p><small>' + l.id + '</small> ' + html(l.text) + '</p>').join('')}</blockquote><p>Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.</p>
<form data-design="${design}" data-edition="${EDITION}" data-ticket="${html(ticket.ticketId)}" data-issue="${html(ticket.issueId)}" data-revision="${ticket.revision}" data-prompts="${ticket.prompts.length}">
${ticket.prompts.map((p, i) => `<fieldset><legend>Câu ${i + 1}. ${html(p)}</legend><label>Dòng dẫn chứng<select name="line-${i}" required><option value="">Chọn dòng</option>${lineOptions}</select></label><label>Ý trả lời<textarea name="answer-${i}" maxlength="280" required></textarea></label><label>Em tự đánh giá<select name="level-${i}" required><option value="">Chọn mức hiểu</option>${levelOptions}</select></label></fieldset>`).join('')}
<label>Điều em muốn hỏi thêm (không bắt buộc)<textarea name="question" maxlength="200"></textarea></label>
<button type="submit">Tải phiếu trả lời</button><button type="button" id="next-pupil">Chuyển cho bạn tiếp theo</button>
<div id="confirm-next" hidden><p>Xóa phần đang viết và bắt đầu lượt trả lời mới?</p><button type="button" id="keep-writing">Giữ bài đang viết</button><button type="button" id="start-new">Bắt đầu lượt mới</button></div><p role="status"></p></form><noscript>Hãy bật JavaScript để lưu phiếu trả lời trên thiết bị này.</noscript></main><script>${pupilScript}</script></body></html>`
}
