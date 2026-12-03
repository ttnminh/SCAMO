import model from '../artifacts/screening-model.json';
import { Review } from '../client/review.mjs';
import { button, element, mountReview } from '../client/panel.mjs';
import { assess } from './transport.mjs';
import { renderScreeningStatus } from './screening-status.mjs';
import { identify, messagesAfter, threadSnapshot, threadState } from './zalo-dom.mjs';

const identityGraceMs = 1500;

function onScreen(node, frame) {
  const rect = node.getBoundingClientRect();
  const viewport = frame.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 && rect.bottom > Math.max(0, viewport.top)
    && rect.top < Math.min(innerHeight, viewport.bottom)
    && rect.left < Math.min(innerWidth, viewport.right) && rect.right > Math.max(0, viewport.left)
    && getComputedStyle(node).visibility === 'visible';
}

function mount() {
  const host = element('div');
  host.id = 'scamo-companion';
  const restorePanel = message => { if (message.type === 'scamo-image-captured') host.style.visibility = ''; };
  chrome.runtime.onMessage.addListener(restorePanel);
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = element('style', `
    :host { position:fixed; top:72px; right:16px; z-index:2147483646; max-width:min(360px,92vw); font:14px system-ui,sans-serif; }
    aside { max-height:68vh; overflow:auto; padding:12px; background:#fff7fb; color:#36162c; border:1px solid #a52b66; border-radius:10px; box-shadow:0 4px 18px #0002; overflow-wrap:anywhere; }
    button { margin:3px; color:#55183a; background:white; border:1px solid #99617d; border-radius:5px; padding:5px; cursor:pointer; }
    h2,h3 { font-size:1em; }
    .screening-status { border-top:1px solid #e9cbd9; margin-top:8px; }
    .screening-status p { margin:6px 0; white-space:pre-wrap; }
  `);
  const panel = element('aside');
  const status = element('p', 'ScaMo đang tạm dừng.');
  const screening = element('section');
  screening.className = 'screening-status';
  screening.setAttribute('aria-live', 'polite');
  const results = element('section');
  let thread;
  let lastThread;
  let frontier;
  let epoch = 0;
  let identityTimer;
  let sequence = 0;
  let imageScanning = false;
  let imageTimer;
  let imageRetryAt = 0;
  let seen = new Set();
  let cleared;
  let queue = Promise.resolve();
  const send = (type, fields) => chrome.runtime.sendMessage({ type, ...fields });
  const persist = () => {
    if (!thread) return;
    const context = { thread: thread.key, frontier, turns: review.turns, pair: review.pair, availableAt: review.availableAt, sequence };
    queue = queue.catch(() => {}).then(() => send('save', { context }));
  };
  const review = new Review(model, async (body, signal) => {
    if (!thread || threadState(threadSnapshot(document), thread) !== 'same') throw new Error('Thread unavailable');
    const result = await assess(body, signal);
    if (!thread || threadState(threadSnapshot(document), thread) !== 'same') throw new Error('Thread unavailable');
    return result;
  });
  const observer = new MutationObserver(scan);

  function scan() {
    if (!thread) return;
    const current = threadSnapshot(document);
    const state = threadState(current, thread);
    if (state === 'changed') {
      pause('Hội thoại đã thay đổi. Bật lại để theo dõi.');
      return;
    }
    if (state === 'pending') {
      identityTimer ??= setTimeout(() => {
        identityTimer = undefined;
        if (thread && threadState(threadSnapshot(document), thread) === 'pending') {
          pause('Chưa xác minh được hội thoại. Bật lại để theo dõi.');
        } else scan();
      }, identityGraceMs);
      return;
    }
    clearTimeout(identityTimer);
    identityTimer = undefined;
    const { frame, list } = current;
    let updated = false;
    const nodes = [...list.querySelectorAll('.chat-message .text-message__container[data-id]')];
    const messages = nodes.map(node => {
      const row = node.closest('.chat-message');
      return { node, row, messageKey: row.id || node.dataset.id };
    });
    for (const { node, row, messageKey } of messagesAfter(messages, frontier)) {
      if (!onScreen(node, frame)) continue;
      frontier = messageKey;
      if (!messageKey || seen.has(messageKey)) continue;
      const envelope = { schemaVersion: '1.0', platform: 'zalo', threadKey: thread.key, messageKey,
        direction: row.classList.contains('me') ? 'outgoing' : 'incoming',
        text: node.innerText.trim(), sequence: sequence++ };
      if (!envelope.text) continue;
      seen.add(messageKey);
      if (seen.size > 200) seen.delete(seen.values().next().value);
      review.add({ id: envelope.messageKey, role: envelope.direction, text: envelope.text });
      updated = true;
    }
    clearTimeout(imageTimer);
    imageTimer = setTimeout(scanImages, 600);
    if (updated) {
      renderScreeningStatus(screening, review.turns, model.trigger);
      persist();
    }
  }

  async function scanImages() {
    if (!thread || imageScanning || Date.now() < imageRetryAt) return;
    imageScanning = true;
    const generation = epoch;
    try {
      const snapshot = threadSnapshot(document);
      if (threadState(snapshot, thread) !== 'same') return;
      const images = [...snapshot.list.querySelectorAll('.chat-message img')].filter(image =>
        image.complete && image.naturalWidth >= 96 && image.naturalHeight >= 96
        && image.getBoundingClientRect().width >= 96 && image.getBoundingClientRect().height >= 96 && onScreen(image, snapshot.frame));
      for (const image of images.slice(0, 8)) {
        if (!thread || generation !== epoch) break;
        const row = image.closest('.chat-message');
        if (!row.id) continue;
        const id = row.id + ':image:' + [...row.querySelectorAll('img')].indexOf(image);
        if (seen.has(id)) continue;
        const rect = image.getBoundingClientRect();
        if (rect.left < 0 || rect.top < 0 || rect.right > innerWidth || rect.bottom > innerHeight) continue;
        if (threadState(threadSnapshot(document), thread) !== 'same') break;
        const source = image.currentSrc;
        status.textContent = 'Đang đọc ảnh/QR cục bộ; ảnh không được gửi lên máy chủ…';
        host.style.visibility = 'hidden';
        const restoreTimer = setTimeout(() => { host.style.visibility = ''; }, 1500);
        let extracted;
        try {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          extracted = await send('scan-image', { rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }, viewport: { width: innerWidth, height: innerHeight } });
        } finally { clearTimeout(restoreTimer); host.style.visibility = ''; }
        if (!thread || generation !== epoch || !image.isConnected || image.currentSrc !== source
            || threadState(threadSnapshot(document), thread) !== 'same') break;
        if (!extracted || extracted.error) { imageRetryAt = Date.now() + 10000; status.textContent = 'Chưa đọc được ảnh. Cuộn để hiện trọn ảnh rồi bấm Quét ảnh/QR.'; break; }
        const after = image.getBoundingClientRect();
        if (Math.abs(after.x - rect.x) > 2 || Math.abs(after.y - rect.y) > 2) continue;
        seen.add(id);
        if (seen.size > 200) seen.delete(seen.values().next().value);
        review.add({ id, role: row.classList.contains('me') ? 'outgoing' : 'incoming', text: extracted.text, visualAction: extracted.visualAction });
        renderScreeningStatus(screening, review.turns, model.trigger);
        persist();
        status.textContent = extracted.ocrUnavailable ? 'Đã kiểm tra QR; OCR chưa khả dụng. Có thể quét lại sau.' : 'Đang theo dõi hội thoại; ảnh đã được đọc cục bộ.';
      }
    } catch {
      imageRetryAt = Date.now() + 10000;
      if (thread && generation === epoch) status.textContent = 'Đọc ảnh chưa khả dụng. Thử Quét ảnh/QR sau ít giây.';
    } finally { imageScanning = false; }
  }

  function pause(message = 'ScaMo đang tạm dừng.') {
    persist();
    epoch += 1;
    clearTimeout(imageTimer);
    clearTimeout(identityTimer);
    identityTimer = undefined;
    thread = undefined;
    observer.disconnect();
    document.removeEventListener('scroll', scan, true);
    document.removeEventListener('load', scan, true);
    review.clear();
    status.textContent = message;
    activate.disabled = false;
  }

  const activate = button('Bật theo dõi', async () => {
    const selected = identify(threadSnapshot(document));
    if (!selected) {
      status.textContent = 'Không xác định được hội thoại đang mở.';
      return;
    }
    activate.disabled = true;
    const generation = ++epoch;
    try {
      await queue;
      const context = await send('load', { thread: selected.key });
      if (generation !== epoch) return;
      if (threadState(threadSnapshot(document), selected) !== 'same') {
        pause('Chưa xác minh được hội thoại. Bật lại để theo dõi.');
        return;
      }
      review.restore(context);
      thread = selected;
      lastThread = selected.key;
      frontier = context?.frontier ?? review.turns.at(-1)?.id;
      seen = new Set(review.turns.map(turn => turn.id));
      if (cleared?.thread === selected.key) for (const id of cleared.ids) seen.add(id);
      sequence = context?.sequence ?? 0;
      observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'data-id', 'data-ava-uid', 'id', 'src'] });
      document.addEventListener('scroll', scan, true);
      document.addEventListener('load', scan, true);
      status.textContent = 'Đang theo dõi hội thoại đã chọn.';
      renderScreeningStatus(screening, review.turns, model.trigger);
      scan();
    } catch {
      pause('Không thể khôi phục phiên theo dõi.');
    }
  });

  panel.append(status, activate, button('Tạm dừng', () => pause()), button('Quét ảnh/QR', () => scanImages()), button('Xóa nội dung', () => {
    if (lastThread) cleared = { thread: lastThread, ids: new Set(seen) };
    pause();
    queue = queue.catch(() => {}).then(() => send('clear'));
  }), button('Đóng', () => {
    pause();
    chrome.runtime.onMessage.removeListener(restorePanel);
    host.remove();
  }), screening, results);
  mountReview(results, review);
  review.subscribe(state => {
    if (state.status === 'idle') renderScreeningStatus(screening, review.turns, model.trigger);
    if (state.status === 'loading' || state.status === 'idle') persist();
  });
  shadow.append(style, panel);
  document.body.append(host);
}

if (!document.getElementById('scamo-companion')) mount();
