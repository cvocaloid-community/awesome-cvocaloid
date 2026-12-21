import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from './lib/util.mjs';
import { renderSections, renderStats, renderTagDocs, renderRankingDoc, renderExcludedDoc } from './lib/render.mjs';
import { localizedPath, LANGS } from './lib/i18n.mjs';

// The main index renders from data/aggregate.json -- the union of every sub-repo's
// listed.json, produced by sync-subrepos.mjs. It has no data/entries/listed.json of its own.
function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function writeIfChanged(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === content) return false;
  fs.writeFileSync(file, content, 'utf8');
  return true;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = path.resolve(args.root || process.cwd());
  const aggregate = readJson(path.join(root, 'data/aggregate.json'), { entries: [] });
  const entries = aggregate.entries || [];
  const tagsConfig = readJson(path.join(root, 'data/tags.json'), { tags: [] });
  const subrepos = readJson(path.join(root, 'data/subrepos.json'), { subrepos: [] });
  const featured = readJson(path.join(root, 'data/curated/featured-aggregate.json'), { entries: [] });
  const featuredNames = (featured.entries || []).map((e) => e.full_name);
  const low = readJson(path.join(root, 'data/entries/low.json'), { entries: [] });
  const excludedCount = Number(args['excluded-count'] || 0);
  const siteUrl = 'https://cvocaloid-community.github.io/awesome-cvocaloid/';

  for (const lang of LANGS) {
    const file = path.join(root, lang === 'zh' ? 'README.md' : 'README_EN.md');
    if (!fs.existsSync(file)) continue;
    const template = fs.readFileSync(file, 'utf8');
    const stats = renderStats(entries, tagsConfig, lang, { day: String(aggregate.generated_at || '').slice(0, 10) });
    const sections = renderSections({
      entries, featuredNames, tagsConfig, lang, lowEntries: low.entries || [],
      excludedCount, siteUrl, isMain: true, subrepos: subrepos.subrepos || []
    });
    let out = replaceBlock(template, '<!-- BEGIN:STATS -->', '<!-- END:STATS -->', stats);
    out = replaceBlock(out, '<!-- BEGIN:ENTRIES -->', '<!-- END:ENTRIES -->', sections);
    writeIfChanged(file, out);
  }

  for (const lang of LANGS) {
    const docs = renderTagDocs(entries, tagsConfig, lang);
    writeIfChanged(path.join(root, localizedPath('docs/TAGS.md', lang)), docs.overview);
    for (const [id, content] of docs.perTag) writeIfChanged(path.join(root, localizedPath('docs/tags/' + id + '.md', lang)), content);
    writeIfChanged(path.join(root, localizedPath('docs/RANKING.md', lang)), renderRankingDoc(entries, featuredNames, tagsConfig, lang));
  }

  console.log(JSON.stringify({ entries: entries.length, languages: LANGS.length }, null, 2));
}

function replaceBlock(source, begin, end, payload) {
  const i = source.indexOf(begin);
  const j = source.indexOf(end);
  if (i === -1 || j === -1) return source;
  return source.slice(0, i) + begin + '\n' + payload + '\n' + source.slice(j);
}

main();