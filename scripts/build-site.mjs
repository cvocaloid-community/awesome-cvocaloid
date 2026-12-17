import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from './lib/util.mjs';

// Static multi-page site: no build step, no framework, no network at runtime.
// Pages: index (showcase), projects (searchable list), tags, about -- each in zh and en.
// 天依蓝 (66CCFF) is the default accent; other character colours are switchable.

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
    n: e.full_name,
    d: e.desc || '',
    t: (e.tags || []).map((id) => tagName.get(id) || id),
    te: (e.tags || []).map((id) => tagNameEn.get(id) || tagName.get(id) || id),
    ti: e.tags || [],
    c: charName.get(e.character) || e.character || '',
    ce: charNameEn.get(e.character) || e.character || '',
    s: Number(e.stars || 0),
    u: 'https://github.com/' + e.full_name,
    l: e.language || '',
    f: feat.has(String(e.full_name).toLowerCase())
  }));
}

export function themeList(charactersConfig) {
  const out = [{ name: '天依蓝', accent: '#66CCFF', soft: 'rgba(102,204,255,.16)' }];
  for (const c of charactersConfig.characters || []) {
    if (c.color && c.id !== 'luotianyi') out.push({ name: c.zh, accent: c.color, soft: 'rgba(0,0,0,.06)' });
  }
  return out;
}

function css() {
  return [
    ':root{--bg:#f7fbff;--fg:#17212b;--muted:#5d6b7a;--line:#dde8f2;--accent:#66ccff;--soft:rgba(102,204,255,.16);--card:#fff}',
    '@media(prefers-color-scheme:dark){:root{--bg:#0d141c;--fg:#e6eef7;--muted:#93a3b3;--line:#1e2b38;--card:#121c26;--soft:rgba(102,204,255,.14)}}',
    '*{box-sizing:border-box}',
    'body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif}',
    'a{color:inherit}',
    '.top{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:12px 20px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--bg);z-index:9}',
    '.brand{font-weight:700;text-decoration:none}',
    '.top nav{display:flex;gap:14px;font-size:14px}',
    '.top nav a{text-decoration:none;color:var(--muted)}.top nav a.on{color:var(--accent);font-weight:600}',
    '.top form{margin-left:auto;display:flex}',
    '.top input{padding:7px 12px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--fg);font:inherit;width:230px}',
    '.lang{font-size:13px;color:var(--muted);text-decoration:none;border:1px solid var(--line);border-radius:8px;padding:3px 8px}',
    '.hero{padding:44px 20px 26px;text-align:center;background:radial-gradient(900px 280px at 50% -40px,var(--soft),transparent 70%)}',
    '.hero h1{margin:0 0 8px;font-size:34px}',
    '.hero h1 .c{color:var(--accent)}',
    '.hero p{margin:0;color:var(--muted)}',
    '.wrap{max-width:1120px;margin:0 auto;padding:0 20px 70px}',
    '.themes{display:flex;gap:8px;justify-content:center;margin-top:14px}',
    '.sw{width:20px;height:20px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0}',
    '.sw.on{border-color:var(--fg)}',
    'h2{font-size:22px;margin:40px 0 4px}',
    'h2 .n{font-size:13px;font-weight:400;color:var(--muted);margin-left:8px}',
    '.sub{color:var(--muted);font-size:13px;margin:0 0 14px}',
    '.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px}',
    '.card{display:block;text-decoration:none;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px;transition:transform .12s ease,border-color .12s ease}',
    '.card:hover{transform:translateY(-2px);border-color:var(--accent)}',
    '.card .nm{font-weight:650;font-size:15px;word-break:break-all}',
    '.card .meta{color:var(--muted);font-size:12.5px;margin-top:5px}',
    '.card .ds{color:var(--muted);margin-top:7px;font-size:13.5px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
    '.tags{margin-top:8px;display:flex;flex-wrap:wrap;gap:5px}',
    '.tg{font-size:11.5px;padding:1px 8px;border-radius:99px;background:var(--soft);color:var(--fg)}',
    '.star{color:var(--accent);font-weight:600}',
    '.btn{border:1px solid var(--line);background:var(--card);color:var(--fg);border-radius:10px;padding:8px 14px;cursor:pointer;font:inherit}',
    '.btn:hover{border-color:var(--accent)}',
    '.rows{list-style:none;padding:0;margin:10px 0 0}',
    '.rows li{padding:10px 0;border-bottom:1px solid var(--line)}',
    '.rows a{font-weight:600;text-decoration:none}.rows a:hover{color:var(--accent)}',
    '.muted{color:var(--muted);font-size:13px}',
    '.filters{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}',
    '.filters select{padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--fg);font:inherit}',
    '.taglist{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}',
    '.taglist a{display:inline-block;padding:4px 12px;border:1px solid var(--line);border-radius:99px;text-decoration:none;font-size:13.5px}',
    '.taglist a:hover{border-color:var(--accent)}',
    'footer{color:var(--muted);font-size:12.5px;text-align:center;padding:30px 20px;border-top:1px solid var(--line)}'
  ].join('');
}

