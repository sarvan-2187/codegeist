// Helpers to turn Atlassian rich text into short plain text the agent can read.

const MAX_CHARS = 20000;

export function truncate(text, max = MAX_CHARS) {
  if (!text) return '';
  return text.length > max ? `${text.slice(0, max)}... [truncated]` : text;
}

// Confluence stores curly quotes, dashes and accented letters as named entities.
const ENTITY = /&(#x?[0-9a-f]+|\w+);/gi;
const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—',
  hellip: '…', bull: '•', trade: '™', euro: '€', rarr: '→', larr: '←',
};
// Latin-1 names, in code point order from 160.
('nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest ' +
  'Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig ' +
  'agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml')
  .split(' ')
  .forEach((name, i) => { ENTITIES[name] = String.fromCodePoint(160 + i); });
ENTITIES.nbsp = ' ';

// An unknown entity is left as written.
export function decodeEntity(name) {
  if (!name.startsWith('#')) return Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : `&${name};`;
  const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
  return code <= 0x10ffff ? String.fromCodePoint(code) : `&${name};`;
}

// Confluence storage format is XHTML. Strip tags and decode common entities.
export function storageToText(html) {
  if (!html) return '';
  return html
    // Code blocks keep their text in CDATA, which the tag stripper below would delete.
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, code) => `${escapeXml(code)}\n`)
    .replace(/<(br|\/p|\/li|\/h[1-6]|\/tr)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(ENTITY, (_, name) => decodeEntity(name))
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

// Jira descriptions use Atlassian Document Format (ADF). Walk the tree and collect text.
export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text || '';
  const children = (node.content || []).map(adfToText).join('');
  const blockTypes = ['paragraph', 'heading', 'listItem', 'codeBlock', 'blockquote'];
  return blockTypes.includes(node.type) ? `${children}\n` : children;
}

export function escapeXml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Split into distinct search words, dropping CQL operators and punctuation.
export function splitKeywords(keywords, max = 8) {
  const words = new Map();
  for (const word of String(keywords || '').match(/[\p{L}\p{N}]{2,}/gu) || []) {
    const key = word.toLowerCase();
    if (!['and', 'or', 'not'].includes(key) && !words.has(key)) words.set(key, word);
  }
  return [...words.values()].slice(0, max);
}

// Merge one search per word. A rare word ("Jenkins") says more about a page than a
// common one ("actions"), so each match is worth 1 / total pages containing that word.
export function rankPages(searches, limit = 8) {
  const ranked = new Map();
  for (const { word, total, pages } of searches) {
    for (const page of pages) {
      const entry = ranked.get(page.pageId) || { ...page, matched: [], score: 0 };
      entry.matched.push(word);
      entry.score += 1 / Math.max(total || 0, pages.length);
      ranked.set(page.pageId, entry);
    }
  }
  return [...ranked.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ score, ...page }) => page);
}
