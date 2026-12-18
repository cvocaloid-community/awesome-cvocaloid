import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from './lib/util.mjs';

// Static multi-page site. The visual system (CSS) is a designed stylesheet; this file
// only produces the markup it expects: site-header / repo-card / section / tag-pill etc.
// Pages: index (showcase), projects (searchable list), tags, about -- each in zh and en.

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

// Character swatches, driven by characters.json so the palette cannot drift from the data.
export function themeList(charactersConfig) {
  const out = [{ id: 'luotianyi', zh: '洛天依', en: 'Luo Tianyi', color: '#66CCFF' }];
  for (const c of charactersConfig.characters || []) {
    if (c.color && c.id !== 'luotianyi') out.push({ id: c.id, zh: c.zh, en: c.en || c.id, color: c.color });
  }
  if (charactersConfig.general) out.push({ id: charactersConfig.general.id, zh: charactersConfig.general.zh, en: charactersConfig.general.en || charactersConfig.general.zh, color: charactersConfig.general.color || '#95A5A6' });
  return out;
}

const T = {
  zh: {
    brand: '中V 开源索引',
    nav: ['首页', '索引', '标签', '关于'],
    pages: ['index.html', 'projects.html', 'tags.html', 'about.html'],
    langLabel: 'EN', langHref: (p) => p.replace('.html', '.en.html'),
    search: '搜索项目…',
    eyebrow: (n) => n + ' REPOSITORIES · UPDATED DAILY',
    heroTitle: '中V 开源生态索引',
    heroDesc: '收录中文虚拟歌手相关的语音合成、AI Agent、Live2D、游戏模组与主题美化项目。',
    enterIndex: '进入索引 →',
    paletteLabel: '应援色',
    featured: '精选推荐', featuredMeta: '由维护者人工认定', featuredEmpty: '暂无精选，欢迎在 GitHub 提名。',
    rec: '推荐优秀项目', recMeta: '按 Star 排名',
    random: '随机看看', again: '换一个',
    all: '全部项目', allSub: '按 Star 数排列，可搜索与筛选',
    tagsTitle: '标签', tagsSub: '每个标签下的项目',
    about: '关于',
    count: (n) => n + ' 个项目',
    allTag: '全部标签', allChar: '全部角色',
    footer: '中V社区 · 非官方社区索引 · 数据每日自动更新',
    aboutBody: ['本页是一个静态的中V（中文虚拟歌手）开源项目索引，数据来自 GitHub 上的公开仓库。', '收录标准、名单制度与自动化流程见 GitHub 主仓库的文档。']
  },
  en: {
    brand: 'Awesome 中V',
    nav: ['Home', 'Index', 'Tags', 'About'],
    pages: ['index.en.html', 'projects.en.html', 'tags.en.html', 'about.en.html'],
    langLabel: '中文', langHref: (p) => p.replace('.en.html', '.html'),
    search: 'Search projects…',
    eyebrow: (n) => n + ' REPOSITORIES · UPDATED DAILY',
    heroTitle: 'Awesome 中V',
    heroDesc: 'Chinese VOCALOID projects: speech synthesis, AI agents, Live2D, game mods and themes.',
    enterIndex: 'Browse the index →',
    paletteLabel: 'Accent',
    featured: 'Featured', featuredMeta: 'Chosen by the maintainers', featuredEmpty: 'No featured entries yet — nominate one on GitHub.',
    rec: 'Top by stars', recMeta: 'Ranked by stars',
    random: 'Random pick', again: 'Another',
    all: 'All projects', allSub: 'Sorted by stars; searchable and filterable',
    tagsTitle: 'Tags', tagsSub: 'Projects under each tag',
    about: 'About',
    count: (n) => n + ' projects',
    allTag: 'All tags', allChar: 'All characters',
    footer: '中V community · unofficial community index · updated daily',
    aboutBody: ['A static index of Chinese VOCALOID open-source projects, built from public GitHub repositories.', 'See the main repository for inclusion criteria, list policy and automation.']
  }
};

export function pageUrl(page, lang) { return lang === 'en' ? page + '.en.html' : page + '.html'; }

// Applied before first paint so the chosen theme and accent never flash.
const BOOT = "(function(){try{var r=document.documentElement;var t=localStorage.getItem('cv-theme');r.setAttribute('data-theme',t==='dark'||t==='light'?t:(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));var s=localStorage.getItem('cv-singer');if(s)r.setAttribute('data-singer',s);var a=localStorage.getItem('cv-accent');if(a&&/^#[0-9a-fA-F]{6}$/.test(a))r.style.setProperty('--accent',a);}catch(e){}})();";

