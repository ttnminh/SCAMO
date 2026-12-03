export async function assess(body, signal) {
  const token = crypto.randomUUID();
  const cancel = () => { void chrome.runtime.sendMessage({ type: 'cancel', token }).catch(() => {}); };
  signal.addEventListener('abort', cancel, { once: true });
  try {
    const response = await chrome.runtime.sendMessage({ type: 'assess', token, body });
    if (signal.aborted || !response?.result) throw new Error('Assessment unavailable');
    return response.result;
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}
