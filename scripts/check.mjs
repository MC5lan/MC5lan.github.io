import { readFileSync } from 'node:fs';

/* 一致性自检：
   1. index.html 里用到的 data-i18n / data-i18n-ph 键是否都在 i18n.js 的 zh 与 en 里
   2. 导航锚点在 index.html 里是否都存在对应 id
   3. 两条标记块（projects / downloads / release-data）是否成对
   4. 下载链接是否都是 https 且指向 releases/download
*/
const html = readFileSync('index.html', 'utf8');
const js = readFileSync('assets/i18n.js', 'utf8');

const keys = new Set();
for (const m of html.matchAll(/data-i18n="([^"]+)"/g)) keys.add(m[1]);
for (const m of html.matchAll(/data-i18n-ph="([^"]+)"/g)) keys.add(m[1]);

const zhKeys = new Set([...js.slice(js.indexOf('zh: {'), js.indexOf('en: {')).matchAll(/'([\w.\-]+)':/g)].map((m) => m[1]));
const enKeys = new Set([...js.slice(js.indexOf('en: {')).matchAll(/'([\w.\-]+)':/g)].map((m) => m[1]));

let bad = 0;
const missZh = [...keys].filter((k) => !zhKeys.has(k));
const missEn = [...keys].filter((k) => !enKeys.has(k));
if (missZh.length) { console.log('缺 zh 键:', missZh.join(', ')); bad += 1; }
if (missEn.length) { console.log('缺 en 键:', missEn.join(', ')); bad += 1; }

const extraZh = [...zhKeys].filter((k) => !keys.has(k) && !['note.pageTitle', 'note.pageDesc', 'paper.pageTitle', 'paper.pageDesc'].includes(k));
if (extraZh.length) console.log('（提示）zh 里有页面未使用的键:', extraZh.join(', '));

const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
const anchors = new Set([...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]));
const dead = [...anchors].filter((a) => !ids.has(a));
if (dead.length) { console.log('指向不存在锚点:', dead.join(', ')); bad += 1; }

for (const tag of ['projects', 'downloads', 'release-data']) {
  const s = html.indexOf(`<!-- ${tag}:start -->`);
  const e = html.indexOf(`<!-- ${tag}:end -->`);
  if (s === -1 || e === -1 || e < s) { console.log(`标记不成对: ${tag}`); bad += 1; }
}

const dlLinks = [...html.matchAll(/href="(https:\/\/github\.com\/[^"]*\/releases\/download\/[^"]*)"/g)].map((m) => m[1]);
const badDl = dlLinks.filter((u) => !u.startsWith('https://github.com/MC5lan/WIN7Harness/releases/download/'));
if (badDl.length) { console.log('可疑下载链接:', badDl.join('\n')); bad += 1; }
console.log(`下载链接 ${dlLinks.length} 条，i18n 键 ${keys.size} 个`);

/* 版本号是否一致 */
const tags = new Set([...html.matchAll(/data-release="tag"[^>]*>([^<]*)</g)].map((m) => m[1].trim()).filter(Boolean));
if (tags.size !== 1) { console.log('页面版本号不一致:', [...tags].join(', ')); bad += 1; }

console.log(bad ? `FAIL（${bad} 处）` : 'OK');
process.exit(bad ? 1 : 0);
