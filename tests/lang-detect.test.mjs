import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inferLanguageLocally,
  isLikelySameLanguage,
  isTranslatableText,
  stripNonTranslatableTokens
} from '../extension/src/shared/lang-detect.js';

test('stripNonTranslatableTokens removes URLs, mentions, and commands', () => {
  assert.equal(stripNonTranslatableTokens('Check https://t.me/test @alice #news'), 'Check');
  assert.equal(stripNonTranslatableTokens('https://example.com'), '');
});

test('isTranslatableText filters out pure emojis, numbers, links, and handles CJK', () => {
  assert.equal(isTranslatableText('😂😂🔥'), false);
  assert.equal(isTranslatableText('123456789'), false);
  assert.equal(isTranslatableText('https://telegram.org @bot /start'), false);
  assert.equal(isTranslatableText('好'), true);
  assert.equal(isTranslatableText('Hi'), true);
});

test('inferLanguageLocally accurately detects non-Latin scripts', () => {
  assert.equal(inferLanguageLocally('Привет, как дела сегодня?').lang, 'ru');
  assert.equal(inferLanguageLocally('Привіт, як справи сьогодні? Це дуже добре').lang, 'uk');
  assert.equal(inferLanguageLocally('こんにちは、元気ですか？').lang, 'ja');
  assert.equal(inferLanguageLocally('안녕하세요 반갑습니다').lang, 'ko');
  assert.equal(inferLanguageLocally('你好，今天天气很好').lang, 'zh-CN');
  assert.equal(inferLanguageLocally('สวัสดีครับ สบายดีไหม').lang, 'th');
  assert.equal(inferLanguageLocally('مرحبا كيف حالك اليوم').lang, 'ar');
});

test('inferLanguageLocally detects Vietnamese vs English/European Latin messages', () => {
  const vi = inferLanguageLocally('Mình đang dùng Telegram Web nhưng không hiểu tiếng nước ngoài');
  assert.equal(vi.lang, 'vi');
  assert.equal(isLikelySameLanguage(vi, 'vi'), true);

  const en = inferLanguageLocally('Hello everyone, please check this update from the team!');
  assert.equal(en.lang, 'en');
  assert.equal(isLikelySameLanguage(en, 'vi'), false);

  const fr = inferLanguageLocally('Bonjour tout le monde, merci beaucoup pour votre aide!');
  assert.equal(fr.lang, 'fr');

  const de = inferLanguageLocally('Hallo zusammen, danke für die schnelle Hilfe heute!');
  assert.equal(de.lang, 'de');
});
