import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storageToText, adfToText, escapeXml, rankPages, splitKeywords, truncate } from '../src/actions/text.js';

test('storageToText strips tags and decodes entities', () => {
  assert.equal(storageToText('<p>Session expires after <strong>15</strong> min &amp; more</p>'), 'Session expires after 15 min & more');
});

test('storageToText decodes typographic and accented characters once', () => {
  assert.equal(storageToText('<p>Don&rsquo;t&nbsp;stop &ndash; caf&eacute; &#8364;5 &amp;lt; &odd;</p>'), 'Don’t stop – café €5 &lt; &odd;');
});

test('storageToText keeps the text of code blocks', () => {
  const html = '<ac:plain-text-body><![CDATA[jenkins-cli build prod-deploy > out.log]]></ac:plain-text-body><p>Next</p>';
  assert.equal(storageToText(html), 'jenkins-cli build prod-deploy > out.log\n Next');
});

test('adfToText collects paragraph text', () => {
  const adf = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Timeout is now 60 minutes.' }] }] };
  assert.equal(adfToText(adf).trim(), 'Timeout is now 60 minutes.');
});

test('escapeXml escapes markup', () => {
  assert.equal(escapeXml('<b>"x" & y</b>'), '&lt;b&gt;&quot;x&quot; &amp; y&lt;/b&gt;');
});

test('truncate caps long text', () => {
  assert.ok(truncate('a'.repeat(25000)).endsWith('[truncated]'));
});

test('splitKeywords drops operators, duplicates and query syntax', () => {
  assert.deepEqual(splitKeywords('SMS OR sms") OR type = "blogpost'), ['SMS', 'type', 'blogpost']);
  assert.deepEqual(splitKeywords(' "* '), []);
});

test('rankPages puts a rare-word match above common-word matches', () => {
  const pages = (...ids) => ids.map((pageId) => ({ pageId }));
  const ranked = rankPages([
    { word: 'Actions', total: 30, pages: pages('a', 'b', 'c') },
    { word: 'deploys', total: 9, pages: pages('a', 'b') },
    { word: 'Jenkins', total: 1, pages: pages('runbook') },
  ], 2);
  assert.deepEqual(ranked, [
    { pageId: 'runbook', matched: ['Jenkins'] },
    { pageId: 'a', matched: ['Actions', 'deploys'] },
  ]);
});
