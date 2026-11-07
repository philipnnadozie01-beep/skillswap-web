/* ============================================================
   SKILLSWAP · CAPA CINEMÁTICA  (cinematic.js)
   Sin librerías. Se autoconfigura: detecta hero, tarjetas y botones.
   ============================================================ */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches || innerWidth <= 768;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const safe = (fn) => { try { fn(); } catch (e) { console.warn('cinematic:', e); } };

  /* 1. Intro: telón doble + contador (solo la primera vez por sesión) */
  safe(() => {
    if (reduce) return;
    let seen = false, wipe = false;
    try { seen = sessionStorage.getItem('cx-intro') === '1'; wipe = sessionStorage.getItem('cx-wipe') === '1'; } catch (_) {}
    if (wipe) {                         /* llegada desde otra página: el telón de color se retira */
      try { sessionStorage.removeItem('cx-wipe'); } catch (_) {}
      const w = document.createElement('div');
      w.id = 'cx-wipe'; w.style.transform = 'scaleY(1)'; document.body.appendChild(w);
      requestAnimationFrame(() => requestAnimationFrame(() => { w.style.transform = ''; w.classList.add('cx-out'); }));
      setTimeout(() => w.remove(), 900);
      return;
    }
    if (seen || document.querySelector('#cx-intro')) return;
    const el = document.createElement('div');
    el.id = 'cx-intro';
    el.innerHTML = '<div class="cx-p cx-p1"></div><div class="cx-p cx-p2"></div>' +
      '<div class="cx-core"><span class="cx-intro-word">Skillswap</span>' +
      '<span class="cx-intro-count">000</span><span class="cx-intro-bar"><i></i></span></div>';
    document.body.appendChild(el);
    try { sessionStorage.setItem('cx-intro', '1'); } catch (_) {}
    const count = el.querySelector('.cx-intro-count'), fill = el.querySelector('.cx-intro-bar i');
    const t0 = performance.now(), dur = 1300;
    (function tick(t) {
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      count.textContent = String(Math.round(e * 100)).padStart(3, '0');
      fill.style.transform = `scaleX(${e})`;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    setTimeout(() => el.classList.add('cx-hide'), dur + 150);
    setTimeout(() => el.remove(), dur + 1400);
  });

  /* 2. Barra de progreso + cabecera inteligente */
  safe(() => {
    const bar = document.createElement('div');
    bar.id = 'cx-progress';
    document.body.appendChild(bar);
    const header = document.querySelector('header');
    let last = scrollY, ticking = false;
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      if (header) {
        header.classList.toggle('cx-glass', scrollY > 20);
        const down = scrollY > last && scrollY > 200;
        header.classList.toggle('cx-hidden', down);
      }
      last = scrollY; ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  });

  /* 3. Foco de luz que sigue al cursor */
  safe(() => {
    if (touch || reduce) return;
    const spot = document.createElement('div');
    spot.id = 'cx-spot';
    document.body.appendChild(spot);
    let x = 0, y = 0, tx = 0, ty = 0;
    addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; spot.classList.add('cx-on'); }, { passive: true });
    document.addEventListener('mouseleave', () => spot.classList.remove('cx-on'));
    (function loop() {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      spot.style.transform = `translate3d(${x}px,${y}px,0)`;
      requestAnimationFrame(loop);
    })();
  });

  /* 4. Hero: titular por palabras + partículas conectadas */
  safe(() => {
    const hero = document.querySelector('.hero, #inicio, main > section:first-of-type, section');
    if (!hero) return;
    const h1 = hero.querySelector('h1');
    if (h1) h1.style.setProperty('--cx-title', getComputedStyle(h1).color); /* leer ANTES de añadir la clase */
    hero.classList.add('cx-hero');
    const isHome = !!document.querySelector('.hero, #inicio') || /(^|\/)(index\.html)?$/.test(location.pathname);
    if (isHome) hero.classList.add('cx-home');
    if (h1 && !reduce && !h1.querySelector('.cx-word') && !h1.children.length) {
      const words = h1.textContent.trim().split(/\s+/);
      h1.setAttribute('aria-label', h1.textContent.trim());
      h1.innerHTML = words.map((w, i) =>
        `<span class="cx-word" aria-hidden="true" style="animation-delay:${0.25 + i * 0.08}s">${w}</span>`).join(' ');
    }

    if (isHome && !reduce) {
      const orbit = document.createElement('div');
      orbit.className = 'cx-orbit'; orbit.setAttribute('aria-hidden', 'true');
      orbit.innerHTML = '<div class="cx-scene"><div class="cx-ring3d"></div><div class="cx-ring3d"></div><div class="cx-ring3d"></div><div class="cx-ring3d"></div><div class="cx-core3d"></div></div>';
      hero.appendChild(orbit);
      const big = document.createElement('div');
      big.className = 'cx-bigword'; big.setAttribute('aria-hidden', 'true'); big.textContent = 'SKILLSWAP';
      hero.appendChild(big);
      if (!touch) hero.addEventListener('mousemove', (e) => {
        const r = hero.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        orbit.firstChild.style.setProperty('--oy', (px * 36).toFixed(1) + 'deg');
        orbit.firstChild.style.setProperty('--ox', (-6 - py * 26).toFixed(1) + 'deg');
      }, { passive: true });
      addEventListener('scroll', () => big.style.setProperty('--bx', (-Math.min(scrollY, 1200) * .25).toFixed(1) + 'px'), { passive: true });

      /* banda de texto infinita justo después del hero */
      const words = {
        es: ['Enseña', 'Aprende', 'Trueque', 'Comunidad', 'Habilidades'],
        en: ['Teach', 'Learn', 'Barter', 'Community', 'Skills'],
        fr: ['Enseigne', 'Apprends', 'Troc', 'Communauté', 'Talents'],
        pt: ['Ensina', 'Aprende', 'Troca', 'Comunidade', 'Talentos'],
        de: ['Lehre', 'Lerne', 'Tausch', 'Gemeinschaft', 'Talente'],
        it: ['Insegna', 'Impara', 'Baratto', 'Comunità', 'Talenti'],
        ar: ['علّم', 'تعلّم', 'مقايضة', 'مجتمع', 'مهارات']
      };
      const lang = (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();
      const list = words[lang] || words.es;
      const run = [...list, ...list, ...list].map(w => `<span>${w}</span><span>✦</span>`).join('');
      const mq = document.createElement('div');
      mq.className = 'cx-marquee'; mq.setAttribute('aria-hidden', 'true');
      mq.innerHTML = `<div class="cx-marquee-track" dir="ltr">${run}${run}</div>`;
      hero.insertAdjacentElement('afterend', mq);
    }

    if (reduce) return;
    const cv = document.createElement('canvas');
    cv.id = 'cx-canvas';
    hero.prepend(cv);
    const ctx = cv.getContext('2d');
    const css = getComputedStyle(document.documentElement);
    const c1 = css.getPropertyValue('--cx-accent').trim() || '#7c5cff';
    const c2 = css.getPropertyValue('--cx-accent-2').trim() || '#ff2d95';
    let w, h, dpr, pts = [], mouse = { x: -999, y: -999 }, running = true;

    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(touch ? 28 : 70, Math.floor(w * h / 18000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35,
        r: Math.random() * 1.8 + .6, c: Math.random() > .7 ? c2 : c1
      }));
    };
    resize();
    addEventListener('resize', resize);
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    }, { passive: true });
    hero.addEventListener('mouseleave', () => { mouse.x = mouse.y = -999; });
    new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) draw(); }).observe(hero);

    function draw() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 120) { p.x += dx / d * 1.2; p.y += dy / d * 1.2; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = p.c; ctx.globalAlpha = .85; ctx.fill();
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 130) {
          ctx.globalAlpha = (1 - d / 130) * .35; ctx.strokeStyle = a.c; ctx.lineWidth = .7;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    }
    draw();

    /* Parallax suave del contenido del hero */
    if (!touch) addEventListener('scroll', () => {
      const y = Math.min(scrollY, innerHeight);
      hero.style.setProperty('--py', y * .12 + 'px');
      $$(':scope > *:not(#cx-canvas):not(.cx-orbit):not(.cx-bigword)', hero).forEach((el, i) => { el.style.transform = `translate3d(0,${y * (.05 + i * .02)}px,0)`; el.style.opacity = Math.max(0, 1 - y / (innerHeight * 1.1)); });
    }, { passive: true });
  });

  /* 5. Revelado escalonado al hacer scroll */
  safe(() => {
    const targets = $$('section > *, .card, .skill-card, .cards-container > *, article, footer > *')
      .filter(el => !el.closest('header') && !el.closest('.cx-hero') && !el.classList.contains('cx-reveal'));
    if (reduce || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('cx-in'); io.unobserve(e.target); } });
    }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(el => {
      const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
      el.style.setProperty('--cx-delay', Math.min(sib, 8) * 0.07 + 's');
      el.classList.add('cx-reveal'); io.observe(el);
    });
    /* seguridad: si algo no se revela en 4s, se muestra */
    setTimeout(() => $$('.cx-reveal:not(.cx-in)').forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight) el.classList.add('cx-in'); }), 4000);
  });

  /* 6. Tarjetas 3D (inclinación + brillo) */
  safe(() => {
    if (touch || reduce) return;
    const attach = (card) => {
      if (card.classList.contains('cx-tilt')) return;
      card.classList.add('cx-tilt');
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', ((px - .5) * 12).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((.5 - py) * 12).toFixed(2) + 'deg');
        card.style.setProperty('--gx', (px * 100) + '%'); card.style.setProperty('--gy', (py * 100) + '%');
      });
      card.addEventListener('mouseleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    };
    const scan = () => $$('.card, .skill-card, .cards-container > li, .cards-container > div, .skill-people-item').forEach(attach);
    scan();
    /* Las tarjetas de Explorar se crean con JS después: las vigilamos */
    new MutationObserver(() => scan()).observe(document.body, { childList: true, subtree: true });
  });

  /* 7. Botones magnéticos */
  safe(() => {
    if (touch || reduce) return;
    $$('.btn, .search-btn, button[type="submit"], a.button, .cta, .hero a').forEach(b => {
      b.classList.add('cx-magnetic');
      b.addEventListener('mousemove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`;
      });
      b.addEventListener('mouseleave', () => { b.style.transform = ''; });
    });
  });

  /* 8. Transición entre páginas internas: telón de color */
  safe(() => {
    if (reduce) return;
    const w = document.createElement('div');
    w.id = 'cx-wipe'; document.body.appendChild(w);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault();
      try { sessionStorage.setItem('cx-wipe', '1'); } catch (_) {}
      w.classList.add('cx-go');
      setTimeout(() => { location.href = a.href; }, 450);
    });
    addEventListener('pageshow', (e) => { if (e.persisted) w.classList.remove('cx-go'); });
  });

  /* 9. Cursor propio (anillo + punto) */
  safe(() => {
    if (touch || reduce) return;
    const ring = document.createElement('div'), dot = document.createElement('div');
    ring.id = 'cx-ring'; dot.id = 'cx-dot';
    document.body.append(ring, dot);
    let rx = 0, ry = 0, tx = 0, ty = 0;
    addEventListener('mousemove', (e) => {
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = `translate3d(${tx}px,${ty}px,0)`;
      ring.classList.add('cx-on'); dot.classList.add('cx-on');
      ring.classList.toggle('cx-big', !!e.target.closest('a, button, input, select, textarea, label, .cx-tilt, [role="button"]'));
    }, { passive: true });
    document.addEventListener('mouseleave', () => { ring.classList.remove('cx-on'); dot.classList.remove('cx-on'); });
    (function loop() {
      rx += (tx - rx) * .16; ry += (ty - ry) * .16;
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      requestAnimationFrame(loop);
    })();
  });

  /* 10. Títulos que se iluminan palabra a palabra con el scroll */
  safe(() => {
    if (reduce) return;
    const heads = $$('section h2').filter(h => !h.closest('.cx-hero') && !h.children.length && h.textContent.trim().split(/\s+/).length > 1);
    if (!heads.length) return;
    const data = heads.map(h => {
      h.setAttribute('aria-label', h.textContent.trim());
      h.innerHTML = h.textContent.trim().split(/\s+/).map(w => `<span class="cx-sw" aria-hidden="true">${w}</span>`).join(' ');
      return { h, ws: [...h.children] };
    });
    let tick = false;
    const run = () => {
      tick = false;
      data.forEach(({ h, ws }) => {
        if (!h.isConnected) return;
        const r = h.getBoundingClientRect();
        const p = Math.min(Math.max((innerHeight * .92 - r.top) / (innerHeight * .45), 0), 1);
        ws.forEach((s, i) => { s.style.opacity = (.18 + .82 * Math.min(Math.max(p * ws.length - i, 0), 1)).toFixed(2); });
      });
    };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    addEventListener('resize', run); run();
  });
})();