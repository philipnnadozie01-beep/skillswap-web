/* ============================================================
   SKILLSWAP · CAPA VISUAL PREMIUM v3  (cinematic.js)
   Sin librerías ni CDN: incluye un motor 3D mínimo (WebGL).
   Se autoconfigura: detecta hero, tarjetas y botones.
   ============================================================ */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches || innerWidth <= 768;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const safe = (fn) => { try { fn(); } catch (e) { console.warn('cinematic:', e); } };

  /* ===== 1. Intro (primera vez por sesión) y llegada con telón ===== */
  safe(() => {
    if (reduce) return;
    let seen = false, wipe = false;
    try { seen = sessionStorage.getItem('cx-intro') === '1'; wipe = sessionStorage.getItem('cx-wipe') === '1'; } catch (_) {}
    if (wipe) {
      try { sessionStorage.removeItem('cx-wipe'); } catch (_) {}
      const w = document.createElement('div');
      w.id = 'cx-wipe'; w.style.transform = 'scaleY(1)'; document.body.appendChild(w);
      requestAnimationFrame(() => requestAnimationFrame(() => { w.style.transform = ''; w.classList.add('cx-out'); }));
      setTimeout(() => w.remove(), 1000);
      return;
    }
    if (seen || document.querySelector('#cx-intro')) return;
    const el = document.createElement('div');
    el.id = 'cx-intro';
    el.innerHTML = '<div class="cx-p cx-p1"></div><div class="cx-p cx-p2"></div>' +
      '<div class="cx-core"><span class="cx-intro-word">Skillswap</span><span class="cx-intro-count">000</span><span class="cx-intro-bar"><i></i></span></div>';
    document.body.appendChild(el);
    try { sessionStorage.setItem('cx-intro', '1'); } catch (_) {}
    const count = el.querySelector('.cx-intro-count'), fill = el.querySelector('.cx-intro-bar i');
    const t0 = performance.now(), dur = 1200;
    (function tick(t) {
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      count.textContent = String(Math.round(e * 100)).padStart(3, '0');
      fill.style.transform = `scaleX(${e})`;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    setTimeout(() => el.classList.add('cx-hide'), dur + 150);
    setTimeout(() => el.remove(), dur + 1500);
  });

  /* ===== 2. Progreso de scroll + cabecera inteligente ===== */
  safe(() => {
    const bar = document.createElement('div');
    bar.id = 'cx-progress'; document.body.appendChild(bar);
    const header = document.querySelector('header');
    let last = scrollY, ticking = false;
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      if (header) {
        header.classList.toggle('cx-glass', scrollY > 20);
        header.classList.toggle('cx-hidden', scrollY > last && scrollY > 200);
      }
      last = scrollY; ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  });

  /* ===== 3. Hero: titular por máscara + escena 3D + banda ===== */
  safe(() => {
    const hero = document.querySelector('.hero, #inicio, main > section:first-of-type, section');
    if (!hero) return;
    const isHome = !!document.querySelector('.hero, #inicio') || /(^|\/)(index\.html)?$/.test(location.pathname);
    hero.classList.add('cx-hero');
    if (isHome) {
      hero.classList.add('cx-home');
      /* todo el contenido del hero va en un único bloque: así el centrado vertical no altera su maquetación */
      if (!hero.querySelector(':scope > .cx-hero-inner')) {
        const inner = document.createElement('div');
        inner.className = 'cx-hero-inner';
        [...hero.childNodes].forEach(n => inner.appendChild(n));
        hero.appendChild(inner);
      }
    }

    const h1 = hero.querySelector('h1');
    if (h1 && isHome && !reduce && !h1.querySelector('.cx-w') && !h1.children.length) {
      const txt = h1.textContent.trim();
      h1.setAttribute('aria-label', txt);
      h1.innerHTML = txt.split(/\s+/).map((w, i) =>
        `<span class="cx-w" aria-hidden="true"><span style="animation-delay:${(0.2 + i * 0.07).toFixed(2)}s">${w}</span></span>`).join(' ');
    }
    if (!isHome) return;

    /* banda de texto (sobria) justo debajo del hero */
    const words = {
      es: ['Enseña', 'Aprende', 'Trueque', 'Comunidad', 'Habilidades'], en: ['Teach', 'Learn', 'Barter', 'Community', 'Skills'],
      fr: ['Enseigne', 'Apprends', 'Troc', 'Communauté', 'Talents'], pt: ['Ensina', 'Aprende', 'Troca', 'Comunidade', 'Talentos'],
      de: ['Lehre', 'Lerne', 'Tausch', 'Gemeinschaft', 'Talente'], it: ['Insegna', 'Impara', 'Baratto', 'Comunità', 'Talenti'],
      ar: ['علّم', 'تعلّم', 'مقايضة', 'مجتمع', 'مهارات']
    };
    const list = words[(document.documentElement.lang || 'es').slice(0, 2).toLowerCase()] || words.es;
    const run = [...list, ...list].map(w => `<span>${w}</span><span>●</span>`).join('');
    const mq = document.createElement('div');
    mq.className = 'cx-marquee'; mq.setAttribute('aria-hidden', 'true');
    mq.innerHTML = `<div class="cx-marquee-track" dir="ltr">${run}${run}</div>`;
    hero.insertAdjacentElement('afterend', mq);

    initScene(hero);
  });

  /* ===== Motor 3D mínimo (WebGL): piezas mates azul / blanco / marino ===== */
  function initScene(hero) {
    const cv = document.createElement('canvas');
    cv.id = 'cx-gl'; cv.setAttribute('aria-hidden', 'true');
    hero.prepend(cv);
    const gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) { cv.remove(); return; }

    /* --- matemáticas (matrices 4x4 en columnas) --- */
    const M = {
      id: () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],
      mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k*4+r] * b[c*4+k]; o[c*4+r] = s; } return o; },
      tr(x, y, z) { const m = M.id(); m[12] = x; m[13] = y; m[14] = z; return m; },
      sc(s) { const m = M.id(); m[0] = m[5] = m[10] = s; return m; },
      rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; },
      ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; },
      rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; },
      persp(f, asp, n, fa) { const t = 1 / Math.tan(f / 2); return [t/asp,0,0,0, 0,t,0,0, 0,0,(fa+n)/(n-fa),-1, 0,0,2*fa*n/(n-fa),0]; },
      n3: (m) => [m[0],m[1],m[2], m[4],m[5],m[6], m[8],m[9],m[10]]
    };

    /* --- geometría por revolución (tubo con borde redondeado y hueco) --- */
    const SEG = touch ? 40 : 64;
    function lathe(P) {
      const v = [], idx = [], row = SEG + 1;
      P.forEach(p => { for (let j = 0; j <= SEG; j++) { const t = j / SEG * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        v.push(p.r * c, p.r * s, p.z, p.nr * c, p.nr * s, p.nz, p.ao); } });
      for (let i = 0; i < P.length - 1; i++) { if (P[i + 1].brk) continue;
        for (let j = 0; j < SEG; j++) { const a = i * row + j, b = a + 1, c = (i + 1) * row + j, d = c + 1; idx.push(a, c, b, b, c, d); } }
      return { v: new Float32Array(v), i: new Uint16Array(idx) };
    }
    const R = 0.5, L = 1.0, RI = 0.31, BV = 0.075, B2 = 0.035, DEP = 0.5;
    const arm = []; const add = (r, z, nr, nz, ao, brk) => arm.push({ r, z, nr, nz, ao, brk: !!brk });
    add(R, 0, 1, 0, 1); add(R, L - BV, 1, 0, 1);
    for (let i = 1; i <= 7; i++) { const t = i / 7 * Math.PI / 2; add(R - BV + BV * Math.cos(t), L - BV + BV * Math.sin(t), Math.cos(t), Math.sin(t), 1); }
    add(RI + B2, L, 0, 1, 1);
    for (let i = 1; i <= 5; i++) { const f = Math.PI / 2 + i / 5 * Math.PI / 2; add(RI + B2 + B2 * Math.cos(f), L - B2 + B2 * Math.sin(f), Math.cos(f), Math.sin(f), 0.92); }
    add(RI, L - DEP, -1, 0, 0.16); add(RI, L - DEP, 0, 1, 0.1, true); add(0, L - DEP, 0, 1, 0.08);
    const ball = []; for (let i = 0; i <= 28; i++) { const t = -Math.PI / 2 + i / 28 * Math.PI; ball.push({ r: Math.max(R * Math.cos(t), 0), z: R * Math.sin(t), nr: Math.cos(t), nz: Math.sin(t), ao: 1 }); }

    const buf = (g) => { const vb = gl.createBuffer(), ib = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g.v, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW);
      return { vb, ib, n: g.i.length }; };
    const ARM = buf(lathe(arm)), BALL = buf(lathe(ball));

    /* --- shaders: luz de estudio suave sobre material mate --- */
    const VS = `attribute vec3 aPos; attribute vec3 aNor; attribute float aAO;
      uniform mat4 uModel; uniform mat4 uVP; uniform mat3 uNM;
      varying vec3 vN; varying vec3 vW; varying float vAO;
      void main(){ vec4 w = uModel * vec4(aPos,1.0); vW = w.xyz; vN = uNM * aNor; vAO = aAO; gl_Position = uVP * w; }`;
    const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      varying vec3 vN; varying vec3 vW; varying float vAO;
      uniform vec3 uCol; uniform vec3 uCam; uniform vec3 uFog;
      void main(){
        vec3 N = normalize(vN); vec3 V = normalize(uCam - vW);
        vec3 Lk = normalize(vec3(-0.55, 0.85, 0.75));
        vec3 Lf = normalize(vec3(0.95, 0.15, 0.35));
        float dk = clamp((dot(N,Lk) + 0.4) / 1.4, 0.0, 1.0);
        float df = clamp((dot(N,Lf) + 0.25) / 1.25, 0.0, 1.0);
        vec3 sky = vec3(0.50, 0.68, 0.92); vec3 gnd = vec3(0.025, 0.06, 0.12);
        vec3 amb = mix(gnd, sky, N.y * 0.5 + 0.5);
        float fres = pow(1.0 - max(dot(N,V), 0.0), 3.0);
        vec3 H = normalize(Lk + V);
        float spec = pow(max(dot(N,H), 0.0), 36.0);
        vec3 c = uCol * (amb * 0.62 + vec3(1.0, 0.97, 0.92) * dk * 0.95 + vec3(0.32, 0.52, 0.95) * df * 0.38);
        c += vec3(0.55, 0.78, 1.0) * fres * 0.20 + vec3(1.0) * spec * 0.16;
        c *= vAO;
        float d = length(uCam - vW);
        c = mix(c, uFog, clamp((d - 13.5) * 0.085, 0.0, 0.8));
        c = c / (1.0 + c * 0.30);
        c = pow(c, vec3(1.0 / 2.2));
        gl_FragColor = vec4(c, 1.0);
      }`;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    let prog;
    try {
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { console.warn('cinematic 3D:', e); cv.remove(); return; }
    gl.useProgram(prog);
    const loc = (n) => gl.getUniformLocation(prog, n), at = (n) => gl.getAttribLocation(prog, n);
    const U = { model: loc('uModel'), vp: loc('uVP'), nm: loc('uNM'), col: loc('uCol'), cam: loc('uCam'), fog: loc('uFog') };
    const A = { pos: at('aPos'), nor: at('aNor'), ao: at('aAO') };
    gl.enable(gl.DEPTH_TEST);
    gl.uniform3f(U.fog, 0.012, 0.045, 0.095);
    const bind = (m) => { gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
      gl.enableVertexAttribArray(A.pos); gl.vertexAttribPointer(A.pos, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(A.nor); gl.vertexAttribPointer(A.nor, 3, gl.FLOAT, false, 28, 12);
      gl.enableVertexAttribArray(A.ao); gl.vertexAttribPointer(A.ao, 1, gl.FLOAT, false, 28, 24); };

    /* --- piezas: posición (fracción de pantalla), profundidad, escala, color, tipo --- */
    const COL = [[0.030, 0.300, 0.720], [0.80, 0.86, 0.93], [0.020, 0.075, 0.150]];     /* azul marca · blanco hielo · marino */
    const AX = { px: M.ry(Math.PI / 2), nx: M.ry(-Math.PI / 2), py: M.rx(-Math.PI / 2), ny: M.rx(Math.PI / 2), pz: M.id(), nz: M.ry(Math.PI) };
    const TYPE = { T: ['px', 'nx', 'py'], C: ['px', 'py', 'pz'], X: ['px', 'nx', 'py', 'ny'], S: ['px', 'nx'] };
    const LAYOUT = [
      [0.80, 0.22, 0.0, 1.38, 0, 'T'], [0.52, -0.58, 1.4, 1.15, 1, 'C'], [0.96, -0.28, -2.0, 1.1, 2, 'X'],
      [0.30, 0.86, -1.2, 0.95, 0, 'C'], [-0.88, 0.62, -2.6, 0.9, 1, 'T'], [-0.92, -0.62, -1.4, 1.2, 0, 'T'],
      [0.12, -0.98, -2.2, 0.95, 2, 'C'], [1.06, 0.80, -1.2, 0.85, 1, 'X'], [-0.45, 0.98, -3.0, 0.8, 0, 'X']
    ];
    let seed = 11; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pieces = LAYOUT.slice(0, touch ? 6 : LAYOUT.length).map(([fx, fy, z, s, c, t]) => ({
      fx, fy, z, s, c, dirs: TYPE[t], r: [rnd() * 6, rnd() * 6, rnd() * 6], v: [(rnd() - .5) * .22, (rnd() - .5) * .22, (rnd() - .5) * .16], ph: rnd() * 6.28
    }));

    /* --- tamaño, ratón, scroll --- */
    let W = 0, H = 0, dpr = 1, asp = 1.6, mx = 0, my = 0, cx = 0, cy = 0, sy = 0, lastSy = scrollY, spin = 0;
    const camZ = 14, FOV = 32 * Math.PI / 180, halfH = camZ * Math.tan(FOV / 2);
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.75);
      W = Math.max(1, Math.round(cv.clientWidth * dpr)); H = Math.max(1, Math.round(cv.clientHeight * dpr));
      cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); asp = W / H;
    };
    resize(); new ResizeObserver(resize).observe(hero);
    if (!touch) hero.addEventListener('mousemove', (e) => { const r = hero.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; }, { passive: true });

    let running = true, t0 = performance.now(), prev = t0;
    new IntersectionObserver(([e]) => { running = e.isIntersecting && !document.hidden; if (running) { prev = performance.now(); loop(prev); } }).observe(hero);
    document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { prev = performance.now(); loop(prev); } });

    function frame(now) {
      const dt = Math.min((now - prev) / 1000, 0.05); prev = now; const time = (now - t0) / 1000;
      cx += (mx * -1.1 - cx) * 0.05; cy += (my * 0.7 - cy) * 0.05;
      const dS = scrollY - lastSy; lastSy = scrollY; spin += dS * 0.004; sy += (scrollY - sy) * 0.08;
      const halfW = halfH * asp, k = Math.min(1, Math.max(0.55, asp / 1.6));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const vp = M.mul(M.persp(FOV, asp, 0.1, 60), M.tr(-cx, -cy, -camZ));
      gl.uniformMatrix4fv(U.vp, false, vp); gl.uniform3f(U.cam, cx, cy, camZ);

      const draws = pieces.map(p => {
        for (let i = 0; i < 3; i++) p.r[i] += p.v[i] * dt * (reduce ? 0 : 1);
        const depth = 1 + p.z * 0.05;
        const x = p.fx * halfW * depth, y = p.fy * halfH * depth + Math.sin(time * 0.6 + p.ph) * 0.16 * p.s + sy * 0.0042 * (1 + p.z * 0.06);
        const rot = M.mul(M.mul(M.rx(p.r[0] + spin * 0.6), M.ry(p.r[1] + spin)), M.rz(p.r[2]));
        return { p, model: M.mul(M.mul(M.tr(x + cx * 0.25 * p.z, y, p.z), rot), M.sc(p.s * k)), rot };
      });
      bind(BALL);
      draws.forEach(({ p, model, rot }) => { gl.uniformMatrix4fv(U.model, false, model); gl.uniformMatrix3fv(U.nm, false, M.n3(rot)); gl.uniform3fv(U.col, COL[p.c]); gl.drawElements(gl.TRIANGLES, BALL.n, gl.UNSIGNED_SHORT, 0); });
      bind(ARM);
      draws.forEach(({ p, model, rot }) => { gl.uniform3fv(U.col, COL[p.c]);
        p.dirs.forEach(d => { gl.uniformMatrix4fv(U.model, false, M.mul(model, AX[d])); gl.uniformMatrix3fv(U.nm, false, M.n3(M.mul(rot, AX[d]))); gl.drawElements(gl.TRIANGLES, ARM.n, gl.UNSIGNED_SHORT, 0); }); });
    }
    function loop(now) { if (!running) return; frame(now); if (!reduce) requestAnimationFrame(loop); }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); running = false; });
    requestAnimationFrame(loop);
  }

  /* ===== 4. Revelado sobrio al hacer scroll ===== */
  safe(() => {
    if (reduce || !('IntersectionObserver' in window)) return;
    const targets = $$('section > *, .card, .skill-card, .cards-container > *, article, footer > *')
      .filter(el => !el.closest('header') && !el.closest('.cx-hero') && !el.classList.contains('cx-reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('cx-in'); io.unobserve(e.target); } });
    }, { threshold: .1, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(el => {
      const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
      el.style.setProperty('--cx-delay', Math.min(sib, 8) * 0.08 + 's');
      el.classList.add('cx-reveal'); io.observe(el);
    });
    setTimeout(() => $$('.cx-reveal:not(.cx-in)').forEach(el => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('cx-in'); }), 4000);
  });

  /* ===== 5. Tarjetas: elevación + inclinación mínima ===== */
  safe(() => {
    if (touch || reduce) return;
    const attach = (card) => {
      if (card.classList.contains('cx-tilt')) return;
      card.classList.add('cx-tilt');
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', ((px - .5) * 5).toFixed(2) + 'deg'); card.style.setProperty('--rx', ((.5 - py) * 5).toFixed(2) + 'deg');
        card.style.setProperty('--gx', (px * 100) + '%'); card.style.setProperty('--gy', (py * 100) + '%');
      });
      card.addEventListener('mouseleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    };
    const scan = () => $$('.card, .skill-card, .cards-container > li, .cards-container > div, .skill-people-item').forEach(attach);
    scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  });

  /* ===== 6. Botones magnéticos (sutil) ===== */
  safe(() => {
    if (touch || reduce) return;
    $$('.btn, .search-btn, button[type="submit"], a.button, .cta, .hero a').forEach(b => {
      b.classList.add('cx-magnetic');
      b.addEventListener('mousemove', (e) => { const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .16}px, ${(e.clientY - r.top - r.height / 2) * .22}px)`; });
      b.addEventListener('mouseleave', () => { b.style.transform = ''; });
    });
  });

  /* ===== 7. Transición entre páginas: telón marino ===== */
  safe(() => {
    if (reduce) return;
    const w = document.createElement('div'); w.id = 'cx-wipe'; document.body.appendChild(w);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault();
      try { sessionStorage.setItem('cx-wipe', '1'); } catch (_) {}
      w.classList.add('cx-go');
      setTimeout(() => { location.href = a.href; }, 480);
    });
    addEventListener('pageshow', (e) => { if (e.persisted) w.classList.remove('cx-go'); });
  });

  /* ===== 8. Cursor discreto ===== */
  safe(() => {
    if (touch || reduce) return;
    const ring = document.createElement('div'), dot = document.createElement('div');
    ring.id = 'cx-ring'; dot.id = 'cx-dot'; document.body.append(ring, dot);
    let rx = 0, ry = 0, tx = 0, ty = 0;
    addEventListener('mousemove', (e) => {
      tx = e.clientX; ty = e.clientY; dot.style.transform = `translate3d(${tx}px,${ty}px,0)`;
      ring.classList.add('cx-on'); dot.classList.add('cx-on');
      ring.classList.toggle('cx-big', !!e.target.closest('a, button, input, select, textarea, label, .cx-tilt, [role="button"]'));
    }, { passive: true });
    document.addEventListener('mouseleave', () => { ring.classList.remove('cx-on'); dot.classList.remove('cx-on'); });
    (function loop() { rx += (tx - rx) * .17; ry += (ty - ry) * .17; ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; requestAnimationFrame(loop); })();
  });

  /* ===== 9. Títulos que se iluminan palabra a palabra al hacer scroll ===== */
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
    const run = () => { tick = false;
      data.forEach(({ h, ws }) => { if (!h.isConnected) return;
        const p = Math.min(Math.max((innerHeight * .92 - h.getBoundingClientRect().top) / (innerHeight * .45), 0), 1);
        ws.forEach((s, i) => { s.style.opacity = (.22 + .78 * Math.min(Math.max(p * ws.length - i, 0), 1)).toFixed(2); }); }); };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    addEventListener('resize', run); run();
  });
})();