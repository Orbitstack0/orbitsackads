/* Carrossel manual reutilizável: atua somente quando há dois ou mais cards e viewport mobile. */
(() => {
  'use strict';
  const root = document.querySelector('.package-google-pilot .package-page .pricing-section .pricing-wrapper');
  if (!root) return;
  const cards = Array.from(root.children).filter(el => el.classList.contains('pricing-list'));
  if (cards.length < 2) return;
  const media = matchMedia('(max-width: 699px)');
  let track = null, indicator = null, current = 0, startX = 0, startY = 0, active = false, suppressClick = false;
  const pad = number => String(number).padStart(2, '0');
  const clamp = value => Math.min(cards.length - 1, Math.max(0, value));
  // Altura do carrossel = altura do card ativo (medida de layout, sem efeito de transformações).
  function fit() { if (track) root.style.height = `${cards[current].offsetHeight}px`; }
  function render() {
    if (!track) return;
    const width = root.clientWidth;
    root.style.setProperty('--package-slide-width', `${width}px`);
    track.style.transform = `translate3d(${-current * width}px,0,0)`;
    fit();
    indicator.querySelector('.current').textContent = pad(current + 1);
    root.setAttribute('aria-label', `Pacotes de Google Ads, pacote ${current + 1} de ${cards.length}. Use as setas esquerda e direita para comparar.`);
    cards.forEach((card, index) => {
      card.tabIndex = index === current ? 0 : -1;
      card.setAttribute('aria-hidden', index === current ? 'false' : 'true');
      card.querySelectorAll('a,button,input,[tabindex]').forEach(focusable => {
        if (index === current) focusable.removeAttribute('tabindex');
        else focusable.tabIndex = -1;
      });
    });
  }
  function go(index) { current = clamp(index); render(); }
  function onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    startX = event.clientX; startY = event.clientY; active = true;
  }
  function onPointerUp(event) {
    if (!active) return;
    active = false;
    const dx = event.clientX - startX, dy = event.clientY - startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      suppressClick = true; go(current + (dx < 0 ? 1 : -1));
      setTimeout(() => { suppressClick = false; }, 400);
    }
  }
  function onKeyDown(event) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault(); go(current + (event.key === 'ArrowRight' ? 1 : -1));
      cards[current].focus({ preventScroll: true });
    }
  }
  function onClick(event) {
    if (suppressClick && event.target.closest('a')) { event.preventDefault(); event.stopPropagation(); }
  }
  function mount() {
    if (track) return;
    track = document.createElement('div'); track.className = 'package-pilot-track';
    cards.forEach(card => track.append(card));
    root.append(track); root.classList.add('package-pilot-viewport');
    root.tabIndex = 0; root.setAttribute('role', 'region'); root.setAttribute('aria-roledescription', 'carrossel');
    cards.forEach((card, index) => {
      const title = card.querySelector('h3,h2')?.textContent?.replace(/\s+/g, ' ').trim() || `Pacote ${index + 1}`;
      card.setAttribute('role', 'group');
      card.setAttribute('aria-roledescription', 'pacote');
      card.setAttribute('aria-label', `Pacote ${index + 1} de ${cards.length}: ${title}`);
    });
    indicator = document.createElement('div'); indicator.className = 'package-pilot-indicator';
    indicator.setAttribute('aria-live', 'polite');
    indicator.innerHTML = `<span class="counter"><span class="current">01</span> <span class="total">/ ${pad(cards.length)}</span></span><span class="drag-hint" style="display:inline-flex;align-items:center;gap:6px"><span class="drag-icon" aria-hidden="true" style="display:inline-flex;align-items:center"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M3 10h14M6 7l-3 3 3 3m8-6 3 3-3 3"/></svg></span> Arraste para comparar os pacotes</span>`;
    root.after(indicator);
    root.addEventListener('pointerdown', onPointerDown); root.addEventListener('pointerup', onPointerUp);
    root.addEventListener('pointercancel', () => { active = false; });
    root.addEventListener('keydown', onKeyDown); root.addEventListener('click', onClick, true);
    render();
    // A transição de altura só vale depois da primeira medida, para não animar o carregamento.
    requestAnimationFrame(() => requestAnimationFrame(() => { if (track) root.classList.add('is-ready'); }));
  }
  function unmount() {
    if (!track) return;
    cards.forEach(card => { card.removeAttribute('aria-hidden'); card.removeAttribute('tabindex'); card.removeAttribute('role'); card.removeAttribute('aria-roledescription'); card.removeAttribute('aria-label'); card.querySelectorAll('a,button,input,[tabindex]').forEach(el => el.removeAttribute('tabindex')); root.append(card); });
    track.remove(); track = null; indicator.remove(); indicator = null;
    root.classList.remove('package-pilot-viewport', 'is-ready'); root.removeAttribute('style'); root.removeAttribute('tabindex'); root.removeAttribute('role'); root.removeAttribute('aria-roledescription'); root.removeAttribute('aria-label');
    root.removeEventListener('pointerdown', onPointerDown); root.removeEventListener('pointerup', onPointerUp); root.removeEventListener('keydown', onKeyDown); root.removeEventListener('click', onClick, true);
  }
  function sync() { if (media.matches) { mount(); render(); } else unmount(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sync, { once: true }); else sync();
  media.addEventListener('change', sync);
  if ('ResizeObserver' in window) {
    // Largura do carrossel mudou: reposiciona. Conteúdo de um card mudou (fonte, imagem): só ajusta a altura.
    let lastWidth = 0;
    new ResizeObserver(() => { if (track && root.clientWidth !== lastWidth) { lastWidth = root.clientWidth; render(); } }).observe(root);
    const cardObserver = new ResizeObserver(fit);
    cards.forEach(card => cardObserver.observe(card));
  } else window.addEventListener('resize', () => { if (track) render(); }, { passive: true });
})();
