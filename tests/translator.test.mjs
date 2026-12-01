import test from 'node:test';
import assert from 'node:assert/strict';
import { TranslationCache } from '../extension/src/background/cache.js';
import {
  TranslatorService,
  parseGoogleGtxResponse,
  splitTextIntoChunks
} from '../extension/src/background/translator.js';

test('parseGoogleGtxResponse joins multi-segment text and extracts detected language', () => {
  const mockPayload = [
    [
      ['Xin chào thế giới. ', 'Hello world. ', null, null, 1],
      ['Hôm nay bạn thế nào?', 'How are you today?', null, null, 1]
    ],
    null,
    'en',
    null,
    null,
    null,
    0.98
  ];

  const parsed = parseGoogleGtxResponse(mockPayload);
  assert.equal(parsed.translatedText, 'Xin chào thế giới. Hôm nay bạn thế nào?');
  assert.equal(parsed.detectedLang, 'en');
  assert.equal(parsed.confidence, 0.98);
});

test('splitTextIntoChunks splits long text below max length without dropping content', () => {
  const paragraph = 'This is a sample sentence for chunking. '.repeat(60);
  const chunks = splitTextIntoChunks(paragraph, 500);
  assert.ok(chunks.length >= 4);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= 500);
  }
  assert.equal(chunks.join('').replace(/\s+/g, ' ').trim(), paragraph.replace(/\s+/g, ' ').trim());
});

test('TranslatorService caches translations and deduplicates concurrent requests', async () => {
  let fetchCalls = 0;
  const mockFetch = async () => {
    fetchCalls += 1;
    return {
      ok: true,
      async json() {
        return [[['Chào buổi sáng', 'Good morning']], null, 'en', null, null, null, 0.99];
      }
    };
  };

  const cache = new TranslationCache({ maxEntries: 50 });
  const service = new TranslatorService({ cache, fetchImpl: mockFetch });

  const [res1, res2] = await Promise.all([
    service.translate({ text: 'Good morning', targetLang: 'vi' }),
    service.translate({ text: 'Good morning', targetLang: 'vi' })
  ]);

  assert.equal(fetchCalls, 1);
  assert.equal(res1.translatedText, 'Chào buổi sáng');
  assert.equal(res1.detectedLang, 'en');
  assert.equal(res1.detectedLangName, 'English');
  assert.equal(res2.translatedText, 'Chào buổi sáng');

  const res3 = await service.translate({ text: 'Good morning', targetLang: 'vi' });
  assert.equal(fetchCalls, 1);
  assert.equal(res3.fromCache, true);
});

test('TranslatorService automatically falls back to MyMemory when Google fails', async () => {
  const calls = [];
  const mockFetch = async (url) => {
    calls.push(url);
    if (url.includes('translate.googleapis.com')) {
      return { ok: false, status: 429 };
    }
    return {
      ok: true,
      async json() {
        return {
          responseStatus: 200,
          responseData: { translatedText: 'Xin chào mọi người' }
        };
      }
    };
  };

  const service = new TranslatorService({ cache: new TranslationCache(), fetchImpl: mockFetch });
  const res = await service.translate({
    text: 'Привет всем',
    targetLang: 'vi',
    settings: { engine: 'google' }
  });

  assert.equal(calls.length, 2);
  assert.equal(res.engine, 'mymemory');
  assert.equal(res.detectedLang, 'ru');
  assert.equal(res.translatedText, 'Xin chào mọi người');
  assert.ok(res.fallbackNotice);
});

test('TranslatorService parses Custom OpenAI-compatible JSON responses', async () => {
  const mockFetch = async () => ({
    ok: true,
    async json() {
      return {
        choices: [
          {
            message: {
              content: '```json\n{"detectedLang":"ja","translatedText":"Hẹn gặp lại ngày mai nhé!"}\n```'
            }
          }
        ]
      };
    }
  });

  const service = new TranslatorService({ cache: new TranslationCache(), fetchImpl: mockFetch });
  const res = await service.translate({
    text: 'また明日会いましょう！',
    targetLang: 'vi',
    settings: {
      engine: 'custom_llm',
      customApiUrl: 'https://api.example.com/v1/chat/completions',
      customApiKey: 'test-key',
      customModel: 'gpt-4o-mini'
    }
  });

  assert.equal(res.engine, 'custom_llm');
  assert.equal(res.detectedLang, 'ja');
  assert.equal(res.detectedLangName, '日本語');
  assert.equal(res.translatedText, 'Hẹn gặp lại ngày mai nhé!');
});

test('TranslatorService passes explicit source language in fixed A -> B mode', async () => {
  let requestedUrl = '';
  const mockFetch = async (url) => {
    requestedUrl = url;
    return {
      ok: true,
      async json() {
        return [[['Thẻ quà tôi vừa nạp đã đủ số dư.', '我刚刚才充的礼品卡，余额充足']], null, 'zh-CN', null, null, null, 1];
      }
    };
  };

  const service = new TranslatorService({ cache: new TranslationCache(), fetchImpl: mockFetch });
  const res = await service.translate({
    text: '我刚刚才充的礼品卡，余额充足',
    sourceLang: 'zh-CN',
    targetLang: 'vi',
    settings: { engine: 'google' }
  });

  assert.ok(requestedUrl.includes('sl=zh-CN'));
  assert.ok(requestedUrl.includes('tl=vi'));
  assert.equal(res.detectedLang, 'zh-CN');
  assert.equal(res.translatedText, 'Thẻ quà tôi vừa nạp đã đủ số dư.');
});
