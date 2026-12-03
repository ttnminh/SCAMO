import { assessAt } from '../client/review.mjs';

const endpoint = __SCAMO_ENDPOINT__;
const ttl = 30 * 60 * 1000;
const requests = new Map();
const storage = chrome.storage.session;
let visionCreating;
let visionBusy = false;

function fresh(context) {
  return context?.turns?.filter(turn => Date.now() - turn.at < ttl) ?? [];
}

async function handle(message, sender) {
  let origin = sender.origin;
  if (!origin && sender.url) { try { origin = new URL(sender.url).origin; } catch {} }
  const fromZalo = origin === 'https://chat.zalo.me' && sender.frameId === 0 && sender.tab?.id !== undefined;
  const fromSample = sender.url === chrome.runtime.getURL('sample.html');
  if (!fromZalo && !fromSample) return undefined;
  const key = 'context:' + (sender.tab?.id ?? sender.documentId ?? 'sample');
  const requestKey = key + ':' + message.token;
  if (message.type === 'cancel') {
    requests.get(requestKey)?.abort();
    return undefined;
  }
  if (message.type === 'assess' && !endpoint) return { error: 'not_configured' };
  if (message.type === 'assess' && endpoint && typeof message.body === 'string' && message.body.length <= 500000) {
    if (requests.has(requestKey)) return undefined;
    const controller = new AbortController();
    requests.set(requestKey, controller);
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      return { result: await assessAt(endpoint, message.body, controller.signal) };
    } finally {
      clearTimeout(timer);
      requests.delete(requestKey);
    }
  }
  if (!fromZalo) return undefined;
  if (message.type === 'scan-image' && !visionBusy) {
    const r = message.rect; const v = message.viewport;
    if (!r || !v || ![r.x,r.y,r.width,r.height,v.width,v.height].every(Number.isFinite)
        || r.x < 0 || r.y < 0 || r.width < 32 || r.height < 32 || v.width <= 0 || v.height <= 0
        || r.x+r.width > v.width+1 || r.y+r.height > v.height+1) return { error: true };
    visionBusy = true;
    try {
      const [active] = await chrome.tabs.query({ active: true, windowId: sender.tab.windowId });
      if (active?.id !== sender.tab.id) return { error: true };
      if (!await chrome.offscreen.hasDocument()) {
        visionCreating ??= chrome.offscreen.createDocument({ url: 'vision.html', reasons: ['WORKERS'], justification: 'Decode QR and OCR chat image crops locally without uploading images.' }).finally(() => { visionCreating = undefined; });
        await visionCreating;
      }
      const image = await chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' });
      await chrome.tabs.sendMessage(sender.tab.id, { type: 'scamo-image-captured' });
      const [stillActive] = await chrome.tabs.query({ active: true, windowId: sender.tab.windowId });
      if (stillActive?.id !== sender.tab.id) return { error: true };
      return await chrome.runtime.sendMessage({ target: 'scamo-vision', image, rect: r, viewport: v });
    } finally { visionBusy = false; }
  }
  if (message.type === 'load') {
    const context = (await storage.get(key))[key];
    if (context?.thread === message.thread) return { ...context, turns: fresh(context) };
  }
  if (message.type === 'save') {
    const context = message.context;
    await storage.set({ [key]: { ...context, turns: fresh(context).slice(-20) } });
  }
  if (message.type === 'clear') await storage.remove(key);
  return undefined;
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  handle(message, sender).then(reply, error => reply({ error: error?.code || 'extension_unavailable' }));
  return true;
});
chrome.tabs.onRemoved.addListener(tabId => storage.remove('context:' + tabId));
async function scheduleExpiry() {
  if (!await chrome.alarms.get('expire-context')) {
    await chrome.alarms.create('expire-context', { periodInMinutes: 0.5 });
  }
}
void scheduleExpiry();
chrome.alarms.onAlarm.addListener(async alarm => {
  if (alarm.name !== 'expire-context') return;
  const contexts = await storage.get(null);
  for (const [key, context] of Object.entries(contexts)) {
    if (!key.startsWith('context:')) continue;
    const turns = fresh(context);
    if (!turns.length) await storage.remove(key);
    else if (turns.length !== context.turns.length) await storage.set({ [key]: { ...context, turns } });
  }
});
