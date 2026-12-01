import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import {
  TRANSLATE_ROOT_ATTR,
  applyInlineReplacement,
  applyReplyTranslation,
  clearInlineReplacement,
  clearReplyTranslation,
  detectTelegramClient,
  ensureTranslateContainer,
  extractCleanMessageText,
  findComposerInput,
  scanTelegramMessages
} from '../extension/src/content/telegram-adapter.js';
import {
  ensureCompactLogoLauncher,
  renderActionButton,
  renderTranslationResult
} from '../extension/src/content/ui-renderer.js';
import { getDefaultSettings, getLanguageLabel } from '../extension/src/shared/constants.js';
import { createTranslatorUI } from '../extension/src/shared/i18n.js';
import { inferLanguageLocally } from '../extension/src/shared/lang-detect.js';

const WEB_K_HTML = `
<!DOCTYPE html>
<html lang="en">
<body>
  <div class="bubbles-inner">
    <div class="bubble service is-date"><div class="service-msg">Today</div></div>
    <div class="bubble is-in" data-mid="101">
      <div class="bubble-content-wrapper">
        <div class="bubble-content">
          <div class="name"><span class="peer-title">Kilo Mills</span></div>
          <div class="reply">
            <div class="reply-content">
              <div class="reply-title">Lucky Boy</div>
              <div class="reply-subtitle">我无法进行扫描，我觉得你的礼品卡已经用完了，兄弟。</div>
            </div>
          </div>
          <div class="message spoilers-container">
            <span class="translatable-message">我刚刚才充的礼品卡，余额充足</span>
            <span class="time"><span class="time-inner">19:01</span></span>
          </div>
          <div class="reactions">❤️ 2</div>
        </div>
      </div>
    </div>
    <div class="bubble is-out" data-mid="102">
      <div class="bubble-content-wrapper">
        <div class="bubble-content">
          <div class="message spoilers-container">
            Mình đang xử lý ngay đây
            <span class="time"><span class="time-inner">19:31</span></span>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="input-message-input input-field-input-fake" contenteditable="true">Placeholder</div>
  <div class="input-message-input" contenteditable="true" data-peer-id="12345">Xin chào</div>
</body>
</html>
`;

const WEB_A_HTML = `
<!DOCTYPE html>
<html lang="zh-CN">
<body>
  <div id="MiddleColumn">
    <div class="Message message-list-item" data-message-id="501">
      <div class="message-content-wrapper">
        <div class="message-content text has-solid-background">
          <div class="content-inner">
            <div class="EmbeddedMessage">
              <div class="message-title">Lucky Boy</div>
              <div class="embedded-text-wrapper"><p>Can you check the gift card balance?</p></div>
            </div>
            <div class="text-content clearfix with-meta">
              Hello from Tokyo!<br>Let's deploy tonight <img class="emoji" alt="🚀" />
              <span class="MessageMeta"><span>19:45</span></span>
            </div>
          </div>
          <div class="Reactions"><button>👍 3</button></div>
        </div>
      </div>
    </div>
  </div>
  <div id="editable-message-text" contenteditable="true"></div>
</body>
</html>
`;

test('Global i18n: native endonyms & automatic UI locale detection work across world languages', () => {
  assert.equal(getLanguageLabel('en'), 'English');
  assert.equal(getLanguageLabel('zh-CN'), '简体中文');
  assert.equal(getLanguageLabel('ja'), '日本語');
  assert.equal(getLanguageLabel('ru'), 'Русский');
  assert.equal(getLanguageLabel('vi'), 'Tiếng Việt');

  const enUi = createTranslatorUI('en-US');
  assert.equal(enUi.locale, 'en');
  assert.equal(enUi.t('modeAuto'), 'All → Yours');
  assert.equal(enUi.t('modeFixed'), '1 Lang → Yours');
  assert.equal(enUi.t('displayReplace'), 'Replace');

  const zhUi = createTranslatorUI('zh-CN');
  assert.equal(zhUi.locale, 'zh-CN');
  assert.equal(zhUi.t('modeAuto'), '全部 → 我的');
  assert.equal(zhUi.t('displayReplace'), '替换原文');

  const jaUi = createTranslatorUI('ja');
  assert.equal(jaUi.locale, 'ja');
  assert.equal(jaUi.t('translate'), '翻訳');

  const viUi = createTranslatorUI('vi-VN');
  assert.equal(viUi.locale, 'vi');
  assert.equal(viUi.t('modeAuto'), 'Tất cả → Bạn');
  assert.equal(viUi.t('modeFixed'), '1 ngôn ngữ → Bạn');
  assert.equal(viUi.t('displayBilingual'), 'Song ngữ');

  const ruDefaults = getDefaultSettings('ru-RU');
  assert.equal(ruDefaults.targetLang, 'ru');
});

