#!/usr/bin/env node
/**
 * 站点构建器 —— 零依赖，只用 Node 内置模块。
 *
 *   node scripts/build.mjs          只重新渲染（用 data/projects.json 里现有的数据）
 *   node scripts/build.mjs --sync   先去 GitHub 拉一遍仓库列表，再渲染
 *
 * --sync 做的事：
 *   1. 拉 owner 名下全部公开仓库（自动跳过 fork / 归档 / exclude 里列的）
 *   2. 更新星数、语言、推送时间、年份
 *   3. 新仓库自动进列表，描述取 GitHub 仓库描述；旧仓库消失自动移除
 *   4. 你在 data/projects.json 里手写的 desc / desc_en / status 一律保留
 *
 * 渲染结果写回 index.html，纯静态，不需要运行时。
 * 提高 API 速率上限：GITHUB_TOKEN=ghp_xxx node scripts/build.mjs --sync
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'data', 'projects.json');
const PAGE = join(ROOT, 'index.html');

const START = '<!-- projects:start -->';
const END = '<!-- projects:end -->';
const ACTIVE_DAYS = 60;
const API = 'https://api.github.com';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

const daysSince = (iso) => Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
const isActive = (pushed) => daysSince(pushed) <= ACTIVE_DAYS;
const pad = (n) => String(n).padStart(2, '0');

/* GitHub 上的描述常常是好几段带换行的长文，卡片上只留第一句 */
const clip = (s, n = 90) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const head = t.slice(0, n);
  const stop = head.search(/[。；;]/);
  if (stop >= 20) return head.slice(0, stop + 1);
  const comma = head.lastIndexOf('，');
  return comma >= 40 ? `${head.slice(0, comma)}…` : `${head.trim()}…`;
};

/* 中文数字，用于「六个仓库」这类标题；超过十就用阿拉伯数字 */
const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const cn = (n) => (n >= 0 && n <= 10 ? CN[n] : String(n));

/* ---------- 从 GitHub 拉仓库 ------------------------------------------------- */

async function fetchRepos(owner, token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'mc5lan-site-build',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const all = [];
  for (let page = 1; page <= 5; page += 1) {
    const url = `${API}/users/${owner}/repos?per_page=100&page=${page}&sort=pushed&type=owner`;
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`GitHub API ${res.status}（${res.statusText}）`);
    const list = await res.json();
    all.push(...list);
    if (list.length < 100) break;
  }
  return all;
}

/* GitHub 只给一个描述框，很多仓库是「中文 / English」这么写的，拆成两条 */
const splitDesc = (s) => {
  const raw = String(s || '');
  const parts = raw.split(/\s+\/\s+|\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const zh = parts.filter((p) => /[\u4e00-\u9fff]/.test(p));
    const en = parts.filter((p) => !/[\u4e00-\u9fff]/.test(p));
    if (zh.length && en.length) return [zh.join(' '), en.join(' ')];
  }
  return [raw, ''];
};

