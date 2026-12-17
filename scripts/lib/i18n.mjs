// Language handling for generated documents.
//
// Convention: the Chinese document keeps its existing path (docs/X.md) so every inbound
// link keeps working, and English lives beside it as docs/X.en.md. Renaming the Chinese
// file into a zh/ subdirectory would break issue templates, badges and external links for
// no benefit -- the canonical URL of a doc should not depend on which language was
// written first.
export const LANGS = ['zh', 'en'];
export const DEFAULT_LANG = 'zh';

/** docs/RANKING.md -> docs/RANKING.en.md for English. */
export function localizedPath(relPath, lang) {
  if (lang === DEFAULT_LANG) return relPath;
  const m = /^(.*)\.md$/.exec(relPath);
  if (!m) return relPath + '.' + lang;
  return m[1] + '.' + lang + '.md';
}

/** The '中文 | English' switcher placed under a document title. */
export function langSwitcher(relPath, lang) {
  const zh = relPath;
  const en = localizedPath(relPath, 'en');
  if (lang === 'en') return '中文 | **English**';
  return '**中文** | [English](' + basename(en) + ')';
}

function basename(p) { return String(p).split('/').pop(); }

/** Pick the string for a language from a {zh, en} pair, falling back to zh. */
export function t(pair, lang) {
  if (!pair) return '';
  if (typeof pair === 'string') return pair;
  return pair[lang] || pair[DEFAULT_LANG] || '';
}

/** Every generated document, in both languages. */
export function forEachLang(fn) {
  const out = [];
  for (const lang of LANGS) out.push(fn(lang));
  return out;
}