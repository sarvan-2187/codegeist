import api, { route } from '@forge/api';
import { replacePassage } from './edit.js';

const PAGE_ID_PATTERN = /^\d+$/;
const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9_]+$/;
const ISSUE_KEY_PATTERN = /^[A-Z][A-Z0-9_]+-\d+$/;
const JSON_HEADERS = { Accept: 'application/json', 'Content-Type': 'application/json' };

async function readPage(client, pageId) {
  const res = await client.requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=storage`, {
    headers: { Accept: 'application/json' },
  });
  if (res.ok) return { page: await res.json() };
  console.error('Confluence page fetch failed', res.status, await res.text());
  return { error: `Could not read page ${pageId} (status ${res.status}).` };
}

export async function applyDriftFix(payload, context, client = api.asUser()) {
  const pageId = String(payload.pageId || '').trim();
  const issueKey = String(payload.issueKey || '').trim().toUpperCase();
  if (!PAGE_ID_PATTERN.test(pageId)) return 'Missing or invalid page id. Nothing was changed.';

  // One retry: another edit may land between reading the page and saving it.
  for (let attempt = 1; ; attempt += 1) {
    const { page, error } = await readPage(client, pageId);
    if (error) return `${error} Nothing was changed.`;

    const result = replacePassage(page.body?.storage?.value, payload.outdatedText, payload.replacementText);
    if (result.error) return `Nothing was changed on "${page.title}". ${result.error}`;

    const number = page.version.number + 1;
    const res = await client.requestConfluence(route`/wiki/api/v2/pages/${pageId}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        id: pageId,
        status: 'current',
        title: page.title,
        body: { representation: 'storage', value: result.html },
        version: {
          number,
          message: `Doc Drift fix${ISSUE_KEY_PATTERN.test(issueKey) ? ` for ${issueKey}` : ''}`,
        },
      }),
    });
    if (res.ok) {
      return `Updated "${page.title}" to version ${number}. Version ${number - 1} is still in the page history, so this can be undone.`;
    }
    console.error('Page update failed', res.status, await res.text());
    if (res.status !== 409 || attempt === 2) {
      return `Could not update "${page.title}" (status ${res.status}). Nothing was changed.`;
    }
  }
}

export async function createDocTicket(payload, context, client = api.asUser()) {
  const pageId = String(payload.pageId || '').trim();
  const projectKey = String(payload.projectKey || '').trim().toUpperCase();
  const report = String(payload.report || '').trim();
  if (!PAGE_ID_PATTERN.test(pageId)) return 'Missing or invalid page id. No ticket was created.';
  if (!PROJECT_KEY_PATTERN.test(projectKey)) return 'Missing or invalid Jira project key. Ask the user which project to use.';
  if (!report) return 'The drift report is empty, so no ticket was created.';

  const { page, error } = await readPage(client, pageId);
  if (error) return `${error} No ticket was created.`;

  const label = `doc-drift-page-${pageId}`;
  const search = await client.requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({
      jql: `project = "${projectKey}" AND labels = "${label}" AND statusCategory != Done`,
      maxResults: 1,
      fields: ['summary'],
    }),
  });
  if (!search.ok) {
    console.error('Jira search failed', search.status, await search.text());
    return `Could not check ${projectKey} for an existing ticket (status ${search.status}). No ticket was created.`;
  }
  const [open] = (await search.json()).issues || [];
  if (open) return `${open.key} is already open for "${page.title}". No second ticket was created.`;

  const typesRes = await client.requestJira(route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`, {
    headers: { Accept: 'application/json' },
  });
  if (!typesRes.ok) {
    console.error('Issue type lookup failed', typesRes.status, await typesRes.text());
    return `Could not read the issue types of ${projectKey} (status ${typesRes.status}). No ticket was created.`;
  }
  const types = (await typesRes.json()).issueTypes || [];
  const type = types.find((t) => t.name === 'Task') || types.find((t) => !t.subtask);
  if (!type) return `You cannot create issues in ${projectKey}. No ticket was created.`;

  const url = page._links?.base && page._links?.webui ? page._links.base + page._links.webui : '';
  const title = { type: 'text', text: page.title };
  if (url) title.marks = [{ type: 'link', attrs: { href: url } }];
  const lines = report.split('\n').map((line) => line.trim()).filter(Boolean);
  const description = {
    type: 'doc',
    version: 1,
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Outdated page: ' }, title] },
      {
        type: 'bulletList',
        content: lines.map((text) => ({
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
        })),
      },
    ],
  };
  const res = await client.requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({
      fields: {
        project: { key: projectKey },
        issuetype: { id: type.id },
        summary: `Update outdated doc: ${page.title}`.slice(0, 255),
        labels: ['doc-drift', label],
        description,
      },
    }),
  });
  if (!res.ok) {
    console.error('Issue creation failed', res.status, await res.text());
    return `Could not create a ticket in ${projectKey} (status ${res.status}).`;
  }
  return `Created ${(await res.json()).key} for "${page.title}".`;
}
