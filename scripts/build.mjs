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
const RELEASES = join(ROOT, 'data', 'releases.json');

const START = '<!-- projects:start -->';
const END = '<!-- projects:end -->';
const DL_START = '<!-- downloads:start -->';
const DL_END = '<!-- downloads:end -->';
const REL_START = '<!-- release-data:start -->';
const REL_END = '<!-- release-data:end -->';
const ACTIVE_DAYS = 60;
const API = 'https://api.github.com';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

const daysSince = (iso) => Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
const isActive = (pushed) => daysSince(pushed) <= ACTIVE_DAYS;
const pad = (n) => String(n).padStart(2, '0');

/* 字节 → 人看的体积 */
const mb = (bytes) => {
  const n = Number(bytes) || 0;
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} GB`;
  return `${(n / 1024 ** 2).toFixed(1)} MB`;
};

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
    .replace(/(<span[^>]*\sdata-repo-total[^>]*>)([\s\S]*?)(<\/span>)/g, `$1${total}$3`)
    .replace(/(<span[^>]*\sdata-last-push[^>]*>)([\s\S]*?)(<\/span>)/g, `$1${esc(last)}$3`);
}

/* ---------- 下载页：从 releases.json 渲染 ------------------------------------- */

const KIND_LABEL = {
  setup: { zh: '安装包', en: 'Installer', noteZh: '双击安装，带开始菜单项和卸载程序', noteEn: 'Double-click to install; Start-menu entry and uninstaller included' },
  exe: { zh: '单文件版', en: 'Single exe', noteZh: '免安装，解压后直接双击运行', noteEn: 'No installation — just double-click it' },
  zip: { zh: '便携包', en: 'Portable zip', noteZh: '解压即用，适合拷进内网或 U 盘', noteEn: 'Unzip and run; fits a USB stick or an air-gapped box' },
  gitee: { zh: '国内加速下载器', en: 'Mainland mirror helper', noteZh: 'GitHub 拉不动时，用它从 Gitee 镜像取安装包', noteEn: 'Use this to pull installers from the Gitee mirror when GitHub is slow' },
};

function renderFile(f) {
  const meta = KIND_LABEL[f.kind] || { zh: f.kind, en: f.kind, noteZh: '', noteEn: '' };
  return `          <li class="dl-file">
            <div class="dl-file-main">
              <span class="dl-file-kind" data-zh="${esc(meta.zh)}" data-en="${esc(meta.en)}">${esc(meta.zh)}</span>
              <span class="dl-file-name">${esc(f.name)}</span>
              <span class="dl-file-note" data-zh="${esc(meta.noteZh)}" data-en="${esc(meta.noteEn)}">${esc(meta.noteZh)}</span>
            </div>
            <div class="dl-file-side">
              <span class="dl-file-size">${mb(f.size)}</span>
              <a class="btn btn--solid btn--sm" href="${esc(f.url)}" download>
                <span data-i18n="dl.get">下载</span>
              </a>
            </div>
            <details class="dl-sha">
              <summary data-i18n="dl.sha">SHA-256 校验值</summary>
              <code>${esc(f.sha256 || '—')}</code>
            </details>
          </li>`;
}

function renderDownloads(rel) {
  const targets = rel.targets || [];
  const extras = rel.extras || [];

  const tabs = targets.map((t, i) => `        <button type="button" class="dl-tab${i === 0 ? ' is-on' : ''}" data-dl-arch="${esc(t.arch)}" aria-pressed="${i === 0}">
          <span data-zh="${esc(t.label)}" data-en="${esc(t.label_en || t.label)}">${esc(t.label)}</span>
        </button>`).join('\n');

  const groups = targets.map((t, i) => `      <div class="dl-group${i === 0 ? ' is-on' : ''}" data-dl-arch="${esc(t.arch)}">
        <ul class="dl-list">
${(t.files || []).map(renderFile).join('\n')}
        </ul>
      </div>`).join('\n');

  const extrasHtml = extras.length
    ? `      <div class="dl-extra">
        <div class="dl-extra-copy">
          <span class="dl-extra-k" data-i18n="dl.extraK">国内网络</span>
          <span class="dl-extra-d" data-i18n="dl.extraD">GitHub 拉不动的时候，用下载器从 Gitee 镜像取同一个包。</span>
        </div>
        <ul class="dl-extra-list">
${extras.map((f) => `          <li>
            <code>${esc(f.name)}</code>
            <span class="dl-extra-size">${mb(f.size)}</span>
            <a class="btn btn--ghost btn--sm" href="${esc(f.url)}" download><span data-i18n="dl.get">下载</span></a>
          </li>`).join('\n')}
        </ul>
      </div>`
    : '';

  const modalGroups = targets.map((t, i) => `        <ul class="dl-list dl-list--modal${i === 0 ? ' is-on' : ''}" data-dl-arch="${esc(t.arch)}">
