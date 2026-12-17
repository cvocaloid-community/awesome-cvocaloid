// The README shell for a repo. Only the prose differs per character; the marker blocks
// are filled by render-readme.mjs on every run. Every template is bilingual: the zh file
// links to README_EN.md and the English file links back, so a reader can switch in one
// click from either side.

function switchLine(lang) {
  return lang === 'en' ? '[中文](README.md) | **English**' : '**中文** | [English](README_EN.md)';
}

export function subrepoReadme(character, opts) {
  const o = opts || {};
  const lang = o.lang || 'zh';
  const org = o.org || 'cvocaloid-community';
  const zh = character.zh;
  const en = character.en || character.id;
  const isGeneral = character.id === 'general';
  const site = 'https://' + org + '.github.io/awesome-cvocaloid/';
  const main = 'https://github.com/' + org + '/awesome-cvocaloid';
  const H = (a, b) => (lang === 'en' ? b : a);
  return [
    isGeneral
      ? H('# 中V综合 · Awesome 中V General', '# Awesome 中V General · Chinese VOCALOID, No Single Character')
      : H('# ' + zh + ' 开源生态索引 · Awesome ' + en, '# Awesome ' + en + ' (' + zh + ') · Open Source Index'),
    '',
    switchLine(lang),
    '',
    '<div align="center">',
    '',
    isGeneral
      ? H('**收录中V（中文虚拟歌手）相关、但不针对某一特定角色的开源仓库、工具、资源与二创项目**', '**Chinese VOCALOID projects that are not about one specific character — data, tooling, multi-character and general works**')
      : H('**搜集与' + zh + '（' + en + '）相关的中V开源仓库、工具、资源与二创项目**', '**A curated index of open-source projects related to ' + en + ' (' + zh + ') — a Chinese VOCALOID character**'),
    '',
    '[![Awesome](https://awesome.re/badge.svg)](https://awesome.re)',
    '[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)',
    '[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](docs/CONTRIBUTING.md)',
    '',
    H('[返回中V主索引](' + main + ') · [在线搜索站](' + site + ')', '[Back to the 中V index](' + main + ') · [Search site](' + site + ')'),
    '',
    '</div>',
    '',
    '<!-- BEGIN:STATS -->',
    '<!-- END:STATS -->',
    '',
    isGeneral ? H('## 关于中V综合', '## About 中V General') : H('## 关于' + zh, '## About ' + en),
    '',
    isGeneral
      ? H('本卷收录与中V（中文虚拟歌手）整体相关、但不针对某一特定角色的项目：数据站、通用工具、多角色企划等。', 'This volume covers projects about Chinese VOCALOID as a whole rather than one character: datasets, general tooling, multi-character projects.')
      : H(zh + ' 是中V（中文虚拟歌手）体系中的角色之一。本仓库把围绕' + zh + '的开源项目整理成可检索、可维护的索引。', en + ' is one of the characters in the Chinese VOCALOID (中V) scene. This repo indexes the open-source projects built around ' + en + '.'),
    '',
    H('**本仓库为非官方社区索引，与各企划官方无隶属关系。**', '**This is an unofficial community index, not affiliated with or endorsed by any official project.**'),
    '',
    H('## 收录标准', '## Inclusion criteria'),
    '',
    H('一个仓库要被收录，**必须同时满足**：', 'A repository is listed only when **all three** hold:'),
    '',
    H('1. **主题明确相关**：仓库名、描述、README 或 topics 中明确出现' + zh + '或相关术语；', '1. **Clearly on topic**: the name, description, README or topics name ' + en + ' or a term specific to her;'),
    H('2. **有实际内容**：仓库非空，且代码或数据本身与' + zh + '相关；', '2. **Substantial**: the repository is not empty and its code or data is actually about ' + en + ';'),
    H('3. **可访问**：仓库未归档。', '3. **Accessible**: the repository is not archived.'),
    '',
    H('完整判定表见 [docs/CRITERIA.md](docs/CRITERIA.md)。', 'The full rubric is in [docs/CRITERIA.en.md](docs/CRITERIA.en.md).'),
    '',
    H('## 索引', '## Index'),
    '',
    '<!-- BEGIN:ENTRIES -->',
    '<!-- END:ENTRIES -->',
    '',
    H('## 名单制度', '## List policy'),
    '',
    H('| 状态 | 含义 | 存放位置 |', '| State | Meaning | Where |'),
    H('| --- | --- | --- |', '| --- | --- | --- |'),
    H('| `listed` | 已收录 | `data/entries/listed.json` |', '| `listed` | included | `data/entries/listed.json` |'),
    H('| `excluded` | 技术性排除 | `data/entries/excluded.json` |', '| `excluded` | technically excluded | `data/entries/excluded.json` |'),
    H('| `rejected` | 人工否决（附理由） | `data/entries/rejected.json` |', '| `rejected` | rejected by a maintainer (with reason) | `data/entries/rejected.json` |'),
    H('| `low` | 相关性较低 | `data/entries/low.json` |', '| `low` | low relevance | `data/entries/low.json` |'),
    H('| `candidate` | 候选，等待裁决 | `data/candidates/queue.json` |', '| `candidate` | awaiting a decision | `data/candidates/queue.json` |'),
    '',
    H('裁决在 Issue 里完成：`/approve <tag-id>`、`/reject <理由>`、`/exclude <理由>`。', 'Decisions happen in an issue: `/approve <tag-id>`, `/reject <reason>`, `/exclude <reason>`.'),
    '',
    H('## 自动化工作流', '## Automation'),
    '',
    H('| 工作流 | 触发 | 做什么 |', '| Workflow | Trigger | What it does |'),
    H('| --- | --- | --- |', '| --- | --- | --- |'),
    H('| `catalog-sync` | 每 6 小时 | 检索 → 评分 → 入队 → 渲染 → 校验 → 提交 |', '| `catalog-sync` | every 6h | search → score → queue → render → validate → commit |'),
    H('| `radar` | 每小时 | 检索近期提交与 Issue/PR → 开候选 Issue |', '| `radar` | hourly | recent commits and issues → candidate issues |'),
    H('| `triage` | Issue 评论 | 解析裁决命令并回写名单 |', '| `triage` | issue comment | apply a decision command |'),
    H('| `metadata-refresh` | 每月 | 全量复查 star / 语言 / 归档 / 改名 |', '| `metadata-refresh` | monthly | refresh stars, language, archive state, renames |'),
    H('| `archive` | 每日 | Software Heritage 存档 + README 快照 |', '| `archive` | daily | Software Heritage archival and README snapshots |'),
    H('| `ci` | push / PR | 单测与数据校验 |', '| `ci` | push / PR | tests and data checks |'),
    '',
    H('## 参与贡献', '## Contributing'),
    '',
    H('- 推荐项目：用 Issue 表单提交，附相关证据。', '- Suggest a project: open an issue with evidence.'),
    H('- 条目有误：提交修正 Issue。', '- Report a wrong entry: open a correction issue.'),
    H('- 直接改数据：见 [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md)。', '- Edit data directly: see [docs/CONTRIBUTING.en.md](docs/CONTRIBUTING.en.md).'),
    '',
    H('## 免责声明', '## Disclaimer'),
    '',
    H(zh + ' 的名称、形象及相关素材的权利归对应权利方所有。本仓库是**非官方社区索引**，不隶属、不代表官方，不转载任何素材，只索引指向第三方仓库的链接。', 'All character names, designs and assets belong to their respective rights holders. This is an **unofficial community index**; it does not host any assets and only links to third-party repositories.'),
    '',
    H('本仓库自身的代码与数据文件以 [MIT](LICENSE) 许可发布。', 'This repository\'s own code and data are released under [MIT](LICENSE).'),
    ''
  ].join('\n');
}

