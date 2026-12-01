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
  const wide = window.matchMedia('(min-width: 900px)');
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
})();
