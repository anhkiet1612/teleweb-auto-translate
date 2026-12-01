import { MESSAGE_TYPES, getDefaultSettings, getLanguageLabel, normalizeLangCode } from '../shared/constants.js';
import { createTranslatorUI } from '../shared/i18n.js';
import { inferLanguageLocally, isLikelySameLanguage } from '../shared/lang-detect.js';
import {
  INLINE_REPLACE_ATTR,
  REPLY_TRANS_ATTR,
  TRANSLATE_ROOT_ATTR,
  applyInlineReplacement,
  applyReplyTranslation,
  clearInlineReplacement,
  clearReplyTranslation,
  ensureTranslateContainer,
  findComposerInput,
  getCurrentChatId,
  scanTelegramMessages
} from './telegram-adapter.js';
import {
  ensureCompactLogoLauncher,
  renderActionButton,
  renderErrorState,
  renderLoadingState,
  renderTranslationResult,
  showToast
} from './ui-renderer.js';

const MAX_CONCURRENT_AUTO_TRANSLATIONS = 3;

class TelegramWebTranslatorController {
  constructor() {
    this.ui = createTranslatorUI(null, document);
    this.settings = getDefaultSettings();
    this.autoQueue = [];
    this.activeAutoCount = 0;
    this.containerMeta = new WeakMap();
    this.chatPartnerLang = new Map();
    this.scanScheduled = false;
    this.mutationObserver = null;
    this.intersectionObserver = null;
  }

  async init() {
    await this.loadSettings();
    this.ui = createTranslatorUI(this.settings.targetLang, document);
    this.setupObservers();
    this.setupKeyboardShortcuts();
    this.setupChromeMessageListener();
    this.setupHashChangeListener();
    this.refreshThemeClass();
    this.renderFloatingControls();
    this.scheduleScan();
  }