test('Telegram Web K: extracts main text AND reply quote, supports replace mode & below mode cleanly', () => {
  const dom = new JSDOM(WEB_K_HTML, { url: 'https://web.telegram.org/k/#-100999' });
  const { document, location } = dom.window;

  assert.equal(detectTelegramClient(document, location), 'web-k');

  const messages = scanTelegramMessages(document, location);
  assert.equal(messages.length, 2);

  const incoming = messages[0];
  assert.equal(incoming.id, '101');
  assert.equal(incoming.text, '我刚刚才充的礼品卡，余额充足');
  assert.equal(incoming.reply?.text, '我无法进行扫描，我觉得你的礼品卡已经用完了，兄弟。');

  const localDetection = inferLanguageLocally(incoming.text);
  assert.equal(localDetection.lang, 'zh-CN');

  const mounted = ensureTranslateContainer(incoming);
  assert.equal(mounted.isFresh, true);
  assert.ok(mounted.container.classList.contains('tgtr-client-web-k'));

  const enUi = createTranslatorUI('en');
  renderActionButton(mounted.container, {
    localDetection,
    settings: { ...getDefaultSettings('en'), sourceMode: 'fixed', sourceLang: 'zh-CN', targetLang: 'en' },
    ui: enUi,
    onTranslateClick: () => {}
  });
  assert.equal(mounted.container.querySelector('.tgtr-btn-label').textContent, 'Translate (ZH → EN)');

  // Test 'below' mode for reply quote
  applyReplyTranslation(incoming.reply, 'I cannot scan it, I think your gift card is used up, bro.', 'below');
  assert.equal(
    incoming.reply.containerEl.querySelector('.tgtr-reply-translation')?.textContent,
    'I cannot scan it, I think your gift card is used up, bro.'
  );

  // Test 'replace' mode on BOTH main message and reply quote
  applyInlineReplacement(incoming.textEl, 'I just loaded the gift card, plenty of balance.');
  applyReplyTranslation(incoming.reply, 'Cannot scan it, card seems empty.', 'replace');

  assert.ok(incoming.textEl.classList.contains('tgtr-replaced'));
  assert.ok(incoming.reply.textEl.classList.contains('tgtr-replaced-reply'));
  assert.equal(extractCleanMessageText(incoming.textEl), '我刚刚才充的礼品卡，余额充足');
  assert.equal(
    extractCleanMessageText(incoming.reply.textEl, { allowInsideReply: true }),
    '我无法进行扫描，我觉得你的礼品卡已经用完了，兄弟。'
  );

  let toggled = false;
  renderTranslationResult(
    mounted.container,
    {
      translatedText: 'I just loaded the gift card, plenty of balance.',
      detectedLang: 'zh-CN',
      detectedLangName: '简体中文',
      targetLang: 'en',
      targetLangName: 'English',
      engine: 'google'
    },
    {
      displayMode: 'replace',
      showingOriginal: false,
      ui: enUi,
      onToggleOriginal: () => {
        toggled = true;
      }
    }
  );

  assert.equal(mounted.container.querySelector('.tgtr-translated-text'), null);
  const toggleBtn = mounted.container.querySelector('.tgtr-mini-toggle');
  assert.equal(toggleBtn.textContent, 'Original');
  toggleBtn.click();
  assert.equal(toggled, true);

  clearInlineReplacement(incoming.textEl);
  clearReplyTranslation(incoming.reply);
  assert.equal(incoming.textEl.classList.contains('tgtr-replaced'), false);

  const recycled = ensureTranslateContainer({ ...incoming, id: '999', text: 'New recycled message', reply: null });
  assert.equal(recycled.isFresh, true);
  assert.equal(incoming.mountParent.querySelectorAll(`[${TRANSLATE_ROOT_ATTR}="1"]`).length, 1);

  assert.equal(findComposerInput(document)?.getAttribute('data-peer-id'), '12345');
});

test('Telegram Web A: extracts clean text AND EmbeddedMessage reply quote; Chrome UI lang is never overridden by <html lang="en">', () => {
  const dom = new JSDOM(WEB_A_HTML, { url: 'https://web.telegram.org/a/#123456' });
  const { document, location } = dom.window;

  assert.equal(detectTelegramClient(document, location), 'web-a');

  // Even when page <html lang="en">, Chrome UI language 'vi' MUST win
  const prevChrome = globalThis.chrome;
  globalThis.chrome = { i18n: { getUILanguage: () => 'vi' } };
  try {
    const ui = createTranslatorUI();
    assert.equal(ui.locale, 'vi');
    assert.equal(ui.t('modeAuto'), 'Tất cả → Bạn');
    assert.equal(ui.t('autoTranslate'), 'Tự động dịch');
    assert.equal(ui.t('translateReplies'), 'Dịch câu rep');
  } finally {
    globalThis.chrome = prevChrome;
  }

  const messages = scanTelegramMessages(document, location);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].text, "Hello from Tokyo!\nLet's deploy tonight 🚀");
  assert.equal(messages[0].reply?.text, 'Can you check the gift card balance?');

  applyInlineReplacement(messages[0].textEl, '来自东京的问候！');
  assert.ok(messages[0].textEl.querySelector('.MessageMeta'));
  assert.equal(extractCleanMessageText(messages[0].textEl), "Hello from Tokyo!\nLet's deploy tonight 🚀");
});

