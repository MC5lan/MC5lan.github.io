import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/* 交互冒烟测试：开下载窗 / 切架构 / 关窗 / 表单校验 / 拼 issue URL */
const ROOT = process.cwd();
const CANDIDATES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const browser = CANDIDATES.find((p) => existsSync(p));
const port = 9800 + Math.floor(Math.random() * 150);
const child = spawn(browser, [
  '--headless=new', `--remote-debugging-port=${port}`, '--disable-gpu',
  '--window-size=1280,900', '--no-first-run',
  '--user-data-dir=' + path.join(ROOT, '_shots', 'cdp-test'),
  pathToFileURL(path.join(ROOT, 'index.html')).href,
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target = null;
for (let i = 0; i < 60 && !target; i += 1) {
  try {
    const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
    target = list.find((t) => t.type === 'page');
  } catch (_) { /* 等 */ }
  await sleep(250);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
await new Promise((r) => ws.addEventListener('open', r));
const send = (method, params = {}) => new Promise((resolve) => {
  id += 1;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  return r.result?.result?.value;
};

await send('Page.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await sleep(900);

const results = [];
const check = (name, ok, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);

const consoleErrors = [];
await send('Log.enable').catch(() => {});

/* 1 弹窗 */
check('初始弹窗隐藏', await evalJs("document.querySelector('[data-dl-modal]').hidden === true"));
await evalJs("document.querySelector('[data-dl-open]').click()");
check('点下载后弹窗打开', await evalJs("document.querySelector('[data-dl-modal]').hidden === false"));
check('弹窗默认 amd64 组显示', await evalJs("document.querySelector('.dl-list--modal.is-on').dataset.dlArch === 'amd64'"));

/* 2 切架构（弹窗里） */
await evalJs("document.querySelector('.dl-switch--modal button[data-dl-arch=\"386\"]').click()");
check('弹窗切到 386', await evalJs("document.querySelector('.dl-list--modal.is-on').dataset.dlArch === '386'"));
check('页面下载区同步到 386', await evalJs("document.querySelector('.dl-group.is-on').dataset.dlArch === '386'"));
check('页签 aria-pressed 同步', await evalJs("document.querySelector('.dl-switch:not(.dl-switch--modal) button[data-dl-arch=\"386\"]').getAttribute('aria-pressed') === 'true'"));

/* 3 关闭 */
await evalJs("document.querySelector('[data-dl-close]').click()");
check('点关闭后隐藏', await evalJs("document.querySelector('[data-dl-modal]').hidden === true"));
check('body 滚动恢复', await evalJs("document.body.style.overflow === ''"));
await evalJs("document.querySelector('[data-dl-open]').click()");
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(120);
check('Esc 能关窗', await evalJs("document.querySelector('[data-dl-modal]').hidden === true"));

/* 4 表单校验：空提交 */
await evalJs("document.querySelector('[data-fb-form]').requestSubmit()");
check('空表单给出错误提示', await evalJs("!document.querySelector('[data-fb-msg]').hidden && document.querySelector('[data-fb-msg]').classList.contains('is-err')"));
check('标题字段标红', await evalJs("document.querySelector('[data-fb-title]').closest('.fb-field').classList.contains('is-bad')"));

/* 5 填好并拦截 window.open，检查 URL 内容 */
const url = await evalJs(`(() => {
  let captured = null;
  const orig = window.open;
  window.open = (u) => { captured = u; return {}; };
  const t = document.querySelector('[data-fb-title]');
  const b = document.querySelector('[data-fb-body]');
  t.value = 'Win7 上装完双击没反应';
  b.value = '系统：Win7 SP1 x86。双击 Setup 之后没有任何窗口，任务管理器里也没有进程。';
  b.dispatchEvent(new Event('input', { bubbles: true }));
  document.querySelector('[data-fb-form]').requestSubmit();
  window.open = orig;
  return captured;
})()`);
check('提交后打开 GitHub 新 issue', Boolean(url && url.startsWith('https://github.com/MC5lan/MC5lan.github.io/issues/new?')));
check('URL 带 labels=bug', Boolean(url && url.includes('labels=bug')));
check('URL 带版本号', Boolean(url && decodeURIComponent(url).includes('v3.7.0')));
check('URL 正文含用户输入', Boolean(url && decodeURIComponent(url).includes('双击没反应')));
check('正文字数计数器工作', await evalJs("document.querySelector('[data-fb-count]').textContent === String(document.querySelector('[data-fb-body]').value.length)"));
check('成功提示为 ok 态', await evalJs("document.querySelector('[data-fb-msg]').classList.contains('is-ok')"));

/* 6 语言切换 */
await evalJs("document.querySelector('[data-lang-toggle]').click()");
await sleep(150);
check('切到英文后导航变英文', await evalJs("document.querySelector('.nav a[href=\"#products\"]').textContent.trim() === 'Products'"));
check('英文下下载说明变英文', await evalJs("document.querySelector('.dl-file-note').textContent.includes('Double-click')"));
check('英文下 placeholder 变英文', await evalJs("document.querySelector('[data-fb-title]').getAttribute('placeholder').startsWith('e.g.')"));
check('切换语言清掉旧提示', await evalJs("document.querySelector('[data-fb-msg]').hidden === true"));
await evalJs("document.querySelector('[data-lang-toggle]').click()");
await sleep(150);
check('切回中文', await evalJs("document.querySelector('.nav a[href=\"#products\"]').textContent.trim() === '产品'"));

/* 7 主题 */
await evalJs("document.querySelector('[data-theme-toggle]').click()");
await sleep(200);
check('主题切到 dark', await evalJs("document.documentElement.dataset.theme === 'dark'"));
await evalJs("document.querySelector('[data-theme-toggle]').click()");
await sleep(200);
check('主题切回 light', await evalJs("document.documentElement.dataset.theme === 'light'"));

/* 8 版本号一致性 */
check('页面版本号唯一', await evalJs("new Set([...document.querySelectorAll('[data-release=\"tag\"]')].map(e => e.textContent.trim())).size === 1"));
check('表单版本号与页面一致', await evalJs("document.querySelector('[data-release-value]').value === document.querySelector('[data-release=\"tag\"]').textContent.trim()"));

console.log(results.join('\n'));
const failed = results.filter((r) => r.startsWith('FAIL')).length;
console.log(failed ? `\n${failed} 项失败` : '\n全部通过');
ws.close();
child.kill();
process.exit(failed ? 1 : 0);
