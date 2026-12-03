import { assessmentError } from '../client/review.mjs';
export async function assess(body, signal) {
  const token = crypto.randomUUID();
  const cancel = () => { void chrome.runtime.sendMessage({ type: 'cancel', token }).catch(() => {}); };
  signal.addEventListener('abort', cancel, { once: true });
  try {
    const response = await chrome.runtime.sendMessage({ type: 'assess', token, body });
    if (signal.aborted) throw assessmentError('request_timeout');
    if (!response?.result) throw assessmentError(response?.error || 'extension_unavailable');
    return response.result;
  } catch (error) {
    throw assessmentError(signal.aborted ? 'request_timeout' : error?.code || 'extension_unavailable');
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}
