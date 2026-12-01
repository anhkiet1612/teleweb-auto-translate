import { normalizeLangCode, getLanguageLabel } from '../shared/constants.js';
import { inferLanguageLocally } from '../shared/lang-detect.js';
import { buildCacheKey } from './cache.js';

const MAX_GOOGLE_CHUNK = 1600;

/**
 * Splits long text cleanly by paragraphs or sentences without breaking words mid-way.
 */
export function splitTextIntoChunks(text, maxLen = MAX_GOOGLE_CHUNK) {
  if (!text || text.length <= maxLen) return [text || ''];
  const chunks = [];
  const paragraphs = text.split(/(\n+)/);
  let current = '';

  for (const part of paragraphs) {
    if ((current + part).length <= maxLen) {
      current += part;
      continue;
    }
    if (current.trim()) {
      chunks.push(current);
      current = '';
    }
    if (part.length <= maxLen) {
      current = part;
      continue;
    }
    // Split very long single paragraph on sentence boundaries or spaces
    const sentences = part.match(/[^.!?。！？\n]+[.!?。！？\n]*\s*/g) || [part];
    for (const sentence of sentences) {
      if ((current + sentence).length <= maxLen) {
        current += sentence;
      } else {
        if (current) chunks.push(current);
        if (sentence.length <= maxLen) {
          current = sentence;
        } else {
          // Hard split on spaces
          let rest = sentence;
          while (rest.length > maxLen) {
            let cut = rest.lastIndexOf(' ', maxLen);
            if (cut < maxLen * 0.5) cut = maxLen;
            chunks.push(rest.slice(0, cut));
            rest = rest.slice(cut);
          }
          current = rest;
        }
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * Parses Google Translate gtx JSON array payload.
 */
export function parseGoogleGtxResponse(data) {
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error('Invalid response from Google Translate');
  }
  const translatedText = data[0]
    .map((segment) => (Array.isArray(segment) && typeof segment[0] === 'string' ? segment[0] : ''))
    .join('');

  let rawLang = typeof data[2] === 'string' ? data[2] : null;
  if (!rawLang && Array.isArray(data[8]) && Array.isArray(data[8][0]) && typeof data[8][0][0] === 'string') {
    rawLang = data[8][0][0];
  }

  const detectedLang = normalizeLangCode(rawLang || 'auto');
  const confidence = typeof data[6] === 'number' ? data[6] : null;

  return {
    translatedText: translatedText.trim(),
    detectedLang,
    confidence
  };
}

export async function translateWithGoogleGtx(text, targetLang, sourceLang = 'auto', fetchImpl = fetch) {
  const chunks = splitTextIntoChunks(text, MAX_GOOGLE_CHUNK);
  const translatedParts = [];
  let detectedLang = 'auto';
  let confidence = null;

  for (const chunk of chunks) {
    const params = new URLSearchParams({
      client: 'gtx',
      sl: sourceLang || 'auto',
      tl: targetLang,
      dt: 't',
      q: chunk
    });

    const url = `https://translate.googleapis.com/translate_a/single?${params.toString()}`;
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Google Translate HTTP ${response.status}`);
    }

    const data = await response.json();
    const parsed = parseGoogleGtxResponse(data);
    translatedParts.push(parsed.translatedText);

    if (detectedLang === 'auto' && parsed.detectedLang && parsed.detectedLang !== 'auto') {
      detectedLang = parsed.detectedLang;
      confidence = parsed.confidence;
    }
  }

  return {
    translatedText: translatedParts.join('\n').trim(),
    detectedLang,
    confidence,
    engine: 'google'
  };
}

export async function translateWithMyMemory(text, targetLang, sourceLang = 'auto', fetchImpl = fetch) {
  let effectiveSource = sourceLang;
  if (!effectiveSource || effectiveSource === 'auto') {
    const local = inferLanguageLocally(text);
    effectiveSource = local.lang && local.lang !== 'auto' && local.lang !== 'unknown' ? local.lang : 'en';
  }

  const srcCode = effectiveSource === 'zh-CN' ? 'zh-CN' : effectiveSource.split('-')[0];
  const tgtCode = targetLang === 'zh-CN' ? 'zh-CN' : targetLang.split('-')[0];

  const chunks = splitTextIntoChunks(text, 450);
  const parts = [];

  for (const chunk of chunks) {
    const params = new URLSearchParams({
      q: chunk,
      langpair: `${srcCode}|${tgtCode}`
    });
    const url = `https://api.mymemory.translated.net/get?${params.toString()}`;
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) {
      throw new Error(`MyMemory HTTP ${response.status}`);
    }
    const data = await response.json();
    const translated = data?.responseData?.translatedText;
    if (!translated || data?.responseStatus >= 400) {
      throw new Error(data?.responseDetails || 'MyMemory returned no translation');
    }
    parts.push(translated);
  }

  return {
    translatedText: parts.join('\n').trim(),
    detectedLang: normalizeLangCode(effectiveSource),
    confidence: 0.7,
    engine: 'mymemory'
  };
}

export async function translateWithCustomLlm(text, targetLang, sourceLang = 'auto', settings = {}, fetchImpl = fetch) {
  const apiUrl = (settings.customApiUrl || '').trim();
  const apiKey = (settings.customApiKey || '').trim();
  const model = (settings.customModel || 'gpt-4o-mini').trim();

  if (!apiUrl) {
    throw new Error('Custom API URL is not configured');
  }

  const targetName = getLanguageLabel(targetLang);
  const systemPrompt = [
    'You are a precise chat translator for Telegram messages.',
    '1. Automatically infer the source language ISO 639-1 code (or zh-CN / zh-TW for Chinese).',
    `2. Translate the message naturally into ${targetName} (${targetLang}), preserving tone, slang meaning, emojis, links, @mentions, and line breaks.`,
    '3. Respond ONLY with valid JSON: {"detectedLang":"<code_like_en_or_ru>","translatedText":"<translation>"}. No markdown fences.'
  ].join('\n');

  const headers = {
    'Content-Type': 'application/json'
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const response = await fetchImpl(apiUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: sourceLang && sourceLang !== 'auto'
            ? `[Source hint: ${sourceLang}]\n${text}`
            : text
        }
      ]
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Custom LLM HTTP ${response.status}${errText ? `: ${errText.slice(0, 120)}` : ''}`);
  }

  const data = await response.json();
  const rawContent = data?.choices?.[0]?.message?.content?.trim();
  if (!rawContent) {
    throw new Error('Custom LLM returned empty content');
  }

  const cleanedJson = rawContent
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  try {
    const parsed = JSON.parse(cleanedJson);
    if (typeof parsed.translatedText === 'string') {
      return {
        translatedText: parsed.translatedText.trim(),
        detectedLang: normalizeLangCode(parsed.detectedLang || sourceLang || 'auto'),
        confidence: 0.95,
        engine: 'custom_llm'
      };
    }
  } catch {
    // Fallback if model returned plain text
  }

  const localFallback = inferLanguageLocally(text);
  return {
    translatedText: rawContent,
    detectedLang: localFallback.lang !== 'unknown' ? localFallback.lang : 'auto',
    confidence: 0.6,
    engine: 'custom_llm'
  };
}

/**
 * Orchestrates caching, in-flight deduplication, engine routing, and fallback.
 */
export class TranslatorService {
  constructor({ cache, fetchImpl = fetch } = {}) {
    this.cache = cache;
    this.fetchImpl = fetchImpl;
    this.inflight = new Map();
  }

  async translate({ text, targetLang = 'en', sourceLang = 'auto', settings = {} }) {
    const cleanText = (text || '').trim();
    if (!cleanText) {
      throw new Error('Nothing to translate');
    }

    const engine = settings.engine || 'google';
    const cacheKey = buildCacheKey(engine, targetLang, sourceLang, cleanText);

    if (this.cache) {
      await this.cache.load();
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return {
          ...cached,
          fromCache: true
        };
      }
    }

    if (this.inflight.has(cacheKey)) {
      return this.inflight.get(cacheKey);
    }

    const job = this._executeTranslation({ cleanText, targetLang, sourceLang, engine, settings, cacheKey })
      .finally(() => {
        this.inflight.delete(cacheKey);
      });

    this.inflight.set(cacheKey, job);
    return job;
  }

  async _executeTranslation({ cleanText, targetLang, sourceLang, engine, settings, cacheKey }) {
    let result;
    const errors = [];

    if (engine === 'custom_llm') {
      try {
        result = await translateWithCustomLlm(cleanText, targetLang, sourceLang, settings, this.fetchImpl);
      } catch (err) {
        errors.push(`Custom LLM: ${err.message}`);
        result = await translateWithGoogleGtx(cleanText, targetLang, sourceLang, this.fetchImpl);
        result.fallbackNotice = 'Custom AI failed — switched to Google Translate';
      }
    } else if (engine === 'mymemory') {
      try {
        result = await translateWithMyMemory(cleanText, targetLang, sourceLang, this.fetchImpl);
      } catch (err) {
        errors.push(`MyMemory: ${err.message}`);
        result = await translateWithGoogleGtx(cleanText, targetLang, sourceLang, this.fetchImpl);
        result.fallbackNotice = 'MyMemory failed — switched to Google Translate';
      }
    } else {
      try {
        result = await translateWithGoogleGtx(cleanText, targetLang, sourceLang, this.fetchImpl);
      } catch (err) {
        errors.push(`Google: ${err.message}`);
        try {
          result = await translateWithMyMemory(cleanText, targetLang, sourceLang, this.fetchImpl);
          result.fallbackNotice = 'Google unavailable — switched to MyMemory';
        } catch (fallbackErr) {
          errors.push(`MyMemory: ${fallbackErr.message}`);
          throw new Error(`Translation failed (${errors.join(' | ')})`);
        }
      }
    }

    // If caller explicitly specified sourceLang (A -> B mode), keep that normalized code
    if (sourceLang && sourceLang !== 'auto') {
      result.detectedLang = normalizeLangCode(sourceLang);
    } else if (!result.detectedLang || result.detectedLang === 'auto') {
      const local = inferLanguageLocally(cleanText);
      if (local.lang && local.lang !== 'unknown' && local.lang !== 'auto') {
        result.detectedLang = local.lang;
      }
    }

    const payload = {
      translatedText: result.translatedText,
      detectedLang: result.detectedLang || 'auto',
      detectedLangName: getLanguageLabel(result.detectedLang),
      targetLang,
      targetLangName: getLanguageLabel(targetLang),
      confidence: result.confidence,
      engine: result.engine,
      fallbackNotice: result.fallbackNotice || null,
      fromCache: false
    };

    if (this.cache) {
      this.cache.set(cacheKey, payload);
    }

    return payload;
  }
}
