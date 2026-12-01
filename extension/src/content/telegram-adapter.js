/**
 * Telegram Web A (/a/) and Telegram Web K (/k/) DOM Adapter.
 * Safely extracts clean message text + quoted reply text (excluding timestamps, reactions,
 * and our own injected translation nodes) and provides non-destructive in-place replace helpers.
 */

export const TRANSLATE_ROOT_ATTR = 'data-tg-translate-root';
export const INLINE_REPLACE_ATTR = 'data-tg-inline-replace';
export const REPLY_TRANS_ATTR = 'data-tg-reply-translation';

const EXCLUDED_TEXT_SELECTORS = [
  `[${TRANSLATE_ROOT_ATTR}]`,
  `[${INLINE_REPLACE_ATTR}]`,
  `[${REPLY_TRANS_ATTR}]`,
  '.tgtr-inline-replacement',
  '.tgtr-reply-translation',
  '.time',
  '.time-inner',
  '.MessageMeta',
  '.message-time',
  '.reactions',
  '.reactions-element',
  '.Reactions',
  '.reply',
  '.Reply',
  '.reply-title',
  '.EmbeddedMessage',
  '.embedded-message',
  '.embedded-sender',
  '.name',
  '.message-title',
  '.peer-title',
  '.sender-title',
  '.admin-title',
  '.webpage',
  '.WebPage',
  '.reply-markup',
  '.InlineButtons',
  '.message-date-group',
  '.translatable-message-loading',
  '.bubble-service-message',
  'button'
].join(', ');

/**
 * Detects whether the current document is Telegram Web A, Web K, or unknown.
 */
export function detectTelegramClient(doc = document, loc = globalThis.location) {
  const pathname = loc?.pathname || '';
  if (pathname.startsWith('/a')) return 'web-a';
  if (pathname.startsWith('/k')) return 'web-k';

  if (doc.querySelector('.Message.message-list-item, #MiddleColumn, #editable-message-text')) {
    return 'web-a';
  }
  if (doc.querySelector('.bubble[data-mid], .bubbles-inner, .input-message-input')) {
    return 'web-k';
  }
  return 'generic';
}

/**
 * Returns a stable identifier for the currently open chat.
 */
export function getCurrentChatId(loc = globalThis.location, doc = document) {
  if (loc?.hash && loc.hash.length > 1) {
    return loc.hash.slice(1);
  }
  const titleEl = doc.querySelector('.chat-info .peer-title, .ChatInfo .fullName, .MiddleHeader .fullName');
  const title = titleEl?.textContent?.trim();
  return title || 'default-chat';
}

/**
 * Extracts clean text from a message or reply element without mutating the live DOM.
 */
