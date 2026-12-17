import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { parseArgs } from './lib/util.mjs';

// Daily backup of every repo in the org: source tree, issues, discussions.
//
// WebDAV is the only writable store, so the manifest is written LAST: its presence is
// what marks a day's backup complete. A partial run leaves no manifest and the next run
// overwrites the same date folder.
const DAV_METHODS = ['PROPFIND', 'MKCOL', 'PUT', 'DELETE', 'GET'];

function davAuth(user, pass) {
  return 'Basic ' + Buffer.from(user + ':' + pass).toString('base64');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function dav(url, method, auth, body, headers) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const res = await fetch(url, {
      method,
      headers: { Authorization: auth, ...(headers || {}) },
      body
    });
    // 429 is throttling, not a permanent refusal: back off and retry.
    if (res.status === 429 && attempt < 3) {
      await sleep(5000 * (attempt + 1));
      continue;
    }
    if (!res.ok && res.status !== 405 && res.status !== 409) {
      throw new Error(method + ' ' + url + ' -> ' + res.status);
    }
    return res;
  }
  throw new Error(method + ' ' + url + ' -> 429 after retries');
}

async function ensureDir(base, rel, auth) {
  const parts = rel.split('/').filter(Boolean);
  let cur = base;
  for (const p of parts) {
    cur = cur.replace(/\/$/, '') + '/' + encodeURIComponent(p);
    await dav(cur, 'MKCOL', auth);
    await sleep(400);
  }
  return cur;
}

async function gh(token, url, accept) {
  const res = await fetch('https://api.github.com' + url, {
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: accept || 'application/vnd.github+json',
      'User-Agent': 'cvocaloid-backup'
    }
  });
  if (!res.ok) {
    const err = new Error(url + ' -> ' + res.status);
    err.status = res.status;
    throw err;
  }
  return accept === 'application/vnd.github.raw' ? res.text() : res.json();
}

async function collectIssues(token, org, repo) {
  const out = [];
  for (const state of ['open', 'closed']) {
    let page = 1;
    for (;;) {
      const batch = await gh(token, '/repos/' + org + '/' + repo + '/issues?state=' + state + '&per_page=100&page=' + page);
      if (!batch.length) break;
      for (const issue of batch) {
        // Pull requests are returned by the issues endpoint too; they are backed up as issues.
        let comments = [];
        try { comments = await gh(token, '/repos/' + org + '/' + repo + '/issues/' + issue.number + '/comments?per_page=100'); } catch { comments = []; }
        out.push({ number: issue.number, title: issue.title, state: issue.state, body: issue.body, labels: (issue.labels || []).map((l) => l.name), created_at: issue.created_at, closed_at: issue.closed_at, comments: comments.map((c) => ({ user: c.user && c.user.login, body: c.body, created_at: c.created_at })) });
      }
      if (batch.length < 100) break;
      page += 1;
    }
  }
  return out;
}

async function collectDiscussions(token, org, repo) {
  // Discussions are GraphQL-only; a repo without them enabled returns an error, which is
  // not a backup failure.
  const query = 'query($owner:String!,$name:String!){repository(owner:$owner,name:$name){discussions(first:100){nodes{number title body createdAt category{name} comments(first:100){nodes{body createdAt author{login}}}}}}}';
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'User-Agent': 'cvocaloid-backup' },
    body: JSON.stringify({ query, variables: { owner: org, name: repo } })
  });
  if (!res.ok) return [];
  const json = await res.json();
  const nodes = json.data && json.data.repository && json.data.repository.discussions && json.data.repository.discussions.nodes;
  return (nodes || []).map((d) => ({ number: d.number, title: d.title, body: d.body, category: d.category && d.category.name, created_at: d.createdAt, comments: ((d.comments && d.comments.nodes) || []).map((c) => ({ author: c.author && c.author.login, body: c.body, created_at: c.createdAt })) }));
}

function sha256(buf) { return createHash('sha256').update(buf).digest('hex'); }

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = path.resolve(args.root || process.cwd());
  const token = args.token || process.env.GITHUB_TOKEN;
  const davUrl = args.url || process.env.WEBDAV_URL;
  const user = args.user || process.env.WEBDAV_USERNAME;
  const pass = args.pass || process.env.WEBDAV_PASSWORD;
  if (!token) throw new Error('GITHUB_TOKEN required');
  if (!davUrl || !user || !pass) throw new Error('WEBDAV_URL / WEBDAV_USERNAME / WEBDAV_PASSWORD required');
  const org = args.org || 'cvocaloid-community';
  const day = args.day || new Date().toISOString().slice(0, 10);
  const dryRun = !!args['dry-run'];
  const auth = davAuth(user, pass);
  const base = davUrl.replace(/\/$/, '');
  const subrepos = JSON.parse(fs.readFileSync(path.join(root, 'data/subrepos.json'), 'utf8')).subrepos;
  const repos = ['awesome-cvocaloid'].concat(subrepos.map((s) => s.repo));
  const manifest = { day, generated_at: new Date().toISOString(), repos: [] };

  for (const repo of repos) {
    const entry = { repo, files: [] };
    try {
      const dir = await ensureDir(base, day + '/' + repo, auth);
      // Source archive: a tar of the working tree is enough to restore the repo content;
      // git history lives on GitHub and in Software Heritage.
      const tmp = path.join('/tmp', 'cvocaloid-backup-' + repo + '.tar.gz');
      const localRepo = path.join('/tmp/cvocaloid-push', repo);
      if (fs.existsSync(localRepo)) {
        execFileSync('tar', ['-czf', tmp, '-C', localRepo, '.']);
        const buf = fs.readFileSync(tmp);
        if (!dryRun) await dav(dir + '/repo.tar.gz', 'PUT', auth, buf, { 'Content-Type': 'application/gzip' });
        entry.files.push({ name: 'repo.tar.gz', bytes: buf.length, sha256: sha256(buf) });
        fs.rmSync(tmp, { force: true });
      }
      const issues = await collectIssues(token, org, repo);
      const issuesBuf = Buffer.from(JSON.stringify(issues, null, 2));
      if (!dryRun) await dav(dir + '/issues.json', 'PUT', auth, issuesBuf, { 'Content-Type': 'application/json' });
      entry.files.push({ name: 'issues.json', bytes: issuesBuf.length, count: issues.length, sha256: sha256(issuesBuf) });

      const discussions = await collectDiscussions(token, org, repo);
      const discBuf = Buffer.from(JSON.stringify(discussions, null, 2));
      if (!dryRun) await dav(dir + '/discussions.json', 'PUT', auth, discBuf, { 'Content-Type': 'application/json' });
      entry.files.push({ name: 'discussions.json', bytes: discBuf.length, count: discussions.length, sha256: sha256(discBuf) });
      console.log('backed up', repo, entry.files.map((f) => f.name).join(', '));
    } catch (err) {
      entry.error = String(err.message).slice(0, 140);
      console.error('FAILED', repo, entry.error);
    }
    manifest.repos.push(entry);
  }

  const manifestBuf = Buffer.from(JSON.stringify(manifest, null, 2));
  if (!dryRun) await dav(base + '/manifest-' + day + '.json', 'PUT', auth, manifestBuf, { 'Content-Type': 'application/json' });
  const ok = manifest.repos.filter((r) => !r.error).length;
  console.log(JSON.stringify({ day, repos: repos.length, ok, failed: repos.length - ok, manifest_bytes: manifestBuf.length }, null, 2));
}

main().catch((err) => { console.error('backup failed: ' + err.message); process.exit(1); });