export function mainRepoReadme(opts) {
  const o = opts || {};
  const lang = o.lang || 'zh';
  const org = o.org || 'cvocaloid-community';
  const site = 'https://' + org + '.github.io/awesome-cvocaloid/';
  const H = (a, b) => (lang === 'en' ? b : a);
  return [
    H('# 中V 开源生态索引 · Awesome 中V', '# Awesome 中V · Chinese VOCALOID Open-Source Index'),
    '',
    switchLine(lang),
    '',
    '<div align="center">',
    '',
    H('**中V（中文虚拟歌手）相关开源仓库、工具、资源与二创项目的总索引**', '**The master index of open-source projects, tools and fan works for 中V — Chinese VOCALOID**'),
    '',
    '[![Awesome](https://awesome.re/badge.svg)](https://awesome.re)',
    '[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)',
    '[![站点](https://img.shields.io/badge/搜索站-在线-66CCFF)](' + site + ')',
    '',
    H('[在线搜索站](' + site + ') · [组织主页](https://github.com/' + org + ')', '[Search site](' + site + ') · [Organisation](https://github.com/' + org + ')'),
    '',
    '</div>',
    '',
    '<!-- BEGIN:STATS -->',
    '<!-- END:STATS -->',
    '',
    H('## 关于中V', '## About 中V'),
    '',
    H('中V（中文虚拟歌手）指以中文声库为核心、围绕上海禾念（Vsinger）、五维介质等企划形成的虚拟歌手生态。本仓库聚合各**角色分卷**的内容，提供跨角色的统一索引与搜索。', '中V (Chinese VOCALOID) is the ecosystem of Chinese virtual singers — the Vsinger lineup, 五维介质 and others. This repository aggregates every **character volume** into one index with a cross-character search.'),
    '',
    H('**本仓库为非官方社区索引，与各企划官方无隶属关系。**', '**This is an unofficial community index, not affiliated with or endorsed by any official project.**'),
    '',
    H('## 索引', '## Index'),
    '',
    '<!-- BEGIN:ENTRIES -->',
    '<!-- END:ENTRIES -->',
    '',
    H('## 数据来源', '## Data source'),
    '',
    H('本仓库不自行扫描，每小时从各角色分卷抓取 `data/entries/listed.json` 合并而成。条目归属以各分卷的人工裁决为准。', 'This repository does not scan on its own. Every hour it pulls each character volume\'s `data/entries/listed.json` and merges them; ownership is decided by that volume\'s own curation.'),
    '',
    H('## 免责声明', '## Disclaimer'),
    '',
    H('各角色名称、形象及相关素材的权利归对应权利方所有。本仓库是**非官方社区索引**，不隶属、不代表官方，不转载任何素材，只索引指向第三方仓库的链接。', 'All character names, designs and assets belong to their respective rights holders. This is an **unofficial community index**; it does not host any assets and only links to third-party repositories.'),
    '',
    H('本仓库自身的代码与数据文件以 [MIT](LICENSE) 许可发布。', 'This repository\'s own code and data are released under [MIT](LICENSE).'),
    ''
  ].join('\n');
}