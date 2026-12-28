/* ============================================================
   SKILLSWAP · COMPONENTES INTERACTIVOS  (components.js)
   Modales (<dialog>) y avisos emergentes. No toca Firebase ni tu lógica.
   Uso:  <button data-ss-open="miModal">  ·  <button data-ss-close>  ·  SkillswapUI.toast('Guardado', 'success')
   ============================================================ */
(() => {
  'use strict';

  document.addEventListener('click', (e) => {
    const abrir = e.target.closest('[data-ss-open]');
    if (abrir) {
      const d = document.getElementById(abrir.dataset.ssOpen);
      if (d && typeof d.showModal === 'function') d.showModal();
      return;
    }
    const cerrar = e.target.closest('[data-ss-close]');
    if (cerrar) {
      const d = cerrar.closest('dialog');
      if (d) d.close();
      return;
    }
    // clic en el fondo oscuro = cerrar (el <dialog> recibe el clic solo fuera de su caja)
    if (e.target.matches && e.target.matches('dialog.ss-modal')) e.target.close();
  });

  let caja = null;
  function toast(mensaje, tipo = 'info', ms = 4200) {
    if (!caja) {
      caja = document.createElement('div');
      caja.className = 'ss-toasts';
      caja.setAttribute('aria-live', 'polite');
      document.body.appendChild(caja);
    }
    const t = document.createElement('div');
    t.className = 'ss-alert ss-toast' + (tipo !== 'info' ? ' ss-alert--' + tipo : '');
    t.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
    t.textContent = mensaje;               // textContent: nunca HTML, evita inyección
    caja.appendChild(t);
    setTimeout(() => {
      t.classList.add('is-out');
      setTimeout(() => t.remove(), 300);
    }, ms);
  }

  window.SkillswapUI = { toast };
})();