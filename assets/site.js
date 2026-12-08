/* ==========================================================================
   MC5lan.github.io — 交互层
   原生 JS，零依赖。公司官网站那套：固定导航的滚动态、移动端抽屉、
   主题切换、滚动进场。全部在 prefers-reduced-motion 下自动降级，
   脚本挂掉页面依然完整可读、可点、可复制。
   ========================================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  /* ---------- 主题 -------------------------------------------------------- */
  const KEY = 'mc5lan:theme';
  const toggle = document.querySelector('[data-theme-toggle]');
  const isDark = () => (root.dataset.theme
    ? root.dataset.theme === 'dark'
    : darkQuery.matches);

  const syncTheme = () => {
    if (!toggle) return;
    toggle.setAttribute('aria-pressed', String(isDark()));
    toggle.setAttribute('aria-label', isDark() ? '切换到浅色主题' : '切换到深色主题');
    toggle.setAttribute('title', isDark() ? '切换到浅色主题' : '切换到深色主题');
  };

  toggle?.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    const commit = () => {
      root.dataset.theme = next;
      try { localStorage.setItem(KEY, next); } catch (_) { /* 隐私模式 */ }
      syncTheme();
    };
    if (document.startViewTransition && !reduce.matches) {
      document.startViewTransition(commit);
    } else {
      commit();
    }
  });

  darkQuery.addEventListener?.('change', syncTheme);
  syncTheme();

  /* ---------- 顶栏滚动态 --------------------------------------------------- */
  const head = document.querySelector('[data-head]');
  let ticking = false;

  const syncHead = () => {
    head?.classList.toggle('is-solid', window.scrollY > 8);
    ticking = false;
  };

  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(syncHead);
  }, { passive: true });
  syncHead();

  /* ---------- 移动端抽屉 --------------------------------------------------- */
  const burger = document.querySelector('[data-menu-toggle]');
  const drawer = document.getElementById('mobile-menu');

  const setMenu = (open) => {
    if (!burger || !drawer) return;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    drawer.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };

  burger?.addEventListener('click', () => {
    setMenu(burger.getAttribute('aria-expanded') !== 'true');
  });

  drawer?.addEventListener('click', (e) => {
    if (e.target instanceof Element && e.target.closest('a')) setMenu(false);
  });

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && burger?.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      burger.focus();
    }
  });

  /* 桌面宽度下把抽屉收起来，免得旋转屏幕后卡住一屏 */
  const wide = window.matchMedia('(min-width: 1080px)');
  wide.addEventListener?.('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- 滚动进场 ----------------------------------------------------- */
  const reveals = [...document.querySelectorAll('.reveal')];

  const markIn = (el, i = 0) => {
    el.style.transitionDelay = `${Math.min(i, 5) * 60}ms`;
    el.classList.add('in');
  };

  const inViewport = (el) => {
    const r = el.getBoundingClientRect();
    return r.top < innerHeight * 0.94 && r.bottom > 0;
  };

  if (!reduce.matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      let i = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        markIn(entry.target, i++);
        io.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });

    /* 首屏同步放行：可见性不押在回调时机上 */
    for (const el of reveals) {
      if (inViewport(el)) requestAnimationFrame(() => markIn(el));
      else io.observe(el);
    }
  } else {
    reveals.forEach((el) => markIn(el));
  }
  /* ---------- 下载区：架构切换 + 弹窗 --------------------------------------- */
  const dlModal = document.querySelector('[data-dl-modal]');

  const setArch = (scope, arch) => {
    for (const btn of scope.querySelectorAll('[data-dl-arch]')) {
      if (btn.tagName !== 'BUTTON') continue;
      const on = btn.dataset.dlArch === arch;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
    }
    for (const group of scope.querySelectorAll('.dl-group, .dl-list--modal')) {
      group.classList.toggle('is-on', group.dataset.dlArch === arch);
    }
  };

  /* 弹窗外的架构开关与弹窗内的是两套按钮，但选中的架构要共享 */
  let arch = document.querySelector('.dl-group.is-on')?.dataset.dlArch || 'amd64';

  document.querySelectorAll('.dl-switch').forEach((sw) => {
    sw.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('button[data-dl-arch]') : null;
      if (!btn) return;
      arch = btn.dataset.dlArch;
      document.querySelectorAll('.dl-switch').forEach((s) => setArch(s.parentElement, arch));
      setArch(document, arch);
    });
  });
  setArch(document, arch);

  let lastFocus = null;

  const openDl = () => {
    if (!dlModal) return;
    lastFocus = document.activeElement;
    dlModal.hidden = false;
    document.body.style.overflow = 'hidden';
    setArch(dlModal, arch);
    /* 焦点落在卡片上，而不是第一个下载按钮：避免一开窗就带焦点环 */
    dlModal.querySelector('.dl-modal-card')?.focus();
  };

  const closeDl = () => {
    if (!dlModal || dlModal.hidden) return;
    dlModal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus instanceof HTMLElement) lastFocus.focus();
  };

  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    if (e.target.closest('[data-dl-open]')) {
      e.preventDefault();
      openDl();
    } else if (e.target.closest('[data-dl-close]')) {
      closeDl();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dlModal && !dlModal.hidden) closeDl();
  });

  /* ---------- 反馈表单：拼 issue，不发请求 ---------------------------------- */
  const form = document.querySelector('[data-fb-form]');
  const ISSUE_BASE = 'https://github.com/MC5lan/MC5lan.github.io/issues/new';

  const L = (key, fallback) => (window.MC5lanI18N ? window.MC5lanI18N.t(key) : fallback);

  if (form) {
    const titleEl = form.querySelector('[data-fb-title]');
    const bodyEl = form.querySelector('[data-fb-body]');
    const countEl = form.querySelector('[data-fb-count]');
    const msgEl = form.querySelector('[data-fb-msg]');
    const versionEl = form.querySelector('[data-release-value]');

    /* 版本号跟着页面上的 data-release="tag" 走，切换语言也不会丢 */
    const tag = document.querySelector('[data-release="tag"]')?.textContent?.trim();
    if (tag && versionEl) versionEl.value = tag;

    const syncCount = () => {
      if (countEl && bodyEl) countEl.textContent = String(bodyEl.value.length);
    };
    bodyEl?.addEventListener('input', syncCount);
    syncCount();

    const showMsg = (text, kind) => {
      if (!msgEl) return;
      msgEl.hidden = false;
      msgEl.textContent = text;
      msgEl.classList.toggle('is-ok', kind === 'ok');
      msgEl.classList.toggle('is-err', kind === 'err');
    };

    const markBad = (el, bad) => {
      el?.closest('.fb-field')?.classList.toggle('is-bad', bad);
    };

    const collect = () => {
      const data = new FormData(form);
      const kindSel = form.querySelector('[data-fb-kind]');
      const kindText = kindSel?.selectedOptions?.[0]?.textContent?.trim() || String(data.get('kind') || '');
      const head = `### ${kindText}`;
      const meta = [
        `- 版本 / Version: ${String(data.get('version') || '—').trim()}`,
        `- 联系 / Contact: ${String(data.get('contact') || '—').trim()}`,
        `- 页面语言 / Page: ${document.documentElement.dataset.lang || 'zh'}`,
        `- 浏览器 / UA: ${navigator.userAgent}`,
      ].join('\n');
      const body = [head, '', String(data.get('body') || '').trim(), '', '---', meta].join('\n');
      return { title: String(data.get('title') || '').trim(), body, kind: String(data.get('kind') || 'other') };
    };

    const issueUrl = ({ title, body, kind }) => {
      const q = new URLSearchParams({ title, body });
      const labels = { bug: 'bug', feature: 'enhancement', coop: 'question' }[kind];
      if (labels) q.set('labels', labels);
      return `${ISSUE_BASE}?${q.toString()}`;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const titleOk = Boolean(titleEl?.value.trim());
      const bodyOk = Boolean(bodyEl?.value.trim());
      markBad(titleEl, !titleOk);
      markBad(bodyEl, !bodyOk);
      if (!titleOk || !bodyOk) {
        showMsg(L('fb.msgBad', '标题和详细说明都得填。'), 'err');
        (!titleOk ? titleEl : bodyEl)?.focus();
        return;
      }
      const issue = collect();
      const win = window.open(issueUrl(issue), '_blank', 'noopener');
      if (!win) {
        showMsg(L('fb.msgOk', '已在新标签页打开 GitHub'), 'ok');
        return;
      }
      showMsg(L('fb.msgOk', '已在新标签页打开 GitHub'), 'ok');
    });

    form.querySelector('[data-fb-copy]')?.addEventListener('click', async () => {
      const issue = collect();
      const text = `${issue.title}\n\n${issue.body}`;
      try {
        await navigator.clipboard.writeText(text);
        showMsg(L('fb.msgCopied', '已复制到剪贴板。'), 'ok');
      } catch (_) {
        /* 老浏览器 / 非安全上下文：退回 textarea + execCommand */
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
        document.body.removeChild(ta);
        showMsg(ok ? L('fb.msgCopied', '已复制到剪贴板。') : L('fb.msgFail', '复制失败。'), ok ? 'ok' : 'err');
      }
    });

    /* 切换语言后把提示文字换掉，避免留着上一种语言 */
    document.addEventListener('langchange', () => {
      if (msgEl && !msgEl.hidden) msgEl.hidden = true;
      markBad(titleEl, false);
      markBad(bodyEl, false);
    });
  }
})();
