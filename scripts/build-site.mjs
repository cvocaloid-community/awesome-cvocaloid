import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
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
    ci: e.character || '',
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
  return out;
}

const T = {
  zh: {
    brand: '中V 开源索引',
    pageTitles: ['', '全部项目', '标签', '关于与参与'],
    nav: ['首页', '索引', '标签', '关于'],
    pages: ['index.html', 'projects.html', 'tags.html', 'about.html'],
    langLabel: 'EN', langSwitch: '切换到英文', langHref: (p) => p.replace('.html', '.en.html'),
    search: '搜索项目…',
    eyebrow: (n) => n + ' REPOSITORIES · UPDATED DAILY',
    heroTitle: '中V 开源生态索引',
    heroDesc: '收录中文虚拟歌手相关的语音合成、AI Agent、Live2D、游戏模组与主题美化项目。',
    enterIndex: '进入索引 →',
    paletteLabel: '应援色',
    themeLabel: '切换明暗主题', close: '关闭',
    featured: '精选推荐', featuredMeta: '由维护者人工认定', featuredEmpty: '暂无精选，欢迎在 GitHub 提名。',
    rec: '推荐优秀项目', recMeta: '按 Star 排名',
    random: '随机看看', again: '换一个',
    all: '全部项目', allSub: '按 Star 数排列，可搜索与筛选',
    tagsTitle: '标签', tagsSub: '每个标签下的项目',
    about: '关于与参与',
    count: (n) => n + ' 个项目',
    allTag: '全部标签', allChar: '全部角色',
    noResults: '无匹配结果',
    noscript: '搜索与筛选需要启用 JavaScript；下面列出全部项目。',
    footerLeft: '中V社区 · 非官方社区索引', footerRight: '数据每日自动更新',
    drawHeader: '🎲 随机抽卡', drawOpen: '打开仓库', fabRandom: '🎲 随机',
    aboutEyebrow: 'ABOUT & CONTRIBUTE',
    aboutDesc: '本索引由社区维护。推荐新项目、修正条目或参与建设，请到对应的角色分卷仓库操作。',
    aboutActionsTitle: '如何参与',
    aboutActions: [
      ['推荐新项目', '在对应角色分卷仓库的 Issues 里选择「新增条目」模板，填写仓库与相关性证据。', '去提交 →', 'https://github.com/cvocaloid-community/{repo}/issues/new/choose'],
      ['条目有误', '在条目所在分卷仓库的 Issues 里选择「修正条目」模板，说明哪里错了。', '去修正 →', 'https://github.com/cvocaloid-community/{repo}/issues/new/choose'],
      ['直接改数据', '编辑分卷仓库的 data/entries/listed.json 并提 PR，流程见贡献指南。', '看贡献指南 →', 'https://github.com/cvocaloid-community/{repo}/blob/main/docs/CONTRIBUTING.md'],
      ['了解规则', '收录标准见 CRITERIA，名单制度与治理见 GOVERNANCE。', '看收录标准 →', 'https://github.com/cvocaloid-community/{repo}/blob/main/docs/CRITERIA.md']
    ],
    aboutVolumesTitle: '角色分卷仓库',
    aboutVolumesSub: '每个角色一个独立仓库，条目归属以该卷为准。',
    aboutDecideTitle: '裁决命令',
    aboutDecideDesc: '有 write 权限的维护者在候选 Issue 里评论：',
    aboutDecide: ['/approve <tag-id>', '/reject <理由>', '/exclude <理由>'],
    volTitle: '选择角色分卷',
    volDesc: '在哪个分卷仓库操作？选一个进入对应仓库。',
    aboutLinks: '相关链接',
    aboutLinksList: [
      ['主仓库（索引与聚合）', 'https://github.com/cvocaloid-community/awesome-cvocaloid'],
      ['组织主页', 'https://github.com/cvocaloid-community']
    ]
  },
  en: {
    brand: 'Awesome 中V',
    pageTitles: ['', 'All projects', 'Tags', 'About & Contribute'],
    nav: ['Home', 'Index', 'Tags', 'About'],
    pages: ['index.en.html', 'projects.en.html', 'tags.en.html', 'about.en.html'],
    langLabel: '中文', langSwitch: 'Switch to Chinese', langHref: (p) => p.replace('.en.html', '.html'),
    search: 'Search projects…',
    eyebrow: (n) => n + ' REPOSITORIES · UPDATED DAILY',
    heroTitle: 'Awesome 中V',
    heroDesc: 'Chinese VOCALOID projects: speech synthesis, AI agents, Live2D, game mods and themes.',
    enterIndex: 'Browse the index →',
    paletteLabel: 'Accent',
    themeLabel: 'Toggle light or dark theme', close: 'Close',
    featured: 'Featured', featuredMeta: 'Chosen by the maintainers', featuredEmpty: 'No featured entries yet — nominate one on GitHub.',
    rec: 'Top by stars', recMeta: 'Ranked by stars',
    random: 'Random pick', again: 'Another',
    all: 'All projects', allSub: 'Sorted by stars; searchable and filterable',
    tagsTitle: 'Tags', tagsSub: 'Projects under each tag',
    about: 'About & Contribute',
    count: (n) => n + ' projects',
    allTag: 'All tags', allChar: 'All characters',
    noResults: 'No matching repositories',
    noscript: 'Search and filtering need JavaScript; every project is listed below.',
    footerLeft: '中V community · unofficial index', footerRight: 'updated daily',
    drawHeader: '🎲 Random Pick', drawOpen: 'Open Repo', fabRandom: '🎲 Roll',
    aboutEyebrow: 'ABOUT & CONTRIBUTE',
    aboutDesc: 'This index is maintained by the community. To suggest a project, fix an entry or contribute, go to the relevant character volume repository.',
    aboutActionsTitle: 'How to contribute',
    aboutActions: [
      ['Suggest a project', 'Open an issue in the matching character volume using the "Add repository" template, with evidence of relevance.', 'Open an issue →', 'https://github.com/cvocaloid-community/{repo}/issues/new/choose'],
      ['Report a problem', 'Open an issue in that volume using the "Report a correction" template and explain what is wrong.', 'Report →', 'https://github.com/cvocaloid-community/{repo}/issues/new/choose'],
      ['Edit data directly', 'Edit data/entries/listed.json in the volume repository and open a PR; see the contributing guide.', 'Contributing guide →', 'https://github.com/cvocaloid-community/{repo}/blob/main/docs/CONTRIBUTING.en.md'],
      ['Read the rules', 'Inclusion criteria live in CRITERIA; list policy and governance in GOVERNANCE.', 'Inclusion criteria →', 'https://github.com/cvocaloid-community/{repo}/blob/main/docs/CRITERIA.en.md']
    ],
    aboutVolumesTitle: 'Character volumes',
    aboutVolumesSub: 'One repository per character; ownership of an entry is decided by that volume.',
    aboutDecideTitle: 'Decision commands',
    aboutDecideDesc: 'A maintainer with write access comments on a candidate issue:',
    aboutDecide: ['/approve <tag-id>', '/reject <reason>', '/exclude <reason>'],
    volTitle: 'Choose a character volume',
    volDesc: 'Which volume do you want to open?',
    aboutLinks: 'Links',
    aboutLinksList: [
      ['Main repository (index & aggregation)', 'https://github.com/cvocaloid-community/awesome-cvocaloid'],
      ['Organisation', 'https://github.com/cvocaloid-community']
    ]
  }
};

