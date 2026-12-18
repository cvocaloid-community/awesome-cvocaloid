import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from './lib/util.mjs';

// Static multi-page site: no build step, no framework, no network at runtime.
// Pages: index (showcase), projects (searchable list), tags, about -- each in zh and en.
//
// The look is deliberately loud: an animated gradient mesh, a glass top bar with a
// light/dark switch, and the accent colour following the selected character.

export function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function payload(entries, tagsConfig, charactersConfig, featuredNames) {
  const tagName = new Map((tagsConfig.tags || []).map((t) => [t.id, t.zh]));
  const tagNameEn = new Map((tagsConfig.tags || []).map((t) => [t.id, t.en || t.zh]));
  const charName = new Map((charactersConfig.characters || []).map((c) => [c.id, c.zh]));
  const charNameEn = new Map((charactersConfig.characters || []).map((c) => [c.id, c.en || c.zh]));
  if (charactersConfig.other) { charName.set(charactersConfig.other.id, charactersConfig.other.zh); charNameEn.set(charactersConfig.other.id, charactersConfig.other.en || charactersConfig.other.zh); }
  if (charactersConfig.general) { charName.set(charactersConfig.general.id, charactersConfig.general.zh); charNameEn.set(charactersConfig.general.id, charactersConfig.general.en || charactersConfig.general.zh); }
  const feat = new Set((featuredNames || []).map((n) => String(n).toLowerCase()));
  return entries.map((e) => ({
    n: e.full_name, d: e.desc || '',
    t: (e.tags || []).map((id) => tagName.get(id) || id),
    te: (e.tags || []).map((id) => tagNameEn.get(id) || tagName.get(id) || id),
    ti: e.tags || [],
    c: charName.get(e.character) || e.character || '',
    ce: charNameEn.get(e.character) || e.character || '',
    s: Number(e.stars || 0), u: 'https://github.com/' + e.full_name,
    l: e.language || '', f: feat.has(String(e.full_name).toLowerCase())
  }));
}

export function themeList(charactersConfig) {
  const out = [{ name: '天依蓝', accent: '#66CCFF' }];
  for (const c of charactersConfig.characters || []) {
    if (c.color && c.id !== 'luotianyi') out.push({ name: c.zh, accent: c.color });
  }
  return out;
}

const T = {
  zh: {
    site: '中V 开源生态索引', short: '中V 索引',
    nav: ['首页', '全部项目', '标签', '关于'],
    pages: ['index.html', 'projects.html', 'tags.html', 'about.html'],
    langLabel: 'EN', langHref: (p) => p.replace('.html', '.en.html'),
    search: '搜索项目（名称 / 标签 / 描述）',
    tagline: '中文虚拟歌手 · Chinese VOCALOID · 开源项目 · 工具 · 二创',
    featured: '✨ 精选推荐', featuredSub: '由维护者人工认定的优秀项目',
    rec: '🏆 推荐优秀项目', recSub: '按 Star 数排名，已排除精选与星数为 0 的项目',
    random: '🎲 随机看看', randomSub: '从全站随机抽一个项目', again: '换一个',
    all: '全部项目', allSub: '按 Star 数排列，可搜索与筛选',
    tagsTitle: '标签', tagsSub: '每个标签下的项目',
    about: '关于',
    noFeatured: '暂无精选，欢迎在 GitHub 提名。',
    count: (n) => '共 ' + n + ' 个项目',
    footer: '中V社区 · 非官方社区索引 · 数据每日自动更新',
    aboutBody: ['本页是一个静态的中V（中文虚拟歌手）开源项目索引，数据来自 GitHub 上的公开仓库。', '收录标准、名单制度与自动化流程见 GitHub 主仓库的文档。'],
    themeLabel: '切换昼夜', allTag: '全部标签', allChar: '全部角色'
  },
  en: {
    site: 'Awesome 中V', short: 'Awesome 中V',
    nav: ['Home', 'Projects', 'Tags', 'About'],
    pages: ['index.en.html', 'projects.en.html', 'tags.en.html', 'about.en.html'],
    langLabel: '中文', langHref: (p) => p.replace('.en.html', '.html'),
    search: 'Search projects (name / tag / description)',
    tagline: 'Chinese VOCALOID · open source · tools · fan works',
    featured: '✨ Featured', featuredSub: 'Chosen by the maintainers',
    rec: '🏆 Top by stars', recSub: 'Ranked by stars, excluding featured and zero-star projects',
    random: '🎲 Random pick', randomSub: 'One random project from the index', again: 'Another',
    all: 'All projects', allSub: 'Sorted by stars; searchable and filterable',
    tagsTitle: 'Tags', tagsSub: 'Projects under each tag',
    about: 'About',
    noFeatured: 'No featured entries yet — nominate one on GitHub.',
    count: (n) => n + ' projects',
    footer: '中V community · unofficial community index · updated daily',
    aboutBody: ['A static index of Chinese VOCALOID open-source projects, built from public GitHub repositories.', 'See the main repository for inclusion criteria, list policy and automation.'],
    themeLabel: 'Toggle light/dark', allTag: 'All tags', allChar: 'All characters'
  }
};

