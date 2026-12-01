#!/usr/bin/env node
/**
 * 站点构建器 —— 零依赖，只用 Node 内置模块。
 *
 *   node scripts/build.mjs          用 data/projects.json 重新渲染「工作」区
 *   node scripts/build.mjs --sync   先去 GitHub 拉一次星数、语言和推送时间，再渲染
 *
 * 渲染结果写回 index.html 里 <!-- projects:start --> 与 <!-- projects:end --> 之间，
 * 产物是纯静态 HTML，不需要任何运行时。
 *
 * 想用 token 提高速率上限：GITHUB_TOKEN=ghp_xxx node scripts/build.mjs --sync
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

/** 推送时间在这么多天以内算「活跃」 */
const ACTIVE_DAYS = 60;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

const daysSince = (iso) => Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);

const statusLabel = (pushed) => (daysSince(pushed) <= ACTIVE_DAYS ? '活跃' : '停更');

/* ---------- 渲染 ---------------------------------------------------------- */

function renderEntry(p) {
  const year = p.year ?? new Date(p.pushed).getFullYear();
  const tags = [p.lang, `★ ${p.stars}`, statusLabel(p.pushed)]
    .filter(Boolean)
    .map((t) => `<span>${esc(t)}</span>`)
    .join('');

  return `          <li class="entry">
            <span class="year">${esc(year)}</span>
            <div class="entry-body">
              <h4 class="entry-title"><a href="https://github.com/${OWNER}/${esc(p.repo)}">${esc(p.repo)}</a></h4>
              <p class="entry-desc">${esc(p.desc)}</p>
              <p class="entry-tags">${tags}</p>
            </div>
          </li>`;
}

function renderTrack(track, projects) {
  const items = projects.filter((p) => p.track === track.id);
  if (!items.length) return '';

  return `      <div class="track">
        <div class="track-head">
          <h3>${esc(track.title)}</h3>
          <p>${esc(track.note)}</p>
        </div>
        <ol class="entries">
${items.map(renderEntry).join('\n')}
        </ol>
      </div>`;
}

function render(data) {
  return data.tracks
    .map((t) => renderTrack(t, data.projects))
    .filter(Boolean)
    .join('\n\n');
}

/* ---------- 从 GitHub 同步 ------------------------------------------------- */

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
console.log(`已渲染 ${data.projects.length} 个项目 / ${data.tracks.length} 条线 → index.html`);
