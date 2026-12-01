import {
  ENGINE_META,
  SUPPORTED_LANGUAGES,
  getLanguageLabel,
  getLanguageShort,
  normalizeLangCode
} from '../shared/constants.js';
import { createTranslatorUI } from '../shared/i18n.js';

const GOOGLE_LOGO_SVG = `<svg class="tgtr-brand-svg" viewBox="0 0 24 24" aria-hidden="true">
  <path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.3-1 2.4-2.1 3.1v2.6h3.4c2-1.8 3-4.5 3-7.6z"/>
  <path fill="#34A853" d="M12 22c2.8 0 5.1-.9 6.8-2.5l-3.4-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.8v2.7C4.5 19.8 8 22 12 22z"/>
  <path fill="#FBBC05" d="M6.3 13.7c-.2-.6-.3-1.1-.3-1.7s.1-1.2.3-1.7V7.6H2.8C2.1 9 1.8 10.4 1.8 12s.3 3 1 4.4l3.5-2.7z"/>
  <path fill="#EA4335" d="M12 6.1c1.5 0 2.9.5 3.9 1.5l2.9-2.9C17.1 3 14.8 2 12 2 8 2 4.5 4.2 2.8 7.6l3.5 2.7c.8-2.4 3.1-4.2 5.7-4.2z"/>
</svg>`;

const MYMEMORY_LOGO_SVG = `<svg class="tgtr-brand-svg" viewBox="0 0 24 24" aria-hidden="true">
  <rect x="2" y="2" width="20" height="20" rx="6" fill="#0EA5E9"/>
  <path fill="#FFFFFF" d="M6.5 16.5V7.5h2.2l3.3 4.9 3.3-4.9h2.2v9h-2.1v-5.6L12 15.6l-3.4-4.7v5.6H6.5z"/>
</svg>`;

const AI_LOGO_SVG = `<svg class="tgtr-brand-svg" viewBox="0 0 24 24" aria-hidden="true">
  <rect x="2" y="2" width="20" height="20" rx="6" fill="#7C3AED"/>
  <path fill="#FFFFFF" d="M12 5l1.6 4.4L18 11l-4.4 1.6L12 17l-1.6-4.4L6 11l4.4-1.6L12 5zm5.2 9.8l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"/>
</svg>`;

const COPY_SVG = `<svg class="tgtr-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
const CHEVRON_SVG = `<svg class="tgtr-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>`;
const CHEVRON_DOWN_SVG = `<svg class="tgtr-icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;
const SWAP_SVG = `<svg class="tgtr-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`;
const TRASH_SVG = `<svg class="tgtr-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`;

export function getEngineLogoSvg(engine = 'google') {
  if (engine === 'mymemory') return MYMEMORY_LOGO_SVG;
  if (engine === 'custom_llm') return AI_LOGO_SVG;
  return GOOGLE_LOGO_SVG;
}

/**
 * Renders the initial Translate action button underneath a Telegram message.
 */
export function renderActionButton(container, { localDetection, settings, ui, onTranslateClick }) {
  const i18n = ui || createTranslatorUI(null, container.ownerDocument);
  container.innerHTML = '';

  const bar = container.ownerDocument.createElement('div');
  bar.className = 'tgtr-action-bar';

  const btn = container.ownerDocument.createElement('button');
  btn.type = 'button';
  btn.className = 'tgtr-btn';

  const targetLang = settings?.targetLang || 'en';
  const targetShort = getLanguageShort(targetLang);
  const engine = settings?.engine || 'google';

  let labelText = `${i18n.t('translate')} → ${targetShort}`;
  let titleText = `${i18n.t('autoDetect')} → ${getLanguageLabel(targetLang)}`;

  if (settings?.sourceMode === 'fixed' && settings?.sourceLang) {
    const srcShort = getLanguageShort(settings.sourceLang);
    labelText = `${i18n.t('translate')} (${srcShort} → ${targetShort})`;
    titleText = `${getLanguageLabel(settings.sourceLang)} → ${getLanguageLabel(targetLang)}`;
  } else {
    const inferred =
      localDetection?.lang && localDetection.lang !== 'auto' && localDetection.lang !== 'unknown'
        ? localDetection.lang
        : null;
    if (inferred && normalizeLangCode(inferred).split('-')[0] !== normalizeLangCode(targetLang).split('-')[0]) {
      labelText = `${i18n.t('translate')} (${getLanguageShort(inferred)} → ${targetShort})`;
      titleText = `${getLanguageLabel(inferred)} → ${getLanguageLabel(targetLang)}`;
    }
  }

  btn.title = titleText;
  btn.innerHTML = `<span class="tgtr-btn-logo">${getEngineLogoSvg(engine)}</span><span class="tgtr-btn-label"></span>`;
  btn.querySelector('.tgtr-btn-label').textContent = labelText;

  btn.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    onTranslateClick();
  });

  bar.appendChild(btn);
  container.appendChild(bar);
}