${(t.files || []).map(renderFile).join('\n')}
        </ul>`).join('\n');

  return `      <header class="sec-head reveal">
        <p class="sec-kicker" data-i18n="dl.kicker">下载 / Download</p>
        <h2 class="sec-title" data-i18n="dl.title">拿走一个文件，不用装任何东西。</h2>
        <p class="sec-lead" data-i18n="dl.lead">同一个版本三种形态：安装包、单文件 exe、便携包。按机器选架构，装之前先看 SHA-256。</p>
      </header>

      <div class="dl-panel reveal">
        <div class="dl-head">
          <div class="dl-ver">
            <span class="dl-ver-no">${esc(rel.tag || '')}</span>
            <span class="dl-ver-meta" data-zh="发布于 ${esc(rel.published || '')}" data-en="Released ${esc(rel.published || '')}">发布于 ${esc(rel.published || '')}</span>
          </div>
          <div class="dl-switch" role="group" aria-label="架构">
${tabs}
          </div>
        </div>

${groups}

${extrasHtml}
        <div class="dl-foot">
          <p data-i18n="dl.verify">下载完先验一下：Windows 上可用 <code>certutil -hashfile 文件 SHA256</code>，结果要和上面的值一致。</p>
          <div class="dl-foot-links">
            <a class="text-link" href="${esc(rel.checksums || rel.page || '#')}" rel="noopener" data-i18n="dl.sums">全部校验值 →</a>
            <a class="text-link" href="${esc(rel.page || '#')}" rel="noopener" data-i18n="dl.notes">版本说明 →</a>
          </div>
        </div>
      </div>

      <ul class="dl-req reveal">
        <li><span class="dl-req-k" data-i18n="dl.req1k">系统</span><span class="dl-req-v">Windows 7 SP1 及以上</span></li>
        <li><span class="dl-req-k" data-i18n="dl.req2k">架构</span><span class="dl-req-v">32 位 / 64 位各一份</span></li>
        <li><span class="dl-req-k" data-i18n="dl.req3k">网络</span><span class="dl-req-v" data-i18n="dl.req3v">断网可用，只有下载这一步需要联网</span></li>
        <li><span class="dl-req-k" data-i18n="dl.req4k">数据</span><span class="dl-req-v" data-i18n="dl.req4v">会话和配置只落在本机</span></li>
      </ul>

      <div class="dl-modal" data-dl-modal hidden>
        <div class="dl-modal-veil" data-dl-close></div>
        <div class="dl-modal-card" role="dialog" aria-modal="true" aria-labelledby="dl-modal-title" tabindex="-1">
          <div class="dl-modal-head">
            <div>
              <p class="dl-modal-kicker" data-i18n="dl.modalKicker">下载 WIN7Harness</p>
              <h3 id="dl-modal-title" class="dl-modal-title">${esc(rel.tag || '')}</h3>
            </div>
            <button type="button" class="icon-btn" data-dl-close aria-label="关闭">
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
            </button>
          </div>
          <div class="dl-switch dl-switch--modal" role="group" aria-label="架构">
${tabs}
          </div>
