/* ==========================================================================
   MC5lan.github.io — 交互层
   原生 JS，零依赖。所有效果都在 prefers-reduced-motion 下自动降级，
   脚本出错时页面依然完整可读、可点、可复制。
   ========================================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  /* ---------- 主题 -------------------------------------------------------- */
  const KEY = 'mc5lan:theme';
  const toggle = document.querySelector('[data-theme-toggle]');
  const isDark = () => (root.dataset.theme
    ? root.dataset.theme === 'dark'
    : darkQuery.matches);

  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;
  } catch (_) { /* 隐私模式 */ }

  const syncTheme = () => {
    if (!toggle) return;
    toggle.setAttribute('aria-pressed', String(isDark()));
    toggle.setAttribute('aria-label', isDark() ? '切到浅色' : '切到深色');
    const label = toggle.querySelector('.theme-label');
    if (label) label.textContent = isDark() ? '浅色' : '深色';
  };

  toggle?.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    const commit = () => {
      root.dataset.theme = next;
      try { localStorage.setItem(KEY, next); } catch (_) { /* 忽略 */ }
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

  /* ---------- 载入动画 ---------------------------------------------------- */
  const loader = document.querySelector('.loader');
  const counter = loader?.querySelector('.loader-num');

  const finishLoad = () => {
    root.classList.add('is-ready');
    root.classList.remove('is-loading');
    if (loader) {
      loader.classList.add('out');
      setTimeout(() => loader.remove(), 1000);
    }
  };

  if (loader && !reduce.matches) {
    const t0 = performance.now();
    const DURATION = 780;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / DURATION);
      if (counter) counter.textContent = String(Math.round(p * 100)).padStart(2, '0');
      if (p < 1) requestAnimationFrame(step);
      else setTimeout(finishLoad, 140);
    };
    requestAnimationFrame(step);
  } else {
    finishLoad();
  }

  /* ---------- 进度条 + 顶栏 ----------------------------------------------- */
  const head = document.querySelector('.site-head');
  const bar = document.querySelector('.progress i');
  let lastY = window.scrollY;

  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;

    head?.classList.toggle('is-solid', y > 18);

    if (y > 260 && y > lastY) head?.classList.add('is-hidden');
    else if (y < lastY || y <= 260) head?.classList.remove('is-hidden');

    lastY = y;
  };

  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 滚动进场 ---------------------------------------------------- */
  const reveals = [...document.querySelectorAll('.reveal')];

  const markIn = (el, i = 0) => {
    el.style.transitionDelay = `${Math.min(i, 6) * 70}ms`;
    el.classList.add('in');
  };

  const inViewport = (el) => {
    const r = el.getBoundingClientRect();
    return r.top < innerHeight * 0.92 && r.bottom > 0;
  };

  if (!reduce.matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      let i = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        markIn(entry.target, i++);
        io.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });

    /* 首屏同步放行，不把可见性押在 IO 的回调时机上 */
    for (const el of reveals) {
      if (inViewport(el)) requestAnimationFrame(() => markIn(el));
      else io.observe(el);
    }
  } else {
    reveals.forEach((el) => markIn(el));
  }

  /* ---------- 侧边章节标签 ------------------------------------------------- */
  const side = document.querySelector('.side');
  const sections = [...document.querySelectorAll('[data-label]')];

  if (side && sections.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        side.textContent = entry.target.dataset.label;
        side.classList.add('is-on');
      }
    }, { rootMargin: '-45% 0px -45% 0px' });

    sections.forEach((s) => io.observe(s));
  }

  /* ---------- 自定义光标 --------------------------------------------------- */
  if (fine.matches && !reduce.matches) {
    const layer = document.createElement('div');
    layer.className = 'cursor';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<i class="cursor-ring"></i><i class="cursor-dot"></i>';
    document.body.append(layer);

    const ring = layer.querySelector('.cursor-ring');
    const dot = layer.querySelector('.cursor-dot');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    let armed = false;

    dot.style.transform = `translate3d(${mx}px,${my}px,0)`;

    addEventListener('pointermove', (e) => {
      /* 指针真的会动了才接管，避免脚本中途出错时用户没光标 */
      if (!armed) { armed = true; root.classList.add('has-cursor'); }
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
    }, { passive: true });

    const loop = () => {
      rx = lerp(rx, mx, 0.18);
      ry = lerp(ry, my, 0.18);
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    const HOT = 'a, button';
    document.addEventListener('pointerover', (e) => {
      if (e.target instanceof Element && e.target.closest(HOT)) layer.classList.add('is-hot');
    });
    document.addEventListener('pointerout', (e) => {
      if (e.target instanceof Element && e.target.closest(HOT)) layer.classList.remove('is-hot');
    });
  }

  /* ---------- 项目行：跟随光标的预览卡 -------------------------------------- */
  if (fine.matches && !reduce.matches) {
    const rows = [...document.querySelectorAll('[data-peek]')];

    if (rows.length) {
      const peek = document.createElement('div');
      peek.className = 'peek';
      peek.setAttribute('aria-hidden', 'true');
      document.body.append(peek);

      let tx = 0, ty = 0, px = 0, py = 0, primed = false;

      addEventListener('pointermove', (e) => {
        tx = e.clientX + 20;
        ty = e.clientY + 16;
        if (!primed) { px = tx; py = ty; primed = true; }
      }, { passive: true });

      const loop = () => {
        px = lerp(px, tx, 0.16);
        py = lerp(py, ty, 0.16);
        peek.style.transform = `translate3d(${px}px,${py}px,0) rotate(-3deg)`;
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);

      for (const row of rows) {
        const show = () => {
          /* 把行自己的撞色变量搬到卡片上，配色规则留在 CSS 里，
             卡片自带反相（浅底 + 压深字色），压在悬停填充上也看得见 */
          const cs = getComputedStyle(row);
          for (const prop of ['--row-color', '--row-fg']) {
            const v = cs.getPropertyValue(prop).trim();
            if (v) peek.style.setProperty(prop, v);
            else peek.style.removeProperty(prop);
          }
          peek.innerHTML = row.dataset.peek;
          peek.classList.add('is-on');
        };
        const hide = () => peek.classList.remove('is-on');

        row.addEventListener('pointerenter', show);
        row.addEventListener('pointerleave', hide);

        row.addEventListener('focus', () => {
          const r = row.getBoundingClientRect();
          tx = r.left + r.width * 0.5;
          ty = r.top - 10;
          show();
        });
        row.addEventListener('blur', hide);
      }
    }
  }

  /* ---------- 磁吸 -------------------------------------------------------- */
  if (fine.matches && !reduce.matches) {
    for (const el of document.querySelectorAll('[data-magnetic]')) {
      el.style.transition = 'transform .45s var(--ease)';

      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) * 0.3, -8, 8);
        const dy = clamp((e.clientY - (r.top + r.height / 2)) * 0.3, -8, 8);
        el.style.transform = `translate(${dx}px, ${dy}px)`;
      });

      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    }
  }
})();