function card(i, lang, rank, featured) {
  const isEn = lang === 'en';
  const tags = (isEn ? i.te : i.t).map((x) => '<span class="tag-pill">' + esc(x) + '</span>').join('');
  return '<a class="repo-card' + (featured ? ' repo-card--featured' : '') + '" href="' + esc(i.u) + '" target="_blank" rel="noopener">'
    + '<div class="card-top"><div class="card-top-left">'
    + (rank ? '<span class="rank">#' + rank + '</span>' : '')
    + '<span>' + esc(i.l || '—') + '</span></div>'
    + (i.s ? '<span class="stars">★ ' + i.s + '</span>' : '')
    + '</div>'
    + '<h3 class="repo-name">' + esc(i.n) + '</h3>'
    + (i.d ? '<p class="repo-desc">' + esc(i.d) + '</p>' : '<p class="repo-desc"></p>')
    + '<div class="card-foot">' + (i.c ? '<span class="singer-chip">' + esc(isEn ? i.ce : i.c) + '</span>' : '') + tags + '</div>'
    + '</a>';
}

function shell(lang, cur, body, items, css, runtime) {
  const t = T[lang];
  const nav = t.nav.map((label, i) => '<a class="nav-link' + (i === cur ? ' is-active' : '') + '" href="' + t.pages[i] + '">' + esc(label) + '</a>').join('');
  const curPage = ['index.html', 'projects.html', 'tags.html', 'about.html'][cur];
  return [
    '<!doctype html>',
    '<html lang="' + (lang === 'en' ? 'en' : 'zh-CN') + '" data-theme="light">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta name="color-scheme" content="light dark">',
    '<title>' + esc(t.brand) + '</title>',
    '<script>' + BOOT + '</script>',
    '<style>' + css + '</style>',
    '</head><body>',
    '<div class="cursor-aura" aria-hidden="true"></div>',
    '<header class="site-header"><div class="header-main">',
    '<a class="brand" href="' + t.pages[0] + '"><span class="brand-dot" aria-hidden="true"></span><span>' + esc(t.brand) + '</span></a>',
    '<nav class="site-nav" aria-label="Primary">' + nav + '</nav>',
    '<div class="header-actions">',
    '<label class="search-box"><input id="q" class="search-input" type="search" placeholder="' + esc(t.search) + '" autocomplete="off"><span class="search-kbd">/</span></label>',
    '<button id="themeBtn" class="icon-btn ripple-host" type="button" aria-label="Toggle theme">◐</button>',
    '<a id="langBtn" class="icon-btn" href="' + t.langHref(curPage) + '">' + esc(t.langLabel) + '</a>',
    '</div></div>',
    '<div class="mobile-subbar">' + t.nav.map((label, i) => '<a class="nav-link' + (i === cur ? ' is-active' : '') + '" href="' + t.pages[i] + '">' + esc(label) + '</a>').join('') + '</div>',
    '</header>',
    body,
    '<footer class="site-footer"><div class="footer-inner">' + esc(t.footer) + '</div></footer>',
    '<script>window.__ITEMS__=' + JSON.stringify(items || []) + ';</script>',
    '<script>' + runtime + '</script>',
    '</body></html>'
  ].join('\n');
}
export function htmlPages(items, tagsConfig, charactersConfig, featuredNames, runtime, css) {
  const out = {};
  const cntTag = new Map();
  for (const it of items) for (const id of it.ti) cntTag.set(id, (cntTag.get(id) || 0) + 1);
  const singers = themeList(charactersConfig);

  for (const lang of ['zh', 'en']) {
    const t = T[lang];
    const isEn = lang === 'en';
    const rec = items.filter((i) => !i.f && (i.s || 0) > 0).sort((a, b) => (b.s || 0) - (a.s || 0)).slice(0, 9);
    const feat = items.filter((i) => i.f).slice(0, 6);
    const swatches = singers.map((s, i) => '<button class="swatch' + (i === 0 ? ' is-active' : '') + '" style="--swatch-color:' + esc(s.color) + '" data-singer="' + esc(s.id) + '" data-color="' + esc(s.color) + '" title="' + esc(isEn ? s.en : s.zh) + '" type="button"></button>').join('');

    // --- home ---
    const hero = '<section class="hero"><div><span class="hero-eyebrow">' + esc(t.eyebrow(items.length)) + '</span>'
      + '<h1 class="hero-title">' + esc(t.heroTitle) + '</h1>'
      + '<p class="hero-desc">' + esc(t.heroDesc) + '</p></div>'
      + '<a class="btn btn-primary ripple-host" href="' + t.pages[1] + '">' + esc(t.enterIndex) + '</a></section>'
      + '<div class="singer-bar"><span class="singer-bar-label">' + esc(t.paletteLabel) + '</span>' + swatches + '</div>';
    const featBlock = feat.length
      ? '<div class="featured-grid">' + feat.map((i) => card(i, lang, null, true)).join('') + '</div>'
      : '<div class="section-meta">' + esc(t.featuredEmpty) + '</div>';
    const homeBody = '<main class="container"><div class="page-view is-active">' + hero
      + '<section class="section"><div class="section-head"><h2 class="section-title">' + esc(t.featured) + '<span class="section-meta">' + esc(t.featuredMeta) + '</span></h2></div>' + featBlock + '</section>'
      + '<section class="section"><div class="section-head"><h2 class="section-title">' + esc(t.rec) + '<span class="section-meta">' + esc(t.recMeta) + '</span></h2><a class="section-link" href="' + t.pages[1] + '">' + esc(t.all) + ' →</a></div>'
      + '<div class="card-grid">' + rec.map((i, n) => card(i, lang, n + 1)).join('') + '</div></section>'
      + '<section class="section"><div class="section-head"><h2 class="section-title">' + esc(t.random) + '</h2><button class="btn ripple-host" id="randomBtn" type="button">' + esc(t.again) + '</button></div>'
      + '<div id="randomBox" class="featured-grid"></div></section>'
      + '</div></main>';
    out[pageUrl('index', lang)] = shell(lang, 0, homeBody, items, css, runtime);

    // --- projects ---
    const tagOpts = (tagsConfig.tags || []).filter((x) => cntTag.get(x.id)).map((x) => '<option value="' + esc(x.id) + '">' + esc(isEn ? (x.en || x.zh) : x.zh) + ' (' + cntTag.get(x.id) + ')</option>').join('');
    const charOpts = ((charactersConfig.characters || []).map((c) => [c.id, isEn ? (c.en || c.zh) : c.zh]))
      .concat(charactersConfig.other ? [[charactersConfig.other.id, isEn ? (charactersConfig.other.en || charactersConfig.other.zh) : charactersConfig.other.zh]] : [])
      .concat(charactersConfig.general ? [[charactersConfig.general.id, isEn ? (charactersConfig.general.en || charactersConfig.general.zh) : charactersConfig.general.zh]] : [])
      .map(([id, nm]) => '<option value="' + esc(id) + '">' + esc(nm) + '</option>').join('');
    const projBody = '<main class="container"><div class="page-view is-active">'
      + '<section class="hero" style="padding-bottom:8px"><div><h1 class="hero-title" style="font-size:clamp(24px,3vw,32px)">' + esc(t.all) + '</h1><p class="hero-desc">' + esc(t.allSub) + '</p></div></section>'
      + '<div class="section"><div class="header-actions" style="margin-bottom:14px">'
      + '<select id="tag" class="search-input" style="max-width:220px"><option value="">' + esc(t.allTag) + '</option>' + tagOpts + '</select>'
      + '<select id="char" class="search-input" style="max-width:200px"><option value="">' + esc(t.allChar) + '</option>' + charOpts + '</select>'
      + '<span class="section-meta" id="count"></span></div>'
      + '<div class="card-grid" id="list"></div></div></div></main>';
    out[pageUrl('projects', lang)] = shell(lang, 1, projBody, items, css, runtime);

    // --- tags ---
    const tagsSorted = (tagsConfig.tags || []).filter((x) => cntTag.get(x.id)).slice().sort((a, b) => (cntTag.get(b.id) || 0) - (cntTag.get(a.id) || 0));
    const tagBody = '<main class="container"><div class="page-view is-active">'
      + '<section class="hero" style="padding-bottom:8px"><div><h1 class="hero-title" style="font-size:clamp(24px,3vw,32px)">' + esc(t.tagsTitle) + '</h1><p class="hero-desc">' + esc(t.tagsSub) + '</p></div></section>'
      + '<div class="section"><div class="card-foot" style="border:0;gap:8px">'
      + tagsSorted.map((x) => '<a class="tag-pill" style="font-size:13px;padding:6px 12px" href="' + t.pages[1] + '?tag=' + encodeURIComponent(x.id) + '">' + esc(isEn ? (x.en || x.zh) : x.zh) + ' <span class="section-meta">' + cntTag.get(x.id) + '</span></a>').join('')
      + '</div></div></div></main>';
    out[pageUrl('tags', lang)] = shell(lang, 2, tagBody, null, css, runtime);

    // --- about ---
    const aboutBody = '<main class="container"><div class="page-view is-active">'
      + '<section class="hero" style="padding-bottom:8px"><div><h1 class="hero-title" style="font-size:clamp(24px,3vw,32px)">' + esc(t.about) + '</h1></div></section>'
      + '<div class="section"><div class="repo-card" style="max-width:720px">'
      + '<p class="repo-desc" style="-webkit-line-clamp:unset">' + esc(t.aboutBody[0]) + '</p>'
      + '<p class="repo-desc" style="-webkit-line-clamp:unset">' + esc(t.aboutBody[1]) + '</p>'
      + '<div class="card-foot"><a class="section-link" href="https://github.com/cvocaloid-community/awesome-cvocaloid" target="_blank" rel="noopener">awesome-cvocaloid</a><a class="section-link" href="https://github.com/cvocaloid-community" target="_blank" rel="noopener">cvocaloid-community</a></div>'
      + '</div></div></div></main>';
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