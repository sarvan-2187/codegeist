// Helpers to turn Atlassian rich text into short plain text the agent can read.

const MAX_CHARS = 20000;

export function truncate(text, max = MAX_CHARS) {
  if (!text) return '';
  return text.length > max ? `${text.slice(0, max)}... [truncated]` : text;
}

// Confluence storage format is XHTML. Strip tags and decode common entities.
export function storageToText(html) {
  if (!html) return '';
  return html
    // Code blocks keep their text in CDATA, which the tag stripper below would delete.
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, code) => `${escapeXml(code)}\n`)
    .replace(/<(br|\/p|\/li|\/h[1-6]|\/tr)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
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
