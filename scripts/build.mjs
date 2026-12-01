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

function renderRow(p, i) {
  const year = p.year ?? new Date(p.pushed).getFullYear();
  const failed = p.status === '失败';
  const stateKey = failed ? 'state.fail' : (isActive(p.pushed) ? 'state.live' : 'state.stopped');
  const stateZh = failed ? '坟' : (isActive(p.pushed) ? '在跑' : '停了');
  const stateClass = failed ? ' is-fail' : (isActive(p.pushed) ? ' is-live' : '');
  const descZh = esc(p.desc);
  const descEn = esc(p.desc_en ?? p.desc);

  return `        <li class="index-row">
          <a href="https://github.com/${OWNER}/${esc(p.repo)}" rel="noopener">
            <span class="index-no">${pad(i + 1)}</span>
            <span class="index-main">
              <span class="index-name">${esc(p.repo)}${failed ? '<span class="index-badge" data-i18n="badge.fail">失败</span>' : ''}</span>
              <span class="index-note" data-zh="${descZh}" data-en="${descEn}">${descZh}</span>
            </span>
            <span class="index-meta">
              <span class="index-lang">${esc(p.lang)}</span>
              <span class="index-year">${esc(year)}</span>
              <span class="index-state${stateClass}" data-i18n="${stateKey}">${stateZh}</span>
            </span>
            <span class="index-arrow" aria-hidden="true">↗</span>
          </a>
        </li>`;
}

function render(data) {
  return `      <ol class="index">\n${data.projects.map(renderRow).join('\n')}\n      </ol>`;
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
console.log(`已渲染 ${data.projects.length} 行项目索引 → index.html`);