/**
 * Renders a subtle loading indicator while waiting for translation.
 */
export function renderLoadingState(container, { ui } = {}) {
  const i18n = ui || createTranslatorUI(null, container.ownerDocument);
  container.innerHTML = '';
  const box = container.ownerDocument.createElement('div');
  box.className = 'tgtr-loading';
  box.innerHTML = `<span class="tgtr-spinner" aria-hidden="true"></span><span></span>`;
  box.querySelector('span:last-child').textContent = i18n.t('translating');
  container.appendChild(box);
}

/**
 * Renders an error state with a retry button.
 */
export function renderErrorState(container, errorMessage, onRetry, { ui } = {}) {
  const i18n = ui || createTranslatorUI(null, container.ownerDocument);
  container.innerHTML = '';
  const box = container.ownerDocument.createElement('div');
  box.className = 'tgtr-error';

  const msg = container.ownerDocument.createElement('span');
  msg.className = 'tgtr-error-text';
  msg.textContent = errorMessage || i18n.t('errorGeneric');

  const retryBtn = container.ownerDocument.createElement('button');
  retryBtn.type = 'button';
  retryBtn.className = 'tgtr-link-btn';
  retryBtn.textContent = i18n.t('retry');
  retryBtn.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    onRetry();
  });

  box.append(msg, retryBtn);
  container.appendChild(box);
}

/**
 * Renders the translated result block underneath the message.
 */
