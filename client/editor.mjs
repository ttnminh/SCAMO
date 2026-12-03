import { button, element, mountReview } from './panel.mjs';
import { turnLimit } from './review.mjs';

export function mountEditor(root, review, fixtures) {
  const rows = element('div');
  const controls = element('div');
  const result = element('section');
  const add = button('Thêm tin nhắn', () => addTurn());
  const manual = button('Yêu cầu đánh giá', () => review.preview());
  const clear = button('Xóa nội dung', () => reset());
  const examples = element('select');
  examples.setAttribute('aria-label', 'Hội thoại mẫu');
  examples.add(new Option('Chọn hội thoại mẫu', ''));
  fixtures.forEach((fixture, index) => examples.add(new Option(fixture.title || 'Hội thoại mẫu ' + (index + 1), String(index))));
  examples.addEventListener('change', () => {
    if (examples.value !== '') reset(fixtures[Number(examples.value)].turns);
  });
  controls.append(add, manual, clear, examples);
  root.replaceChildren(controls, rows, result);
  const unsubscribe = mountReview(result, review);
  let turns = [];

  function sync() {
    add.disabled = turns.length >= turnLimit;
    manual.disabled = !turns.some(turn => turn.text.trim());
    review.replace(turns);
  }

  function addTurn(role = 'incoming', text = '', update = true) {
    if (turns.length >= turnLimit) return;
    const turn = { id: crypto.randomUUID(), role, text };
    turns.push(turn);
    const row = element('div');
    row.className = 'turn';
    const direction = element('select');
    direction.setAttribute('aria-label', 'Người gửi');
    direction.add(new Option('Người kia', 'incoming'));
    direction.add(new Option('Bạn', 'outgoing'));
    direction.value = role;
    const input = element('textarea');
    input.setAttribute('aria-label', 'Nội dung tin nhắn');
    input.placeholder = 'Nhập nội dung tin nhắn';
    input.maxLength = 4000;
    input.value = text;
    direction.addEventListener('change', () => { turn.role = direction.value; turn.id = crypto.randomUUID(); sync(); });
    input.addEventListener('input', () => { turn.text = input.value; turn.id = crypto.randomUUID(); sync(); });
    row.append(direction, input, button('Xóa', () => {
      turns = turns.filter(item => item !== turn);
      row.remove();
      sync();
    }));
    rows.append(row);
    if (update) sync();
  }

  function reset(sample = []) {
    examples.value = '';
    turns = [];
    rows.replaceChildren();
    for (const turn of sample) addTurn(turn.role, turn.text, false);
    if (!turns.length) addTurn('incoming', '', false);
    sync();
  }

  reset();
  return () => { unsubscribe(); review.clear(); };
}
