import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from './lib/util.mjs';

// Static site: no build step, no framework, no network at runtime. The full index is
// embedded so the page works offline and from file:// as well as from Pages.
//
// Layout intentionally puts the curated showcase first and search second: this is an
// index site, not a search engine. 天依蓝 (66CCFF) is the default accent, with the other
// character colours available as switches.

export function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function payload(entries, tagsConfig, charactersConfig, featuredNames) {
  const tagName = new Map((tagsConfig.tags || []).map((t) => [t.id, t.zh]));
  const charName = new Map((charactersConfig.characters || []).map((c) => [c.id, c.zh]));
  if (charactersConfig.other) charName.set(charactersConfig.other.id, charactersConfig.other.zh);
  if (charactersConfig.general) charName.set(charactersConfig.general.id, charactersConfig.general.zh);
  const feat = new Set((featuredNames || []).map((n) => String(n).toLowerCase()));
  return entries.map((e) => ({
    n: e.full_name,
    d: e.desc || '',
    t: (e.tags || []).map((id) => tagName.get(id) || id),
    ti: e.tags || [],
    c: charName.get(e.character) || e.character || '',
    s: Number(e.stars || 0),
    u: 'https://github.com/' + e.full_name,
    l: e.language || '',
    f: feat.has(String(e.full_name).toLowerCase())
  }));
}

const THEME = {
  name: '天依蓝',
  accent: '#66CCFF',
  soft: 'rgba(102,204,255,.16)'
};

export function themeList(charactersConfig) {
  const out = [THEME];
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
    'html{scroll-behavior:smooth}',
    'body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif}',
    'a{color:inherit}',
    '.hero{position:relative;padding:64px 20px 44px;text-align:center;background:radial-gradient(1000px 320px at 50% -40px,var(--soft),transparent 70%)}',
    '.hero h1{margin:0 0 10px;font-size:38px;letter-spacing:-.5px}',
    '.hero h1 .c{color:var(--accent)}',
    '.hero p{margin:0;color:var(--muted)}',
    '.hero .links{margin-top:14px;font-size:14px}',
    '.hero .links a{margin:0 8px;color:var(--muted);text-decoration:none;border-bottom:1px dotted var(--line)}',
    '.wrap{max-width:1120px;margin:0 auto;padding:0 20px 80px}',
    '.themes{display:flex;gap:8px;justify-content:center;margin-top:16px;flex-wrap:wrap}',
    '.sw{width:22px;height:22px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0}',
    '.sw.on{border-color:var(--fg)}',
    'h2{font-size:20px;margin:44px 0 4px;display:flex;align-items:center;gap:8px}',
    'h2 .n{font-size:13px;font-weight:400;color:var(--muted)}',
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
    '.top{display:flex;align-items:center;gap:14px;background:var(--card);border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:12px;padding:18px 20px}',
    '.top .big{font-size:28px;font-weight:700;color:var(--accent);min-width:44px;text-align:center}',
    '.btn{border:1px solid var(--line);background:var(--card);color:var(--fg);border-radius:10px;padding:8px 14px;cursor:pointer;font:inherit}',
    '.btn:hover{border-color:var(--accent)}',
    '#randomBox{margin-top:12px}',
    '.searchbox{margin-top:14px;display:flex;gap:10px;flex-wrap:wrap}',
    '.searchbox input{flex:1;min-width:240px}',
    'input,select{padding:9px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--fg);font:inherit}',
    '.rows{list-style:none;padding:0;margin:14px 0 0}',
    '.rows li{padding:10px 0;border-bottom:1px solid var(--line)}',
    '.rows a{font-weight:600;text-decoration:none}',
    '.rows a:hover{color:var(--accent)}',
    '.muted{color:var(--muted);font-size:13px}',
    'footer{color:var(--muted);font-size:12.5px;text-align:center;padding:34px 20px;border-top:1px solid var(--line)}'
  ].join('');
}

export function html(items, tagsConfig, charactersConfig, opts) {
  const o = opts || {};
  const themes = themeList(charactersConfig);
  const sw = themes.map((t, i) => '<button class="sw' + (i === 0 ? ' on' : '') + '" data-color="' + esc(t.accent) + '" data-soft="' + esc(t.soft) + '" title="' + esc(t.name) + '" style="background:' + esc(t.accent) + '"></button>').join('');
  const tagList = (tagsConfig.tags || []).map((t) => '<option value="' + esc(t.id) + '">' + esc(t.zh) + '</option>').join('');
  const charList = (charactersConfig.characters || []).map((c) => '<option value="' + esc(c.id) + '">' + esc(c.zh) + '</option>').join('')
    + (charactersConfig.other ? '<option value="other">' + esc(charactersConfig.other.zh) + '</option>' : '')
    + (charactersConfig.general ? '<option value="general">' + esc(charactersConfig.general.zh) + '</option>' : '');
  return [
    '<!doctype html>',
    '<html lang="zh-CN"><head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<title>中V 开源生态索引 · Awesome 中V</title>',
    '<meta name="description" content="中V（中文虚拟歌手）开源项目索引">',
    '<style>' + css() + '</style></head><body>',
    '<header class="hero">',
    '<h1>中V <span class="c">开源生态索引</span></h1>',
    '<p>中文虚拟歌手 · Chinese VOCALOID · 开源项目 · 工具 · 二创</p>',
    '<div class="links"><a href="https://github.com/cvocaloid-community/awesome-cvocaloid">GitHub 主仓库</a><a href="https://github.com/cvocaloid-community">组织主页</a></div>',
    '<div class="themes" id="themes">' + sw + '</div>',
    '</header>',
    '<div class="wrap">',
    '<section><h2>✨ 精选推荐 <span class="n">maintainer curated</span></h2><p class="sub">由维护者人工认定的优秀项目</p><div id="featured" class="grid"></div></section>',
    '<section><h2>🏆 推荐优秀项目 <span class="n">top by stars</span></h2><p class="sub">按 Star 数排名，已排除精选与星数为 0 的项目</p><div id="recommended" class="grid"></div></section>',
    '<section><h2>🎲 随机看看</h2><p class="sub">从全站随机抽一个项目</p><button class="btn" id="randomBtn">换一个</button><div id="randomBox"></div></section>',
    '<section><h2>🔍 搜索全部 <span class="n">' + items.length + ' 个项目</span></h2>',
    '<p class="sub">按名称、标签、描述搜索，支持模糊匹配</p>',
    '<div class="searchbox">',
    '<input id="q" type="search" placeholder="搜索：名称 / 标签 / 描述" autocomplete="off">',
    '<select id="tag"><option value="">全部标签</option>' + tagList + '</select>',
    '<select id="char"><option value="">全部角色</option>' + charList + '</select>',
    '</div>',
    '<div class="muted" id="count"></div>',
    '<ul class="rows" id="list"></ul>',
    '</section>',
    '</div>',
    '<footer>中V社区 · 非官方社区索引 · 数据每日自动更新</footer>',
    '<script>window.__ITEMS__=' + JSON.stringify(items) + ';</script>',
    '<script>' + o.runtime + '</script>',
    '</body></html>'
  ].join('\n');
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
  fs.mkdirSync(outDir, { recursive: true });
  const runtime = fs.readFileSync(path.join(root, 'scripts/site-runtime.js'), 'utf8');
  fs.writeFileSync(path.join(outDir, 'index.html'), html(items, tagsConfig, charactersConfig, { runtime }));
  fs.writeFileSync(path.join(outDir, 'data.json'), JSON.stringify(items) + '\n');
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
  console.log(JSON.stringify({ outDir, items: items.length, featured: featuredNames.length }, null, 2));
}

main();