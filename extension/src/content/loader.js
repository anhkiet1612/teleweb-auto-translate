(async () => {
  try {
    await import(chrome.runtime.getURL('src/content/content.js'));
  } catch (err) {
    console.error('[TeleWeb Auto Translate] Failed to initialize content module:', err);
  }
})();
