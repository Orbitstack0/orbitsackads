/* Carrossel manual reutilizável exclusivo das 5 páginas de Pacotes (.package-shared).
   Atua somente quando há dois ou mais cards e viewport mobile (< 700px). */
(() => {
  'use strict';
  const root = document.querySelector('.package-shared .package-page .pricing-section .pricing-wrapper');
  if (!root) return;
  const cards = Array.from(root.children).filter(el => el.classList.contains('pricing-list'));
  if (cards.length < 2) return;

  const label = root.getAttribute('data-package-label') || 'Pacotes';
  const media = matchMedia('(max-width: 699px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const origTabIndex = new WeakMap();
  const focusableSelector = 'a,button,input,select,textarea,[tabindex]';

  let track = null, indicator = null, current = 0;
  let startX = 0, startY = 0, active = false, activePointerId = null;
  let suppressClick = false, suppressTimer = null, lastWidth = 0;

  const pad = number => String(number).padStart(2, '0');
  const clamp = value => Math.min(cards.length - 1, Math.max(0, value));

  function saveTabIndex(el) {
    if (!origTabIndex.has(el)) origTabIndex.set(el, el.getAttribute('tabindex'));
  }

  function restoreTabIndex(el) {
    if (!origTabIndex.has(el)) return;
    const orig = origTabIndex.get(el);
    if (orig === null) el.removeAttribute('tabindex');
    else el.setAttribute('tabindex', orig);
  }

  function fit() {
    if (track && cards[current]) root.style.height = `${cards[current].offsetHeight}px`;
  }

  function render() {
    if (!track) return;
    current = clamp(current);
    const width = root.clientWidth;
    lastWidth = width;
    root.style.setProperty('--package-slide-width', `${width}px`);
    track.style.transform = `translate3d(${-current * width}px,0,0)`;
    fit();
    if (indicator) indicator.querySelector('.current').textContent = pad(current + 1);
    root.setAttribute('aria-label', `${label}, pacote ${current + 1} de ${cards.length}. Use as setas esquerda e direita para comparar.`);
    cards.forEach((card, index) => {
      saveTabIndex(card);
      card.tabIndex = index === current ? 0 : -1;
      card.setAttribute('aria-hidden', index === current ? 'false' : 'true');
      card.querySelectorAll(focusableSelector).forEach(focusable => {
        saveTabIndex(focusable);
        if (index === current) restoreTabIndex(focusable);
        else focusable.tabIndex = -1;
      });
    });
  }

  function go(index) {
    current = clamp(index);
    render();
  }

  function clearGesture() {
    active = false;
    activePointerId = null;
  }

  function onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    startX = event.clientX;
    startY = event.clientY;
    active = true;
    activePointerId = event.pointerId;
  }

  function onPointerUp(event) {
    if (!active) return;
    if (activePointerId !== null && event.pointerId !== activePointerId) return;
    clearGesture();
    const dx = event.clientX - startX, dy = event.clientY - startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      suppressClick = true;
      clearTimeout(suppressTimer);
      suppressTimer = setTimeout(() => { suppressClick = false; }, 400);
      go(current + (dx < 0 ? 1 : -1));
    }
  }

  function onPointerCancel(event) {
    if (event && activePointerId !== null && event.pointerId !== activePointerId) return;
    clearGesture();
    clearTimeout(suppressTimer);
    suppressClick = false;
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      go(current + (event.key === 'ArrowRight' ? 1 : -1));
      cards[current].focus({ preventScroll: true });
    }
  }

  function onClick(event) {
    if (suppressClick) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function mount() {
    if (track) return;
    track = document.createElement('div');
    track.className = 'package-pilot-track';
    cards.forEach(card => track.append(card));
    root.append(track);
    root.classList.add('package-pilot-viewport');
    saveTabIndex(root);
    root.tabIndex = 0;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-roledescription', 'carrossel');
    cards.forEach((card, index) => {
      saveTabIndex(card);
      card.querySelectorAll(focusableSelector).forEach(saveTabIndex);
      const title = card.querySelector('h3,h2')?.textContent?.replace(/\s+/g, ' ').trim() || `Pacote ${index + 1}`;
      card.setAttribute('role', 'group');
      card.setAttribute('aria-roledescription', 'pacote');
      card.setAttribute('aria-label', `Pacote ${index + 1} de ${cards.length}: ${title}`);
    });
    indicator = document.createElement('div');
    indicator.className = 'package-pilot-indicator';
    indicator.setAttribute('aria-live', 'polite');
    indicator.innerHTML = `<span class="counter"><span class="current">01</span> <span class="total">/ ${pad(cards.length)}</span></span><span class="drag-hint" style="display:inline-flex;align-items:center;gap:6px"><span class="drag-icon" aria-hidden="true" style="display:inline-flex;align-items:center"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M3 10h14M6 7l-3 3 3 3m8-6 3 3-3 3"/></svg></span> Arraste para comparar os pacotes</span>`;
    root.after(indicator);
    root.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('blur', onPointerCancel);
    root.addEventListener('keydown', onKeyDown);
    root.addEventListener('click', onClick, true);
    render();
    if (reducedMotion.matches) {
      if (track) root.classList.add('is-ready');
    } else {
      requestAnimationFrame(() => requestAnimationFrame(() => { if (track) root.classList.add('is-ready'); }));
    }
  }

  function unmount() {
    if (!track) return;
    clearGesture();
    clearTimeout(suppressTimer);
    suppressClick = false;
    lastWidth = 0;
    cards.forEach(card => {
      card.removeAttribute('aria-hidden');
      card.removeAttribute('role');
      card.removeAttribute('aria-roledescription');
      card.removeAttribute('aria-label');
      restoreTabIndex(card);
      card.querySelectorAll(focusableSelector).forEach(restoreTabIndex);
      root.append(card);
    });
    track.remove(); track = null;
    indicator.remove(); indicator = null;
    root.classList.remove('package-pilot-viewport', 'is-ready');
    root.removeAttribute('style');
    restoreTabIndex(root);
    root.removeAttribute('role');
    root.removeAttribute('aria-roledescription');
    root.removeAttribute('aria-label');
    root.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    window.removeEventListener('blur', onPointerCancel);
    root.removeEventListener('keydown', onKeyDown);
    root.removeEventListener('click', onClick, true);
  }

  function sync() {
    if (media.matches) {
      if (!track) mount(); else render();
    } else {
      unmount();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync, { once: true }); else sync();
  media.addEventListener('change', sync);
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => { if (track && root.clientWidth !== lastWidth) render(); }).observe(root);
    const cardObserver = new ResizeObserver(fit);
    cards.forEach(card => cardObserver.observe(card));
  } else window.addEventListener('resize', () => { if (track) render(); }, { passive: true });
})();