export function pageUrl(page, lang) { return lang === 'en' ? page + '.en.html' : page + '.html'; }

const FAVICON = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#66CCFF"/></svg>');

// Applied before first paint so the chosen theme and accent never flash.
const BOOT = "(function(){try{var r=document.documentElement;var t=localStorage.getItem('cv-theme');r.setAttribute('data-theme',t==='dark'||t==='light'?t:(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));var s=localStorage.getItem('cv-singer');if(s)r.setAttribute('data-singer',s);var a=localStorage.getItem('cv-accent');if(a&&/^#[0-9a-fA-F]{6}$/.test(a))r.style.setProperty('--accent',a);}catch(e){}})();";

function card(i, lang, rank, featured) {
  const isEn = lang === 'en';
  const tags = (isEn ? i.te : i.t).map((x) => '<span class="tag-pill">' + esc(x) + '</span>').join('');
  return '<a class="repo-card ripple-host' + (featured ? ' repo-card--featured' : '') + '" href="' + esc(i.u) + '" target="_blank" rel="noopener">'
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
  const nav = t.nav.map((label, i) => '<a class="nav-link' + (i === cur ? ' is-active' : '') + '"' + (i === cur ? ' aria-current="page"' : '') + ' href="' + t.pages[i] + '">' + esc(label) + '</a>').join('');
  const curPage = ['index.html', 'projects.html', 'tags.html', 'about.html'][cur];
  const pageTitle = cur === 0 ? t.brand : t.pageTitles[cur] + ' · ' + t.brand;
  const pageDesc = [t.heroDesc, t.allSub, t.tagsSub, t.aboutDesc][cur];
  return [
    '<!doctype html>',
    '<html lang="' + (lang === 'en' ? 'en' : 'zh-CN') + '" data-theme="light">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta name="color-scheme" content="light dark">',
    '<title>' + esc(pageTitle) + '</title>',
    '<meta name="description" content="' + esc(pageDesc) + '">',
    '<link rel="icon" href="' + FAVICON + '">',
    '<script>' + BOOT + '</script>',
    '<style>' + css + '</style>',
    '</head><body>',
    '<div class="cursor-aura" aria-hidden="true"></div>',
    '<header class="site-header"><div class="header-main">',
    '<a class="brand" href="' + t.pages[0] + '"><span class="brand-dot" aria-hidden="true"></span><span>' + esc(t.brand) + '</span></a>',
    '<nav class="site-nav" aria-label="Primary">' + nav + '</nav>',
    '<div class="header-actions">',
    '<form class="search-box" action="' + t.pages[1] + '" method="get" role="search">',
    '<input id="q" name="q" class="search-input" type="search" placeholder="' + esc(t.search) + '" aria-label="' + esc(t.search) + '" autocomplete="off">',
    '<button type="submit" class="sr-only">' + esc(t.search) + '</button>',
    '<span class="search-kbd" aria-hidden="true">/</span></form>',
    '<button id="themeBtn" class="icon-btn ripple-host" type="button" aria-label="' + esc(t.themeLabel) + '">◐</button>',
    '<a id="langBtn" class="icon-btn" href="' + t.langHref(curPage) + '" aria-label="' + esc(t.langSwitch) + '">' + esc(t.langLabel) + '</a>',
    '</div></div>',
    '<div class="mobile-subbar">' + t.nav.map((label, i) => '<a class="nav-link' + (i === cur ? ' is-active' : '') + '"' + (i === cur ? ' aria-current="page"' : '') + ' href="' + t.pages[i] + '">' + esc(label) + '</a>').join('') + '</div>',
    '</header>',
    body,
    '<div id="drawPopover" class="draw-popover" role="dialog" aria-label="' + esc(t.drawHeader) + '">',
    '<div class="draw-top"><span>' + esc(t.drawHeader) + '</span><button id="closeDrawBtn" class="icon-btn" style="height:24px;min-width:24px;padding:0 6px" type="button" aria-label="' + esc(t.close) + '">✕</button></div>',
    '<h3 id="drawTitle" class="draw-title">—</h3>',
    '<p id="drawDesc" class="draw-desc">—</p>',
    '<div class="draw-actions"><button id="nextDrawBtn" class="btn ripple-host" type="button">' + esc(t.again) + '</button>',
    '<a id="drawLink" class="btn btn-primary ripple-host" href="#" target="_blank" rel="noopener">' + esc(t.drawOpen) + '</a></div>',
    '</div>',
    '<button id="fabRandom" class="fab-random ripple-host" type="button" aria-expanded="false">' + esc(t.fabRandom) + '</button>',
    '<footer class="site-footer"><div class="footer-inner"><span>' + esc(t.footerLeft) + '</span><span>' + esc(t.footerRight) + '</span></div></footer>',
    '<script>window.__ITEMS__=' + JSON.stringify(items || []).replace(/</g, '\\u003c') + ';</script>',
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
    const swatches = singers.map((s, i) => '<button class="swatch' + (i === 0 ? ' is-active' : '') + '" style="--swatch-color:' + esc(s.color) + '" data-singer="' + esc(s.id) + '" data-color="' + esc(s.color) + '" title="' + esc(isEn ? s.en : s.zh) + '" aria-label="' + esc(isEn ? s.en : s.zh) + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '" type="button"></button>').join('');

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
      + '</div></main>';
    out[pageUrl('index', lang)] = shell(lang, 0, homeBody, items, css, runtime);

    // --- projects ---
    const tagOpts = (tagsConfig.tags || []).filter((x) => cntTag.get(x.id)).map((x) => '<option value="' + esc(x.id) + '">' + esc(isEn ? (x.en || x.zh) : x.zh) + ' (' + cntTag.get(x.id) + ')</option>').join('');
    const charOpts = ((charactersConfig.characters || []).map((c) => [c.id, isEn ? (c.en || c.zh) : c.zh]))
      .concat(charactersConfig.other ? [[charactersConfig.other.id, isEn ? (charactersConfig.other.en || charactersConfig.other.zh) : charactersConfig.other.zh]] : [])
      .concat(charactersConfig.general ? [[charactersConfig.general.id, isEn ? (charactersConfig.general.en || charactersConfig.general.zh) : charactersConfig.general.zh]] : [])
      .map(([id, nm]) => '<option value="' + esc(id) + '">' + esc(nm) + '</option>').join('');
    // The list is rendered into the HTML so the page still works without JavaScript.
    const sorted = items.slice().sort((a, b) => (b.s || 0) - (a.s || 0));
    const initialCards = sorted.map((i, n) => card(i, lang, n + 1)).join('');
    const initialCount = sorted.length + ' / ' + items.length;
    const projBody = '<main class="container"><div class="page-view is-active">'
      + '<section class="hero" style="padding-bottom:8px"><div><h1 class="hero-title" style="font-size:clamp(24px,3vw,32px)">' + esc(t.all) + '</h1><p class="hero-desc">' + esc(t.allSub) + '</p></div></section>'
      + '<div class="section"><div class="header-actions" style="margin-bottom:14px">'
      + '<select id="tag" class="search-input" style="max-width:220px" aria-label="' + esc(t.allTag) + '"><option value="">' + esc(t.allTag) + '</option>' + tagOpts + '</select>'
      + '<select id="char" class="search-input" style="max-width:200px" aria-label="' + esc(t.allChar) + '"><option value="">' + esc(t.allChar) + '</option>' + charOpts + '</select>'
      + '<span class="section-meta" id="count">' + esc(initialCount) + '</span></div>'
      + '<noscript><p class="section-meta">' + esc(t.noscript) + '</p></noscript>'
      + '<div class="card-grid" id="list">' + initialCards + '</div></div></div></main>';
    out[pageUrl('projects', lang)] = shell(lang, 1, projBody, items, css, runtime);

    // --- tags ---
    const tagsSorted = (tagsConfig.tags || []).filter((x) => cntTag.get(x.id)).slice().sort((a, b) => (cntTag.get(b.id) || 0) - (cntTag.get(a.id) || 0));
    const tagBody = '<main class="container"><div class="page-view is-active">'
      + '<section class="hero" style="padding-bottom:8px"><div><h1 class="hero-title" style="font-size:clamp(24px,3vw,32px)">' + esc(t.tagsTitle) + '</h1><p class="hero-desc">' + esc(t.tagsSub) + '</p></div></section>'
      + '<div class="section"><div class="card-foot" style="border:0;gap:8px">'
      + tagsSorted.map((x) => '<a class="tag-pill" style="font-size:13px;padding:6px 12px" href="' + t.pages[1] + '?tag=' + encodeURIComponent(x.id) + '">' + esc(isEn ? (x.en || x.zh) : x.zh) + ' <span class="section-meta">' + cntTag.get(x.id) + '</span></a>').join('')
      + '</div></div></div></main>';
    out[pageUrl('tags', lang)] = shell(lang, 2, tagBody, items, css, runtime);

    // --- about: a guide that sends readers to the repositories to act ---
    const volumes = ((charactersConfig.characters || []).map((c) => ({ repo: c.repo, zh: c.zh, en: c.en || c.id })))
      .concat(charactersConfig.other ? [{ repo: charactersConfig.other.repo, zh: charactersConfig.other.zh, en: charactersConfig.other.en || charactersConfig.other.zh }] : [])
      .concat(charactersConfig.general ? [{ repo: charactersConfig.general.repo, zh: charactersConfig.general.zh, en: charactersConfig.general.en || charactersConfig.general.zh }] : []);
    const aboutBody = '<main class="container"><div class="page-view is-active">'
      + '<section class="hero" style="padding-bottom:8px"><div>'
      + '<span class="hero-eyebrow">' + esc(t.aboutEyebrow) + '</span>'
      + '<h1 class="hero-title" style="font-size:clamp(24px,3vw,32px)">' + esc(t.about) + '</h1>'
      + '<p class="hero-desc">' + esc(t.aboutDesc) + '</p></div></section>'
      + '<section class="section"><div class="section-head"><h2 class="section-title">' + esc(t.aboutActionsTitle) + '</h2></div><div class="card-grid">'
      + t.aboutActions.map(([h, body, cta, href]) => '<div class="repo-card"><h3 class="repo-name">' + esc(h) + '</h3><p class="repo-desc" style="-webkit-line-clamp:unset">' + esc(body) + '</p><div class="card-foot"><button class="btn ripple-host vol-open" type="button" data-vol-tpl="' + esc(href) + '">' + esc(cta) + '</button></div></div>').join('')
      + '</div></section>'
      + '<section class="section"><div class="section-head"><h2 class="section-title">' + esc(t.aboutVolumesTitle) + '</h2><span class="section-meta">' + esc(t.aboutVolumesSub) + '</span></div>'
      + '<div class="card-foot" style="border:0;gap:8px">' + volumes.map((v) => '<a class="tag-pill" style="font-size:13px;padding:6px 12px" href="https://github.com/cvocaloid-community/' + esc(v.repo) + '" target="_blank" rel="noopener">' + esc(isEn ? v.en : v.zh) + '</a>').join('') + '</div></section>'
      + '<section class="section"><div class="section-head"><h2 class="section-title">' + esc(t.aboutDecideTitle) + '</h2></div>'
      + '<div class="repo-card"><p class="repo-desc" style="-webkit-line-clamp:unset">' + esc(t.aboutDecideDesc) + '</p>'
      + '<div class="card-foot" style="border:0;gap:8px">' + t.aboutDecide.map((c) => '<code style="font-size:12.5px;padding:4px 8px;background:var(--surface-muted);border-radius:4px">' + esc(c) + '</code>').join('') + '</div></div></section>'
      + '<section class="section"><div class="section-head"><h2 class="section-title">' + esc(t.aboutLinks) + '</h2></div>'
      + '<div class="card-foot" style="border:0;gap:10px">' + t.aboutLinksList.map(([label, href]) => '<a class="btn ripple-host" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(label) + '</a>').join('') + '</div></section>'
      + '<div id="volDialog" class="vol-dialog" role="dialog" aria-modal="true" aria-labelledby="volTitle">'
      + '<div class="vol-dialog-card"><div class="draw-top"><span id="volTitle">' + esc(t.volTitle) + '</span>'
      + '<button id="volClose" class="icon-btn" type="button" aria-label="' + esc(t.close) + '">✕</button></div>'
      + '<p class="draw-desc">' + esc(t.volDesc) + '</p>'
      + '<div class="vol-grid">'
      + volumes.map((v) => '<button class="vol-pick" type="button" data-repo="' + esc(v.repo) + '">' + esc(isEn ? v.en : v.zh) + ' <span class="section-meta">' + esc(v.repo.replace('awesome-', '')) + '</span></button>').join('')
      + '</div></div></div>'
      + '</div></main>';
    out[pageUrl('about', lang)] = shell(lang, 3, aboutBody, items, css, runtime);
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
