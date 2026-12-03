import { test } from 'node:test';
import assert from 'node:assert/strict';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { paymentQr, visualText } from './visual-signal.mjs';

test('decode a generated fictional MoMo URI without following it', () => {
  const qr = QRCode.create('momo://transfer?recipient=SCAMO_DEMO_ONLY');
  const scale = 6, margin = 4, width = (qr.modules.size + margin * 2) * scale;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let y = 0; y < qr.modules.size; y++) for (let x = 0; x < qr.modules.size; x++) {
    if (!qr.modules.get(y, x)) continue;
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
      const offset = (((y + margin) * scale + dy) * width + (x + margin) * scale + dx) * 4;
      data[offset] = data[offset + 1] = data[offset + 2] = 0;
    }
  }
  const result = jsQR(data, width, width);
  assert.equal(paymentQr(result.data), 'momo_transfer');
});

test('unknown links, broken EMV and brand text do not become verified payment QR', () => {
  for (const text of ['https://example.org/momo', 'MoMo', '00020153037046304FFFF', 'momo://profile/test']) assert.equal(paymentQr(text), undefined);
  const summary = visualText('MoMo TRINH VAN DEMO', 'https://example.org');
  assert.equal(summary.visualAction, undefined);
  assert.ok(!summary.text.includes('https://example.org'));
});
