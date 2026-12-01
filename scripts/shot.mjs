#!/usr/bin/env node
/* ==========================================================================
   shot.mjs — 零依赖整页截图器
   起一个 headless 浏览器（Edge/Chrome 都行），用 CDP 直接拍整页。
   强制 prefers-reduced-motion: reduce，动画全部关掉，拍出来就是最终版式。

     node scripts/shot.mjs --out _shots/desktop.png
     node scripts/shot.mjs --out _shots/dark.png --theme dark
     node scripts/shot.mjs --out _shots/mobile.png --width 390 --mobile

   参数：
     --out      输出 png 路径（默认 _shots/shot.png）
     --url      页面地址（默认本仓库 index.html 的 file://）
     --width    视口宽（默认 1440）
     --height   视口高（默认 900）；整页高度自动探测
     --scale    设备像素比（默认 2，视网膜清晰度）
     --theme    light | dark（默认 light，同时作用于 prefers-color-scheme）
     --lang     zh | en（默认不动，写进 localStorage 后重载）
     --mobile   按移动端渲染（触摸 + 移动 UA）
     --scroll   把选择器命中的元素滚到视口中间（拍悬停/局部状态用）
     --hover    把指针移到选择器命中的元素中心（验证悬停配色）
     --viewport 只拍视口，不拼整页（看固定定位的预览卡/顶栏用）
     --motion   保留动效（默认强制 reduce）。光标、预览卡、磁吸只在动效开时才存在
     --settle   截图前的额外等待毫秒（默认 350）
   ========================================================================== */
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

/* ---------- 参数 --------------------------------------------------------- */
const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i !== -1 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : fallback;
};
const flag = (name) => argv.includes(`--${name}`);

const out = path.resolve(ROOT, arg('out', '_shots/shot.png'));
const url = arg('url') || pathToFileURL(path.join(ROOT, 'index.html')).href;
const width = Number(arg('width', 1440));
const height = Number(arg('height', 900));
const scale = Number(arg('scale', 2));
const theme = arg('theme', 'light');
const mobile = flag('mobile');
const scrollTo = arg('scroll');
const hover = arg('hover');
const settle = Number(arg('settle', 350));
const lang = arg('lang');
const UA = mobile
  ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
  : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

/* ---------- 找浏览器 ----------------------------------------------------- */
const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
].filter(Boolean);
const browser = CANDIDATES.find((p) => existsSync(p));
if (!browser) {
  console.error('找不到 Edge / Chrome。用 CHROME_PATH 指定可执行文件。');
  process.exit(1);
}

/* ---------- CDP 客户端 --------------------------------------------------- */
const profile = path.join(tmpdir(), `mc5lan-shot-${process.pid}-${Date.now()}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForPort(dir, timeout = 20000) {
  const file = path.join(dir, 'DevToolsActivePort');
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    try {
      const [port] = (await readFile(file, 'utf8')).split('\n');
      if (port && Number(port) > 0) return Number(port);
    } catch { /* 还没写出来 */ }
    await sleep(120);
  }
  throw new Error('浏览器没起来：等不到 DevToolsActivePort');
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.events = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(`${msg.error.message} (${msg.error.code})`)) : resolve(msg.result);
      } else if (msg.method) {
        for (const fn of this.events.get(msg.method) ?? []) fn(msg.params);
      }
    });
  }
  once(method, timeout = 30000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`等不到事件 ${method}`)), timeout);
      const fn = (params) => {
        clearTimeout(timer);
        const list = this.events.get(method) ?? [];
        list.splice(list.indexOf(fn), 1);
        resolve(params);
      };
      this.events.set(method, [...(this.events.get(method) ?? []), fn]);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

/* ---------- 主流程 ------------------------------------------------------- */
let proc;
let cdp;

try {
  await mkdir(path.dirname(out), { recursive: true });
  await mkdir(profile, { recursive: true });

  proc = spawn(browser, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--force-color-profile=srgb',
    `--user-data-dir=${profile}`,
    '--remote-debugging-port=0',
    '--window-size=' + width + ',' + height,
    'about:blank',
  ], { stdio: 'ignore' });

  const port = await waitForPort(profile);
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === 'page');
  if (!page) throw new Error('没有可用的 page target');

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', () => reject(new Error('CDP 连接失败')), { once: true });
  });
  cdp = new CDP(ws);

  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: scale, mobile,
    screenWidth: width, screenHeight: height,
  });
  await cdp.send('Emulation.setUserAgentOverride', { userAgent: UA });
  if (mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  /* 默认关掉所有动效：载入幕布、逐行升起、滚动进场全部落到终态。
     --motion 则保留 no-preference，光标、预览卡、磁吸这些只在动效开时才存在的东西才拍得到 */
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: theme },
      { name: 'prefers-reduced-motion', value: flag('motion') ? 'no-preference' : 'reduce' },
    ],
  });

  const loaded = cdp.once('Page.loadEventFired');
  await cdp.send('Page.navigate', { url });
  await loaded;
  /* --lang：先把语言写进 localStorage 再重载，拍英文版 */
  if (lang) {
    await cdp.send('Runtime.evaluate', {
      expression: `localStorage.setItem('mc5lan:lang', ${JSON.stringify(lang)})`,
    });
    const again = cdp.once('Page.loadEventFired');
    await cdp.send('Page.reload', { ignoreCache: true });
    await again;
  }

  /* 字体、图片、视图过渡落定 */
  await cdp.send('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true });
  await sleep(120);

  /* 滚到目标位置 / 把指针压到元素上，验证悬停状态 */
  if (scrollTo) {
    await cdp.send('Runtime.evaluate', {
      expression: `document.querySelector(${JSON.stringify(scrollTo)})?.scrollIntoView({ block: 'center' })`,
    });
    await sleep(320);
  }
  if (hover) {
    const { result } = await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        const el = document.querySelector(${JSON.stringify(hover)});
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left + Math.min(r.width * 0.42, r.width / 2), y: r.top + r.height / 2 };
      })()`,
      returnByValue: true,
    });
    const pt = result.value;
    if (!pt) throw new Error(`--hover 找不到元素：${hover}`);
    for (const type of ['mouseMoved', 'mouseMoved']) {
      await cdp.send('Input.dispatchMouseEvent', { type, x: pt.x, y: pt.y, buttons: 0 });
      await sleep(60);
    }
    await sleep(900); /* 让擦除填充和预览卡走完 */
  }
  await sleep(settle);

  const metrics = await cdp.send('Page.getLayoutMetrics');
  const size = metrics.cssContentSize ?? metrics.contentSize;
  /* --viewport：只拍视口。固定定位的预览卡、顶栏、光标这类东西只有这种拍法看得见 */
  const shot = flag('viewport')
    ? await cdp.send('Page.captureScreenshot', { format: 'png' })
    : await cdp.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: size.width, height: Math.ceil(size.height), scale: 1 },
    });

  await writeFile(out, Buffer.from(shot.data, 'base64'));
  const tag = flag('viewport') ? `${width}×${height} 视口` : `${size.width}×${Math.ceil(size.height)} 整页`;
  console.log(`✔ ${path.relative(ROOT, out)}  ${tag} @${scale}x  ${theme}`);
} finally {
  try { await cdp?.send('Browser.close'); } catch { /* 已经关了 */ }
  proc?.kill();
  await sleep(200);
  await rm(profile, { recursive: true, force: true, maxRetries: 5 }).catch(() => {});
}
