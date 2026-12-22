import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildQuery, cloudIdFrom, getMergedPullRequests } from '../src/actions/pullrequests.js';
import { emptyHint, projectScope } from '../src/actions/jira.js';

const now = Date.parse('2026-12-22T00:00:00Z');
const issue = (n) => ({ id: `1000${n}`, key: `DEMO-${n}`, self: 'https://api.atlassian.com/ex/jira/cloud-1/rest/api/3/issue/1', fields: { summary: `s${n}`, status: { name: 'In Progress' } } });
const pr = (id, status, at = '2026-12-20T00:00:00Z') => ({ node: { __typename: 'ExternalPullRequest', id, displayId: `#${id}`, title: `t${id}`, description: 'd', status, url: 'https://bitbucket.org/{a-1}/{b-2}/pull-requests/1', lastUpdatedAt: at } });
const client = (issues, graph, calls = []) => ({
  requestJira: async () => ({ ok: true, json: async () => ({ issues }) }),
  requestTeamworkGraph: async (query, variables, op) => { calls.push({ query, variables, op }); return { ok: true, status: 200, json: async () => graph(calls.length) }; },
});

test('keeps only recently merged pull requests and joins their issues', async () => {
  const calls = [];
  const c = client([issue(1), issue(2)], () => ({ data: { i0: { edges: [pr('7', 'MERGED'), pr('8', 'OPEN'), pr('9', 'MERGED', '2026-01-01T00:00:00Z')] }, i1: { edges: [pr('7', 'MERGED')] } } }), calls);
  const out = JSON.parse(await getMergedPullRequests({ projectKey: 'demo' }, {}, c, now));
  assert.equal(out.count, 1);
  assert.equal(out.pullRequests[0].url, 'https://bitbucket.org/%7Ba-1%7D/%7Bb-2%7D/pull-requests/1');
  assert.deepEqual(out.pullRequests[0].issues.map((i) => i.key), ['DEMO-1', 'DEMO-2']);
  assert.equal(calls[0].variables.id0, 'ari:cloud:jira:cloud-1:issue/10001');
  assert.ok(calls[0].query.startsWith(`query ${calls[0].op}(`));
});

test('queries issues in batches of five', async () => {
  const calls = [];
  await getMergedPullRequests({ projectKey: 'DEMO' }, {}, client([1, 2, 3, 4, 5, 6, 7].map(issue), () => ({ data: {} }), calls), now);
  assert.deepEqual(calls.map((c) => Object.keys(c.variables).length), [5, 2]);
});

test('a graph error is never reported as no pull requests', async () => {
  const out = await getMergedPullRequests({ projectKey: 'DEMO' }, {}, client([issue(1)], () => ({ errors: [{ message: 'denied' }] })), now);
  assert.match(out, /could not be read: denied/);
});

test('rejects a bad project key and prefers the context cloud id', async () => {
  assert.match(await getMergedPullRequests({ projectKey: 'x" OR 1' }, {}, {}, now), /Invalid/);
  assert.equal(cloudIdFrom({ context: { cloudId: 'a' } }, {}, []), 'a');
  assert.equal((buildQuery(3).match(/jiraWorkItemLinked/g) || []).length, 3);
});

test('no project key means every project, and an empty result warns about a guessed key', async () => {
  assert.equal(projectScope({}).clause, '');
  assert.equal(projectScope({ projectKey: 'demo' }).clause, 'project = "DEMO" AND ');
  assert.match(projectScope({ projectKey: 'x" OR 1' }).error, /Invalid/);
  assert.equal(emptyHint(''), '');
  const out = await getMergedPullRequests({ projectKey: 'ENG' }, {}, client([], () => ({})), now);
  assert.match(out, /call again with no project key/);
});
