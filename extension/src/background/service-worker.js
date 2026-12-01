import { MESSAGE_TYPES, STORAGE_KEYS, getDefaultSettings } from '../shared/constants.js';
import { TranslationCache } from './cache.js';
import { TranslatorService } from './translator.js';

const cache = new TranslationCache({
  maxEntries: 600,
  storage: chrome.storage.local,
  storageKey: STORAGE_KEYS.CACHE
});

const translator = new TranslatorService({ cache });

async function getSettings() {
  const defaults = getDefaultSettings();
  const data = await chrome.storage.sync.get(STORAGE_KEYS.SETTINGS).catch(async () => {
    return chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  });
  return {
    ...defaults,
    ...(data?.[STORAGE_KEYS.SETTINGS] || {})
  };
}

async function saveSettings(partial) {
  const current = await getSettings();
  const next = {
    ...current,
    ...partial
  };
  await chrome.storage.sync.set({ [STORAGE_KEYS.SETTINGS]: next }).catch(async () => {
    await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: next });
  });

  // Broadcast to all active Telegram Web tabs
  try {
    const tabs = await chrome.tabs.query({ url: 'https://web.telegram.org/*' });
    for (const tab of tabs) {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, {
          type: MESSAGE_TYPES.SETTINGS_UPDATED,
          settings: next
        }).catch(() => {});
      }
    }
  } catch {
    // Ignore tabs query failure
  }

  return next;
}

async function incrementStats(fromCache) {
  try {
    const data = await chrome.storage.local.get(STORAGE_KEYS.STATS);
    const stats = data?.[STORAGE_KEYS.STATS] || { translatedCount: 0, cacheHits: 0 };
    stats.translatedCount += 1;
    if (fromCache) stats.cacheHits += 1;
    await chrome.storage.local.set({ [STORAGE_KEYS.STATS]: stats });
  } catch {
    // Non-critical
  }
}

async function getStats() {
  await cache.load();
  const data = await chrome.storage.local.get(STORAGE_KEYS.STATS).catch(() => ({}));
  const stats = data?.[STORAGE_KEYS.STATS] || { translatedCount: 0, cacheHits: 0 };
  return {
    ...stats,
    cacheSize: cache.size()
  };
}

// Toolbar icon click: toggle the compact in-page logo menu on Telegram Web, or open Telegram Web
chrome.action.onClicked.addListener(async (tab) => {
  const isTelegram = typeof tab?.url === 'string' && tab.url.startsWith('https://web.telegram.org/');
  if (isTelegram && tab.id) {
    chrome.tabs.sendMessage(tab.id, { type: MESSAGE_TYPES.TOGGLE_MINI_MENU }).catch(() => {});
    return;
  }
  await chrome.tabs.create({ url: 'https://web.telegram.org/' });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || !message.type) return false;

  (async () => {
    try {
      switch (message.type) {
        case MESSAGE_TYPES.GET_SETTINGS: {
          const settings = await getSettings();
          sendResponse({ ok: true, settings });
          break;
        }
        case MESSAGE_TYPES.SAVE_SETTINGS: {
          const settings = await saveSettings(message.settings || {});
          sendResponse({ ok: true, settings });
          break;
        }
        case MESSAGE_TYPES.TRANSLATE: {
          const settings = await getSettings();
          const result = await translator.translate({
            text: message.text,
            targetLang: message.targetLang || settings.targetLang || 'en',
            sourceLang: message.sourceLang || 'auto',
            settings
          });
          await incrementStats(result.fromCache);
          sendResponse({ ok: true, result });
          break;
        }
        case MESSAGE_TYPES.CLEAR_CACHE: {
          await cache.clear();
          sendResponse({ ok: true });
          break;
        }
        case MESSAGE_TYPES.GET_STATS: {
          const stats = await getStats();
          sendResponse({ ok: true, stats });
          break;
        }
        default:
          sendResponse({ ok: false, error: `Unknown message type: ${message.type}` });
      }
    } catch (error) {
      sendResponse({
        ok: false,
        error: error?.message || 'Unknown translation error'
      });
    }
  })();

  return true;
});
