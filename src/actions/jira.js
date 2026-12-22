import api, { route } from '@forge/api';
import { adfToText, truncate } from './text.js';

const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9_]+$/;

export async function getRecentJiraChanges(payload) {
  const projectKey = String(payload.projectKey || payload.context?.jira?.projectKey || '')
    .trim()
    .toUpperCase();
  const days = Math.min(Math.max(parseInt(payload.days, 10) || 7, 1), 90);

  if (!PROJECT_KEY_PATTERN.test(projectKey)) {
    return `Invalid or missing project key "${projectKey}". Ask the user for a Jira project key like DEMO.`;
  }

  const jql = `project = "${projectKey}" AND statusCategory = Done AND resolved >= -${days}d ORDER BY resolved DESC`;

  const res = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jql,
      maxResults: 30,
      fields: ['summary', 'description', 'resolutiondate', 'issuetype', 'labels', 'components'],
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error('Jira search failed', res.status, detail);
    return `Jira search failed with status ${res.status}. Check the project key and that the app is installed on Jira.`;
  }

  const data = await res.json();
  const issues = (data.issues || []).map((issue) => ({
    key: issue.key,
    type: issue.fields.issuetype?.name,
    summary: issue.fields.summary,
    resolved: issue.fields.resolutiondate,
    labels: issue.fields.labels,
    components: (issue.fields.components || []).map((c) => c.name),
    description: truncate(adfToText(issue.fields.description).trim(), 800),
  }));

  if (issues.length === 0) {
    return `No issues in ${projectKey} were resolved in the last ${days} days.`;
  }

  return JSON.stringify({ projectKey, days, count: issues.length, issues });
}
