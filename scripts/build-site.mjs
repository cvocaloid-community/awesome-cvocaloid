import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from './lib/util.mjs';
import { search } from './lib/search.mjs';

// Static site: no build step, no framework, no network at runtime. The full index is
// embedded so the page works offline and from file:// as well as from Pages.
function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function payload(entries, tagsConfig, charactersConfig) {
  const tagName = new Map((tagsConfig.tags || []).map((t) => [t.id, t.zh]));
  const charName = new Map((charactersConfig.characters || []).map((c) => [c.id, c.zh]));
  if (charactersConfig.other) charName.set(charactersConfig.other.id, charactersConfig.other.zh);
  return entries.map((e) => ({
    n: e.full_name,
    d: e.desc || '',
    t: (e.tags || []).map((id) => tagName.get(id) || id),
    ti: e.tags || [],
    c: charName.get(e.character) || e.character || '',
    s: Number(e.stars || 0),
    u: 'https://github.com/' + e.full_name,
    l: e.language || '',
    sub: e.subrepo || ''
  }));
}

function html(items, tagsConfig, charactersConfig, opts) {
  const o = opts || {};
  const tagList = (tagsConfig.tags || []).map((t) => '<option value="' + esc(t.id) + '">' + esc(t.zh) + '</option>').join('');
  const charList = (charactersConfig.characters || []).map((c) => '<option value="' + esc(c.id) + '">' + esc(c.zh) + '</option>').join('');
  return [
    '<!doctype html>',
    '<html lang="zh-CN"><head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<title>中V 开源生态索引</title>',
    '<style>',
    ':root{--bg:#fbfcfe;--fg:#1b1f24;--muted:#5b6570;--line:#e3e8ef;--accent:#66ccff}',
    '@media(prefers-color-scheme:dark){:root{--bg:#0f1318;--fg:#e6ebf1;--muted:#96a1ad;--line:#232b35}}',
    '*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,"PingFang SC","Microsoft YaHei",sans-serif}',
    'header{padding:28px 20px 12px;max-width:1100px;margin:0 auto}',
    'h1{margin:0 0 6px;font-size:24px}h1 small{font-size:14px;color:var(--muted);font-weight:400}',
    '.bar{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}',
    'input,select{padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:transparent;color:inherit;font:inherit}',
    'input{flex:1;min-width:220px}',
    'main{max-width:1100px;margin:0 auto;padding:0 20px 60px}',
    '#count{color:var(--muted);font-size:13px;margin:6px 0 14px}',
    'ul{list-style:none;padding:0;margin:0}',
    'li{padding:12px 0;border-bottom:1px solid var(--line)}',
    'li a{color:var(--fg);font-weight:600;text-decoration:none}li a:hover{color:var(--accent)}',
    '.meta{color:var(--muted);font-size:13px;margin-top:3px}',
    '.tag{display:inline-block;padding:1px 7px;margin-right:5px;border-radius:99px;background:rgba(102,204,255,.14);color:#2b8fbf;font-size:12px}',
    '.desc{color:var(--muted);margin-top:4px}',
    '</style></head><body>',
    '<header>',
    '<h1>中V 开源生态索引 <small>Awesome 中V</small></h1>',
    '<div style="color:var(--muted)">中V（中文虚拟歌手）相关开源仓库、工具、资源与二创项目</div>',
    '<div class="bar">',
    '<input id="q" type="search" placeholder="搜索名称、标签或描述（支持模糊匹配）" autocomplete="off">',
    '<select id="tag"><option value="">全部标签</option>' + tagList + '</select>',
    '<select id="char"><option value="">全部角色</option>' + charList + '</select>',
    '</div>',
    '<div id="count"></div>',
    '</header>',
    '<main><ul id="list"></ul></main>',
    '<script>window.__ITEMS__=' + JSON.stringify(items) + ';</script>',
    '<script>' + o.runtime + '</script>',
    '</body></html>'
  ].join('\n');
}