export function extractCleanMessageText(textElement, { allowInsideReply = false } = {}) {
  if (!textElement) return '';

  const clone = textElement.cloneNode(true);

  const selector = allowInsideReply
    ? [
        `[${TRANSLATE_ROOT_ATTR}]`,
        `[${INLINE_REPLACE_ATTR}]`,
        `[${REPLY_TRANS_ATTR}]`,
        '.tgtr-inline-replacement',
        '.tgtr-reply-translation',
        '.reply-title',
        '.message-title',
        '.embedded-sender',
        '.peer-title',
        '.time',
        '.MessageMeta',
        'button'
      ].join(', ')
    : EXCLUDED_TEXT_SELECTORS;

  const excluded = clone.querySelectorAll(selector);
  for (const el of excluded) {
    el.remove();
  }

  // Convert emoji <img> tags back into their Unicode alt characters
  const emojiImgs = clone.querySelectorAll('img[alt]');
  for (const img of emojiImgs) {
    const alt = img.getAttribute('alt') || '';
    const textNode = textElement.ownerDocument.createTextNode(alt);
    img.replaceWith(textNode);
  }

  // Convert <br> into newlines
  const breaks = clone.querySelectorAll('br');
  for (const br of breaks) {
    br.replaceWith(textElement.ownerDocument.createTextNode('\n'));
  }

  const raw = clone.textContent || '';
  return raw
    .replace(/\u200B/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extracts quoted reply metadata from a Web K bubble.
 */
function extractWebKReply(bubbleContent) {
  const replyContainer = bubbleContent.querySelector('.reply, .quote-like.reply');
  if (!replyContainer) return null;

  const subtitleEl =
    replyContainer.querySelector('.reply-subtitle .translatable-message') ||
    replyContainer.querySelector('.reply-subtitle') ||
    replyContainer.querySelector('.reply-content .subtitle') ||
    replyContainer.querySelector('.reply-content .translatable-message');

  if (!subtitleEl) return null;

  const text = extractCleanMessageText(subtitleEl, { allowInsideReply: true });
  if (!text) return null;

  return {
    containerEl: replyContainer,
    mountAfterEl: replyContainer.querySelector('.reply-subtitle') || subtitleEl,
    textEl: subtitleEl,
    text
  };
}

/**
 * Extracts quoted reply metadata from a Web A message.
 */
function extractWebAReply(contentEl) {
  const embedded = contentEl.querySelector('.EmbeddedMessage');
  if (!embedded) return null;

  const textEl =
    embedded.querySelector('.embedded-text-wrapper > p') ||
    embedded.querySelector('.embedded-text-wrapper') ||
    embedded.querySelector('.message-text > p') ||
    embedded.querySelector('.message-text');

  if (!textEl) return null;

  const text = extractCleanMessageText(textEl, { allowInsideReply: true });
  if (!text) return null;

  return {
    containerEl: embedded,
    mountAfterEl: embedded.querySelector('.embedded-text-wrapper') || textEl,
    textEl,
    text
  };
}

/**
 * Resolves a single Web K message bubble (.bubble) into a normalized descriptor.
 */
function parseWebKMessage(bubbleEl) {
  if (!bubbleEl || bubbleEl.classList.contains('service') || bubbleEl.classList.contains('is-date')) {
    return null;
  }

  const bubbleContent = bubbleEl.querySelector('.bubble-content') || bubbleEl;
  const translatableEl = bubbleContent.querySelector('.message .translatable-message');
  const messageEl = bubbleContent.querySelector('.message');
  const textEl = translatableEl || messageEl;
  const reply = extractWebKReply(bubbleContent);

  const text = textEl ? extractCleanMessageText(textEl) : '';
  if (!text && !reply) return null;

  const id = bubbleEl.getAttribute('data-mid') || bubbleEl.dataset?.mid || '';
  const isOutgoing = bubbleEl.classList.contains('is-out');

  return {
    client: 'web-k',
    id,
    rootEl: bubbleEl,
    textEl: textEl || messageEl,
    mountParent: messageEl?.parentElement || bubbleContent,
    mountAfterEl: messageEl || reply?.containerEl || null,
    isOutgoing,
    text,
    reply
  };
}

/**
 * Resolves a single Web A message (.Message) into a normalized descriptor.
 */
function parseWebAMessage(messageEl) {
  if (!messageEl || messageEl.classList.contains('ActionMessage')) {
    return null;
  }

  const contentEl = messageEl.querySelector('.message-content');
  if (!contentEl) return null;

  const textEl = contentEl.querySelector('.text-content');
  const reply = extractWebAReply(contentEl);

  const text = textEl ? extractCleanMessageText(textEl) : '';
  if (!text && !reply) return null;

  const id = messageEl.getAttribute('data-message-id') || messageEl.id || '';
  const isOutgoing = messageEl.classList.contains('own');
  const contentInner = textEl?.closest('.content-inner') || contentEl.querySelector('.content-inner');

  return {
    client: 'web-a',
    id,
    rootEl: messageEl,
    textEl,
    mountParent: contentInner || contentEl,
    mountAfterEl: textEl || reply?.containerEl || null,
    isOutgoing,
    text,
    reply
  };
}

/**
 * Finds all translatable message descriptors currently rendered in the document.
 */
export function scanTelegramMessages(doc = document, loc = globalThis.location) {
  const client = detectTelegramClient(doc, loc);
  const results = [];
  const seenRoots = new Set();

  if (client === 'web-k' || client === 'generic') {
    const bubbles = doc.querySelectorAll('.bubble[data-mid], .bubble.is-in, .bubble.is-out');
    for (const bubble of bubbles) {
      if (seenRoots.has(bubble)) continue;
      const parsed = parseWebKMessage(bubble);
      if (parsed) {
        seenRoots.add(bubble);
        results.push(parsed);
      }
    }
  }

  if (client === 'web-a' || (client === 'generic' && results.length === 0)) {
    const messages = doc.querySelectorAll('.Message.message-list-item, .Message[data-message-id]');
    for (const msg of messages) {
      if (seenRoots.has(msg)) continue;
      const parsed = parseWebAMessage(msg);
      if (parsed) {
        seenRoots.add(msg);
        results.push(parsed);
      }
    }
  }

  return results;
}

/**
 * Finds the active message composer contenteditable box in Telegram Web K or Web A.
 */
export function findComposerInput(doc = document) {
  const webA = doc.querySelector('#editable-message-text[contenteditable="true"]');
  if (webA) return webA;

  const webKCandidates = doc.querySelectorAll('.input-message-input[contenteditable="true"]');
  for (const el of webKCandidates) {
    if (!el.classList.contains('input-field-input-fake') && el.getAttribute('data-peer-id') !== null) {
      return el;
    }
  }
  for (const el of webKCandidates) {
    if (!el.classList.contains('input-field-input-fake')) {
      return el;
    }
  }
  return null;
}

/**
 * Computes a compact signature for message + reply text to detect virtual-list DOM recycling or edits.
 */
export function hashMessageText(text) {
  let hash = 5381;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) + hash) ^ text.charCodeAt(i);
  }
  return `${text.length}:${(hash >>> 0).toString(36)}`;
}

