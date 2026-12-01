#!/usr/bin/env node
/**
 * 站点构建器 —— 零依赖，只用 Node 内置模块。
 *
 *   node scripts/build.mjs          用 data/projects.json 重新渲染作品卡片
 *   node scripts/build.mjs --sync   先去 GitHub 拉一次星数、语言和推送时间，再渲染
 *
 * 渲染结果写回 index.html 里 <!-- projects:start --> 与 <!-- projects:end --> 之间，
 * 产物是纯静态 HTML，不需要任何运行时。
 *
 * 提高 API 速率上限：GITHUB_TOKEN=ghp_xxx node scripts/build.mjs --sync
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'data', 'projects.json');
const PAGE = join(ROOT, 'index.html');

const OWNER = 'MC5lan';
const START = '<!-- projects:start -->';
const END = '<!-- projects:end -->';
const ACTIVE_DAYS = 60;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

const daysSince = (iso) => Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
const isActive = (pushed) => daysSince(pushed) <= ACTIVE_DAYS;

/* ---------- 渲染 ---------------------------------------------------------- */

const pad = (n) => String(n).padStart(2, '0');

/* 卡片色板，与 style.css 的取色习惯一致。
   projects.json 里没写 bg/fg 的按顺序领一个，相邻卡片不会撞色。 */
const PALETTE = [
  ['#2233E6', '#F6F4EF'], // 钴蓝
  ['#E01E84', '#F6F4EF'], // 品红
  ['#E2372A', '#F6F4EF'], // 朱红
  ['#0E7C5A', '#F6F4EF'], // 松绿
  ['#F5C518', '#12110F'], // 亮黄 —— 唯一一块用墨字的
  ['#6C3BE8', '#F6F4EF'], // 紫
];

function renderCard(p, i) {
  const year = p.year ?? new Date(p.pushed).getFullYear();
  const failed = p.status === '失败';
  const status = failed ? '失败' : (isActive(p.pushed) ? '活跃' : '停更');
  const statusClass = failed ? ' is-fail' : (isActive(p.pushed) ? ' is-live' : '');

  const [defBg, defFg] = PALETTE[i % PALETTE.length];
  const bg = p.bg ?? defBg;
  const fg = p.fg ?? (p.bg ? '#F6F4EF' : defFg);
  if (p.bg && !p.fg) console.warn(`  ! ${p.repo}: 只写了 bg，fg 用默认浅色，深底上自检一下对比度`);

  return `        <article class="card reveal" style="--card-accent:${esc(bg)};--card-on:${esc(fg)}">
          <a class="card-link" href="https://github.com/${OWNER}/${esc(p.repo)}" rel="noopener">
            <div class="card-top">
              <span class="card-swatch" aria-hidden="true">${pad(i + 1)}</span>
              <span class="card-status${statusClass}">${status}</span>
            </div>
            <h3 class="card-title">${esc(p.repo)}${failed ? '<span class="card-badge">失败</span>' : ''}</h3>
            <p class="card-desc">${esc(p.desc)}</p>
            <div class="card-foot">
              <ul class="card-tags">
                <li>${esc(p.lang)}</li>
                <li>${esc(p.stars)} 星</li>
                <li>${esc(year)}</li>
              </ul>
              <span class="card-arrow" aria-hidden="true">↗</span>
            </div>
          </a>
        </article>`;
}

function render(data) {
  const cards = data.projects.map(renderCard).join('\n');
  return `      <div class="work-grid">\n${cards}\n      </div>`;
}

/* ---------- 从 GitHub 同步 ------------------------------------------------ */

async function sync(data) {
  const token = process.env.GITHUB_TOKEN;
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'mc5lan-site-build',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let changed = 0;
  for (const p of data.projects) {
    const res = await fetch(`https://api.github.com/repos/${OWNER}/${p.repo}`, { headers });
    if (!res.ok) {
      console.warn(`  ! ${p.repo}: HTTP ${res.status}（保留本地数据）`);
      continue;
    }
    const r = await res.json();
    const next = {
      stars: r.stargazers_count,
      lang: r.language ?? p.lang,
      pushed: String(r.pushed_at).slice(0, 10),
    };
    for (const [k, v] of Object.entries(next)) {
      if (p[k] !== v) { p[k] = v; changed++; }
    }
    console.log(`  · ${p.repo}: ★${next.stars} ${next.lang} ${next.pushed}`);
  }

  if (changed) writeFileSync(DATA, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(changed ? `同步完成，${changed} 处变更已写回 data/projects.json` : '同步完成，无变更');
}

/* ---------- main ---------------------------------------------------------- */

const data = JSON.parse(readFileSync(DATA, 'utf8'));

if (process.argv.includes('--sync')) {
  console.log(`从 GitHub 同步 ${OWNER} …`);
  await sync(data);
}

const html = readFileSync(PAGE, 'utf8');
const from = html.indexOf(START);
const to = html.indexOf(END);

if (from === -1 || to === -1 || to < from) {
  console.error(`index.html 里找不到标记：${START} / ${END}`);
  process.exit(1);
}

const block = `${START}\n${render(data)}\n      ${END}`;
const next = html.slice(0, from) + block + html.slice(to + END.length);

writeFileSync(PAGE, next, 'utf8');
console.log(`已渲染 ${data.projects.length} 张作品卡片 → index.html`);