export function renderTranslationResult(
  container,
  result,
  {
    displayMode = 'below',
    showingOriginal = false,
    ui = null,
    onToggleOriginal = null,
    onRetranslate = null
  } = {}
) {
  const i18n = ui || createTranslatorUI(null, container.ownerDocument);
  container.innerHTML = '';
  const doc = container.ownerDocument;

  const wrapper = doc.createElement('div');
  wrapper.className = `tgtr-result ${displayMode === 'replace' ? 'is-replace-mode' : ''}`;

  const header = doc.createElement('div');
  header.className = 'tgtr-result-header';

  const badge = doc.createElement('span');
  badge.className = 'tgtr-lang-badge';
  const srcName = result.detectedLangName || getLanguageLabel(result.detectedLang);
  const tgtName = result.targetLangName || getLanguageLabel(result.targetLang);
  badge.innerHTML = `<span class="tgtr-badge-logo">${getEngineLogoSvg(result.engine)}</span><span class="tgtr-badge-text"></span>`;
  badge.querySelector('.tgtr-badge-text').textContent = `${srcName} → ${tgtName}`;

  const controls = doc.createElement('div');
  controls.className = 'tgtr-result-controls';

  if (displayMode === 'replace' && onToggleOriginal) {
    const origBtn = doc.createElement('button');
    origBtn.type = 'button';
    origBtn.className = 'tgtr-mini-toggle';
    origBtn.innerHTML = `${SWAP_SVG}<span></span>`;
    origBtn.querySelector('span').textContent = showingOriginal ? i18n.t('translated') : i18n.t('original');
    origBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      onToggleOriginal();
    });
    controls.appendChild(origBtn);
  }

  if (result.translatedText) {
    const copyBtn = doc.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'tgtr-icon-btn';
    copyBtn.title = i18n.t('copy');
    copyBtn.innerHTML = COPY_SVG;
    copyBtn.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      try {
        await navigator.clipboard.writeText(result.translatedText);
        copyBtn.classList.add('is-copied');
        copyBtn.title = i18n.t('copied');
        setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyBtn.title = i18n.t('copy');
        }, 1400);
      } catch {
        // Clipboard blocked
      }
    });
    controls.appendChild(copyBtn);
  }

  let toggleBtn = null;
  if (displayMode !== 'replace' && result.translatedText) {
    toggleBtn = doc.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'tgtr-icon-btn tgtr-toggle-btn';
    toggleBtn.title = i18n.t('hide');
    toggleBtn.innerHTML = CHEVRON_SVG;
    controls.appendChild(toggleBtn);
  }

  header.append(badge, controls);
  wrapper.appendChild(header);

  if (displayMode !== 'replace' && result.translatedText) {
    const body = doc.createElement('div');
    body.className = 'tgtr-translated-text';
    body.textContent = result.translatedText;
    wrapper.appendChild(body);
  }

  if (result.fallbackNotice) {
    const notice = doc.createElement('div');
    notice.className = 'tgtr-notice';
    notice.textContent = result.fallbackNotice;
    wrapper.appendChild(notice);
  }

  if (toggleBtn) {
    let collapsed = false;
    toggleBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      collapsed = !collapsed;
      wrapper.classList.toggle('is-collapsed', collapsed);
      toggleBtn.title = collapsed ? i18n.t('show') : i18n.t('hide');
    });
  }

  if (onRetranslate) {
    badge.style.cursor = 'pointer';
    badge.title = i18n.t('retranslateHint');
    badge.addEventListener('dblclick', (event) => {
      event.preventDefault();
      event.stopPropagation();
      onRetranslate();
    });
  }

  container.appendChild(wrapper);
}

/**
 * Stateful, non-rebuilding Compact Brand Logo Launcher + Mini Menu with custom inline language picker
 * and sliding toggle switches. Never destroys DOM on updates, so selecting languages NEVER slams shut.
 */
