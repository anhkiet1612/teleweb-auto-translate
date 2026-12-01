import { normalizeLangCode } from './constants.js';

const URL_REGEX = /https?:\/\/\S+|www\.\S+|t\.me\/\S+/gi;
const MENTION_OR_TAG_REGEX = /(?:^|\s)[@#/][A-Za-z0-9_]+/g;
const NON_LETTER_REGEX = /[\p{P}\p{S}\p{N}\p{Z}\p{C}]+/gu;

const SCRIPT_PATTERNS = [
  { code: 'ja', regex: /[\u3040-\u309F\u30A0-\u30FF\u31F0-\u31FF]/g, weight: 2.5 },
  { code: 'ko', regex: /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/g, weight: 2.2 },
  { code: 'zh-CN', regex: /[\u4E00-\u9FFF\u3400-\u4DBF]/g, weight: 1.5 },
  { code: 'uk', regex: /[іїєґІЇЄҐ]/g, weight: 3.5 },
  { code: 'ru', regex: /[\u0400-\u04FF]/g, weight: 1.4 },
  { code: 'th', regex: /[\u0E00-\u0E7F]/g, weight: 2.0 },
  { code: 'ar', regex: /[\u0600-\u06FF\u0750-\u077F]/g, weight: 1.8 },
  { code: 'he', regex: /[\u0590-\u05FF]/g, weight: 1.8 },
  { code: 'el', regex: /[\u0370-\u03FF]/g, weight: 1.8 },
  { code: 'hi', regex: /[\u0900-\u097F]/g, weight: 1.8 },
  { code: 'km', regex: /[\u1780-\u17FF]/g, weight: 1.8 },
  { code: 'lo', regex: /[\u0E80-\u0EFF]/g, weight: 1.8 },
  { code: 'my', regex: /[\u1000-\u109F]/g, weight: 1.8 }
];

// Vietnamese-exclusive diacritics (characters not used in Western European languages)
const VI_EXCLUSIVE_REGEX = /[ăĂđĐơƠưƯảẢẻẺỉỈỏỎủỦỷỶạẠẹẸịỊọỌụỤỵỴắẮằẰẳẲẵẴặẶấẤầẦẩẨẫẪậẬếẾềỀểỂễỄệỆốỐồỒổỔỗỖộỘớỚờỜởỞỡỠợỢứỨừỪửỬữỮựỰ]/g;

const LATIN_WORD_HINTS = {
  vi: new Set([
    'khong', 'không', 'duoc', 'được', 'cua', 'của', 'nhung', 'nhưng', 'những',
    'trong', 'nguoi', 'người', 'minh', 'mình', 'ban', 'bạn', 'toi', 'tôi',
    'anh', 'em', 'nay', 'này', 'voi', 'với', 'cho', 'cung', 'cũng', 'vay',
    'vậy', 'nhe', 'nhé', 'nha', 'rat', 'rất', 'dang', 'đang', 'roi', 'rồi',
    'chua', 'chưa', 'biet', 'biết', 'muon', 'muốn', 'can', 'cần', 'lam', 'làm',
    'tin', 'nhan', 'nhắn', 'dich', 'dịch', 'ngon', 'ngôn', 'ngu', 'ngữ', 'gi', 'gì',
    'sao', 'the', 'thế', 'qua', 'quá', 'ko', 'đc', 'dc', 'k', 'mk', 'bn'
  ]),
  en: new Set([
    'the', 'and', 'you', 'that', 'this', 'with', 'for', 'are', 'have', 'not',
    'from', 'they', 'would', 'there', 'their', 'what', 'about', 'which', 'when',
    'hello', 'please', 'thanks', 'thank', 'sorry', 'just', 'like', 'can', 'will',
    'your', 'how', 'why', 'where', 'good', 'morning', 'night', 'because', 'should',
    'could', 'really', 'need', 'want', 'going', 'been', 'here', 'dont', 'cant', 'im'
  ]),
  fr: new Set([
    'bonjour', 'merci', 'avec', 'pour', 'dans', 'mais', 'nous', 'vous', 'sont',
    'cette', 'tout', 'faire', 'comme', 'plus', 'aussi', 'etre', 'être', 'avoir',
    'pas', 'une', 'les', 'des', 'qui', 'que', 'est', 'salut', 'bien', 'très'
  ]),
  es: new Set([
    'hola', 'gracias', 'para', 'como', 'cómo', 'pero', 'esta', 'está', 'esto',
    'porque', 'cuando', 'donde', 'dónde', 'todo', 'todos', 'muy', 'bien', 'buenos',
    'dias', 'días', 'noches', 'quiero', 'puedo', 'tengo', 'usted', 'nosotros', 'qué'
  ]),
  de: new Set([
    'hallo', 'danke', 'nicht', 'auch', 'dass', 'aber', 'oder', 'sind', 'wird',
    'haben', 'sein', 'kann', 'mehr', 'noch', 'schon', 'wenn', 'dann', 'bitte',
    'guten', 'morgen', 'heute', 'sehr', 'gut', 'ich', 'und', 'der', 'die', 'das'
  ]),
  pt: new Set([
    'olá', 'ola', 'obrigado', 'obrigada', 'você', 'voce', 'para', 'como', 'mais',
    'muito', 'tudo', 'bem', 'bom', 'dia', 'boa', 'noite', 'não', 'nao', 'isso',
    'aqui', 'agora', 'porque', 'quando', 'também', 'tambem', 'com', 'uma', 'estou'
  ]),
  id: new Set([
    'yang', 'dan', 'tidak', 'untuk', 'dengan', 'ini', 'itu', 'dari', 'bisa',
    'ada', 'sudah', 'belum', 'terima', 'kasih', 'selamat', 'pagi', 'malam',
    'saya', 'kamu', 'kami', 'mereka', 'juga', 'atau', 'kalau', 'apa', 'bagaimana'
  ]),
  tr: new Set([
    'merhaba', 'teşekkür', 'tesekkur', 'evet', 'hayır', 'hayir', 'için', 'icin',
    'ama', 'veya', 'nasıl', 'nasil', 'güzel', 'guzel', 'çok', 'cok', 'ben', 'sen',
    'bir', 'bu', 'şu', 'değil', 'degil', 'tamam', 'lütfen', 'lutfen'
  ])
};

const SPECIAL_LATIN_CHARS = {
  de: /[äöüßÄÖÜ]/g,
  es: /[ñ¡¿Ñ]/g,
  fr: /[çœæÇŒÆ]/g,
  pt: /[ãõçÃÕÇ]/g,
  tr: /[ğışçöüĞİŞÇÖÜ]/g,
  pl: /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g
};

/**
 * Removes URLs, mentions, commands, and non-letter noise to evaluate real linguistic content.
 */
export function stripNonTranslatableTokens(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(URL_REGEX, ' ')
    .replace(MENTION_OR_TAG_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks whether a message contains enough meaningful text to warrant translation.
 */
export function isTranslatableText(text) {
  const cleaned = stripNonTranslatableTokens(text);
  if (!cleaned) return false;
  const lettersOnly = cleaned.replace(NON_LETTER_REGEX, '');
  if (lettersOnly.length === 0) return false;
  // Single CJK / Kana / Hangul / Thai character can be a full word; Latin needs at least 2 letters
  const hasIdeographicOrCompact = /[\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF\u0E00-\u0E7F]/.test(lettersOnly);
  if (hasIdeographicOrCompact) return lettersOnly.length >= 1;
  return lettersOnly.length >= 2;
}

/**
 * Locally infers the likely source language of a message before calling any remote API.
 * Returns { lang, confidence, method, isTranslatable }.
 */
export function inferLanguageLocally(rawText) {
  const cleaned = stripNonTranslatableTokens(rawText);
  if (!isTranslatableText(cleaned)) {
    return {
      lang: 'unknown',
      confidence: 0,
      method: 'non_translatable',
      isTranslatable: false
    };
  }

  const lettersOnly = cleaned.replace(NON_LETTER_REGEX, '');
  const totalLetters = lettersOnly.length || 1;

  // 1. Non-Latin script classification (high precision)
  const scriptScores = {};
  for (const { code, regex, weight } of SCRIPT_PATTERNS) {
    const matches = cleaned.match(regex);
    if (matches && matches.length > 0) {
      scriptScores[code] = (scriptScores[code] || 0) + matches.length * weight;
    }
  }

  // Japanese uses Kanji (zh-CN bucket) + Kana (ja bucket): if Kana is present, classify as Japanese
  if (scriptScores.ja && scriptScores['zh-CN']) {
    scriptScores.ja += scriptScores['zh-CN'] * 1.1;
    delete scriptScores['zh-CN'];
  }

  // Ukrainian shares Cyrillic with Russian: if Ukrainian-specific letters exist, boost Ukrainian
  if (scriptScores.uk && scriptScores.ru) {
    scriptScores.uk += scriptScores.ru * 1.2;
    delete scriptScores.ru;
  }

  let topScript = null;
  let topScriptScore = 0;
  for (const [code, score] of Object.entries(scriptScores)) {
    if (score > topScriptScore) {
      topScript = code;
      topScriptScore = score;
    }
  }

  // Count Latin letters to see if message is predominantly non-Latin
  const latinLetters = (cleaned.match(/[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/g) || []).length;
  const nonLatinRatio = (totalLetters - latinLetters) / totalLetters;

  if (topScript && nonLatinRatio >= 0.25) {
    return {
      lang: topScript,
      confidence: Math.min(0.98, 0.72 + nonLatinRatio * 0.25),
      method: 'script',
      isTranslatable: true
    };
  }

  // 2. Vietnamese diacritic detection (extremely reliable)
  const viExclusiveMatches = cleaned.match(VI_EXCLUSIVE_REGEX) || [];
  if (viExclusiveMatches.length >= 1) {
    const ratio = viExclusiveMatches.length / totalLetters;
    if (viExclusiveMatches.length >= 2 || ratio >= 0.06) {
      return {
        lang: 'vi',
        confidence: Math.min(0.97, 0.8 + ratio * 0.5),
        method: 'vi_diacritics',
        isTranslatable: true
      };
    }
  }

  // 3. Latin-script word & diacritic scoring
  const tokens = cleaned
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^a-z\u00C0-\u024F\u1E00-\u1EFF]+/)
    .filter(Boolean);

  const langScores = {};
  for (const [code, wordSet] of Object.entries(LATIN_WORD_HINTS)) {
    let score = 0;
    for (const token of tokens) {
      if (wordSet.has(token)) {
        score += token.length >= 4 ? 1.5 : 1.0;
      }
    }
    if (score > 0) langScores[code] = score;
  }

  if (viExclusiveMatches.length === 1) {
    langScores.vi = (langScores.vi || 0) + 2.5;
  }

  for (const [code, regex] of Object.entries(SPECIAL_LATIN_CHARS)) {
    const matches = cleaned.match(regex);
    if (matches && matches.length > 0) {
      langScores[code] = (langScores[code] || 0) + matches.length * 1.4;
    }
  }

  const sorted = Object.entries(langScores).sort((a, b) => b[1] - a[1]);
  if (sorted.length > 0) {
    const [bestLang, bestScore] = sorted[0];
    const secondScore = sorted[1] ? sorted[1][1] : 0;
    const margin = bestScore - secondScore;

    if (bestScore >= 2.0 && margin >= 1.0) {
      const confidence = Math.min(0.88, 0.52 + (bestScore / Math.max(tokens.length, 3)) * 0.4);
      return {
        lang: bestLang,
        confidence,
        method: 'latin_heuristic',
        isTranslatable: true
      };
    }
  }

  return {
    lang: 'auto',
    confidence: 0.2,
    method: 'fallback_auto',
    isTranslatable: true
  };
}

/**
 * Determines whether a message is already in the user's target language with high confidence.
 */
export function isLikelySameLanguage(detection, targetLang) {
  if (!detection || !detection.isTranslatable) return false;
  if (!detection.lang || detection.lang === 'auto' || detection.lang === 'unknown') return false;
  const detectedBase = normalizeLangCode(detection.lang).split('-')[0];
  const targetBase = normalizeLangCode(targetLang).split('-')[0];
  return detectedBase === targetBase && detection.confidence >= 0.72;
}
