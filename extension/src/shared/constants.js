export const MESSAGE_TYPES = {
  TRANSLATE: 'TG_TRANSLATE_REQUEST',
  GET_SETTINGS: 'TG_GET_SETTINGS',
  SAVE_SETTINGS: 'TG_SAVE_SETTINGS',
  CLEAR_CACHE: 'TG_CLEAR_CACHE',
  GET_STATS: 'TG_GET_STATS',
  SETTINGS_UPDATED: 'TG_SETTINGS_UPDATED',
  TOGGLE_MINI_MENU: 'TG_TOGGLE_MINI_MENU'
};

export const STORAGE_KEYS = {
  SETTINGS: 'tg_translate_settings_v2',
  CACHE: 'tg_translate_cache_v1',
  STATS: 'tg_translate_stats_v1'
};

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', englishName: 'English', short: 'EN' },
  { code: 'zh-CN', name: '简体中文', englishName: 'Chinese Simplified', short: 'ZH' },
  { code: 'zh-TW', name: '繁體中文', englishName: 'Chinese Traditional', short: 'ZH-TW' },
  { code: 'vi', name: 'Tiếng Việt', englishName: 'Vietnamese', short: 'VI' },
  { code: 'ja', name: '日本語', englishName: 'Japanese', short: 'JA' },
  { code: 'ko', name: '한국어', englishName: 'Korean', short: 'KO' },
  { code: 'ru', name: 'Русский', englishName: 'Russian', short: 'RU' },
  { code: 'uk', name: 'Українська', englishName: 'Ukrainian', short: 'UK' },
  { code: 'es', name: 'Español', englishName: 'Spanish', short: 'ES' },
  { code: 'fr', name: 'Français', englishName: 'French', short: 'FR' },
  { code: 'de', name: 'Deutsch', englishName: 'German', short: 'DE' },
  { code: 'pt', name: 'Português', englishName: 'Portuguese', short: 'PT' },
  { code: 'it', name: 'Italiano', englishName: 'Italian', short: 'IT' },
  { code: 'th', name: 'ไทย', englishName: 'Thai', short: 'TH' },
  { code: 'id', name: 'Bahasa Indonesia', englishName: 'Indonesian', short: 'ID' },
  { code: 'ms', name: 'Bahasa Melayu', englishName: 'Malay', short: 'MS' },
  { code: 'ar', name: 'العربية', englishName: 'Arabic', short: 'AR' },
  { code: 'hi', name: 'हिन्दी', englishName: 'Hindi', short: 'HI' },
  { code: 'tr', name: 'Türkçe', englishName: 'Turkish', short: 'TR' },
  { code: 'pl', name: 'Polski', englishName: 'Polish', short: 'PL' },
  { code: 'nl', name: 'Nederlands', englishName: 'Dutch', short: 'NL' },
  { code: 'sv', name: 'Svenska', englishName: 'Swedish', short: 'SV' },
  { code: 'el', name: 'Ελληνικά', englishName: 'Greek', short: 'EL' },
  { code: 'he', name: 'עברית', englishName: 'Hebrew', short: 'HE' },
  { code: 'km', name: 'ភាសាខ្មែរ', englishName: 'Khmer', short: 'KM' },
  { code: 'lo', name: 'ລາວ', englishName: 'Lao', short: 'LO' },
  { code: 'my', name: 'မြန်မာ', englishName: 'Burmese', short: 'MY' },
  { code: 'tl', name: 'Filipino', englishName: 'Filipino Tagalog', short: 'TL' }
];

const LANG_NAME_MAP = new Map();
for (const lang of SUPPORTED_LANGUAGES) {
  LANG_NAME_MAP.set(lang.code.toLowerCase(), lang);
  const base = lang.code.toLowerCase().split('-')[0];
  if (!LANG_NAME_MAP.has(base)) {
    LANG_NAME_MAP.set(base, lang);
  }
}