/**
 * Non-destructively replaces visible text inside targetEl with translatedText while preserving
 * Telegram's original DOM nodes, timestamps (.time / .MessageMeta), and framework state.
 */
export function applyInlineReplacement(targetEl, translatedText, { isReply = false } = {}) {
  if (!targetEl || !translatedText) return;
  const doc = targetEl.ownerDocument;
  targetEl.classList.add('tgtr-replaced');
  if (isReply) {
    targetEl.classList.add('tgtr-replaced-reply');
  }

  let span = targetEl.querySelector(`:scope > [${INLINE_REPLACE_ATTR}="1"]`);
  if (!span) {
    span = doc.createElement('span');
    span.setAttribute(INLINE_REPLACE_ATTR, '1');
    span.className = isReply ? 'tgtr-inline-replacement tgtr-inline-replacement-reply' : 'tgtr-inline-replacement';
    // Insert at the start so .time / .MessageMeta stay at the end
    targetEl.insertBefore(span, targetEl.firstChild);
  }
  span.textContent = translatedText;
}

/**
 * Restores original text visibility inside targetEl by removing inline replacement overlay.
 */
export function clearInlineReplacement(targetEl) {
  if (!targetEl) return;
  targetEl.classList.remove('tgtr-replaced', 'tgtr-replaced-reply');
  const span = targetEl.querySelector(`:scope > [${INLINE_REPLACE_ATTR}="1"]`);
  if (span) span.remove();
}

/**
 * Renders or clears the translated quoted reply text in either 'below' or 'replace' display mode.
 */
export function applyReplyTranslation(replyDesc, translatedText, displayMode = 'below') {
  if (!replyDesc || !replyDesc.textEl) return;

  // Clear previous state first
  clearReplyTranslation(replyDesc);

  if (!translatedText) return;

  if (displayMode === 'replace') {
    applyInlineReplacement(replyDesc.textEl, translatedText, { isReply: true });
    return;
  }

  // 'below' mode: place a neat compact translated line right under the quoted reply text
  const doc = replyDesc.textEl.ownerDocument;
  const el = doc.createElement('div');
  el.setAttribute(REPLY_TRANS_ATTR, '1');
  el.className = 'tgtr-reply-translation';
  el.textContent = translatedText;

  const anchor = replyDesc.mountAfterEl || replyDesc.textEl;
  if (anchor && anchor.parentElement) {
    anchor.insertAdjacentElement('afterend', el);
  } else if (replyDesc.containerEl) {
    replyDesc.containerEl.appendChild(el);
  }
}

export function clearReplyTranslation(replyDesc) {
  if (!replyDesc) return;
  if (replyDesc.textEl) {
    clearInlineReplacement(replyDesc.textEl);
  }
  if (replyDesc.containerEl) {
    const existing = replyDesc.containerEl.querySelectorAll(`[${REPLY_TRANS_ATTR}="1"]`);
    for (const node of existing) node.remove();
  }
}

/**
 * Safely mounts or retrieves the translate container underneath a message.
 * Resets stale state if Telegram recycled the DOM node for a different message.
 */
export function ensureTranslateContainer(descriptor) {
  const { mountParent, mountAfterEl, text, reply, id, client } = descriptor;
  if (!mountParent) return null;

  const combinedText = `${text || ''}||${reply?.text || ''}`;
  const signature = `${id}|${hashMessageText(combinedText)}`;
  let container = mountParent.querySelector(`:scope > [${TRANSLATE_ROOT_ATTR}="1"]`);

  if (container && container.getAttribute('data-tg-signature') === signature) {
    return { container, isFresh: false, signature };
  }

  if (container) {
    container.remove();
  }
  // Clean up any leftover inline replacement from recycled node
  if (descriptor.textEl) clearInlineReplacement(descriptor.textEl);
  if (reply) clearReplyTranslation(reply);

  container = mountParent.ownerDocument.createElement('div');
  container.setAttribute(TRANSLATE_ROOT_ATTR, '1');
  container.setAttribute('data-tg-signature', signature);
  container.className = `tgtr-root tgtr-client-${client || 'generic'}`;

  if (mountAfterEl && mountAfterEl.parentElement === mountParent) {
    mountAfterEl.insertAdjacentElement('afterend', container);
  } else {
    mountParent.appendChild(container);
  }

  return { container, isFresh: true, signature };
}
