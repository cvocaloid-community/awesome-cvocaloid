import { MARKERS, replaceBlock } from './util.mjs';
import { buildRanking, RANK_RENDER_LIMIT, tagCounts, byTag } from './rank.mjs';
import { localizedPath } from './i18n.mjs';

const BT = String.fromCharCode(96);

export function clean(text, limit) {
  const value = String(text || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\|/g, '/')
    .replace(/[\[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const cut = limit || 150;
  if (value.length <= cut) return value;
  return value.slice(0, cut - 1).trimEnd() + '…';
}

export function tagLabel(tagsConfig, id, lang) {
  const t = (tagsConfig.tags || []).find((x) => x.id === id);
  if (!t) return id;
  return lang === 'en' ? (t.en || t.zh || id) : (t.zh || id);
}

function tagList(entry, tagsConfig, lang) {
  const ids = entry.tags || [];
  if (!ids.length) return '';
  return ids.map((id) => tagLabel(tagsConfig, id, lang)).join(', ');
}

/** One README line. Featured entries have no number; ranked ones are prefixed. */
export function entryLine(entry, options) {
  const opts = options || {};
  const lang = opts.lang || 'zh';
  const tagsConfig = opts.tagsConfig || { tags: [] };
  const name = entry.full_name || 'unknown';
  const meta = [];
  if (entry.stars) meta.push('★' + entry.stars);
  if (entry.language) meta.push(entry.language);
  const tags = tagList(entry, tagsConfig, lang);
  if (tags) meta.push((lang === 'en' ? 'tags: ' : '标签: ') + tags);
  // desc_en is optional per entry. Falling back to the original text is better than an
  // empty line: the reader still learns what the project is, just in the other language.
  const rawDesc = (lang === 'en' && entry.desc_en) ? entry.desc_en : entry.desc;
  const desc = clean(rawDesc, 150);
  const prefix = opts.rank ? opts.rank + '. ' : '';
  let line = prefix + '[' + name + '](https://github.com/' + name + ')';
  if (meta.length) line += ' ' + BT + meta.join(' · ') + BT;
  if (desc) line += ' — ' + desc;
  const successor = entry.supersededBy;
  if (successor) {
    line += lang === 'en'
      ? ' → original repo is gone, continued at [' + successor + '](https://github.com/' + successor + ')'
      : ' → 原仓库已失效，由 [' + successor + '](https://github.com/' + successor + ') 接续';
  }
  return line;
}

export function renderStats(entries, tagsConfig, lang, opts) {
  const build = opts || {};
  const counts = tagCounts(entries);
  const topics = (tagsConfig.tags || []).filter((t) => t.kind === 'topic');
  const languages = new Map();
  for (const entry of entries) {
    const key = entry.language || 'other';
    languages.set(key, (languages.get(key) || 0) + 1);
  }
  const topLanguages = Array.from(languages.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6);
  // The day comes from the caller (the aggregate's generated_at) so the generated
  // documents are a pure function of the data, not of when CI happens to run.
  const day = build.day || new Date().toISOString().slice(0, 10);
  let newest = '';
  for (const entry of entries) {
    const stamp = String(entry.pushed_at || '');
    if (stamp && stamp > newest) newest = stamp;
  }
  const active = newest ? newest.slice(0, 10) : '-';
  const lines = [];
  if (lang === 'en') {
    lines.push('**' + entries.length + ' repositories · ' + topics.length + ' categories · built ' + day + ' · newest repository activity ' + active + '**');
    lines.push('');
    lines.push('| Category | Repos |');
    lines.push('| --- | --- |');
  } else {
    lines.push('**' + entries.length + ' 个仓库 · ' + topics.length + ' 个分类 · 构建于 ' + day + ' · 最新仓库活动 ' + active + '**');
    lines.push('');
    lines.push('| 分类 | 仓库数 |');
    lines.push('| --- | --- |');
  }
  for (const t of topics) {
    const n = counts.get(t.id) || 0;
    if (!n) continue;
    lines.push('| ' + tagLabel(tagsConfig, t.id, lang) + ' | ' + n + ' |');
  }
  lines.push('');
  lines.push('**' + (lang === 'en' ? 'Primary languages' : '主要语言') + '**：' + topLanguages.map((x) => x[0] + ' (' + x[1] + ')').join(' · '));
  lines.push('');
  return lines.join('\n');
}

/** The five README sections, in order. Shared by sub-repos and the main repo. */
export function renderSections(state) {
  const s = state || {};
  const entries = s.entries || [];
  const featuredNames = s.featuredNames || [];
  const tagsConfig = s.tagsConfig || { tags: [] };
  const lang = s.lang || 'zh';
  const lowEntries = s.lowEntries || [];
  const excludedCount = s.excludedCount || 0;
  const siteUrl = s.siteUrl || null;
  const isMain = !!s.isMain;
  const subrepos = s.subrepos || [];
  const ranking = buildRanking(entries, featuredNames);
  const opts = { lang, tagsConfig };
  const L = [];
  const H = (zh, en) => (lang === 'en' ? en : zh);

  L.push('## ' + H('精选列表（人工认定）', 'Featured'));
  L.push('');
  if (!ranking.featured.length) {
    L.push(H('_暂无人工精选条目。_', '_No featured entries yet._'));
  } else {
    for (const e of ranking.featured) L.push(entryLine(e, opts));
  }
  L.push('');

  L.push('## ' + H('推荐列表', 'Recommended'));
  L.push('');
  L.push(H('_程序自动取排行前 5 位，已排除精选与 Star 数为 0 的项目。_', '_Automatically the top 5 by stars, excluding featured entries and those with 0 stars._'));
  L.push('');
  if (!ranking.recommended.length) {
    L.push(H('_暂无推荐条目。_', '_Nothing recommended yet._'));
  } else {
    for (const x of ranking.recommended) L.push(entryLine(x.entry, { ...opts, rank: x.rank }));
  }
  L.push('');

  L.push('## ' + H('排行列表', 'Ranked'));
  L.push('');
  if (!ranking.ranked.length) {
    L.push(H('_暂无更多条目。_', '_No further entries._'));
  } else {
    for (const x of ranking.ranked) L.push(entryLine(x.entry, { ...opts, rank: x.rank }));
  }
  if (ranking.rest.length) {
    L.push('');
    L.push('→ ' + H('第 ' + (RANK_RENDER_LIMIT + 1) + ' 位起见 [docs/RANKING.md](docs/RANKING.md)', 'Entries from #' + (RANK_RENDER_LIMIT + 1) + ' onward: [docs/RANKING.md](docs/RANKING.md)'));
  }
  L.push('');

  L.push('## ' + H('相关性较低列表', 'Low relevance'));
  L.push('');
  if (!lowEntries || !lowEntries.length) {
    L.push(H('_暂无。_', '_None._'));
  } else {
    for (const e of lowEntries) {
      const desc = clean(e.desc, 120);
      L.push('- [' + e.full_name + '](https://github.com/' + e.full_name + ')' + (e.stars ? ' ' + BT + '★' + e.stars + BT : '') + (desc ? ' — ' + desc : ''));
    }
  }
  L.push('');

  L.push('## ' + H('已排除列表', 'Excluded'));
  L.push('');
  L.push('→ ' + H('已排除 ' + (excludedCount || 0) + ' 个仓库，名单见 [docs/EXCLUDED.md](docs/EXCLUDED.md)', (excludedCount || 0) + ' repositories excluded — see [docs/EXCLUDED.md](docs/EXCLUDED.md)'));
  L.push('');

  L.push('## ' + H('标签排行', 'By tag'));
  L.push('');
  const counts = tagCounts(entries);
  const used = (tagsConfig.tags || []).filter((t) => (counts.get(t.id) || 0) > 0);
  if (!used.length) {
    L.push(H('_暂无。_', '_None._'));
  } else {
    L.push(H('完整标签索引见 [docs/TAGS.md](docs/TAGS.md)。', 'Full tag index: [docs/TAGS.md](docs/TAGS.md).'));
    L.push('');
    for (const t of used) {
      L.push('- [' + tagLabel(tagsConfig, t.id, lang) + '](docs/tags/' + t.id + '.md) (' + (counts.get(t.id) || 0) + ')');
    }
  }
  L.push('');

  if (isMain && subrepos && subrepos.length) {
    L.push('## ' + H('角色分卷', 'Character volumes'));
    L.push('');
    L.push('| ' + H('角色', 'Character') + ' | ' + H('仓库', 'Repository') + ' |');
    L.push('| --- | --- |');
    for (const s of subrepos) L.push('| ' + s.zh + ' | [' + s.repo + '](https://github.com/cvocaloid-community/' + s.repo + ') |');
    L.push('');
    if (siteUrl) {
      L.push('→ ' + H('在线搜索站：' + siteUrl, 'Searchable site: ' + siteUrl));
      L.push('');
    }
  }
  return L.join('\n');
}

/** Tag ranking documents (docs/TAGS.md and docs/tags/<id>.md). */
export function renderTagDocs(entries, tagsConfig, lang) {
  const counts = tagCounts(entries);
  const used = (tagsConfig.tags || []).filter((t) => (counts.get(t.id) || 0) > 0);
  const H = (zh, en) => (lang === 'en' ? en : zh);
  const overview = [];
  overview.push('# ' + H('标签索引', 'Tag index'));
  overview.push('');
  overview.push(lang === 'en' ? '中文 | **English**' : '**中文** | [English](TAGS.en.md)');
  overview.push('');
  overview.push(H('每个标签的完整排行见对应文档。', 'Each tag has its own ranked document.'));
  overview.push('');
  overview.push('| ' + H('标签', 'Tag') + ' | ' + H('数量', 'Count') + ' |');
  overview.push('| --- | --- |');
  for (const t of used) {
    const target = localizedPath('docs/tags/' + t.id + '.md', lang).replace('docs/', '');
    overview.push('| [' + tagLabel(tagsConfig, t.id, lang) + '](' + target + ') | ' + (counts.get(t.id) || 0) + ' |');
  }
  overview.push('');
  const perTag = new Map();
  for (const t of used) {
    const items = byTag(entries, t.id);
    const lines = [];
    lines.push('# ' + tagLabel(tagsConfig, t.id, lang) + ' (' + items.length + ')');
    lines.push('');
    lines.push('← [' + H('返回标签索引', 'Back to tag index') + '](' + localizedPath('docs/TAGS.md', lang).replace('docs/', '../') + ')');
    lines.push('');
    items.forEach((e, i) => {
      if (i >= RANK_RENDER_LIMIT) return;
      lines.push(entryLine(e, { lang, tagsConfig, rank: i + 1 }));
    });
    if (items.length > RANK_RENDER_LIMIT) {
      lines.push('');
      const rankingLink = localizedPath('docs/RANKING.md', lang).replace('docs/', '../');
      lines.push('→ ' + H('第 ' + (RANK_RENDER_LIMIT + 1) + ' 位起见 [RANKING.md](' + rankingLink + ')', 'From #' + (RANK_RENDER_LIMIT + 1) + ': [RANKING.md](' + rankingLink + ')'));
    }
    lines.push('');
    perTag.set(t.id, lines.join('\n'));
  }
  return { overview: overview.join('\n'), perTag };
}

/** docs/RANKING.md -- the full list beyond the README limit. */
export function renderRankingDoc(entries, featuredNames, tagsConfig, lang) {
  const ranking = buildRanking(entries, featuredNames);
  const H = (zh, en) => (lang === 'en' ? en : zh);
  const lines = [];
  lines.push('# ' + H('完整排行', 'Full ranking'));
  lines.push('');
  lines.push(lang === 'en' ? '中文 | **English**' : '**中文** | [English](RANKING.en.md)');
  lines.push('');
  lines.push('← [' + H('返回索引', 'Back to index') + '](../' + (lang === 'en' ? 'README_EN.md' : 'README.md') + ')');
  lines.push('');
  lines.push(H('共 ' + ranking.all.length + ' 个条目，按 Star 数排列。', ranking.all.length + ' entries, ordered by stars.'));
  lines.push('');
  for (const x of ranking.all) lines.push(entryLine(x.entry, { lang, tagsConfig, rank: x.rank }));
  lines.push('');
  return lines.join('\n');
}

/** docs/EXCLUDED.md -- the only place excluded entries are listed in full. */
export function renderExcludedDoc(excluded, rejected, lang) {
  const H = (zh, en) => (lang === 'en' ? en : zh);
  const lines = [];
  lines.push('# ' + H('已排除名单', 'Excluded list'));
  lines.push('');
  lines.push(lang === 'en' ? '中文 | **English**' : '**中文** | [English](EXCLUDED.en.md)');
  lines.push('');
  lines.push('← [' + H('返回索引', 'Back to index') + '](../' + (lang === 'en' ? 'README_EN.md' : 'README.md') + ')');
  lines.push('');
  lines.push(H('技术性排除 ' + excluded.length + ' 个，人工否决 ' + rejected.length + ' 个。**一旦落定，自动化不再提出。**', excluded.length + ' technically excluded, ' + rejected.length + ' rejected. Once settled, automation never re-proposes them.'));
  lines.push('');
  lines.push('## ' + H('技术性排除', 'Excluded'));
  lines.push('');
  if (!excluded.length) lines.push(H('_暂无。_', '_None._'));
  for (const e of excluded) lines.push('- ' + e.full_name + (e.reason ? ' — ' + clean(e.reason, 120) : ''));
  lines.push('');
  lines.push('## ' + H('人工否决', 'Rejected'));
  lines.push('');
  if (!rejected.length) lines.push(H('_暂无。_', '_None._'));
  for (const e of rejected) lines.push('- ' + e.full_name + (e.reason ? ' — ' + clean(e.reason, 120) : ''));
  lines.push('');
  return lines.join('\n');
}

export function renderReadme(template, registry, lang, extra) {
  const opts = extra || {};
  const entries = registry.listed.entries;
  const stats = renderStats(entries, opts.tagsConfig || { tags: [] }, lang, { day: opts.day });
  const withStats = replaceBlock(template, MARKERS.statsBegin, MARKERS.statsEnd, stats);
  const sections = renderSections({ ...opts, entries, lang });
  return replaceBlock(withStats, MARKERS.entriesBegin, MARKERS.entriesEnd, sections);
}