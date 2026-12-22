import api, { route } from '@forge/api';
import { escapeXml, rankPages, splitKeywords, storageToText, truncate } from './text.js';

const PAGE_ID_PATTERN = /^\d+$/;
const SPACE_KEY_PATTERN = /^[A-Za-z0-9~_-]+$/;

async function searchWord(word, spaceKey) {
  let cql = `type = page AND text ~ "${word}"`;
  if (spaceKey) cql += ` AND space = "${spaceKey}"`;

  const res = await api
    .asUser()
    .requestConfluence(route`/wiki/rest/api/search?cql=${cql}&limit=8`, {
      headers: { Accept: 'application/json' },
    });

  if (!res.ok) {
    console.error('Confluence search failed', res.status, await res.text());
    return { status: res.status };
  }

  const data = await res.json();
  const pages = (data.results || [])
    .filter((r) => r.content?.id)
    .map((r) => ({
      pageId: r.content.id,
      title: r.content.title || r.title,
      space: r.resultGlobalContainer?.title,
      lastModified: r.lastModified,
      excerpt: storageToText(r.excerpt || '').slice(0, 300),
    }));
  return { word, total: data.totalSize, pages };
}

export async function searchConfluencePages(payload) {
  const keywords = String(payload.keywords || '').trim();
  const words = splitKeywords(keywords);
  const spaceKey = String(payload.spaceKey || '').trim();

  if (words.length === 0) return 'No keywords given. Pass 2 to 4 keywords from the Jira change.';
  if (spaceKey && !SPACE_KEY_PATTERN.test(spaceKey)) return `Invalid space key "${spaceKey}".`;

  const searches = await Promise.all(words.map((word) => searchWord(word, spaceKey)));
  const failed = searches.find((search) => search.status);
  if (failed) return `Confluence search failed with status ${failed.status}.`;

  const pages = rankPages(searches);
  if (pages.length === 0) return `No Confluence pages matched "${keywords}".`;
  return JSON.stringify({ keywords, count: pages.length, pages });
}

export async function getConfluencePage(payload) {
  const pageId = String(payload.pageId || payload.context?.confluence?.contentId || '').trim();
  if (!PAGE_ID_PATTERN.test(pageId)) {
    return 'Missing or invalid page id. Search for the page first, or open it and ask about "this page".';
  }

  const res = await api
    .asUser()
    .requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=storage`, {
      headers: { Accept: 'application/json' },
    });

  if (!res.ok) {
    console.error('Confluence page fetch failed', res.status, await res.text());
    return `Could not read page ${pageId} (status ${res.status}).`;
  }

  const page = await res.json();
  const text = storageToText(page.body?.storage?.value);
  const body = truncate(text);
  return JSON.stringify({
    pageId: page.id,
    title: page.title,
    version: page.version?.number,
    lastUpdated: page.version?.createdAt,
    incomplete: body !== text,
    body,
  });
}

export async function addDriftComment(payload) {
  const pageId = String(payload.pageId || '').trim();
  const report = String(payload.report || '').trim();

  if (!PAGE_ID_PATTERN.test(pageId)) return 'Missing or invalid page id.';
  if (!report) return 'The drift report is empty, so nothing was posted.';

  const lines = report
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<li>${escapeXml(line)}</li>`)
    .join('');
  const body = `<p><strong>Doc Drift report</strong></p><ul>${lines}</ul><p><em>Posted by the Doc Drift Rovo agent. Please review before editing.</em></p>`;

  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/footer-comments`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ pageId, body: { representation: 'storage', value: body } }),
  });

  if (!res.ok) {
    console.error('Comment post failed', res.status, await res.text());
    return `Could not post the comment on page ${pageId} (status ${res.status}).`;
  }

  const comment = await res.json();
  return `Drift report posted as comment ${comment.id} on page ${pageId}.`;
}