// The browser runtime is the same search implementation, serialised in. Writing it twice
// would let the page and the tests drift apart.
function runtimeSource() {
  return [
    '(function(){',
    'var items=window.__ITEMS__||[];',
    'var q=document.getElementById("q"),tg=document.getElementById("tag"),ch=document.getElementById("char"),list=document.getElementById("list"),count=document.getElementById("count");',
    'function norm(s){return String(s||"").toLowerCase().normalize("NFKC").replace(/\\s+/g," ").trim();}',
    'function subseq(n,h){var i=0;for(var k=0;k<h.length;k++){if(h[k]===n[i])i++;if(i>=n.length)return true;}return n.length===0;}',
    'function dist(a,b){if(a===b)return 0;if(!a.length)return b.length;if(!b.length)return a.length;var p=[];for(var j=0;j<=b.length;j++)p[j]=j;for(var i=1;i<=a.length;i++){var c=[i];for(var j2=1;j2<=b.length;j2++){c[j2]=Math.min(p[j2]+1,c[j2-1]+1,p[j2-1]+(a[i-1]===b[j2-1]?0:1));}p=c;}return p[b.length];}',
    'function score(tok,it){var n=norm(it.n),d=norm(it.d),t=norm((it.t||[]).join(" ")),c=norm(it.c);if(n.indexOf(tok)===0)return 100;if(n.indexOf(tok)>=0)return 80;if(t.indexOf(tok)>=0)return 60;if(c.indexOf(tok)>=0)return 50;if(d.indexOf(tok)>=0)return 40;if(tok.length>=4&&subseq(tok,n))return 20;if(tok.length>=4&&dist(tok,n)<=1)return 15;return 0;}',
    'function run(){var toks=norm(q.value).split(" ").filter(Boolean);var tsel=tg.value, csel=ch.value;var out=[];for(var i=0;i<items.length;i++){var it=items[i];if(tsel&&(it.ti||[]).indexOf(tsel)<0)continue;if(csel&&it.c!==csel)continue;var total=0,ok=true;for(var k=0;k<toks.length;k++){var s=score(toks[k],it);if(!s){ok=false;break;}total+=s;}if(!ok)continue;out.push([total,it]);}if(!toks.length)out.sort(function(a,b){return (b[1].s||0)-(a[1].s||0);});else out.sort(function(a,b){return (b[0]-a[0])||((b[1].s||0)-(a[1].s||0));});render(out.map(function(x){return x[1];}));}',
    'function esc(s){return String(s||"").replace(/[&<>\"\x27]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","\x27":"&#39;"}[c];});}',
    'function render(rows){count.textContent="共 "+rows.length+" 个条目";var h="";for(var i=0;i<rows.length;i++){var r=rows[i];h+="<li><a href=\""+esc(r.u)+"\" target=\"_blank\" rel=\"noopener\">"+esc(r.n)+"</a>";h+="<div class=\"meta\">"+(r.s?"★"+r.s+" · ":"")+esc(r.l)+(r.c?" · "+esc(r.c):"")+"</div>";if(r.t&&r.t.length){h+="<div class=\"meta\">";for(var k=0;k<r.t.length;k++)h+="<span class=\"tag\">"+esc(r.t[k])+"</span>";h+="</div>";}if(r.d)h+="<div class=\"desc\">"+esc(r.d)+"</div>";h+="</li>";}list.innerHTML=h;}',
    'q.addEventListener("input",run);tg.addEventListener("change",run);ch.addEventListener("change",run);',
    'var p=new URLSearchParams(location.search);if(p.get("q"))q.value=p.get("q");if(p.get("tag"))tg.value=p.get("tag");if(p.get("char"))ch.value=p.get("char");',
    'run();',
    '})();'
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
  const items = payload(source, tagsConfig, charactersConfig);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html(items, tagsConfig, charactersConfig, { runtime: runtimeSource() }));
  fs.writeFileSync(path.join(outDir, 'data.json'), JSON.stringify(items) + '\n');
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
  console.log(JSON.stringify({ outDir, items: items.length }, null, 2));
}

main();