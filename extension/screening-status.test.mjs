import assert from 'node:assert/strict';
import { test } from 'node:test';
import { screeningLines } from './screening-status.mjs';

const trigger = { strong: 0.6, weak: 0.3 };

test('local screening displays the latest text and the score band at its threshold', () => {
  for (const [score, label] of [[0.6, 'Tín hiệu mạnh'], [0.3, 'Tín hiệu yếu'], [0.29, 'Dưới ngưỡng tín hiệu']]) {
    const lines = screeningLines([{ role: 'incoming', text: 'Tin thử', score }], trigger);
    assert.equal(lines[0], 'Tin đến · Tin thử');
    assert.ok(lines[1].includes(label));
  }
});

test('outgoing text never inherits the model score of the preceding incoming turn', () => {
  const outgoing = { role: 'outgoing', text: 'Tin đi', score: 0 };
  assert.equal(screeningLines([outgoing], trigger).length, 2);
  const incoming = { role: 'incoming', text: 'Tin đến', score: 0.7 };
  const lines = screeningLines([incoming, outgoing], trigger);
  assert.equal(lines[0], 'Tin bạn gửi · Tin đi');
  assert.match(lines[2], /tin đến gần nhất.*0,7\/1/);
  assert.deepEqual(screeningLines([], trigger), ['Chưa có tin nhắn được xử lý.']);
});