async function sync(data) {
  const followGithub = process.argv.includes('--follow-github');
  const owner = data.owner || 'MC5lan';
  const exclude = new Set(data.exclude || []);
  const allowForks = new Set(data.includeForks || []);
  const known = new Map((data.projects || []).map((p) => [p.repo, p]));

  console.log(`从 GitHub 拉取 ${owner} 的公开仓库 …`);
  const repos = await fetchRepos(owner, process.env.GITHUB_TOKEN);

  const picked = repos.filter((r) => {
    if (exclude.has(r.name)) return false;
    if (r.fork && !allowForks.has(r.name)) return false;
    if (r.archived && !allowForks.has(r.name)) return false;
    return true;
  });

  let added = 0;
  let changed = 0;
  const next = [];

  for (const r of picked) {
    const prev = known.get(r.name) || {};
    const ghDesc = r.description ?? '';
    const [ghZh, ghEn] = splitDesc(ghDesc);

    /* 描述跟随 GitHub，除非你手改过：
       desc === desc_synced 说明现在这份就是上次从 GitHub 抄来的，
       那就继续跟着仓库描述走；一旦你改了 desc，两者不再相等，就不再被覆盖。 */
    const zhSynced = followGithub || (prev.desc_synced !== undefined && prev.desc === prev.desc_synced);
    const desc = prev.desc && !zhSynced ? prev.desc : (ghZh ? clip(ghZh) : (prev.desc || ''));

    const enSynced = followGithub || (prev.desc_en_synced !== undefined && prev.desc_en === prev.desc_en_synced);
    const descEn = prev.desc_en && !enSynced ? prev.desc_en : (ghEn ? clip(ghEn, 130) : (prev.desc_en || ''));

    const entry = {
      repo: r.name,
      year: Number(String(r.pushed_at).slice(0, 4)),
      lang: r.language ?? prev.lang ?? '—',
      stars: r.stargazers_count ?? 0,
      pushed: String(r.pushed_at).slice(0, 10),
      desc,
      desc_synced: clip(ghZh),
      desc_en: descEn,
      desc_en_synced: ghEn ? clip(ghEn, 130) : '',
    };
    if (prev.status) entry.status = prev.status;
    if (typeof prev.order === 'number') entry.order = prev.order;

    if (!prev.repo) {
      added += 1;
      console.log(`  + ${r.name}（新仓库，描述取自 GitHub${ghEn ? '，中英已拆开' : ''}）`);
    } else if (prev.desc !== desc || prev.desc_en !== descEn) {
      console.log(`  ~ ${r.name}（仓库描述改了，网站跟着更新）`);
      changed += 1;
    } else {
      for (const k of ['stars', 'lang', 'pushed', 'year']) {
        if (prev[k] !== entry[k]) changed += 1;
      }
    }
    if (!entry.desc_en) {
      console.warn(`  ! ${r.name}: 缺 desc_en，英文页会显示中文描述`);
    }
    next.push(entry);
  }

  /* 坟排在最后，其余按最近推送；写了 order 的优先 */
  next.sort((a, b) => {
    const fa = a.status === '失败' ? 1 : 0;
    const fb = b.status === '失败' ? 1 : 0;
    if (fa !== fb) return fa - fb;
    const oa = a.order ?? 1e9;
    const ob = b.order ?? 1e9;
    if (oa !== ob) return oa - ob;
    return String(b.pushed).localeCompare(String(a.pushed));
  });

  const removed = [...known.keys()].filter((name) => !next.some((p) => p.repo === name));
  for (const name of removed) console.log(`  - ${name}（仓库已不在列表里，移除）`);

  data.projects = next;
  /* 首屏那两格用的数字：公开仓库总数（不含 fork）、最近一次推送 */
  data.stats = {
    publicRepos: repos.filter((r) => !r.fork).length,
    lastPush: String(
      repos
        .map((r) => String(r.pushed_at).slice(0, 10))
        .sort()
        .pop() ?? '',
    ),
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  writeFileSync(DATA, JSON.stringify(data, null, 2) + '\n', 'utf8');

  console.log(
    `同步完成：${next.length} 个仓库，新增 ${added}，移除 ${removed.length}，字段变更 ${changed} 处 → data/projects.json`,
  );
}

/* ---------- 渲染 ------------------------------------------------------------- */

function statusOf(p) {
  if (p.status === '失败') return { key: 'state.fail', zh: '坟', cls: ' is-fail', failed: true };
  if (isActive(p.pushed)) return { key: 'state.live', zh: '在跑', cls: ' is-live', failed: false };
  return { key: 'state.stopped', zh: '停了', cls: '', failed: false };
}

function renderRow(p, i) {
  const st = statusOf(p);
  const descZh = esc(p.desc || '（还没有写介绍）');
  const descEn = esc(p.desc_en || p.desc || '（还没有写介绍）');

  return `          <li class="index-row">
            <a href="https://github.com/${esc(p.repoOwner || 'MC5lan')}/${esc(p.repo)}" rel="noopener">
              <span class="index-no">${pad(i + 1)}</span>
              <span class="index-main">
                <span class="index-name">${esc(p.repo)}${st.failed ? '<span class="index-badge" data-i18n="badge.fail">失败</span>' : ''}</span>
                <span class="index-note" data-zh="${descZh}" data-en="${descEn}">${descZh}</span>
              </span>
              <span class="index-meta">
                <span class="index-lang">${esc(p.lang || '—')}</span>
                <span class="index-year">${esc(p.year)}</span>
                <span class="index-state${st.cls}" data-i18n="${st.key}">${st.zh}</span>
              </span>
              <span class="index-arrow" aria-hidden="true">↗</span>
            </a>
          </li>`;
}

function render(data) {
  const list = data.projects || [];
  const failed = list.filter((p) => p.status === '失败').length;
  const usable = list.length - failed;
  const owner = data.owner || 'MC5lan';

  const zhTitle = failed
    ? `${cn(list.length)}个仓库，${cn(usable)}个还能用，${cn(failed)}个是坟。`
    : `${cn(list.length)}个仓库，都还能用。`;
  const enTitle = failed
    ? `${list.length} repos. ${usable} still work. ${failed} buried.`
    : `${list.length} repos. All of them still work.`;

  const rows = list.map(renderRow).join('\n');

  return `      <header class="sec-head sec-head--row reveal">
        <div>
          <p class="sec-kicker" data-i18n="idx.kicker">项目 / Index</p>
          <h2 class="sec-title" data-zh="${esc(zhTitle)}" data-en="${esc(enTitle)}">${esc(zhTitle)}</h2>
          <p class="sec-lead" data-i18n="idx.lead">写坏的也留着。删掉就当没发生过。</p>
        </div>
        <a class="btn btn--ghost btn--sm" href="https://github.com/${esc(owner)}" rel="noopener">
          <span data-i18n="idx.all">全部仓库</span>
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h7v7M13 3 3 13"/></svg>
        </a>
      </header>

      <ol class="index">
${rows}
      </ol>`;
}

/* 库里的仓库数、最近提交：单独替换，保证首屏那几格也跟着自动走 */
function fillStats(html, data) {
  const list = data.projects || [];
  const stats = data.stats || {};
  const total = stats.publicRepos ?? list.length;
  const last = stats.lastPush ?? list.map((p) => p.pushed).filter(Boolean).sort().pop() ?? '';

  return html
    .replace(/(<span data-repo-total[^>]*>)([\s\S]*?)(<\/span>)/g, `$1${total}$3`)
    .replace(/(<span data-last-push[^>]*>)([\s\S]*?)(<\/span>)/g, `$1${esc(last)}$3`);
}

/* ---------- main ------------------------------------------------------------- */

const data = JSON.parse(readFileSync(DATA, 'utf8'));

if (process.argv.includes('--sync')) {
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
let next = html.slice(0, from) + block + html.slice(to + END.length);
next = fillStats(next, data);

writeFileSync(PAGE, next, 'utf8');
console.log(`已渲染 ${(data.projects || []).length} 行项目索引 → index.html`);
