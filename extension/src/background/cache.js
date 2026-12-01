const DEFAULT_MAX_ENTRIES = 600;

/**
 * Deterministic hash key to keep cache keys short and collision-resistant.
 */
export function buildCacheKey(engine, targetLang, sourceLang, text) {
  const normalized = (text || '').trim().replace(/\s+/g, ' ');
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  return `${engine}|${targetLang}|${sourceLang || 'auto'}|${normalized.length}|${hex}`;
}

export class TranslationCache {
  constructor({ maxEntries = DEFAULT_MAX_ENTRIES, storage = null, storageKey = 'tg_translate_cache_v1' } = {}) {
    this.maxEntries = maxEntries;
    this.storage = storage;
    this.storageKey = storageKey;
    this.map = new Map();
    this.loaded = false;
    this.persistTimer = null;
  }

  async load() {
    if (this.loaded) return;
    this.loaded = true;
    if (!this.storage) return;
    try {
      const data = await this.storage.get(this.storageKey);
      const raw = data?.[this.storageKey];
      if (Array.isArray(raw)) {
        for (const [k, v] of raw) {
          if (k && v && typeof v.translatedText === 'string') {
            this.map.set(k, v);
          }
        }
        this._trim();
      }
    } catch {
      // Ignore corrupt cache storage
    }
  }

  get(key) {
    if (!this.map.has(key)) return null;
    const val = this.map.get(key);
    // Refresh LRU order
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }

  set(key, value) {
    if (this.map.has(key)) {
      this.map.delete(key);
    }
    this.map.set(key, {
      ...value,
      cachedAt: Date.now()
    });
    this._trim();
    this._schedulePersist();
  }

  async clear() {
    this.map.clear();
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }
    if (this.storage) {
      try {
        await this.storage.remove(this.storageKey);
      } catch {
        // Ignore storage removal failure
      }
    }
  }

  size() {
    return this.map.size;
  }

  _trim() {
    while (this.map.size > this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      this.map.delete(oldestKey);
    }
  }

  _schedulePersist() {
    if (!this.storage) return;
    if (this.persistTimer) clearTimeout(this.persistTimer);
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      this.persistNow();
    }, 800);
  }

  async persistNow() {
    if (!this.storage) return;
    try {
      const serialized = Array.from(this.map.entries());
      await this.storage.set({ [this.storageKey]: serialized });
    } catch {
      // Ignore storage quota errors
    }
  }
}
