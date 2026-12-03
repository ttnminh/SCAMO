import jsQR from 'jsqr';
import { createWorker } from 'tesseract.js';
import { visualText } from './visual-signal.mjs';

let worker;
let chain = Promise.resolve();
async function extract({ image, rect, viewport }) {
  const bitmap = await createImageBitmap(await (await fetch(image)).blob());
  const scaleX = bitmap.width / viewport.width;
  const scaleY = bitmap.height / viewport.height;
  const ratio = Math.min(1, 1400 / (rect.width * scaleX), 1800 / (rect.height * scaleY));
  const width = Math.round(rect.width * scaleX * ratio);
  const height = Math.round(rect.height * scaleY * ratio);
  if (width < 32 || height < 32) throw Error('Image too small');
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(bitmap, rect.x * scaleX, rect.y * scaleY, rect.width * scaleX, rect.height * scaleY, 0, 0, width, height);
  bitmap.close();
  const pixels = context.getImageData(0, 0, width, height);
  const qr = jsQR(pixels.data, width, height);
  if (qr) {
    const corners = Object.values(qr.location);
    const left = Math.min(...corners.map(p => p.x)); const top = Math.min(...corners.map(p => p.y));
    const right = Math.max(...corners.map(p => p.x)); const bottom = Math.max(...corners.map(p => p.y));
    context.fillStyle = 'white'; context.fillRect(left - 4, top - 4, right - left + 8, bottom - top + 8);
  }
  let text = ''; let ocrUnavailable = false;
  try {
    worker ??= createWorker('vie+eng', 1, {
      workerPath: chrome.runtime.getURL('ocr/worker.min.js'), workerBlobURL: false,
      corePath: chrome.runtime.getURL('ocr/'), langPath: chrome.runtime.getURL('ocr/'),
      cacheMethod: 'none'
    });
    const engine = await worker;
    try {
      await engine.setParameters({ tessedit_pageseg_mode: '11' });
      const result = await engine.recognize(canvas);
      text = result.data.text;
    } finally { await engine.terminate(); worker = undefined; }
  } catch { worker = undefined; ocrUnavailable = true; }
  return { ...visualText(text, qr?.data), qrDecoded: Boolean(qr), ocrUnavailable };
}
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.target !== 'scamo-vision' || sender.id !== chrome.runtime.id) return;
  chain = chain.catch(() => {}).then(() => extract(message));
  chain.then(reply, () => reply({ error: true }));
  return true;
});
