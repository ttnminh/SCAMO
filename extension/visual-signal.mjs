// A decoded payment candidate is eligibility evidence, never a fraud verdict.
function crc16(text) {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000) ? (crc << 1) ^ 0x1021 : crc << 1;
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
export function paymentQr(payload) {
  if (typeof payload !== 'string' || payload.length > 8192) return undefined;
  if (/^momo:\/\/(pay|payment|transfer)([/?]|$)/i.test(payload)) return 'momo_transfer';
  const tags = new Map();
  let offset = 0;
  while (offset < payload.length) {
    const header = payload.slice(offset, offset + 4);
    if (!/^\d{4}$/.test(header)) return undefined;
    const length = Number(header.slice(2));
    if (offset + 4 + length > payload.length) return undefined;
    const tag = header.slice(0, 2);
    if (tags.has(tag)) return undefined;
    tags.set(tag, payload.slice(offset + 4, offset + 4 + length));
    offset += 4 + length;
  }
  if (tags.get('00') === '01' && tags.get('53') === '704' && tags.get('63') === crc16(payload.slice(0, -4))
      && /6304[0-9A-F]{4}$/.test(payload) && [...tags.keys()].some(tag => Number(tag) >= 26 && Number(tag) <= 51)) return 'bank_transfer';
  return undefined;
}
export function visualText(ocr, payload) {
  const signal = paymentQr(payload);
  const description = signal === 'momo_transfer' ? 'QR có đường dẫn thanh toán MoMo; chưa xác minh người nhận.'
    : signal === 'bank_transfer' ? 'QR thanh toán VND/ngân hàng; chưa xác minh người nhận hoặc ứng dụng thanh toán.'
      : payload ? 'Có mã QR chưa xác định loại; không mở liên kết.' : 'Chưa giải mã được QR.';
  return { text: `[Ảnh · trích xuất cục bộ, có thể sai]\n${description}\n${String(ocr || '').trim()}`.slice(0, 4000), visualAction: signal };
}
