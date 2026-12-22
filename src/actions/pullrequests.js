import api, { route } from '@forge/api';
import { truncate } from './text.js';

// Bitbucket pull requests, read through the Teamwork Graph.
// A Forge app installed on a Jira/Confluence site cannot also hold Bitbucket
// workspace scopes, so the graph link (Jira issue -> pull request) is the route in.

const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9_]+$/;
const MAX_ISSUES = 25;
const ISSUES_PER_QUERY = 5;
const OPERATION = 'docdrift_linkedPullRequests';

export function buildQuery(count) {
  const ids = Array.from({ length: count }, (_, i) => i);
  const params = ids.map((i) => `$id${i}: ID!`).join(', ');
  const fields = ids
    .map(
      (i) => `i${i}: jiraWorkItemLinkedExternalPullRequests(id: $id${i}, first: 10) {
    edges { node { __typename ... on ExternalPullRequest { id displayId title description status url lastUpdatedAt } } }
  }`
    )
    .join('\n  ');
  return `query ${OPERATION}(${params}) {\n  ${fields}\n}`;
}

export function cloudIdFrom(payload, context, issues) {
  const direct = payload?.context?.cloudId || context?.cloudId;
  if (direct) return direct;
  // Jira's "self" link looks like https://api.atlassian.com/ex/jira/<cloudId>/rest/...
  return /\/ex\/jira\/([^/]+)\//.exec(issues[0]?.self || '')?.[1];
}

export function collectMerged(data, batch, since, found) {
  batch.forEach((issue, i) => {
    for (const edge of data?.[`i${i}`]?.edges || []) {
      const pr = edge?.node;
      if (!pr?.id || pr.status !== 'MERGED') continue;
      if (pr.lastUpdatedAt && new Date(pr.lastUpdatedAt).getTime() < since) continue;
      const entry = found.get(pr.id) || {
        pullRequest: pr.displayId,
        title: pr.title,
        description: truncate(pr.description || '', 800),
        url: pr.url,
        updated: pr.lastUpdatedAt,
        issues: [],
      };
      entry.issues.push({
        key: issue.key,
        summary: issue.fields?.summary,
        status: issue.fields?.status?.name,
      });
      found.set(pr.id, entry);
    }
  });
}

export async function getMergedPullRequests(payload, context, client = api.asUser(), now = Date.now()) {
  const projectKey = String(payload.projectKey || payload.context?.jira?.projectKey || '')
    .trim()
    .toUpperCase();
  const days = Math.min(Math.max(parseInt(payload.days, 10) || 7, 1), 90);
  if (!PROJECT_KEY_PATTERN.test(projectKey)) {
    return `Invalid or missing project key "${projectKey}". Ask the user for a Jira project key like DEMO.`;
  }

  // Any status: a pull request often merges before its Jira issue is closed.
  const res = await client.requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jql: `project = "${projectKey}" AND updated >= -${days}d ORDER BY updated DESC`,
      maxResults: MAX_ISSUES,
      fields: ['summary', 'status'],
    }),
  });
  if (!res.ok) {
    console.error('Jira search failed', res.status, await res.text());
    return `Jira search failed with status ${res.status}, so pull requests could not be looked up.`;
  }
  const issues = (await res.json()).issues || [];
  if (issues.length === 0) return `No issues in ${projectKey} were updated in the last ${days} days.`;

  const cloudId = cloudIdFrom(payload, context, issues);
  if (!cloudId) return 'Could not work out the site id, so the Teamwork Graph was not queried.';

  const since = now - days * 24 * 60 * 60 * 1000;
  const found = new Map();
  const problems = new Set();
  for (let start = 0; start < issues.length; start += ISSUES_PER_QUERY) {
    const batch = issues.slice(start, start + ISSUES_PER_QUERY);
    const variables = Object.fromEntries(
      batch.map((issue, i) => [`id${i}`, `ari:cloud:jira:${cloudId}:issue/${issue.id}`])
    );
    try {
      const response = await client.requestTeamworkGraph(buildQuery(batch.length), variables, OPERATION);
      const json = await response.json();
      // The graph reports most failures as HTTP 200 with an errors array.
      if (json.errors?.length) {
        console.error('Teamwork Graph errors', JSON.stringify(json.errors));
        json.errors.forEach((e) => problems.add(e.message));
      } else if (!response.ok) {
        problems.add(`HTTP ${response.status}`);
      }
      collectMerged(json.data, batch, since, found);
    } catch (error) {
      console.error('Teamwork Graph request failed', error);
      problems.add(error.message);
    }
  }

  const pullRequests = [...found.values()];
  if (pullRequests.length === 0 && problems.size) {
    return `Teamwork Graph could not be read: ${[...problems].join('; ')}. Do not report this as "no pull requests".`;
  }
  if (pullRequests.length === 0) {
    return `No merged pull requests are linked to ${projectKey} issues updated in the last ${days} days. If some were expected, check that Bitbucket is connected to Jira, that the issue key is in the branch name or pull request title, and that the app was granted its Teamwork Graph scopes.`;
  }
  return JSON.stringify({
    projectKey,
    days,
    count: pullRequests.length,
    incomplete: problems.size > 0,
    pullRequests,
  });
}
