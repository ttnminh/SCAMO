import assert from 'node:assert/strict';
import { test } from 'node:test';
import { identify, messagesAfter, threadState } from './zalo-dom.mjs';

const mounted = { frame: {}, list: {} };

test('a verified direct-chat header survives sidebar virtualization', () => {
  const full = { ...mounted, key: 'chat-a', selectedAvatar: 'avatar-a', headerAvatar: 'avatar-a' };
  const expected = identify(full);
  assert.equal(threadState({ ...mounted, headerAvatar: 'avatar-a' }, expected), 'same');
  assert.equal(threadState({ ...mounted, headerAvatar: 'avatar-b' }, expected), 'changed');
  assert.equal(threadState({ ...full, key: 'chat-b' }, expected), 'changed');
  assert.equal(threadState({ ...full, list: undefined }, expected), 'pending');
  assert.equal(threadState({ ...full, ambiguous: true }, expected), 'pending');
});

test('groups and mismatched identities require explicit verification', () => {
  const group = { ...mounted, key: 'group-a' };
  assert.equal(threadState(mounted, identify(group)), 'pending');
  assert.equal(identify({ ...group, headerAvatar: 'a', selectedAvatar: 'b' }), undefined);
});

test('recover only newer messages when a virtualized list drops its anchor', () => {
  const rows = [1, 2, 4, 5].map(id => ({ messageKey: 'bb_msg_id_' + (1700000000000 + id) }));
  const missing = 'bb_msg_id_1700000000003';
  assert.deepEqual(messagesAfter(rows, missing), rows.slice(2));
  assert.deepEqual(messagesAfter(rows, rows[1].messageKey), rows.slice(2));
  assert.deepEqual(messagesAfter(rows.slice(0, 2), missing), []);
  assert.deepEqual(messagesAfter([...rows].reverse(), missing), []);
  assert.deepEqual(messagesAfter(rows, 'unknown'), []);
});