export function ensureCompactLogoLauncher(
  doc,
  {
    settings,
    detectedPartnerLang,
    ui,
    onUpdateSettings,
    onTranslateAllVisible,
    onTranslateComposer,
    onClearCache
  }
) {
  const i18n = ui || createTranslatorUI(null, doc);

  let root = doc.getElementById('tgtr-launcher-root');
  if (!settings.showFloatingBar) {
    if (root) root.remove();
    return null;
  }

  // Create skeleton ONCE — subsequent calls only sync text/classes/values without destroying open pickers!
  if (!root) {
    root = doc.createElement('div');
    root.id = 'tgtr-launcher-root';
    root.className = 'tgtr-launcher-root';

    root.innerHTML = `
      <button type="button" class="tgtr-logo-fab" aria-label="Menu">
        <span class="tgtr-fab-logo"></span>
        <span class="tgtr-fab-dot" aria-hidden="true"></span>
      </button>

      <div class="tgtr-mini-menu" role="dialog">
        <div class="tgtr-menu-head">
          <div class="tgtr-menu-brand">
            <span class="tgtr-menu-brand-logo"></span>
            <span class="tgtr-menu-brand-name"></span>
          </div>
          <div class="tgtr-menu-head-actions">
            <button type="button" class="tgtr-power-btn" data-toggle="enabled" aria-pressed="true"></button>
            <button type="button" class="tgtr-head-icon-btn" data-action="clear-cache">${TRASH_SVG}</button>
            <button type="button" class="tgtr-menu-close">×</button>
          </div>
        </div>

        <div class="tgtr-menu-body">
          <div class="tgtr-menu-section">
            <div class="tgtr-seg" data-seg="sourceMode">
              <button type="button" class="tgtr-seg-btn" data-value="auto" data-i18n="modeAuto" data-i18n-tip="modeAutoTip"></button>
              <button type="button" class="tgtr-seg-btn" data-value="fixed" data-i18n="modeFixed" data-i18n-tip="modeFixedTip"></button>
            </div>

            <div class="tgtr-lang-row">
              <span class="tgtr-auto-chip" data-role="auto-chip" data-i18n="autoDetect"></span>
              <button type="button" class="tgtr-lang-trigger" data-picker="sourceLang">
                <span class="tgtr-lang-trigger-text"></span>
                ${CHEVRON_DOWN_SVG}
              </button>
              <span class="tgtr-arrow">→</span>
              <button type="button" class="tgtr-lang-trigger" data-picker="targetLang">
                <span class="tgtr-lang-trigger-text"></span>
                ${CHEVRON_DOWN_SVG}
              </button>
            </div>

            <div class="tgtr-lang-picker hidden" data-role="lang-picker">
              <input type="text" class="tgtr-lang-search" autocomplete="off" spellcheck="false" />
              <div class="tgtr-lang-list" role="listbox"></div>
            </div>
          </div>

          <div class="tgtr-menu-section">
            <div class="tgtr-seg" data-seg="displayMode">
              <button type="button" class="tgtr-seg-btn" data-value="below" data-i18n="displayBilingual"></button>
              <button type="button" class="tgtr-seg-btn" data-value="replace" data-i18n="displayReplace"></button>
            </div>
          </div>

          <div class="tgtr-toggle-grid">
            <button type="button" class="tgtr-toggle-btn" data-toggle="autoTranslate" data-i18n-tip="autoTranslateTip" aria-pressed="false">
              <span class="tgtr-toggle-btn-title" data-i18n="autoTranslate"></span>
              <span class="tgtr-toggle-btn-hint" data-i18n="autoTranslateHint"></span>
            </button>
            <button type="button" class="tgtr-toggle-btn" data-toggle="translateReplies" data-i18n-tip="translateRepliesTip" aria-pressed="true">
              <span class="tgtr-toggle-btn-title" data-i18n="translateReplies"></span>
              <span class="tgtr-toggle-btn-hint" data-i18n="translateRepliesHint"></span>
            </button>
          </div>

          <div class="tgtr-engine-strip">
            <button type="button" class="tgtr-engine-chip" data-engine="google">${GOOGLE_LOGO_SVG}<span>Google</span></button>
            <button type="button" class="tgtr-engine-chip" data-engine="mymemory">${MYMEMORY_LOGO_SVG}<span>MyMem</span></button>
            <button type="button" class="tgtr-engine-chip" data-engine="custom_llm">${AI_LOGO_SVG}<span>AI</span></button>
          </div>

          <div class="tgtr-ai-box hidden" data-role="ai-box">
            <input type="url" class="tgtr-input" data-ai-field="customApiUrl" placeholder="https://api.openai.com/v1/chat/completions" />
            <input type="password" class="tgtr-input" data-ai-field="customApiKey" placeholder="API Key (sk-...)" />
            <div class="tgtr-ai-row">
              <input type="text" class="tgtr-input" data-ai-field="customModel" placeholder="gpt-4o-mini" />
              <button type="button" class="tgtr-ai-save" data-action="save-ai"></button>
            </div>
          </div>

          <div class="tgtr-menu-actions">
            <button type="button" class="tgtr-act-btn" data-action="all" data-i18n="translateAll"></button>
            <button type="button" class="tgtr-act-btn tgtr-act-primary" data-action="composer"></button>
          </div>
        </div>
      </div>
    `;

    doc.body.appendChild(root);

    // State attached cleanly to launcher element
    const state = {
      activePickerField: null, // 'sourceLang' | 'targetLang' | null
      settings: { ...settings },
      callbacks: { onUpdateSettings, onTranslateAllVisible, onTranslateComposer, onClearCache },
      i18n
    };
    root._tgtrState = state;

    const fab = root.querySelector('.tgtr-logo-fab');
    const menu = root.querySelector('.tgtr-mini-menu');
    const closeBtn = root.querySelector('.tgtr-menu-close');
    const pickerEl = root.querySelector('[data-role="lang-picker"]');
    const searchInput = root.querySelector('.tgtr-lang-search');
    const langList = root.querySelector('.tgtr-lang-list');

    const closePicker = () => {
      state.activePickerField = null;
      pickerEl.classList.add('hidden');
      root.querySelectorAll('.tgtr-lang-trigger').forEach((b) => b.classList.remove('is-open'));
    };

    const renderPickerList = (query = '') => {
      const field = state.activePickerField;
      if (!field) return;
      const currentCode = state.settings[field];
      const q = query.trim().toLowerCase();

      const filtered = SUPPORTED_LANGUAGES.filter((lang) => {
        if (!q) return true;
        return (
          lang.name.toLowerCase().includes(q) ||
          lang.englishName.toLowerCase().includes(q) ||
          lang.code.toLowerCase().includes(q) ||
          lang.short.toLowerCase().includes(q)
        );
      });

      langList.innerHTML = '';
      if (filtered.length === 0) {
        const empty = doc.createElement('div');
        empty.className = 'tgtr-lang-empty';
        empty.textContent = state.i18n.t('noResults');
        langList.appendChild(empty);
        return;
      }

      for (const lang of filtered) {
        const item = doc.createElement('button');
        item.type = 'button';
        item.className = `tgtr-lang-option ${lang.code === currentCode ? 'is-selected' : ''}`;
        item.setAttribute('role', 'option');
        item.setAttribute('data-code', lang.code);
        item.innerHTML = `<span class="tgtr-lang-opt-name"></span><span class="tgtr-lang-opt-short"></span>`;
        item.querySelector('.tgtr-lang-opt-name').textContent = lang.name;
        item.querySelector('.tgtr-lang-opt-short').textContent = lang.short;

        // Handle click cleanly without closing the outer menu
        item.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          const chosenField = state.activePickerField;
          closePicker();
          if (chosenField && state.settings[chosenField] !== lang.code) {
            state.callbacks.onUpdateSettings({ [chosenField]: lang.code });
          }
        });
        langList.appendChild(item);
      }
    };

    const openPicker = (field) => {
      if (state.activePickerField === field) {
        closePicker();
        return;
      }
      state.activePickerField = field;
      pickerEl.classList.remove('hidden');
      root.querySelectorAll('.tgtr-lang-trigger').forEach((b) => {
        b.classList.toggle('is-open', b.getAttribute('data-picker') === field);
      });
      searchInput.value = '';
      renderPickerList('');
      setTimeout(() => searchInput.focus(), 0);
    };

    fab.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const willOpen = !root.classList.contains('is-open');
      root.classList.toggle('is-open', willOpen);
      if (!willOpen) closePicker();
    });

    closeBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      closePicker();
      root.classList.remove('is-open');
    });

    // Prevent clicks inside menu from bubbling to document outside-click listener
    menu.addEventListener('click', (event) => {
      event.stopPropagation();
    });

    // Toggle buttons (Master Power ON/OFF, Auto-translate, Translate replies)
    for (const btn of root.querySelectorAll('[data-toggle]')) {
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const field = btn.getAttribute('data-toggle');
        const currentVal = field === 'translateReplies' ? state.settings[field] !== false : Boolean(state.settings[field]);
        state.callbacks.onUpdateSettings({ [field]: !currentVal });
      });
    }

    // Segmented controls (sourceMode, displayMode)
    for (const seg of root.querySelectorAll('.tgtr-seg')) {
      const field = seg.getAttribute('data-seg');
      for (const btn of seg.querySelectorAll('.tgtr-seg-btn')) {
        btn.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          const value = btn.getAttribute('data-value');
          if (field === 'sourceMode' && value === 'auto') closePicker();
          if (state.settings[field] !== value) {
            state.callbacks.onUpdateSettings({ [field]: value });
          }
        });
      }
    }

    // Language picker triggers
    for (const trigger of root.querySelectorAll('.tgtr-lang-trigger')) {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        openPicker(trigger.getAttribute('data-picker'));
      });
    }

    searchInput.addEventListener('input', () => {
      renderPickerList(searchInput.value);
    });

    // Engine selector chips
    for (const chip of root.querySelectorAll('.tgtr-engine-chip')) {
      chip.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const nextEngine = chip.getAttribute('data-engine');
        if (nextEngine && nextEngine !== state.settings.engine) {
          state.callbacks.onUpdateSettings({ engine: nextEngine });
        }
      });
    }

    // Save AI config button
    root.querySelector('[data-action="save-ai"]')?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const customApiUrl = root.querySelector('[data-ai-field="customApiUrl"]')?.value.trim() || '';
      const customApiKey = root.querySelector('[data-ai-field="customApiKey"]')?.value.trim() || '';
      const customModel = root.querySelector('[data-ai-field="customModel"]')?.value.trim() || 'gpt-4o-mini';
      state.callbacks.onUpdateSettings({
        engine: 'custom_llm',
        customApiUrl,
        customApiKey,
        customModel
      });
    });

    // Clear cache button
    root.querySelector('[data-action="clear-cache"]')?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      state.callbacks.onClearCache?.();
    });

    // Quick action buttons
    root.querySelector('[data-action="all"]')?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      closePicker();
      root.classList.remove('is-open');
      state.callbacks.onTranslateAllVisible();
    });

    root.querySelector('[data-action="composer"]')?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      closePicker();
      root.classList.remove('is-open');
      state.callbacks.onTranslateComposer();
    });

    // Outside click & Escape handling (bound once per document)
    if (!doc._tgtrOutsideBound) {
      doc._tgtrOutsideBound = true;
      doc.addEventListener('click', (event) => {
        const launcher = doc.getElementById('tgtr-launcher-root');
        if (!launcher || !launcher.classList.contains('is-open')) return;
        const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
        const inside = path.includes(launcher) || launcher.contains(event.target);
        if (!inside) {
          launcher._tgtrClosePicker?.();
          launcher.classList.remove('is-open');
        }
      });
      doc.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          const launcher = doc.getElementById('tgtr-launcher-root');
          if (!launcher) return;
          if (launcher._tgtrState?.activePickerField) {
            launcher._tgtrClosePicker?.();
          } else {
            launcher.classList.remove('is-open');
          }
        }
      });
    }

    root._tgtrClosePicker = closePicker;
    root._tgtrToggleMenu = () => {
      const willOpen = !root.classList.contains('is-open');
      root.classList.toggle('is-open', willOpen);
      if (!willOpen) closePicker();
    };
  }

  // Sync live state into existing DOM elements (zero innerHTML destruction!)
  const state = root._tgtrState;
  state.settings = { ...settings };
  state.callbacks = { onUpdateSettings, onTranslateAllVisible, onTranslateComposer, onClearCache };
  state.i18n = i18n;

  const engine = settings.engine || 'google';
  const engineMeta = ENGINE_META[engine] || ENGINE_META.google;
  const sourceMode = settings.sourceMode || 'auto';
  const sourceLang = settings.sourceLang || 'en';
  const targetLang = settings.targetLang || 'en';
  const displayMode = settings.displayMode || 'below';
  const isEnabled = Boolean(settings.enabled);
  const replyLangShort = getLanguageShort(detectedPartnerLang || (sourceMode === 'fixed' ? sourceLang : 'en'));

  // Update FAB logo & active dot
  const fab = root.querySelector('.tgtr-logo-fab');
  fab.classList.toggle('is-auto-on', isEnabled && Boolean(settings.autoTranslate));
  fab.classList.toggle('is-disabled', !isEnabled);
  fab.title = `${engineMeta.name} • ${i18n.t('openMenuHint')}`;
  root.querySelector('.tgtr-fab-logo').innerHTML = getEngineLogoSvg(engine);
  root.querySelector('.tgtr-menu-brand-logo').innerHTML = getEngineLogoSvg(engine);
  root.querySelector('.tgtr-menu-brand-name').textContent = engineMeta.name;

  // Update localized labels & tooltips
  for (const el of root.querySelectorAll('[data-i18n]')) {
    el.textContent = i18n.t(el.getAttribute('data-i18n'));
  }
  for (const el of root.querySelectorAll('[data-i18n-tip]')) {
    el.title = i18n.t(el.getAttribute('data-i18n-tip'));
  }
  root.querySelector('.tgtr-menu-close').title = i18n.t('close');
  root.querySelector('[data-action="clear-cache"]').title = i18n.t('clearCache');
  root.querySelector('.tgtr-lang-search').placeholder = i18n.t('searchLang');
  root.querySelector('[data-action="save-ai"]').textContent = i18n.t('save');

  // Update blue/white toggle buttons
  const powerBtn = root.querySelector('.tgtr-power-btn[data-toggle="enabled"]');
  if (powerBtn) {
    powerBtn.classList.toggle('is-on', isEnabled);
    powerBtn.setAttribute('aria-pressed', isEnabled ? 'true' : 'false');
    powerBtn.textContent = isEnabled ? i18n.t('powerOn') : i18n.t('powerOff');
    powerBtn.title = i18n.t('enableTranslationTip');
  }

  const setToggleButton = (field, on) => {
    const btn = root.querySelector(`.tgtr-toggle-btn[data-toggle="${field}"]`);
    if (!btn) return;
    btn.classList.toggle('is-on', Boolean(on));
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  };
  setToggleButton('autoTranslate', Boolean(settings.autoTranslate));
  setToggleButton('translateReplies', settings.translateReplies !== false);

  // Dim body controls slightly if master switch is OFF
  root.querySelector('.tgtr-menu-body')?.classList.toggle('is-muted', !isEnabled);

  // Update segmented controls
  root.querySelectorAll('[data-seg="sourceMode"] .tgtr-seg-btn').forEach((b) => {
    b.classList.toggle('is-active', b.getAttribute('data-value') === sourceMode);
  });
  root.querySelectorAll('[data-seg="displayMode"] .tgtr-seg-btn').forEach((b) => {
    b.classList.toggle('is-active', b.getAttribute('data-value') === displayMode);
  });

  // Update Auto chip vs Source language trigger visibility
  const autoChip = root.querySelector('[data-role="auto-chip"]');
  const srcTrigger = root.querySelector('.tgtr-lang-trigger[data-picker="sourceLang"]');
  const tgtTrigger = root.querySelector('.tgtr-lang-trigger[data-picker="targetLang"]');

  autoChip.classList.toggle('hidden', sourceMode === 'fixed');
  srcTrigger.classList.toggle('hidden', sourceMode !== 'fixed');
  srcTrigger.querySelector('.tgtr-lang-trigger-text').textContent = getLanguageLabel(sourceLang);
  tgtTrigger.querySelector('.tgtr-lang-trigger-text').textContent = getLanguageLabel(targetLang);

  // Update engine chips & AI box
  root.querySelectorAll('.tgtr-engine-chip').forEach((c) => {
    c.classList.toggle('is-active', c.getAttribute('data-engine') === engine);
  });
  const aiBox = root.querySelector('[data-role="ai-box"]');
  aiBox.classList.toggle('hidden', engine !== 'custom_llm');

  // Only sync AI input values if user isn't currently typing in them
  for (const field of ['customApiUrl', 'customApiKey', 'customModel']) {
    const input = aiBox.querySelector(`[data-ai-field="${field}"]`);
    if (input && doc.activeElement !== input) {
      input.value = settings[field] || '';
    }
  }

  // Update composer action button
  const composerBtn = root.querySelector('[data-action="composer"]');
  composerBtn.textContent = `${i18n.t('translateInput')} → ${replyLangShort}`;
  composerBtn.title = `${i18n.t('translateInput')} → ${getLanguageLabel(detectedPartnerLang || 'en')} (Alt+T)`;

  return root;
}

/**
 * Displays a small non-intrusive toast notification at the bottom of Telegram Web.
 */
export function showToast(doc, message, durationMs = 2400) {
  let toast = doc.getElementById('tgtr-toast');
  if (!toast) {
    toast = doc.createElement('div');
    toast.id = 'tgtr-toast';
    toast.className = 'tgtr-toast';
    doc.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, durationMs);
}
