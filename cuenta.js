/* ============================================================
   SKILLSWAP · MEJORAS DE UX EN LA PÁGINA DE CUENTA (cuenta.js)
   No toca auth.js: solo observa y mejora la experiencia.
   ============================================================ */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const safe = (fn) => { try { fn(); } catch (e) { console.warn('cuenta.js:', e); } };

  /* 1. Pestañas: accesibilidad + animación al cambiar de formulario */
  safe(() => {
    const tabs = $$('.auth-tab');
    const sync = () => tabs.forEach(t => t.setAttribute('aria-selected', t.classList.contains('active') ? 'true' : 'false'));
    tabs.forEach(t => new MutationObserver(sync).observe(t, { attributes: true, attributeFilter: ['class'] }));
    sync();
    $$('.auth-form').forEach(f => {
      new MutationObserver(() => {
        if (f.style.display !== 'none') { f.classList.remove('cx-pop'); void f.offsetWidth; f.classList.add('cx-pop'); }
      }).observe(f, { attributes: true, attributeFilter: ['style'] });
    });
  });

  /* 2. Mostrar / ocultar contraseña */
  safe(() => {
    $$('.pw-toggle').forEach(btn => btn.addEventListener('click', () => {
      const input = btn.parentElement.querySelector('input');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.classList.toggle('on', show);
      btn.setAttribute('aria-pressed', String(show));
      btn.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
    }));
  });

  /* 3. Fuerza de la contraseña (registro) */
  safe(() => {
    const pw = $('#register-password'), meter = $('.pw-meter'), hint = $('#pw-hint');
    if (!pw || !meter || !hint) return;
    const texts = ['Escribe al menos 6 caracteres.', 'Muy débil: alárgala o mezcla letras y números.',
      'Débil: añade mayúsculas, números o símbolos.', 'Aceptable: casi, añade un símbolo o alárgala.', '¡Muy buena contraseña!'];
    const level = (v) => {
      if (!v) return 0;
      if (v.length < 6) return 1;
      let pts = 1;
      if (v.length >= 10) pts++;
      if (/[a-z]/.test(v) && /[A-Z]/.test(v)) pts++;
      if (/\d/.test(v)) pts++;
      if (/[^A-Za-z0-9]/.test(v)) pts++;
      return [0, 1, 2, 3, 3, 4][pts];
    };
    pw.addEventListener('input', () => { const l = level(pw.value); meter.dataset.level = l; hint.textContent = texts[l]; });
  });

  /* 4. Validación suave al salir de cada campo */
  safe(() => {
    const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    const rules = [
      ['input[type="email"]', (v) => emailOk(v), 'Escribe un email válido, por ejemplo nombre@correo.com'],
      ['#register-name', (v) => v.trim().length >= 2, 'Escribe tu nombre (mínimo 2 letras).'],
      ['#register-password', (v) => v.length >= 6, 'La contraseña necesita al menos 6 caracteres.']
    ];
    rules.forEach(([sel, ok, msg]) => $$(sel).forEach(input => {
      const box = input.closest('.field');
      const out = box && box.querySelector('.field-msg');
      const paint = (final) => {
        const v = input.value;
        if (!v) { input.classList.remove('is-invalid', 'is-valid'); if (out) out.textContent = ''; return; }
        if (ok(v)) { input.classList.remove('is-invalid'); input.classList.add('is-valid'); if (out) out.textContent = ''; }
        else if (final) { input.classList.add('is-invalid'); input.classList.remove('is-valid'); if (out) out.textContent = msg; }
      };
      input.addEventListener('blur', () => paint(true));
      input.addEventListener('input', () => { if (input.classList.contains('is-invalid')) paint(true); else paint(false); });
    }));
  });

  /* 5. Estado "cargando", anti doble envío, errores con sacudida y mensajes OK */
  safe(() => {
    $$('.auth-form').forEach(form => {
      const btn = $('button[type="submit"]', form);
      const msg = $('.auth-error', form);
      let timer;
      const stop = () => { clearTimeout(timer); if (btn) { btn.classList.remove('is-loading'); btn.removeAttribute('aria-busy'); } };

      form.addEventListener('submit', (e) => {
        if (btn && btn.classList.contains('is-loading')) { e.preventDefault(); e.stopImmediatePropagation(); return; }
        if (btn) { btn.classList.add('is-loading'); btn.setAttribute('aria-busy', 'true'); }
        timer = setTimeout(stop, 9000);
      }, true);

      if (msg) new MutationObserver(() => {
        const text = msg.textContent.trim();
        if (!text) { msg.classList.remove('ok'); return; }
        stop();
        const good = /enviad|hemos enviado|revisa tu (correo|email|bandeja)|te (hemos )?enviado/i.test(text);
        msg.classList.toggle('ok', good);
        if (!good) { form.classList.remove('cx-shake'); void form.offsetWidth; form.classList.add('cx-shake'); }
        msg.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }).observe(msg, { childList: true, characterData: true, subtree: true });
    });
  });

  /* 6. Panel izquierdo: contador de la moneda + luz y paralaje con el cursor */
  safe(() => {
    const aside = $('.cx-auth-aside'), num = $('.cx-coin-n');
    if (!aside) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (num) {
      if (reduce) { num.textContent = '10'; }
      else {
        num.textContent = '0';
        const t0 = performance.now() + 600, dur = 1100;
        const tick = (t) => {
          const p = Math.min(Math.max((t - t0) / dur, 0), 1);
          num.textContent = String(Math.round(10 * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }
    if (reduce || !matchMedia('(hover: hover)').matches) return;
    aside.addEventListener('pointermove', (e) => {
      const r = aside.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      aside.style.setProperty('--px', (x * 100).toFixed(1) + '%');
      aside.style.setProperty('--py', (y * 100).toFixed(1) + '%');
      aside.style.setProperty('--mx', (x - 0.5).toFixed(3));
      aside.style.setProperty('--my', (y - 0.5).toFixed(3));
    });
    aside.addEventListener('pointerleave', () => {
      aside.style.setProperty('--mx', 0); aside.style.setProperty('--my', 0);
    });
  });
})();