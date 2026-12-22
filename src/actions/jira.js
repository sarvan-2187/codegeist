import api, { route } from '@forge/api';
import { adfToText, truncate } from './text.js';

const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9_]+$/;

// No key means every project the user can see, so "check this page" needs no guess.
export function projectScope(payload) {
  const projectKey = String(payload.projectKey || payload.context?.jira?.projectKey || '')
    .trim()
    .toUpperCase();
  if (!projectKey) return { projectKey, clause: '', label: 'any project' };
  if (!PROJECT_KEY_PATTERN.test(projectKey)) {
    return { error: `Invalid project key "${projectKey}". Use a Jira project key like DEMO, or leave it empty to check every project.` };
  }
  return { projectKey, clause: `project = "${projectKey}" AND `, label: projectKey };
}

// Jira answers an unknown project with an empty list, not an error, so say so.
export function emptyHint(projectKey) {
  return projectKey
    ? ` If the user did not name ${projectKey} as the Jira project (a Confluence space key is not one), call again with no project key before reporting.`
    : '';
}

export async function getRecentJiraChanges(payload) {
  const { projectKey, clause, label, error } = projectScope(payload);
  if (error) return error;
  const days = Math.min(Math.max(parseInt(payload.days, 10) || 7, 1), 90);

  // Tickets this app opened are doc chores, not product changes.
  const jql = `${clause}statusCategory = Done AND (labels IS EMPTY OR labels != "doc-drift") AND resolved >= -${days}d ORDER BY resolved DESC`;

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
    return `No issues in ${label} were resolved in the last ${days} days.${emptyHint(projectKey)}`;
  }

  return JSON.stringify({ project: label, days, moreAvailable: Boolean(data.nextPageToken), count: issues.length, issues });
}
