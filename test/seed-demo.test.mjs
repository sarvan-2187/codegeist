import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { storageToText, truncate } from '../src/actions/text.js';

const script = readFileSync(new URL('../docs/seed-demo.js', import.meta.url), 'utf8');

// Runs the script against a fake site where only the Login Guide and one issue exist.
async function seed(confirmed = true) {
  const writes = [];
  const respond = (path, body) => {
    if (path.startsWith('/wiki/api/v2/spaces')) return { results: [{ id: '9' }] };
    if (path.startsWith('/wiki/api/v2/pages?')) {
      return { results: path.includes('User%20Login%20Guide') ? [{ id: '1', version: { number: 3 } }] : [] };
    }
    if (path.endsWith('/issuetypes')) return { issueTypes: [{ id: '5', name: 'Epic' }, { id: '7', name: 'Task' }] };
    if (path.endsWith('/search/jql')) return { issues: [{ fields: { summary: 'Fix typo on pricing page' } }] };
    if (path.endsWith('/transitions') && !body) {
      return { transitions: [{ id: '11', to: { statusCategory: { key: 'new' } } }, { id: '31', to: { statusCategory: { key: 'done' } } }] };
    }
    return { key: 'DEMO-6' };
  };
  await vm.runInNewContext(script, {
    console: { log() {} },
    location: { host: 'example.test' },
    confirm: () => confirmed,
    fetch: async (path, { method, body }) => {
      const json = body && JSON.parse(body);
      if (method !== 'GET') writes.push({ method, path, json });
      return { ok: true, text: async () => JSON.stringify(respond(path, json)) };
    },
  });
  return writes;
}

const pageText = (writes, title) => {
  const { value } = writes.find((w) => w.json.title === title).json.body;
  return truncate(storageToText(value));
};

test('seed script updates existing data and creates the rest', async () => {
  const writes = await seed();
  const updates = writes.filter((w) => w.method === 'PUT');
  assert.deepEqual(updates.map((w) => [w.path, w.json.version.number]), [['/wiki/api/v2/pages/1', 4]]);
  assert.equal(writes.filter((w) => w.path === '/wiki/api/v2/pages').length, 7);
  const created = writes.filter((w) => w.path === '/rest/api/3/issue');
  assert.equal(created.length, 7);
  assert.ok(created.every((w) => w.json.fields.issuetype.id === '7'));
  assert.equal(writes.filter((w) => w.json.transition?.id === '31').length, 6, 'one issue stays open');
});

test('seed script changes nothing when cancelled', async () => {
  assert.deepEqual(await seed(false), []);
});

test('the agent can read every planted outdated sentence', async () => {
  const writes = await seed();
  const planted = {
    'User Login Guide': ['expires after 15 minutes', 'code we send you by SMS', 'quarter of an hour', 'Idle sign-out', 'phone has signal'],
    'Deployment Runbook': ['A Jenkins account', 'click Build Now', 'jenkins-cli.jar', 'click Rebuild', 'restart the Jenkins agent'],
    'Getting Started': ['receive the text message', 'open the Workspaces menu', 'switcher under Workspaces'],
    'Incident Response Handbook': ['oncall@ mailbox', 'Reply to the alert email', 'from Jenkins', 'open the shared mailbox'],
    'API Guide': ['can make 100 requests per minute', 'Requests per key'],
    'Data Retention Policy': ['Nightly database backups', 'more than two weeks ago', 'fully gone 14 days after'],
  };
  for (const [title, sentences] of Object.entries(planted)) {
    const text = pageText(writes, title);
    assert.ok(!text.endsWith('[truncated]'), title);
    for (const sentence of sentences) assert.ok(text.includes(sentence), `${title}: ${sentence}`);
  }
});