const T = {
  zh: {
    site: '中V 开源生态索引',
    nav: ['首页', '全部项目', '标签', '关于'],
    pages: ['index.html', 'projects.html', 'tags.html', 'about.html'],
    langHref: (p) => p.replace('.html', '.en.html'),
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
  },
  en: {
    site: 'Awesome 中V',
    nav: ['Home', 'Projects', 'Tags', 'About'],
    pages: ['index.en.html', 'projects.en.html', 'tags.en.html', 'about.en.html'],
    langHref: (p) => p.replace('.en.html', '.html'),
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
  }
};

export function pageUrl(page, lang) { return lang === 'en' ? page + '.en.html' : page + '.html'; }

function shell(lang, cur, body, items) {
  const t = T[lang];
  const nav = t.nav.map((label, i) => '<a href="' + t.pages[i] + '"' + (i === cur ? ' class="on"' : '') + '>' + esc(label) + '</a>').join('');
  const searchAction = lang === 'en' ? 'projects.en.html' : 'projects.html';
  return [
    '<!doctype html>',
    '<html lang="' + (lang === 'en' ? 'en' : 'zh-CN') + '"><head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<title>' + esc(t.site) + '</title>',
    '<style>' + css() + '</style></head><body>',
    '<header class="top">',
    '<a class="brand" href="' + t.pages[0] + '">' + esc(t.site) + '</a>',
    '<nav>' + nav + '</nav>',
    '<form action="' + searchAction + '" method="get"><input id="q" name="q" type="search" placeholder="' + esc(t.search) + '" autocomplete="off"></form>',
    '<a class="lang" href="' + t.langHref(cur === 0 ? 'index.html' : cur === 1 ? 'projects.html' : cur === 2 ? 'tags.html' : 'about.html') + '">' + (lang === 'en' ? '中文' : 'EN') + '</a>',
    '</header>',
    body,
    '<footer>' + esc(t.footer) + '</footer>',
    items ? '<script>window.__ITEMS__=' + JSON.stringify(items) + ';</script>' : '',
    items ? '<script>' + (optsRuntime()) + '</script>' : '',
    '</body></html>'
  ].join('\n');
}

let RUNTIME = '';
function optsRuntime() { return RUNTIME; }