export function normalizeLangCode(code) {
  if (!code || typeof code !== 'string') return 'auto';
  const cleaned = code.trim().replace('_', '-');
  const lower = cleaned.toLowerCase();
  if (lower === 'zh' || lower === 'zh-cn' || lower === 'zh-hans' || lower === 'zh-sg') return 'zh-CN';
  if (lower === 'zh-tw' || lower === 'zh-hk' || lower === 'zh-mo' || lower === 'zh-hant') return 'zh-TW';
  if (lower === 'iw') return 'he';
  if (lower === 'jw') return 'jv';
  if (lower === 'fil') return 'tl';
  return lower.split('-')[0];
}

export function isSupportedLang(code) {
  const normalized = normalizeLangCode(code);
  return LANG_NAME_MAP.has(normalized.toLowerCase());
}

/**
 * Resolves the user's Chrome/browser UI language (ignoring page <html lang>).
 */
export function detectUserPreferredLang(localeOverride = null) {
  const candidates = [];
  if (localeOverride) candidates.push(localeOverride);
  if (typeof chrome !== 'undefined' && chrome.i18n?.getUILanguage) {
    candidates.push(chrome.i18n.getUILanguage());
  }
  if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) {
      candidates.push(...navigator.languages);
    }
    if (navigator.language) {
      candidates.push(navigator.language);
    }
  }

  for (const raw of candidates) {
    if (!raw) continue;
    const normalized = normalizeLangCode(raw);
    if (LANG_NAME_MAP.has(normalized.toLowerCase())) {
      return LANG_NAME_MAP.get(normalized.toLowerCase()).code;
    }
    const base = normalized.split('-')[0].toLowerCase();
    if (LANG_NAME_MAP.has(base)) {
      return LANG_NAME_MAP.get(base).code;
    }
  }
  return 'en';
}

export function getDefaultSettings(localeOverride = null) {
  const targetLang = detectUserPreferredLang(localeOverride);
  const sourceLang = targetLang === 'en' ? 'zh-CN' : 'en';
  return {
    enabled: true,
    sourceMode: 'auto', // 'auto' | 'fixed'
    sourceLang,
    targetLang,
    displayMode: 'below', // 'below' (bilingual) | 'replace' (replace original)
    translateReplies: true,
    autoTranslate: false,
    autoTranslateIncomingOnly: true,
    showButtonOnSameLang: false,
    showButtonOnOutgoing: true,
    showFloatingBar: true,
    enableComposerShortcut: true,
    engine: 'google', // 'google' | 'mymemory' | 'custom_llm'
    customApiUrl: 'https://api.openai.com/v1/chat/completions',
    customApiKey: '',
    customModel: 'gpt-4o-mini',
    disabledChats: []
  };
}

export const DEFAULT_SETTINGS = getDefaultSettings();

export const ENGINE_META = {
  google: { id: 'google', name: 'Google Translate', short: 'Google' },
  mymemory: { id: 'mymemory', name: 'MyMemory', short: 'MyMem' },
  custom_llm: { id: 'custom_llm', name: 'Custom AI', short: 'AI' }
};

export function getLanguageLabel(code) {
  if (!code || code === 'auto' || code === 'unknown') {
    return 'Auto';
  }
  const normalized = normalizeLangCode(code);
  const found =
    LANG_NAME_MAP.get(normalized.toLowerCase()) ||
    LANG_NAME_MAP.get(normalized.split('-')[0].toLowerCase());
  return found ? found.name : normalized.toUpperCase();
}

export function getLanguageShort(code) {
  if (!code || code === 'auto' || code === 'unknown') {
    return 'AUTO';
  }
  const normalized = normalizeLangCode(code);
  const found =
    LANG_NAME_MAP.get(normalized.toLowerCase()) ||
    LANG_NAME_MAP.get(normalized.split('-')[0].toLowerCase());
  return found ? found.short : normalized.toUpperCase().slice(0, 4);
}