${modalGroups}
          <p class="dl-modal-foot" data-i18n="dl.modalFoot">装完如果起不来，把系统版本和报错发到反馈里，我会回。</p>
        </div>
      </div>`;
}

/* ---------- 从 GitHub Releases 同步下载数据 ----------------------------------- */

const archOf = (name) => (/amd64/i.test(name) ? 'amd64' : (/386/i.test(name) ? '386' : ''));

const kindOf = (name) => {
  if (/Gitee-Downloader/i.test(name)) return 'gitee';
  if (/-Setup\.exe$/i.test(name)) return 'setup';
  if (/\.zip$/i.test(name)) return 'zip';
  if (/-amd64\.exe$|-386\.exe$/i.test(name)) return 'exe';
  return '';
};

async function parseSums(text) {
  const map = {};
  for (const line of String(text).split('\n')) {
    const m = line.match(/^([0-9a-fA-F]{64})\s+\*?(.+?)\s*$/);
    if (m) map[m[2]] = m[1].toLowerCase();
  }
  return map;
}

async function syncReleases(rel, token, owner = 'MC5lan') {
  const repo = rel.repo || 'WIN7Harness';
  const slug = rel.repo.includes('/') ? rel.repo : `${owner}/${repo}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'mc5lan-site-build',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  console.log(`从 GitHub 拉取 ${slug} 的最新发布 …`);
  const res = await fetch(`${API}/repos/${slug}/releases/latest`, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status}（${res.statusText}）`);
  const release = await res.json();

  const sumAsset = (release.assets || []).find((a) => a.name === 'SHA256SUMS.txt');
  let sums = {};
  if (sumAsset) {
    const r2 = await fetch(sumAsset.browser_download_url);
    if (r2.ok) sums = await parseSums(await r2.text());
  }

  const targets = new Map();
  const extras = [];
  for (const a of release.assets || []) {
    const kind = kindOf(a.name);
    if (!kind) continue;
    const file = { kind, name: a.name, size: a.size, sha256: sums[a.name] || '', url: a.browser_download_url };
    if (kind === 'gitee') { extras.push(file); continue; }
    const arch = archOf(a.name) || 'unknown';
    if (!targets.has(arch)) targets.set(arch, []);
    targets.get(arch).push(file);
  }

  const order = ['setup', 'exe', 'zip'];
  const list = [...targets.entries()]
    .sort((a, b) => (a[0] === 'amd64' ? -1 : b[0] === 'amd64' ? 1 : a[0].localeCompare(b[0])))
    .map(([arch, files]) => ({
      arch,
      label: arch === '386' ? '32 位（386）' : arch === 'amd64' ? '64 位（amd64）' : arch,
      label_en: arch === '386' ? '32-bit (386)' : arch === 'amd64' ? '64-bit (amd64)' : arch,
      files: files.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)),
    }));

  const changed = JSON.stringify(list) !== JSON.stringify(rel.targets || []);
  rel.tag = release.tag_name;
  rel.version = String(release.tag_name || '').replace(/^v/, '');
  rel.published = String(release.published_at || '').slice(0, 10);
  rel.page = release.html_url;
  rel.checksums = sumAsset ? sumAsset.browser_download_url : rel.checksums;
  rel.targets = list;
  rel.extras = extras;
  rel.updatedAt = new Date().toISOString().slice(0, 10);

  writeFileSync(RELEASES, JSON.stringify(rel, null, 2) + '\n', 'utf8');
  console.log(`下载页同步完成：${rel.tag}，${list.length} 个架构，${extras.length} 个镜像文件${changed ? '' : '（无变化）'} → data/releases.json`);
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

/* 下载区 + 版本号等零散数据 */
const rel = JSON.parse(readFileSync(RELEASES, 'utf8'));
if (process.argv.includes('--sync')) {
  /* 发布同步失败不该拦住整站构建：保留上一次的下载数据，只报警 */
  try {
    await syncReleases(rel, process.env.GITHUB_TOKEN, data.owner || 'MC5lan');
  } catch (err) {
    console.warn(`! 下载数据同步失败，继续用 data/releases.json 里的旧数据：${err.message}`);
  }
}

const dlFrom = next.indexOf(DL_START);
const dlTo = next.indexOf(DL_END);
if (dlFrom !== -1 && dlTo > dlFrom) {
  next = next.slice(0, dlFrom) + `${DL_START}\n${renderDownloads(rel)}\n      ${DL_END}` + next.slice(dlTo + DL_END.length);
}

/* 版本号、发布日期这类单值：<span data-release="tag"></span> 自动填 */
const fill = { tag: rel.tag || '', version: rel.version || '', published: rel.published || '' };
next = next.replace(/<span data-release="([a-z]+)"[^>]*>([\s\S]*?)<\/span>/g, (all, key, inner) =>
  fill[key] ? `<span data-release="${key}">${esc(fill[key])}</span>` : all,
);
/* 反馈表单里的版本号输入框也跟着走（value 和 placeholder 都要换） */
if (fill.tag) {
  next = next.replace(/<input\b[^>]*\sdata-release-value\b[^>]*>/g, (tag) =>
    tag
      .replace(/\svalue="[^"]*"/, ` value="${esc(fill.tag)}"`)
      .replace(/\splaceholder="[^"]*"/, ` placeholder="${esc(fill.tag)}"`),
  );
}

const relFrom = next.indexOf(REL_START);
const relTo = next.indexOf(REL_END);
if (relFrom !== -1 && relTo > relFrom) {
  const payload = JSON.stringify({
    tag: rel.tag,
    version: rel.version,
    published: rel.published,
    page: rel.page,
    checksums: rel.checksums,
    targets: (rel.targets || []).map((t) => ({
      arch: t.arch,
      files: (t.files || []).map((f) => ({ kind: f.kind, name: f.name, size: f.size, sha256: f.sha256, url: f.url })),
    })),
  }, null, 2);
  next = next.slice(0, relFrom) + `${REL_START}\n<script type="application/json" id="release-data">\n${payload}\n</script>\n      ${REL_END}` + next.slice(relTo + REL_END.length);
}

writeFileSync(PAGE, next, 'utf8');
console.log(`已渲染 ${(data.projects || []).length} 行项目索引、${rel.tag || '—'} 下载区 → index.html`);
