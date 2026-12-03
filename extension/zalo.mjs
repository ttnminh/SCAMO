import companionStyle from './popup.css';
import scrollbarStyle from '../public/brand/scrollbar.css';
import model from '../artifacts/screening-model.json';
import { Review } from '../client/review.mjs';
import { button, element, mountReview } from '../client/panel.mjs';
import { assess } from './transport.mjs';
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
  const style = element('style', scrollbarStyle + '\n' + companionStyle);
  const panel = element('aside');
  const status = element('p', 'Chỉ theo dõi hội thoại bạn chọn.');
  status.className = 'monitor-status'; status.setAttribute('aria-live', 'polite');
  const results = element('section');
  const permission = element('section'); permission.className = 'session-permission';
  const permissionMode = element('div'); permissionMode.className = 'permission-mode';
  let permissionResolve;
  let thread;
  let lastThread;
  let frontier;
  let epoch = 0;
  let identityTimer;
  let sequence = 0;
  let imageScan;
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
  }, async () => {
    scan();
    await scanImages();
    if (!thread || threadState(threadSnapshot(document), thread) !== 'same') throw Error('Thread unavailable');
    const snapshot = threadSnapshot(document);
    const unread = [...snapshot.list.querySelectorAll('.chat-message img')].filter(image => {
      if (image.naturalWidth < 96 || image.naturalHeight < 96 || !onScreen(image, snapshot.frame)) return false;
      const row = image.closest('.chat-message');
      return !seen.has(row.id + ':image:' + [...row.querySelectorAll('img')].indexOf(image));
    }).length;
    return unread ? `Còn ${unread} ảnh chưa đọc được. Preview chỉ gồm nội dung bên dưới; hãy hiện trọn ảnh trong khung chat để bổ sung.`
      : 'ScaMo AI chỉ nhận nội dung bên dưới.';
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
      updateManual();
      persist();
    }
  }

  function scanImages() {
    if (imageScan) return imageScan;
    imageScan = performImageScan().finally(() => { imageScan = undefined; });
    return imageScan;
  }

  async function performImageScan() {
    if (!thread || Date.now() < imageRetryAt) return;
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
        status.textContent = 'Đang đọc nội dung ảnh…';
        host.style.visibility = 'hidden';
        const restoreTimer = setTimeout(() => { host.style.visibility = ''; }, 1500);
        let extracted;
        try {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          extracted = await send('scan-image', { rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }, viewport: { width: innerWidth, height: innerHeight } });
        } finally { clearTimeout(restoreTimer); host.style.visibility = ''; }
        if (!thread || generation !== epoch || !image.isConnected || image.currentSrc !== source
            || threadState(threadSnapshot(document), thread) !== 'same') break;
        if (!extracted || extracted.error) { imageRetryAt = Date.now() + 10000; status.textContent = 'Chưa đọc được ảnh. Hãy cuộn để hiện trọn ảnh.'; break; }
        const after = image.getBoundingClientRect();
        if (Math.abs(after.x - rect.x) > 2 || Math.abs(after.y - rect.y) > 2) continue;
        if (extracted.ocrUnavailable) imageRetryAt = Date.now() + 10000;
        else seen.add(id);
        if (seen.size > 200) seen.delete(seen.values().next().value);
        if (!extracted.ocrUnavailable || extracted.qrDecoded) review.add({ id: extracted.ocrUnavailable ? id + ':qr-only' : id, role: row.classList.contains('me') ? 'outgoing' : 'incoming', text: extracted.text, visualAction: extracted.visualAction });
        persist();
        updateManual();
        status.textContent = extracted.ocrUnavailable ? 'Đã kiểm tra mã QR.' : 'Đang theo dõi hội thoại.';
      }
    } catch {
      imageRetryAt = Date.now() + 10000;
      if (thread && generation === epoch) status.textContent = 'Chưa đọc được ảnh. Hãy cuộn ảnh vào khung chat rồi thử lại.';
    }
  }

  function chooseSessionPermission() {
    permission.replaceChildren();
    permission.append(element('h2', 'Cho phép ScaMo AI tự phân tích?'), element('p', 'ScaMo AI tự động phát tín hiệu cảnh báo khi có dấu hiện bất thường.'));
    const actions = element('div'); actions.className = 'permission-actions';
    permission.append(actions);
    permission.setAttribute('role', 'region');
    permission.setAttribute('aria-label', 'Quyền gửi nội dung đến ScaMo AI');
    return new Promise(resolve => {
      permissionResolve = resolve;
      const choose = allowed => {
        permissionResolve = undefined;
        permission.replaceChildren();
        resolve(allowed);
      };
      actions.append(button('Cho phép tự động', () => choose(true)), button('Để lần sau', () => choose(false)));
      actions.querySelector('button').focus();
    });
  }

  function showPermissionMode() {
    permissionMode.replaceChildren(element('p', review.automaticReview ? 'ScaMo AI: tự động khi có tín hiệu bất thường.' : 'ScaMo AI: hỏi trước mỗi lần gửi.'));
    if (review.automaticReview) permissionMode.append(button('Tắt tự động gửi', () => {
      review.setAutomaticReview(false);
      showPermissionMode();
    }));
  }

  function pause(message = 'ScaMo đang tạm dừng.') {
    persist();
    epoch += 1;
    const resolve = permissionResolve;
    permissionResolve = undefined;
    permission.replaceChildren();
    permissionMode.replaceChildren();
    resolve?.(false);
    clearTimeout(imageTimer);
    clearTimeout(identityTimer);
    identityTimer = undefined;
    thread = undefined;
    observer.disconnect();
    document.removeEventListener('scroll', scan, true);
    document.removeEventListener('load', scan, true);
    review.clear();
    status.textContent = message;
    activate.disabled = false; activate.textContent = 'Bật theo dõi'; activate.setAttribute('aria-pressed', 'false');
  }

  const activate = button('Bật theo dõi', async () => {
    if (thread) { pause('Đã tắt theo dõi.'); return; }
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
      status.textContent = 'Chọn cách gửi nội dung đến Scamo AI.';
      const allowAutomatic = await chooseSessionPermission();
      if (generation !== epoch) return;
      if (threadState(threadSnapshot(document), selected) !== 'same') {
        pause('Hội thoại đã thay đổi. Bật lại để theo dõi.');
        return;
      }
      review.restore(context);
      review.setAutomaticReview(allowAutomatic);
      thread = selected;
      showPermissionMode();
      updateManual();
      activate.disabled = false; activate.textContent = 'Tắt theo dõi'; activate.setAttribute('aria-pressed', 'true');
      lastThread = selected.key;
      frontier = context?.frontier ?? review.turns.at(-1)?.id;
      seen = new Set(review.turns.map(turn => turn.id));
      if (cleared?.thread === selected.key) for (const id of cleared.ids) seen.add(id);
      sequence = context?.sequence ?? 0;
      observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'data-id', 'data-ava-uid', 'id', 'src'] });
      document.addEventListener('scroll', scan, true);
      document.addEventListener('load', scan, true);
      status.textContent = 'Đang theo dõi hội thoại.';
      scan();
    } catch {
      pause('Không thể khôi phục phiên theo dõi.');
    }
  });

  const header = element('header'); header.className = 'panel-header';
  const wordmark = element('strong', 'ScaMo'); wordmark.className = 'wordmark';
  const close = button('', () => { pause(); chrome.runtime.onMessage.removeListener(restorePanel); host.remove(); });
  close.className = 'icon-close'; close.setAttribute('aria-label', 'Đóng ScaMo'); close.title = 'Đóng ScaMo';
  close.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  header.append(wordmark, close);
  const controls = element('div'); controls.className = 'monitor-controls';
  activate.setAttribute('aria-pressed', 'false');
  controls.append(activate, button('Xóa', () => {
    if (lastThread) cleared = { thread: lastThread, ids: new Set(seen) };
    pause(); queue = queue.catch(() => {}).then(() => send('clear'));
  }));
  const manual = button('Đánh giá hội thoại', () => {
    if (!thread || threadState(threadSnapshot(document), thread) !== 'same') { pause('Bật theo dõi hội thoại trước khi đánh giá.'); return; }
    scan();
    if (thread) review.preview();
  });
  manual.className = 'manual-review';
  manual.disabled = true;
  const updateManual = () => { manual.disabled = !thread || !review.turns.length || ['preparing', 'preview', 'loading'].includes(review.state.status); };
  panel.append(header, status, controls, permission, permissionMode, manual, results);
  mountReview(results, review);
  review.subscribe(state => {
    updateManual();
    if (state.status === 'loading' || state.status === 'idle') persist();
  });
  shadow.append(style, panel);
  document.body.append(host);
}

if (!document.getElementById('scamo-companion')) mount();
