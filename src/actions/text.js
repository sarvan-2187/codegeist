// Helpers to turn Atlassian rich text into short plain text the agent can read.

const MAX_CHARS = 4000;

export function truncate(text, max = MAX_CHARS) {
  if (!text) return '';
  return text.length > max ? `${text.slice(0, max)}... [truncated]` : text;
}

// Confluence storage format is XHTML. Strip tags and decode common entities.
export function storageToText(html) {
  if (!html) return '';
  return html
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
