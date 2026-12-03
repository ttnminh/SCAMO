import { element } from '../client/panel.mjs';

const formatScore = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 4 });

export function screeningLines(turns, { strong, weak }) {
  const latest = turns.at(-1);
  if (!latest) return ['Chưa có tin nhắn được xử lý.'];

  const direction = latest.role === 'incoming' ? 'Tin đến' : 'Tin bạn gửi';
  const incoming = turns.findLast(turn => turn.role === 'incoming');
  const lines = [direction + ' · ' + latest.text];

  if (latest.role === 'outgoing') {
    lines.push('Tin bạn gửi được giữ làm ngữ cảnh, không chấm điểm.');
  }
  if (!incoming) return lines;

  const label = incoming.score >= strong ? 'Tín hiệu mạnh'
    : incoming.score >= weak ? 'Tín hiệu yếu' : 'Dưới ngưỡng tín hiệu';
  const prefix = incoming === latest ? 'Model cục bộ' : 'Model cục bộ · tin đến gần nhất';
  lines.push(prefix + ' · ' + label + ' (' + formatScore.format(incoming.score) + '/1)');
  return lines;
}

export function renderScreeningStatus(section, turns, trigger) {
  const heading = element('h2', 'Tin nhắn mới nhất đã xử lý');
  const lines = screeningLines(turns, trigger).map(line => element('p', line));
  section.replaceChildren(heading, ...lines);
}
