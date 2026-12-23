import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from './lib/util.mjs';

// The main repo never scans. It reads each sub-repo's listed.json and merges them, so
// ownership of an entry is decided exactly once, by the sub-repo that curated it.
const API = 'https://api.github.com';

async function gh(token, url) {
  const res = await fetch(API + url, {
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'cvocaloid-sync'
    }
  });
  if (!res.ok) {
    const err = new Error(url + ' -> ' + res.status);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

/** Read one sub-repo's listed entries at a pinned commit. */
async function readListed(token, org, repo) {
  const commit = await gh(token, '/repos/' + org + '/' + repo + '/commits/main');
  const sha = commit.sha;
  const file = await gh(token, '/repos/' + org + '/' + repo + '/contents/data/entries/listed.json?ref=' + sha);
  const json = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
  return { repo, sha, entries: json.entries || [] };
}

async function readFeatured(token, org, repo) {
  try {
    const file = await gh(token, '/repos/' + org + '/' + repo + '/contents/data/curated/featured.json');
    const json = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
    return json.entries || [];
  } catch { return []; }
}

async function readNames(token, org, repo, path) {
  try {
    const file = await gh(token, '/repos/' + org + '/' + repo + '/contents/' + path);
    const json = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
    return (json.entries || []).map((e) => e.full_name).filter(Boolean);
  } catch { return []; }
}
async function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = path.resolve(args.root || process.cwd());
  const token = args.token || process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN required');
  const org = args.org || 'cvocaloid-community';
  const subrepos = JSON.parse(fs.readFileSync(path.join(root, 'data/subrepos.json'), 'utf8'));

  const aggregate = [];
  const featured = [];
  const report = [];
  // Every name any volume has already decided on. Volumes use this to stop re-queuing
  // repositories that belong to (or were rejected by) a sibling volume.
  const known = { listed: [], rejected: [], excluded: [] };
  for (const sub of subrepos.subrepos) {
    try {
      const { sha, entries } = await readListed(token, org, sub.repo);
      for (const e of entries) aggregate.push({ ...e, subrepo: sub.repo, character: e.character || sub.character });
      const feat = await readFeatured(token, org, sub.repo);
      known.listed.push(...entries.map((e) => e.full_name));
      known.rejected.push(...(await readNames(token, org, sub.repo, 'data/entries/rejected.json')));
      known.excluded.push(...(await readNames(token, org, sub.repo, 'data/entries/excluded.json')));
      for (const f of feat) featured.push({ ...f, subrepo: sub.repo });
      report.push({ repo: sub.repo, sha: sha.slice(0, 7), entries: entries.length, featured: feat.length });
      console.log(sub.repo, entries.length);
    } catch (err) {
      // A missing sub-repo must not blank the main index: keep the last aggregate and warn.
      report.push({ repo: sub.repo, error: String(err.message).slice(0, 120) });
      console.error('WARN', sub.repo, String(err.message).slice(0, 120));
    }
  }

  // De-duplicate by numeric id: an entry may exist in two volumes during a move.
  const byId = new Map();
  for (const e of aggregate) {
    const key = String(e.id);
    if (!byId.has(key)) byId.set(key, e);
  }
  const merged = Array.from(byId.values());
  fs.mkdirSync(path.join(root, 'data'), { recursive: true });
  fs.writeFileSync(path.join(root, 'data/aggregate.json'), JSON.stringify({
    version: 1,
    generated_at: new Date().toISOString(),
    total: merged.length,
    sources: report,
    entries: merged
  }, null, 2) + '\n');
  fs.writeFileSync(path.join(root, 'data/curated/featured-aggregate.json'), JSON.stringify({
    version: 1,
    entries: featured
  }, null, 2) + '\n');
  const uniq = (arr) => Array.from(new Set(arr.filter(Boolean).map((x) => String(x))));
  fs.writeFileSync(path.join(root, 'data/known.json'), JSON.stringify({
    version: 1,
    generated_at: new Date().toISOString(),
    listed: uniq(known.listed),
    rejected: uniq(known.rejected),
    excluded: uniq(known.excluded)
  }, null, 2) + '\n');
  console.log(JSON.stringify({ total: merged.length, sources: report.length, featured: featured.length, known: { listed: uniq(known.listed).length, rejected: uniq(known.rejected).length, excluded: uniq(known.excluded).length } }, null, 2));
}

main().catch((err) => { console.error('sync failed: ' + err.message); process.exit(1); });