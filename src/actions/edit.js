import { escapeXml } from './text.js';

// Replaces one passage in a Confluence page body without disturbing its markup.
// The agent quotes plain text, but the page is XHTML, so the quote is matched
// against the visible characters and mapped back to positions in the source.

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…',
};
const PLAIN = { '’': "'", '‘': "'", '”': '"', '“': '"', '–': '-', '—': '-' };
const TOKEN = /<!--[\s\S]*?-->|<ac:parameter\b[^>]*>[\s\S]*?<\/ac:parameter>|<!\[CDATA\[([\s\S]*?)\]\]>|<[^>]+>|&(#x?[0-9a-f]+|\w+);|[\s\S]/gi;
const INLINE_TAG = /^<(\/?)(strong|b|em|i|u|s|del|code|sub|sup)\s*>$/i;
const WORD = /[\p{L}\p{N}]/u;

const plain = (char) => PLAIN[char] || char;

function decode(name) {
  if (!name.startsWith('#')) return ENTITIES[name] ?? '\uFFFC';
  const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
  return code <= 0x10ffff ? String.fromCodePoint(code) : '\uFFFC';
}

// Every visible non-space UTF-16 unit, with where it sits in the source.
function visibleChars(html) {
  const chars = [];
  const add = (text, start, end, cdata) => {
    for (const unit of text.split('')) {
      if (!/\s/.test(unit)) chars.push({ char: plain(unit), start, end, cdata });
    }
  };
  for (const match of html.matchAll(TOKEN)) {
    const [token, cdata, entity] = match;
    const at = match.index;
    if (cdata !== undefined) {
      const from = at + '<![CDATA['.length;
      cdata.split('').forEach((unit, i) => add(unit, from + i, from + i + 1, true));
    } else if (entity) {
      add(decode(entity), at, at + token.length, false);
    } else if (token.length === 1) {
      add(token, at, at + 1, false);
    }
  }
  return chars;
}

const squash = (text) => text.split('').filter((c) => !/\s/.test(c)).map(plain).join('');

// True when the match does not start or end halfway through a word or number.
function wholeWords(chars, from, to) {
  const joined = (a, b) => a && b && a.end === b.start && WORD.test(a.char) && WORD.test(b.char);
  return !joined(chars[from - 1], chars[from]) && !joined(chars[to - 1], chars[to]);
}

// Only simple formatting that opens and closes inside the passage may be replaced.
function safeToReplace(source) {
  const open = [];
  for (const [tag] of source.matchAll(/<[^>]+>/g)) {
    const [, closing, name] = INLINE_TAG.exec(tag) || [];
    if (!name) return false;
    if (!closing) open.push(name);
    else if (open.pop() !== name) return false;
  }
  return open.length === 0;
}

export function replacePassage(html, outdated, replacement) {
  const oldWords = String(outdated || '').trim().split(/\s+/).filter(Boolean);
  const newWords = String(replacement || '').trim().split(/\s+/).filter(Boolean);
  if (!oldWords.length || !newWords.length) return { error: 'Both the outdated text and its replacement are needed.' };
  if (oldWords.join(' ') === newWords.join(' ')) return { error: 'The replacement is the same as the current text.' };

  const chars = visibleChars(html || '');
  const text = chars.map((c) => c.char).join('');
  const quote = squash(oldWords.join(''));
  const matches = [];
  for (let at = text.indexOf(quote); at !== -1; at = text.indexOf(quote, at + 1)) {
    if (wholeWords(chars, at, at + quote.length)) matches.push(at);
  }
  if (matches.length === 0) return { error: 'That exact text is not on the page.' };
  if (matches.length > 1) return { error: `That text appears ${matches.length} times. Quote more of the sentence around it so it matches once.` };

  // Keep the words both versions share, so formatting around the change survives.
  let head = 0;
  while (head < Math.min(oldWords.length, newWords.length) - 1 && oldWords[head] === newWords[head]) head += 1;
  let tail = 0;
  while (
    tail < Math.min(oldWords.length, newWords.length) - head - 1 &&
    oldWords[oldWords.length - 1 - tail] === newWords[newWords.length - 1 - tail]
  ) tail += 1;

  const from = matches[0] + squash(oldWords.slice(0, head).join('')).length;
  const to = matches[0] + quote.length - squash(oldWords.slice(oldWords.length - tail).join('')).length;
  const first = chars[from];
  const last = chars[to - 1];
  const source = html.slice(first.start, last.end);
  const changed = newWords.slice(head, newWords.length - tail).join(' ');

  if (first.cdata !== last.cdata) return { error: 'That text runs across a code block boundary. Quote a shorter part.' };
  if (first.cdata) {
    if (source.includes(']]>') || changed.includes(']]>')) return { error: 'That code block text cannot be replaced safely.' };
  } else if (!safeToReplace(source)) {
    return { error: 'That text runs across a link, table cell, list item or paragraph. Quote a shorter part.' };
  }

  const value = first.cdata ? changed : escapeXml(changed);
  return { html: html.slice(0, first.start) + value + html.slice(last.end) };
}