export function htmlPages(items, tagsConfig, charactersConfig, featuredNames, runtime) {
  RUNTIME = runtime;
  const out = {};
  const tz = T.zh, te = T.en;
  const cntTag = new Map();
  for (const it of items) for (const id of it.ti) cntTag.set(id, (cntTag.get(id) || 0) + 1);
  const tagNameZh = new Map((tagsConfig.tags || []).map((t) => [t.id, t.zh]));
  const tagNameEn = new Map((tagsConfig.tags || []).map((t) => [t.id, t.en || t.zh]));

  for (const lang of ['zh', 'en']) {
    const t = T[lang];
    const rec = items.filter((i) => !i.f && (i.s || 0) > 0).sort((a, b) => (b.s || 0) - (a.s || 0)).slice(0, 12);
    const feat = items.filter((i) => i.f).slice(0, 12);
    const themes = themeList(charactersConfig);
    const sw = themes.map((x, i) => '<button class="sw' + (i === 0 ? ' on' : '') + '" data-color="' + esc(x.accent) + '" data-soft="' + esc(x.soft) + '" title="' + esc(x.name) + '" style="background:' + esc(x.accent) + '"></button>').join('');
    const card = (i) => '<a class="card" href="' + esc(i.u) + '" target="_blank" rel="noopener"><div class="nm">' + esc(i.n) + '</div><div class="meta">' + (i.s ? '<span class="star">★' + i.s + '</span> · ' : '') + esc(i.l) + ' · ' + esc(lang === 'en' ? i.ce : i.c) + '</div>' + (i.d ? '<div class="ds">' + esc(i.d) + '</div>' : '') + '<div class="tags">' + (lang === 'en' ? i.te : i.t).map((x) => '<span class="tg">' + esc(x) + '</span>').join('') + '</div></a>';

    // --- index ---
    const hero = '<section class="hero"><h1>' + (lang === 'en' ? 'Awesome <span class="c">中V</span>' : '中V <span class="c">开源生态索引</span>') + '</h1><p>' + esc(t.tagline) + '</p><div class="themes" id="themes">' + sw + '</div></section>';
    const indexBody = hero + '<div class="wrap">'
      + '<section><h2>' + esc(t.featured) + '</h2><p class="sub">' + esc(t.featuredSub) + '</p><div class="grid">' + (feat.length ? feat.map(card).join('') : '<p class="muted">' + esc(t.noFeatured) + '</p>') + '</div></section>'
      + '<section><h2>' + esc(t.rec) + '</h2><p class="sub">' + esc(t.recSub) + '</p><div class="grid">' + rec.map(card).join('') + '</div></section>'
      + '<section><h2>' + esc(t.random) + '</h2><p class="sub">' + esc(t.randomSub) + '</p><button class="btn" id="randomBtn">' + esc(t.again) + '</button><div id="randomBox" class="grid" style="margin-top:12px"></div></section>'
      + '<p style="margin-top:30px"><a class="btn" href="' + (lang === 'en' ? 'projects.en.html' : 'projects.html') + '">' + esc(t.all) + ' →</a></p>'
      + '</div>';
    out[pageUrl('index', lang)] = shell(lang, 0, indexBody, items);

    // --- projects ---
    const tagOpts = (tagsConfig.tags || []).filter((x) => cntTag.get(x.id)).map((x) => '<option value="' + esc(x.id) + '">' + esc(lang === 'en' ? (x.en || x.zh) : x.zh) + ' (' + cntTag.get(x.id) + ')</option>').join('');
    const charOpts = ((charactersConfig.characters || []).map((c) => [c.id, lang === 'en' ? (c.en || c.zh) : c.zh]))
      .concat(charactersConfig.other ? [[charactersConfig.other.id, lang === 'en' ? (charactersConfig.other.en || charactersConfig.other.zh) : charactersConfig.other.zh]] : [])
      .concat(charactersConfig.general ? [[charactersConfig.general.id, lang === 'en' ? (charactersConfig.general.en || charactersConfig.general.zh) : charactersConfig.general.zh]] : [])
      .map(([id, nm]) => '<option value="' + esc(id) + '">' + esc(nm) + '</option>').join('');
    const rows = items.map((i) => '<li><a href="' + esc(i.u) + '" target="_blank" rel="noopener">' + esc(i.n) + '</a> <span class="muted">' + (i.s ? '★' + i.s + ' · ' : '') + esc(i.l) + ' · ' + esc(lang === 'en' ? i.ce : i.c) + '</span>' + (i.d ? '<div class="muted">' + esc(i.d) + '</div>' : '') + '</li>').join('');
    const projBody = '<div class="wrap"><h2>' + esc(t.all) + ' <span class="n">' + esc(t.count(items.length)) + '</span></h2><p class="sub">' + esc(t.allSub) + '</p>'
      + '<div class="filters"><select id="tag"><option value="">' + (lang === 'en' ? 'All tags' : '全部标签') + '</option>' + tagOpts + '</select><select id="char"><option value="">' + (lang === 'en' ? 'All characters' : '全部角色') + '</option>' + charOpts + '</select><span class="muted" id="count"></span></div>'
      + '<ul class="rows" id="list">' + rows + '</ul></div>';
    out[pageUrl('projects', lang)] = shell(lang, 1, projBody, items);

    // --- tags ---
    const tagsSorted = (tagsConfig.tags || []).filter((x) => cntTag.get(x.id)).slice().sort((a, b) => (cntTag.get(b.id) || 0) - (cntTag.get(a.id) || 0));
    const tagBody = '<div class="wrap"><h2>' + esc(t.tagsTitle) + '</h2><p class="sub">' + esc(t.tagsSub) + '</p><div class="taglist">'
      + tagsSorted.map((x) => '<a href="' + (lang === 'en' ? 'projects.en.html' : 'projects.html') + '?tag=' + encodeURIComponent(x.id) + '">' + esc(lang === 'en' ? (x.en || x.zh) : x.zh) + ' (' + cntTag.get(x.id) + ')</a>').join('') + '</div></div>';
    out[pageUrl('tags', lang)] = shell(lang, 2, tagBody, null);

    // --- about ---
    const aboutBody = '<div class="wrap"><h2>' + esc(t.about) + '</h2><p>' + esc(t.aboutBody[0]) + '</p><p>' + esc(t.aboutBody[1]) + '</p>'
      + '<p><a href="https://github.com/cvocaloid-community/awesome-cvocaloid">github.com/cvocaloid-community/awesome-cvocaloid</a></p>'
      + '<p><a href="https://github.com/cvocaloid-community">github.com/cvocaloid-community</a></p></div>';
    out[pageUrl('about', lang)] = shell(lang, 3, aboutBody, null);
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
  fs.mkdirSync(outDir, { recursive: true });
  const pages = htmlPages(items, tagsConfig, charactersConfig, featuredNames, runtime);
  for (const [name, html] of Object.entries(pages)) fs.writeFileSync(path.join(outDir, name), html);
  fs.writeFileSync(path.join(outDir, 'data.json'), JSON.stringify(items) + '\n');
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
  console.log(JSON.stringify({ outDir, items: items.length, pages: Object.keys(pages).length }, null, 2));
}

main();