export function pageUrl(page, lang) { return lang === 'en' ? page + '.en.html' : page + '.html'; }

// Inline in <head> so the chosen theme applies before first paint (no flash of light).
const THEME_BOOT = "(function(){try{var t=localStorage.getItem('cv-theme');if(!t)t=window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',t);var a=localStorage.getItem('cv-accent');if(a)document.documentElement.style.setProperty('--accent',a);var b=localStorage.getItem('cv-accent2');if(b)document.documentElement.style.setProperty('--accent2',b);}catch(e){}})();";

function shell(lang, cur, body, items, css, runtime) {
  const t = T[lang];
  const nav = t.nav.map((label, i) => '<a href="' + t.pages[i] + '"' + (i === cur ? ' class="on"' : '') + '>' + esc(label) + '</a>').join('');
  const curPage = ['index.html', 'projects.html', 'tags.html', 'about.html'][cur];
  const searchAction = t.pages[1];
  return [
    '<!doctype html>',
    '<html lang="' + (lang === 'en' ? 'en' : 'zh-CN') + '"><head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta name="color-scheme" content="light dark">',
    '<title>' + esc(t.site) + '</title>',
    '<script>' + THEME_BOOT + '</script>',
    '<style>' + css + '</style></head><body>',
    '<div class="mesh"></div>',
    '<header class="top"><div class="topin">',
    '<a class="brand" href="' + t.pages[0] + '"><span class="dot"></span><span class="t1">' + esc(t.short) + '</span></a>',
    '<nav>' + nav + '</nav>',
    '<form action="' + searchAction + '" method="get"><span class="ico">⌕</span><input id="q" name="q" type="search" placeholder="' + esc(t.search) + '" autocomplete="off"></form>',
    '<div class="tools">',
    '<button class="tbtn" id="themeBtn" type="button" title="' + esc(t.themeLabel) + '" aria-label="' + esc(t.themeLabel) + '">◐</button>',
    '<a class="lang" href="' + t.langHref(curPage) + '">' + esc(t.langLabel) + '</a>',
    '</div>',
    '</div></header>',
    body,
    '<footer>' + esc(t.footer) + '</footer>',
    items ? '<script>window.__ITEMS__=' + JSON.stringify(items) + ';</script>' : '',
    '<script>' + runtime + '</script>',
    '</body></html>'
  ].join('\n');
}
export function htmlPages(items, tagsConfig, charactersConfig, featuredNames, runtime, css) {
  const out = {};
  const cntTag = new Map();
  for (const it of items) for (const id of it.ti) cntTag.set(id, (cntTag.get(id) || 0) + 1);
  const themes = themeList(charactersConfig);

  for (const lang of ['zh', 'en']) {
    const t = T[lang];
    const isEn = lang === 'en';
    const rec = items.filter((i) => !i.f && (i.s || 0) > 0).sort((a, b) => (b.s || 0) - (a.s || 0)).slice(0, 12);
    const feat = items.filter((i) => i.f).slice(0, 12);
    const sw = themes.map((x, i) => '<button class="sw' + (i === 0 ? ' on' : '') + '" data-color="' + esc(x.accent) + '" title="' + esc(x.name) + '" style="background:' + esc(x.accent) + '"></button>').join('');
    const card = (i, rank) => '<a class="card" href="' + esc(i.u) + '" target="_blank" rel="noopener">'
      + (rank ? '<span class="rank">#' + rank + '</span>' : '')
      + '<div class="nm">' + esc(i.n) + '</div>'
      + '<div class="meta">' + (i.s ? '<span class="star">★ ' + i.s + '</span>' : '') + (i.l ? '<span>' + esc(i.l) + '</span>' : '') + '<span>' + esc(isEn ? i.ce : i.c) + '</span></div>'
      + (i.d ? '<div class="ds">' + esc(i.d) + '</div>' : '')
      + '<div class="tags">' + (isEn ? i.te : i.t).map((x) => '<span class="tg">' + esc(x) + '</span>').join('') + '</div></a>';

    // --- index ---
    const hero = '<section class="hero"><h1>' + (isEn ? 'Awesome <span class="c">中V</span>' : '中V <span class="c">开源生态索引</span>') + '</h1>'
      + '<p>' + esc(t.tagline) + '</p><div class="themes" id="themes">' + sw + '</div></section>';
    const featBlock = feat.length ? '<div class="grid">' + feat.map((i) => card(i)).join('') + '</div>' : '<div class="empty">' + esc(t.noFeatured) + '</div>';
    const indexBody = hero + '<div class="wrap">'
      + '<section><h2>' + esc(t.featured) + '<span class="n">' + feat.length + '</span></h2><p class="sub">' + esc(t.featuredSub) + '</p>' + featBlock + '</section>'
      + '<section><h2>' + esc(t.rec) + '<span class="n">' + esc(t.count(items.length)) + '</span></h2><p class="sub">' + esc(t.recSub) + '</p><div class="grid">' + rec.map((i, n) => card(i, n + 1)).join('') + '</div></section>'
      + '<section><h2>' + esc(t.random) + '</h2><p class="sub">' + esc(t.randomSub) + '</p><button class="btn" id="randomBtn" type="button">' + esc(t.again) + '</button><div id="randomBox" class="grid" style="margin-top:14px"></div></section>'
      + '<p style="margin-top:34px;text-align:center"><a class="btn primary" href="' + t.pages[1] + '">' + esc(t.all) + ' →</a></p>'
      + '</div>';
    out[pageUrl('index', lang)] = shell(lang, 0, indexBody, items, css, runtime);

    // --- projects ---
    const tagOpts = (tagsConfig.tags || []).filter((x) => cntTag.get(x.id)).map((x) => '<option value="' + esc(x.id) + '">' + esc(isEn ? (x.en || x.zh) : x.zh) + ' (' + cntTag.get(x.id) + ')</option>').join('');
    const charOpts = ((charactersConfig.characters || []).map((c) => [c.id, isEn ? (c.en || c.zh) : c.zh]))
      .concat(charactersConfig.other ? [[charactersConfig.other.id, isEn ? (charactersConfig.other.en || charactersConfig.other.zh) : charactersConfig.other.zh]] : [])
      .concat(charactersConfig.general ? [[charactersConfig.general.id, isEn ? (charactersConfig.general.en || charactersConfig.general.zh) : charactersConfig.general.zh]] : [])
      .map(([id, nm]) => '<option value="' + esc(id) + '">' + esc(nm) + '</option>').join('');
    const rows = items.map((i) => '<li><a href="' + esc(i.u) + '" target="_blank" rel="noopener">' + esc(i.n) + '</a> <span class="muted">' + (i.s ? '★ ' + i.s + ' · ' : '') + esc(i.l) + ' · ' + esc(isEn ? i.ce : i.c) + '</span>' + (i.d ? '<div class="muted">' + esc(i.d) + '</div>' : '') + '</li>').join('');
    const projBody = '<div class="wrap"><h2>' + esc(t.all) + '<span class="n">' + esc(t.count(items.length)) + '</span></h2><p class="sub">' + esc(t.allSub) + '</p>'
      + '<div class="filters"><select id="tag"><option value="">' + esc(t.allTag) + '</option>' + tagOpts + '</select>'
      + '<select id="char"><option value="">' + esc(t.allChar) + '</option>' + charOpts + '</select>'
      + '<span class="muted" id="count"></span></div>'
      + '<ul class="rows" id="list">' + rows + '</ul></div>';
    out[pageUrl('projects', lang)] = shell(lang, 1, projBody, items, css, runtime);

    // --- tags ---
    const tagsSorted = (tagsConfig.tags || []).filter((x) => cntTag.get(x.id)).slice().sort((a, b) => (cntTag.get(b.id) || 0) - (cntTag.get(a.id) || 0));
    const tagBody = '<div class="wrap"><h2>' + esc(t.tagsTitle) + '<span class="n">' + tagsSorted.length + '</span></h2><p class="sub">' + esc(t.tagsSub) + '</p><div class="taglist">'
      + tagsSorted.map((x) => '<a href="' + t.pages[1] + '?tag=' + encodeURIComponent(x.id) + '">' + esc(isEn ? (x.en || x.zh) : x.zh) + ' (' + cntTag.get(x.id) + ')</a>').join('') + '</div></div>';
    out[pageUrl('tags', lang)] = shell(lang, 2, tagBody, null, css, runtime);

    // --- about ---
    const aboutBody = '<div class="wrap"><h2>' + esc(t.about) + '</h2>'
      + '<p>' + esc(t.aboutBody[0]) + '</p><p>' + esc(t.aboutBody[1]) + '</p>'
      + '<p><a class="btn" href="https://github.com/cvocaloid-community/awesome-cvocaloid" target="_blank" rel="noopener">awesome-cvocaloid</a> <a class="btn" href="https://github.com/cvocaloid-community" target="_blank" rel="noopener">cvocaloid-community</a></p>'
      + '</div>';
    out[pageUrl('about', lang)] = shell(lang, 3, aboutBody, null, css, runtime);
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = path.resolve(args.root || process.cwd());
  const outDir = path.resolve(args.out || path.join(root, 'site/dist'));
  const aggPath = path.join(root, 'data/aggregate.json');
  const listedPath = path.join(root, 'data/entries/listed.json');
  const source = fs.existsSync(aggPath) ? JSON.parse(fs.readFileSync(aggPath, 'utf8')).entries : JSON.parse(fs.readFileSync(listedPath, 'utf8')).entries;
  const tagsConfig = JSON.parse(fs.readFileSync(path.join(root, 'data/tags.json'), 'utf8'));
  const charactersConfig = JSON.parse(fs.readFileSync(path.join(root, 'data/characters.json'), 'utf8'));
  const featuredFile = path.join(root, 'data/curated/featured-aggregate.json');
  const featuredNames = fs.existsSync(featuredFile) ? (JSON.parse(fs.readFileSync(featuredFile, 'utf8')).entries || []).map((e) => e.full_name) : [];
  const items = payload(source, tagsConfig, charactersConfig, featuredNames);
  const runtime = fs.readFileSync(path.join(root, 'scripts/site-runtime.js'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'scripts/site-css.txt'), 'utf8');
  fs.mkdirSync(outDir, { recursive: true });
  const pages = htmlPages(items, tagsConfig, charactersConfig, featuredNames, runtime, css);
  for (const [name, html] of Object.entries(pages)) fs.writeFileSync(path.join(outDir, name), html);
  fs.writeFileSync(path.join(outDir, 'data.json'), JSON.stringify(items) + '\n');
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
  console.log(JSON.stringify({ outDir, items: items.length, pages: Object.keys(pages).length }, null, 2));
}

main();