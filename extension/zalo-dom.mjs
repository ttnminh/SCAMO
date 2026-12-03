const selectedRow = '#conversationList .conv-item.selected';

function singleAvatar(container) {
  const avatars = container?.querySelectorAll('.zavatar-single [data-ava-uid]');
  return avatars?.length === 1 ? avatars[0].getAttribute('data-ava-uid') || undefined : undefined;
}

export function threadSnapshot(document) {
  const matches = document.querySelectorAll(selectedRow);
  const row = matches.length === 1 ? matches[0] : undefined;
  return {
    key: row?.closest('.msg-item[data-id]')?.getAttribute('data-id') || undefined,
    ambiguous: matches.length > 1,
    headerAvatar: singleAvatar(document.querySelector('#ava_chat_box_view')),
    selectedAvatar: singleAvatar(row),
    frame: document.querySelector('#messageViewContainer'),
    list: document.querySelector('#messageViewScroll')
  };
}

export function identify(snapshot) {
  if (!snapshot.key || !snapshot.frame || !snapshot.list) return undefined;
  const { headerAvatar, selectedAvatar } = snapshot;
  if (headerAvatar && selectedAvatar && headerAvatar !== selectedAvatar) return undefined;
  return { key: snapshot.key, avatar: headerAvatar === selectedAvatar ? headerAvatar : undefined };
}

export function threadState(current, expected) {
  if (current.key && current.key !== expected.key) return 'changed';
  if (expected.avatar && current.headerAvatar && current.headerAvatar !== expected.avatar) return 'changed';
  if (!current.frame || !current.list || current.ambiguous) return 'pending';
  if (expected.avatar) return current.headerAvatar === expected.avatar ? 'same' : 'pending';
  return identify(current)?.key === expected.key ? 'same' : 'pending';
}

function zaloMessageOrder(key) {
  const match = /^bb_msg_id_(\d{13})$/.exec(key);
  return match && Number(match[1]);
}

export function messagesAfter(messages, frontier) {
  if (!frontier) return messages;
  const anchor = messages.findIndex(message => message.messageKey === frontier);
  if (anchor >= 0) return messages.slice(anchor + 1);

  // The live list is virtualized. A removed anchor can only be recovered using
  // the order verified in the currently rendered list of Zalo message IDs.
  const previous = zaloMessageOrder(frontier);
  const positions = messages.map(message => zaloMessageOrder(message.messageKey));
  if (!previous || positions.some((position, index) => !position || (index && position <= positions[index - 1]))) return [];
  return messages.filter((_, index) => positions[index] > previous);
}