test('Compact logo launcher: toggle switches & searchable custom language picker stay open and never break on updates', () => {
  const dom = new JSDOM('<!DOCTYPE html><html lang="en"><body></body></html>');
  const { document } = dom.window;

  const updates = [];
  let currentSettings = getDefaultSettings('en');
  const ui = createTranslatorUI('en');

  const sync = () =>
    ensureCompactLogoLauncher(document, {
      settings: currentSettings,
      detectedPartnerLang: 'zh-CN',
      ui,
      onUpdateSettings: (partial) => {
        updates.push(partial);
        currentSettings = { ...currentSettings, ...partial };
        sync();
      },
      onTranslateAllVisible: () => {},
      onTranslateComposer: () => {},
      onClearCache: () => {}
    });

  const launcher = sync();
  assert.ok(launcher);
  assert.equal(launcher.classList.contains('is-open'), false);

  // Open mini menu
  launcher.querySelector('.tgtr-logo-fab').click();
  assert.equal(launcher.classList.contains('is-open'), true);

  // Click blue/white Master Power pill button -> OFF, menu stays open & logo remains accessible
  const powerBtn = launcher.querySelector('.tgtr-power-btn[data-toggle="enabled"]');
  assert.equal(powerBtn.classList.contains('is-on'), true);
  assert.equal(powerBtn.textContent, 'ON');
  powerBtn.click();
  assert.deepEqual(updates.at(-1), { enabled: false });
  assert.equal(launcher.classList.contains('is-open'), true);
  assert.equal(powerBtn.getAttribute('aria-pressed'), 'false');
  assert.equal(powerBtn.classList.contains('is-on'), false);
  assert.equal(powerBtn.textContent, 'OFF');

  // Turn back ON
  powerBtn.click();
  assert.deepEqual(updates.at(-1), { enabled: true });

  // Verify Auto-translate & Translate Replies toggle buttons have micro-comments and blue/white state
  const autoBtn = launcher.querySelector('.tgtr-toggle-btn[data-toggle="autoTranslate"]');
  const replyBtn = launcher.querySelector('.tgtr-toggle-btn[data-toggle="translateReplies"]');
  assert.equal(autoBtn.classList.contains('is-on'), false);
  assert.equal(replyBtn.classList.contains('is-on'), true);
  assert.ok(autoBtn.querySelector('.tgtr-toggle-btn-hint')?.textContent.length > 0);
  assert.ok(replyBtn.querySelector('.tgtr-toggle-btn-hint')?.textContent.length > 0);

  autoBtn.click();
  assert.deepEqual(updates.at(-1), { autoTranslate: true });
  assert.equal(autoBtn.classList.contains('is-on'), true);

  // Open target language custom picker
  const targetTrigger = launcher.querySelector('.tgtr-lang-trigger[data-picker="targetLang"]');
  targetTrigger.click();
  const picker = launcher.querySelector('[data-role="lang-picker"]');
  assert.equal(picker.classList.contains('hidden'), false);

  // Simulate background live sync while picker is open — MUST NOT close or destroy picker!
  sync();
  assert.equal(picker.classList.contains('hidden'), false);
  assert.equal(launcher.classList.contains('is-open'), true);

  // Search for Japanese ("Japan") and click 日本語
  const search = launcher.querySelector('.tgtr-lang-search');
  search.value = 'Japan';
  search.dispatchEvent(new dom.window.Event('input', { bubbles: true }));

  const jaOption = launcher.querySelector('.tgtr-lang-option[data-code="ja"]');
  assert.ok(jaOption, 'Should find 日本語 via search');
  assert.equal(jaOption.querySelector('.tgtr-lang-opt-name').textContent, '日本語');

  jaOption.click();
  assert.deepEqual(updates.at(-1), { targetLang: 'ja' });
  assert.equal(targetTrigger.querySelector('.tgtr-lang-trigger-text').textContent, '日本語');
  // Menu stays open after choosing language, picker closes cleanly
  assert.equal(launcher.classList.contains('is-open'), true);
  assert.equal(picker.classList.contains('hidden'), true);
});