  async loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({ type: MESSAGE_TYPES.GET_SETTINGS });
      if (response?.ok && response.settings) {
        this.settings = { ...getDefaultSettings(), ...response.settings };
      }
    } catch {
      // Keep locale-aware defaults if service worker is waking up
    }
  }

  async saveSettings(partial) {
    const prev = { ...this.settings };
    try {
      const response = await chrome.runtime.sendMessage({
        type: MESSAGE_TYPES.SAVE_SETTINGS,
        settings: partial
      });
      if (response?.ok && response.settings) {
        this.settings = { ...getDefaultSettings(), ...response.settings };
      } else {
        this.settings = { ...this.settings, ...partial };
      }
    } catch {
      this.settings = { ...this.settings, ...partial };
    }
    this.handleSettingsChange(prev, this.settings);
  }

  handleSettingsChange(prev, next) {
    if (prev.targetLang !== next.targetLang) {
      this.ui = createTranslatorUI(next.targetLang, document);
    }
    this.renderFloatingControls();

    if (!next.enabled) {
      this.removeMessageInjections();
      return;
    }

    const langOrEngineChanged =
      prev.targetLang !== next.targetLang ||
      prev.sourceMode !== next.sourceMode ||
      prev.sourceLang !== next.sourceLang ||
      prev.engine !== next.engine ||
      prev.enabled !== next.enabled ||
      prev.showButtonOnSameLang !== next.showButtonOnSameLang ||
      prev.showButtonOnOutgoing !== next.showButtonOnOutgoing;

    if (langOrEngineChanged) {
      this.rescanAll(true);
      return;
    }

    if (prev.displayMode !== next.displayMode || prev.translateReplies !== next.translateReplies) {
      this.rerenderExistingTranslations();
    }

    this.scanMessages();
  }

  setupChromeMessageListener() {
    chrome.runtime.onMessage.addListener((message) => {
      if (message?.type === MESSAGE_TYPES.SETTINGS_UPDATED && message.settings) {
        const prev = { ...this.settings };
        this.settings = { ...getDefaultSettings(), ...message.settings };
        this.handleSettingsChange(prev, this.settings);
      } else if (message?.type === MESSAGE_TYPES.TOGGLE_MINI_MENU) {
        const launcher = this.renderFloatingControls();
        launcher?._tgtrToggleMenu?.();
      }
    });
  }

  setupHashChangeListener() {
    window.addEventListener('hashchange', () => {
      this.autoQueue = [];
      this.renderFloatingControls();
      this.scheduleScan();
    });
  }

  setupObservers() {
    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (!this.settings.enabled || !this.settings.autoTranslate) return;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const container = entry.target;
          const meta = this.containerMeta.get(container);
          if (!meta || meta.state !== 'idle' || !meta.shouldAutoTranslate) continue;
          this.enqueueAutoTranslate(container);
        }
      },
      {
        root: null,
        rootMargin: '120px 0px',
        threshold: 0.05
      }
    );

    this.mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        const target = mutation.target;
        if (
          target instanceof Element &&
          (target.closest(`[${TRANSLATE_ROOT_ATTR}]`) ||
            target.closest(`[${INLINE_REPLACE_ATTR}]`) ||
            target.closest(`[${REPLY_TRANS_ATTR}]`) ||
            target.closest('#tgtr-launcher-root') ||
            target.id === 'tgtr-toast')
        ) {
          continue;
        }
        if (
          mutation.type === 'childList' &&
          [...mutation.addedNodes, ...mutation.removedNodes].every(
            (n) =>
              n instanceof Element &&
              (n.hasAttribute(TRANSLATE_ROOT_ATTR) ||
                n.hasAttribute(INLINE_REPLACE_ATTR) ||
                n.hasAttribute(REPLY_TRANS_ATTR) ||
                n.id === 'tgtr-launcher-root' ||
                n.id === 'tgtr-toast')
          )
        ) {
          continue;
        }
        if (mutation.type === 'attributes' && (target === document.documentElement || target === document.body)) {
          this.refreshThemeClass();
          const nextUi = createTranslatorUI(null, document);
          if (nextUi.locale !== this.ui.locale) {
            this.ui = nextUi;
            this.renderFloatingControls();
          }
          continue;
        }
        if (this.settings.enabled) {
          this.scheduleScan();
        }
        break;
      }
    });

    this.mutationObserver.observe(document.body, {
      childList: true,
      subtree: true
    });

    this.mutationObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'lang']
    });
  }

  refreshThemeClass() {
    const html = document.documentElement;
    const body = document.body;
    const isDark =
      html.classList.contains('night') ||
      html.classList.contains('theme-dark') ||
      body.classList.contains('night') ||
      body.classList.contains('theme-dark') ||
      (window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches &&
        !html.classList.contains('theme-light') &&
        !body.classList.contains('theme-light'));

    document.documentElement.setAttribute('data-tgtr-theme', isDark ? 'dark' : 'light');
  }

  scheduleScan() {
    if (this.scanScheduled) return;
    this.scanScheduled = true;
    requestAnimationFrame(() => {
      this.scanScheduled = false;
      this.scanMessages();
    });
  }

  clearAllInlineAndReplyOverlays() {
    for (const el of document.querySelectorAll('.tgtr-replaced')) {
      clearInlineReplacement(el);
    }
    for (const el of document.querySelectorAll(`[${REPLY_TRANS_ATTR}="1"]`)) {
      el.remove();
    }
  }

  /**
   * Removes message buttons & translation overlays while keeping the floating logo launcher accessible.
   */
  removeMessageInjections() {
    this.autoQueue = [];
    this.clearAllInlineAndReplyOverlays();
    const nodes = document.querySelectorAll(`[${TRANSLATE_ROOT_ATTR}="1"]`);
    for (const node of nodes) {
      this.intersectionObserver?.unobserve(node);
      node.remove();
    }
  }

  rescanAll(forceReset = false) {
    if (!this.settings.enabled) {
      this.removeMessageInjections();
      return;
    }
    if (forceReset) {
      this.removeMessageInjections();
    }
    this.scanMessages();
  }

  getDetectedPartnerLang() {
    const chatId = getCurrentChatId();
    const remembered = this.chatPartnerLang.get(chatId);
    if (remembered) return remembered;
    if (this.settings.sourceMode === 'fixed' && this.settings.sourceLang) {
      return this.settings.sourceLang;
    }
    return this.settings.targetLang === 'en' ? 'zh-CN' : 'en';
  }

  recordPartnerLang(langCode) {
    if (!langCode || langCode === 'auto' || langCode === 'unknown') return;
    const targetBase = normalizeLangCode(this.settings.targetLang).split('-')[0];
    const detectedBase = normalizeLangCode(langCode).split('-')[0];
    if (detectedBase === targetBase) return;

    const chatId = getCurrentChatId();
    const prev = this.chatPartnerLang.get(chatId);
    if (prev !== langCode) {
      this.chatPartnerLang.set(chatId, langCode);
      this.renderFloatingControls();
    }
  }

  getEffectiveSourceLang() {
    return this.settings.sourceMode === 'fixed' && this.settings.sourceLang
      ? this.settings.sourceLang
      : 'auto';
  }

  scanMessages() {
    if (!this.settings.enabled) return;

    const descriptors = scanTelegramMessages(document, window.location);
    for (const desc of descriptors) {
      const mainDetection = inferLanguageLocally(desc.text || '');
      const replyDetection = desc.reply?.text ? inferLanguageLocally(desc.reply.text) : { isTranslatable: false };

      const hasTranslatableMain = mainDetection.isTranslatable;
      const hasTranslatableReply = this.settings.translateReplies !== false && replyDetection.isTranslatable;

      if (!hasTranslatableMain && !hasTranslatableReply) continue;

      const primaryDetection = hasTranslatableMain ? mainDetection : replyDetection;

      if (!desc.isOutgoing && primaryDetection.lang !== 'auto' && primaryDetection.confidence >= 0.72) {
        this.recordPartnerLang(primaryDetection.lang);
      }

      const mainSameLang = !hasTranslatableMain || isLikelySameLanguage(mainDetection, this.settings.targetLang);
      const replySameLang = !hasTranslatableReply || isLikelySameLanguage(replyDetection, this.settings.targetLang);
      const allSameLang = mainSameLang && replySameLang;

      if (desc.isOutgoing && !this.settings.showButtonOnOutgoing) {
        continue;
      }

      if (allSameLang && !this.settings.showButtonOnSameLang) {
        continue;
      }

      const mounted = ensureTranslateContainer(desc);
      if (!mounted) continue;
      const { container, isFresh } = mounted;

      const shouldAutoTranslate =
        this.settings.autoTranslate &&
        !allSameLang &&
        (!this.settings.autoTranslateIncomingOnly || !desc.isOutgoing);

      if (isFresh) {
        const meta = {
          descriptor: desc,
          localDetection: primaryDetection,
          mainDetection,
          replyDetection,
          sameLang: allSameLang,
          shouldAutoTranslate,
          state: 'idle',
          result: null,
          replyResult: null,
          showingOriginal: false
        };
        this.containerMeta.set(container, meta);

        renderActionButton(container, {
          localDetection: primaryDetection,
          settings: this.settings,
          ui: this.ui,
          onTranslateClick: () => this.translateContainer(container)
        });

        if (shouldAutoTranslate) {
          this.intersectionObserver?.observe(container);
        }
      } else {
        const meta = this.containerMeta.get(container);
        if (meta) {
          meta.shouldAutoTranslate = shouldAutoTranslate;
          if (shouldAutoTranslate && meta.state === 'idle') {
            this.intersectionObserver?.observe(container);
          }
        }
      }
    }
  }

  applyDisplayedTranslation(container, meta) {
    const { descriptor, result, replyResult, showingOriginal } = meta;
    const displayMode = this.settings.displayMode || 'below';

    if (descriptor.textEl) {
      if (displayMode === 'replace' && !showingOriginal && result?.translatedText) {
        applyInlineReplacement(descriptor.textEl, result.translatedText, { isReply: false });
      } else {
        clearInlineReplacement(descriptor.textEl);
      }
    }

    if (descriptor.reply) {
      if (this.settings.translateReplies !== false && replyResult?.translatedText && !showingOriginal) {
        applyReplyTranslation(descriptor.reply, replyResult.translatedText, displayMode);
      } else {
        clearReplyTranslation(descriptor.reply);
      }
    }

    const displayPayload = result || replyResult;
    if (!displayPayload) return;

    renderTranslationResult(container, displayPayload, {
      displayMode,
      showingOriginal,
      ui: this.ui,
      onToggleOriginal: () => {
        meta.showingOriginal = !meta.showingOriginal;
        this.applyDisplayedTranslation(container, meta);
      },
      onRetranslate: () => this.translateContainer(container, { isAuto: false })
    });
  }

  rerenderExistingTranslations() {
    const containers = document.querySelectorAll(`[${TRANSLATE_ROOT_ATTR}="1"]`);
    for (const container of containers) {
      const meta = this.containerMeta.get(container);
      if (!meta || meta.state !== 'done') continue;
      meta.showingOriginal = false;
      if (
        this.settings.translateReplies !== false &&
        meta.descriptor.reply?.text &&
        !meta.replyResult &&
        meta.replyDetection?.isTranslatable
      ) {
        this.translateContainer(container, { isAuto: false });
      } else {
        this.applyDisplayedTranslation(container, meta);
      }
    }
  }

  enqueueAutoTranslate(container) {
    const meta = this.containerMeta.get(container);
    if (!meta || meta.state !== 'idle') return;
    meta.state = 'queued';
    this.autoQueue.push(container);
    this.drainAutoQueue();
  }

  drainAutoQueue() {
    while (this.activeAutoCount < MAX_CONCURRENT_AUTO_TRANSLATIONS && this.autoQueue.length > 0) {
      const container = this.autoQueue.shift();
      if (!container || !container.isConnected) continue;
      const meta = this.containerMeta.get(container);
      if (!meta || meta.state !== 'queued') continue;

      this.activeAutoCount += 1;
      this.translateContainer(container, { isAuto: true }).finally(() => {
        this.activeAutoCount -= 1;
        this.drainAutoQueue();
      });
    }
  }

  async requestTranslation(text) {
    const response = await chrome.runtime.sendMessage({
      type: MESSAGE_TYPES.TRANSLATE,
      text,
      targetLang: this.settings.targetLang,
      sourceLang: this.getEffectiveSourceLang()
    });
    if (!response?.ok || !response.result) {
      throw new Error(response?.error || this.ui.t('errorGeneric'));
    }
    return response.result;
  }

  async translateContainer(container, { isAuto = false } = {}) {
    const meta = this.containerMeta.get(container);
    if (!meta || !container.isConnected) return;

    meta.state = 'loading';
    meta.showingOriginal = false;
    renderLoadingState(container, { ui: this.ui });

    const { descriptor, mainDetection, replyDetection } = meta;
    const shouldTranslateMain = Boolean(descriptor.text && mainDetection?.isTranslatable);
    const shouldTranslateReply = Boolean(
      this.settings.translateReplies !== false &&
        descriptor.reply?.text &&
        replyDetection?.isTranslatable &&
        (!isLikelySameLanguage(replyDetection, this.settings.targetLang) || this.settings.sourceMode === 'fixed')
    );

    try {
      const [mainRes, replyRes] = await Promise.all([
        shouldTranslateMain ? this.requestTranslation(descriptor.text) : Promise.resolve(null),
        shouldTranslateReply
          ? this.requestTranslation(descriptor.reply.text).catch(() => null)
          : Promise.resolve(null)
      ]);

      if (!container.isConnected) return;

      if (!mainRes && !replyRes) {
        throw new Error(this.ui.t('errorGeneric'));
      }

      meta.state = 'done';
      meta.result = mainRes;
      meta.replyResult = replyRes;

      const detectedLang = mainRes?.detectedLang || replyRes?.detectedLang;
      if (!descriptor.isOutgoing && detectedLang) {
        this.recordPartnerLang(detectedLang);
      }

      const targetBase = normalizeLangCode(this.settings.targetLang).split('-')[0];
      const mainUnchanged =
        !mainRes ||
        (normalizeLangCode(mainRes.detectedLang).split('-')[0] === targetBase &&
          descriptor.text.trim().toLowerCase() === (mainRes.translatedText || '').trim().toLowerCase());
      const replyUnchanged =
        !replyRes ||
        (normalizeLangCode(replyRes.detectedLang).split('-')[0] === targetBase &&
          (descriptor.reply?.text || '').trim().toLowerCase() === (replyRes.translatedText || '').trim().toLowerCase());

      if (isAuto && this.settings.sourceMode !== 'fixed' && mainUnchanged && replyUnchanged) {
        if (this.settings.showButtonOnSameLang) {
          renderActionButton(container, {
            localDetection: meta.localDetection,
            settings: this.settings,
            ui: this.ui,
            onTranslateClick: () => this.translateContainer(container, { isAuto: false })
          });
        } else {
          container.innerHTML = '';
        }
        return;
      }

      this.applyDisplayedTranslation(container, meta);
    } catch (error) {
      if (!container.isConnected) return;
      meta.state = 'error';
      renderErrorState(
        container,
        error?.message || this.ui.t('errorGeneric'),
        () => this.translateContainer(container, { isAuto: false }),
        { ui: this.ui }
      );
    }
  }

  translateAllVisibleMessages() {
    if (!this.settings.enabled) return;
    const containers = document.querySelectorAll(`[${TRANSLATE_ROOT_ATTR}="1"]`);
    let count = 0;
    for (const container of containers) {
      const meta = this.containerMeta.get(container);
      if (!meta || meta.state === 'done' || meta.state === 'loading' || meta.state === 'queued') continue;
      if (meta.sameLang && this.settings.sourceMode !== 'fixed') continue;
      if (this.settings.autoTranslateIncomingOnly && meta.descriptor.isOutgoing) continue;
      this.enqueueAutoTranslate(container);
      count += 1;
    }

    if (count > 0) {
      showToast(document, this.ui.t('toastTranslatingCount', { n: count }));
    } else {
      showToast(document, this.ui.t('toastAllTranslated'));
    }
  }

  setupKeyboardShortcuts() {
    document.addEventListener(
      'keydown',
      (event) => {
        if (!this.settings.enabled || !this.settings.enableComposerShortcut) return;
        if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 't') {
          const composer = findComposerInput(document);
          if (composer && (document.activeElement === composer || composer.contains(document.activeElement))) {
            event.preventDefault();
            event.stopPropagation();
            this.translateComposerDraft();
          }
        }
      },
      true
    );
  }

  async translateComposerDraft() {
    const composer = findComposerInput(document);
    if (!composer) {
      showToast(document, this.ui.t('toastNoComposer'));
      return;
    }

    const draftText = (composer.innerText || composer.textContent || '').trim();
    if (!draftText) {
      showToast(document, this.ui.t('toastEmptyComposer'));
      return;
    }

    const targetLang = this.getDetectedPartnerLang();
    const targetLabel = getLanguageLabel(targetLang);
    showToast(document, this.ui.t('toastTranslatingInput', { lang: targetLabel }), 1800);

    try {
      const response = await chrome.runtime.sendMessage({
        type: MESSAGE_TYPES.TRANSLATE,
        text: draftText,
        targetLang,
        sourceLang: 'auto'
      });

      if (!response?.ok || !response.result?.translatedText) {
        throw new Error(response?.error || this.ui.t('errorGeneric'));
      }

      const translated = response.result.translatedText;
      composer.focus();

      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(composer);
      selection.removeAllRanges();
      selection.addRange(range);

      const inserted = document.execCommand && document.execCommand('insertText', false, translated);
      if (!inserted) {
        composer.textContent = translated;
        composer.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: translated }));
      }

      showToast(document, this.ui.t('toastInputDone', { lang: targetLabel }));
    } catch (error) {
      showToast(document, error?.message || this.ui.t('errorGeneric'));
    }
  }

  async clearCache() {
    try {
      await chrome.runtime.sendMessage({ type: MESSAGE_TYPES.CLEAR_CACHE });
      showToast(document, this.ui.t('cacheCleared'));
    } catch {
      // Ignore
    }
  }

  renderFloatingControls() {
    return ensureCompactLogoLauncher(document, {
      settings: this.settings,
      detectedPartnerLang: this.getDetectedPartnerLang(),
      ui: this.ui,
      onUpdateSettings: (partial) => {
        this.saveSettings(partial);
        if ('enabled' in partial) {
          showToast(document, partial.enabled ? this.ui.t('toastEnabled') : this.ui.t('toastDisabled'));
        } else if ('autoTranslate' in partial) {
          showToast(document, partial.autoTranslate ? this.ui.t('toastAutoOn') : this.ui.t('toastAutoOff'));
        } else if ('displayMode' in partial) {
          showToast(
            document,
            partial.displayMode === 'replace' ? this.ui.t('toastReplace') : this.ui.t('toastBilingual')
          );
        } else if ('customApiUrl' in partial) {
          showToast(document, this.ui.t('saved'));
        }
      },
      onTranslateAllVisible: () => this.translateAllVisibleMessages(),
      onTranslateComposer: () => this.translateComposerDraft(),
      onClearCache: () => this.clearCache()
    });
  }
}

const controller = new TelegramWebTranslatorController();
controller.init();
