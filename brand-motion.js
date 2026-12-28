/* ============================================================
   SKILLSWAP · MOVIMIENTO DE MARCA  (brand-motion.js)
   No toca Firebase ni tu lógica. Se carga con defer DESPUÉS de cinematic.js.
   ============================================================ */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth <= 768;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const safe = (fn) => { try { fn(); } catch (e) { console.warn('brand-motion:', e); } };
  const TURQ = '40,184,165', YELL = '244,185,66';

  /* Piezas gráficas reutilizables: window.SkillswapBrand.sprout() / .loader() */
  const SPROUT = '<svg viewBox="0 0 24 26" width="34" height="38" aria-hidden="true">' +
    '<path pathLength="1" d="M12 24V10" style="--d:.0s"/>' +
    '<path pathLength="1" d="M12 15c0-4.5 3-7 7.5-7 0 4.5-3 7-7.5 7z" style="--d:.5s"/>' +
    '<path pathLength="1" d="M12 19c0-3.5-2.4-5.5-6-5.5 0 3.5 2.4 5.5 6 5.5z" style="--d:.8s"/>' +
    '<circle class="bm-bud" cx="12" cy="6" r="2"/></svg>';
  const LOADER = '<span class="bm-loader" role="status" aria-label="Cargando"><svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M4 10a8 8 0 0113.7-4.7L20 7.5M20 4v3.5h-3.5"/><path d="M20 14a8 8 0 01-13.7 4.7L4 16.5M4 20v-3.5h3.5"/></svg></span>';
  window.SkillswapBrand = { sprout: () => '<span class="bm-sprout">' + SPROUT + '</span>', loader: () => LOADER };

  /* 1. Marca animada en la pantalla de entrada (solo si cinematic.js la ha creado) */
  safe(() => {
    const core = $('#cx-intro .cx-core');
    if (!core) return;
    core.insertAdjacentHTML('afterbegin',
      '<svg class="bm-mark" viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle class="bm-disc" cx="12" cy="12" r="12"/>' +
      '<circle class="bm-orbit" cx="12" cy="12" r="14"/>' +
      '<g class="bm-arrows">' +
      '<path d="M7 7h7.5L13 5.5 14.2 4.3 17.9 8 14.2 11.7 13 10.5 14.5 9H7a2.2 2.2 0 000 4.4h1.5v1.6H7a3.8 3.8 0 010-7.6z"/>' +
      '<path d="M17 17H9.5L11 18.5 9.8 19.7 6.1 16 9.8 12.3 11 13.5 9.5 15H17a2.2 2.2 0 000-4.4h-1.5V9.4H17a3.8 3.8 0 010 7.6z"/></g>' +
      '<circle class="bm-dot" cx="12" cy="-2" r="1.1"/></svg>');
  });

  /* 2. Red de nodos que se conectan (portada, Explorar, Mi perfil) */
  safe(() => {
    const host = $('.cx-hero.cx-home') || $('.ex-hero') || $('.pf-hero');
    if (!host) return;
    host.id = host.id || 'bm-host';
    const cv = document.createElement('canvas');
    cv.id = 'bm-net'; cv.setAttribute('aria-hidden', 'true');
    host.prepend(cv);
    const ctx = cv.getContext('2d');
    if (!ctx) { cv.remove(); return; }

    let w = 0, h = 0, dpr = 1, nodes = [], raf = 0, visible = true;
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = host.clientWidth; h = host.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(14, Math.min(small ? 26 : 56, Math.round(w * h / 17000)));
      nodes = Array.from({ length: n }, (_, i) => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - .5) * .22, vy: (Math.random() - .5) * .22,
        r: i % 7 === 0 ? 3.2 : 2, y_: i % 7 === 0
      }));
      draw(0);
    };
    const LINK = () => (small ? 110 : 150);
    const draw = (step) => {
      ctx.clearRect(0, 0, w, h);
      const L = LINK();
      for (const p of nodes) {
        if (step) {
          p.x += p.vx * step; p.y += p.vy * step;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < L) {
            ctx.strokeStyle = 'rgba(' + TURQ + ',' + (0.38 * (1 - d / L)).toFixed(3) + ')';
            ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (const p of nodes) {
        ctx.fillStyle = p.y_ ? 'rgba(' + YELL + ',.95)' : 'rgba(' + TURQ + ',.85)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
    };
    let last = 0;
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      const step = Math.min((t - last) / 16.7, 3); last = t;
      draw(step);
    };
    resize();
    if (!reduce) {
      raf = requestAnimationFrame(loop);
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(host);
      document.addEventListener('visibilitychange', () => { visible = !document.hidden; });
    }
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 200); });
  });

  /* 3. Separadores con línea conectada y brote (solo portada y "Sobre nosotros") */
  safe(() => {
    if (!/(^|\/)(index\.html|sobre-nosotros\.html)?$/.test(location.pathname)) return;
    const secs = $$('main > section').filter(s => !s.classList.contains('cx-hero'));
    secs.slice(0, -1).forEach(sec => {
      const d = document.createElement('div');
      d.className = 'bm-divider'; d.setAttribute('aria-hidden', 'true');
      d.innerHTML =
        '<svg viewBox="0 0 560 44" preserveAspectRatio="xMidYMid meet">' +
        '<path class="bm-line" pathLength="1" d="M8 22H236"/>' +
        '<path class="bm-line" pathLength="1" d="M324 22H552"/>' +
        '<circle class="bm-node" cx="8" cy="22" r="4" style="--d:.2s"/>' +
        '<circle class="bm-node y" cx="552" cy="22" r="4" style="--d:1.1s"/>' +
        '<g class="bm-sprout" transform="translate(262 2)">' + SPROUT + '</g></svg>';
      sec.insertAdjacentElement('afterend', d);
    });
  });

  /* 4. Todo lo que tenga la marca de "crecer" se anima al entrar en pantalla */
  safe(() => {
    const els = $$('.bm-divider, [data-bm-grow]');
    if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('bm-in')); return; }
    const io = new IntersectionObserver((es) => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('bm-in'); io.unobserve(e.target); }
    }), { threshold: .4 });
    els.forEach(e => io.observe(e));
  });
})();