document.querySelector('#open').onclick = async () => {
  const status = document.querySelector('#status');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (new URL(tab.url).origin !== 'https://chat.zalo.me') throw new Error('Unsupported origin');
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['zalo.js'] });
    window.close();
  } catch {
    status.textContent = 'Mở Zalo Web rồi thử lại.';
  }
};
