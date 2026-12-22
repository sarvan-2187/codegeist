import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storageToText } from '../src/actions/text.js';
import { replacePassage } from '../src/actions/edit.js';
import { applyDriftFix, createDocTicket } from '../src/actions/fix.js';

const fix = (html, from, to) => replacePassage(html, from, to);

test('changes only the words that differ and keeps formatting', () => {
  assert.equal(
    fix('<p>Expires after <strong>15</strong> minutes &amp; signs out.</p>', 'Expires after 15 minutes & signs out.', 'Expires after 60 minutes & signs out.').html,
    '<p>Expires after <strong>60</strong> minutes &amp; signs out.</p>'
  );
});

test('fixes a value in the right table row', () => {
  const html = '<tr><td><p>Lockout</p></td><td><p>15 minutes</p></td></tr><tr><td><p>Idle sign-out</p></td><td><p>15 minutes</p></td></tr>';
  assert.equal(
    fix(html, 'Idle sign-out 15 minutes', 'Idle sign-out 60 minutes').html,
    '<tr><td><p>Lockout</p></td><td><p>15 minutes</p></td></tr><tr><td><p>Idle sign-out</p></td><td><p>60 minutes</p></td></tr>'
  );
});

test('accepts a table row quoted with a bar, and keeps real bars', () => {
  const row = '<tr><td><p>Idle sign-out</p></td><td><p>15 minutes</p></td></tr>';
  assert.equal(fix(row, 'Idle sign-out | 15 minutes', 'Idle sign-out | 60 minutes').html, row.replace('15', '60'));
  assert.equal(fix('<p>cat a | old</p>', 'cat a | old', 'cat a | new').html, '<p>cat a | new</p>');
  assert.match(fix(row, 'Lockout | 5 minutes', 'Lockout | 6 minutes').error, /not on the page/);
});

test('fixes code blocks as raw text and escapes everything else', () => {
  assert.equal(fix('<x><![CDATA[a && old]]></x>', 'a && old', 'a && new').html, '<x><![CDATA[a && new]]></x>');
  assert.equal(fix('<p>Use old</p>', 'Use old', 'Use <b>&').html, '<p>Use &lt;b&gt;&amp;</p>');
});

test('matches typographic quotes and rewrites across simple formatting', () => {
  assert.equal(fix('<p>Don&rsquo;t use Jenkins.</p>', "Don't use Jenkins.", "Don't use Actions.").html, '<p>Don&rsquo;t use Actions.</p>');
  assert.equal(fix('<p>Open the <code>prod</code> job now.</p>', 'Open the prod job now.', 'Run the workflow now.').html, '<p>Run the workflow now.</p>');
});

test('text the agent reads can be quoted back to fix the page', () => {
  const html = '<p>Don&rsquo;t wait &ndash; the caf&eacute; closes in 15 minutes.</p>';
  const quote = storageToText(html);
  assert.equal(fix(html, quote, quote.replace('15', '60')).html, html.replace('15', '60'));
});

test('adds words without losing the ones around them', () => {
  assert.equal(fix('<p>Backups are kept.</p>', 'Backups are kept.', 'Backups are kept. Always.').html, '<p>Backups are kept. Always.</p>');
  assert.equal(fix('<p>a b</p>', 'a b', 'x a b').html, '<p>x a b</p>');
});

test('refuses anything missing, repeated, partial or structural', () => {
  assert.match(fix('<p>Hello</p>', 'Goodbye', 'Hi').error, /not on the page/);
  assert.match(fix('<p>5 min</p><p>5 min</p>', '5 min', '6 min').error, /2 times/);
  assert.match(fix('<p>15 minutes</p>', '5 minutes', '6 minutes').error, /not on the page/);
  assert.match(fix('<p>one</p><p>two</p>', 'one two', 'three four').error, /shorter/);
  assert.match(fix('<p>see <a href="x">the old</a> page</p>', 'see the old page', 'go somewhere new').error, /shorter/);
  assert.match(fix('<p>a</p>', 'a', '').error, /needed/);
});

function fakeSite({ conflicts = 0, openTicket = false } = {}) {
  const writes = [];
  const reply = (status, body = {}) => ({ ok: status < 400, status, json: async () => body, text: async () => '' });
  let left = conflicts;
  return {
    writes,
    async requestConfluence(path, { method, body }) {
      if (method !== 'PUT') {
        return reply(200, {
          id: '1', title: 'Guide', version: { number: 3 }, body: { storage: { value: '<p>Wait 15 minutes.</p>' } },
          _links: { base: 'https://example.test/wiki', webui: '/pages/1' },
        });
      }
      writes.push(JSON.parse(body));
      if (left > 0) { left -= 1; return reply(409); }
      return reply(200);
    },
    async requestJira(path, { body }) {
      const url = path.value ?? String(path);
      if (url.includes('/search/')) return reply(200, { issues: openTicket ? [{ key: 'DEMO-9' }] : [] });
      if (url.includes('issuetypes')) return reply(200, { issueTypes: [{ id: '1', name: 'Epic' }, { id: '2', name: 'Task' }] });
      writes.push(JSON.parse(body));
      return reply(201, { key: 'DEMO-10' });
    },
  };
}
const request = { pageId: '1', outdatedText: 'Wait 15 minutes.', replacementText: 'Wait 60 minutes.', issueKey: 'DEMO-1' };

test('applyDriftFix saves the next version and names the issue', async () => {
  const site = fakeSite();
  assert.match(await applyDriftFix(request, {}, site), /version 4/);
  assert.equal(site.writes[0].body.value, '<p>Wait 60 minutes.</p>');
  assert.deepEqual(site.writes[0].version, { number: 4, message: 'Doc Drift fix for DEMO-1' });
});

test('applyDriftFix retries one conflict, then gives up', async () => {
  assert.match(await applyDriftFix(request, {}, fakeSite({ conflicts: 1 })), /Updated/);
  const busy = fakeSite({ conflicts: 5 });
  assert.match(await applyDriftFix(request, {}, busy), /Nothing was changed/);
  assert.equal(busy.writes.length, 2);
});

test('applyDriftFix writes nothing when the text does not match', async () => {
  const site = fakeSite();
  assert.match(await applyDriftFix({ ...request, outdatedText: 'Wait 20 minutes.' }, {}, site), /Nothing was changed/);
  assert.equal(site.writes.length, 0);
});

test('createDocTicket links the page and never opens a duplicate', async () => {
  const ticket = { pageId: '1', projectKey: 'demo', report: 'one\ntwo' };
  const site = fakeSite();
  assert.match(await createDocTicket(ticket, {}, site), /DEMO-10/);
  const { fields } = site.writes[0];
  assert.deepEqual([fields.issuetype.id, fields.labels], ['2', ['doc-drift', 'doc-drift-page-1']]);
  assert.equal(fields.description.content[0].content[1].marks[0].attrs.href, 'https://example.test/wiki/pages/1');
  const dup = fakeSite({ openTicket: true });
  assert.match(await createDocTicket(ticket, {}, dup), /DEMO-9 is already open/);
  assert.equal(dup.writes.length, 0);
});
