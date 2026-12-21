import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { payload, htmlPages, themeList } from '../scripts/build-site.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

const aggregate = read('data/aggregate.json').entries;
const tags = read('data/tags.json');
const chars = read('data/characters.json');
const runtime = fs.readFileSync(path.join(root, 'scripts/site-runtime.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'scripts/site-css.txt'), 'utf8');
const items = payload(aggregate, tags, chars, []);
const pages = htmlPages(items, tags, chars, [], runtime, css);

test('payload carries the character id used by the filter', () => {
  const allowed = new Set([...chars.characters.map((c) => c.id), chars.other.id, chars.general.id]);
  assert.equal(items.length, aggregate.length);
  for (const it of items) {
    assert.equal(typeof it.ci, 'string');
    assert.ok(allowed.has(it.ci), 'unexpected character id: ' + it.ci);
  }
  for (const c of chars.characters) {
    const expected = aggregate.filter((e) => e.character === c.id).length;
    assert.equal(items.filter((it) => it.ci === c.id).length, expected);
  }
});

test('eight pages, one per page/language', () => {
  assert.deepEqual(Object.keys(pages).sort(), ['about.en.html', 'about.html', 'index.en.html', 'index.html', 'projects.en.html', 'projects.html', 'tags.en.html', 'tags.html']);
});

test('every page has unique title, description, favicon, search form and items', () => {
  const titles = new Set();
  for (const [name, html] of Object.entries(pages)) {
    const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
    assert.ok(title, name + ' has no title');
    titles.add(title);
    assert.ok(html.includes('name="description"'), name + ' has no description');
    assert.ok(html.includes('rel="icon"'), name + ' has no favicon');
    assert.ok(html.includes('<form') && html.includes('name="q"'), name + ' has no search form');
    assert.ok(html.includes('aria-current="page"'), name + ' has no aria-current');
    assert.ok(html.includes('window.__ITEMS__='), name + ' has no embedded items');
  }
  assert.equal(titles.size, 8);
});

test('projects page renders the list server-side and exposes a noscript hint', () => {
  const html = pages['projects.html'];
  assert.ok(html.includes('<noscript>'), 'missing noscript');
  const list = html.split('<div class="card-grid" id="list">')[1] || '';
  assert.ok(list.length > 1000, 'projects list was not pre-rendered');
  assert.ok(list.includes('repo-card'), 'pre-rendered cards missing');
  assert.ok(/<option value="luotianyi">/.test(html), 'character options missing');
});

test('palette has one swatch per character and no duplicate colour', () => {
  const list = themeList(chars);
  assert.equal(list.length, chars.characters.length);
  assert.equal(new Set(list.map((x) => x.color.toUpperCase())).size, list.length);
});

test('stale data-singer colour rules are gone', () => {
  assert.ok(!css.includes('data-singer='));
  assert.ok(css.includes(':focus-visible'));
});
