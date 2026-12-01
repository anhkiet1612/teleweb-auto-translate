import test from 'node:test';
import assert from 'node:assert/strict';
import { translateWithGoogleGtx } from '../extension/src/background/translator.js';

test('LIVE: Google Translate GTX auto-detects Russian and translates to Vietnamese', async () => {
  const res = await translateWithGoogleGtx('Привет, добро пожаловать в наш чат!', 'vi', 'auto');
  assert.equal(res.detectedLang, 'ru');
  assert.ok(res.translatedText.length > 5);
  console.log('RU -> VI:', res);
});

test('LIVE: Google Translate GTX auto-detects Japanese and translates to Vietnamese', async () => {
  const res = await translateWithGoogleGtx('明日の会議は何時からですか？', 'vi', 'auto');
  assert.equal(res.detectedLang, 'ja');
  assert.ok(res.translatedText.length > 5);
  console.log('JA -> VI:', res);
});

test('LIVE: Google Translate GTX auto-detects English and translates to Vietnamese', async () => {
  const res = await translateWithGoogleGtx('Chrome translate does not work properly on Telegram Web.', 'vi', 'auto');
  assert.equal(res.detectedLang, 'en');
  assert.ok(res.translatedText.length > 5);
  console.log('EN -> VI:', res);
});
