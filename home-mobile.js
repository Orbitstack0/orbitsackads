/* Slides responsivos da Home; os cards originais são reordenados apenas após cada transição. */
(() => {
  const breakpoint = window.matchMedia('(max-width: 1199px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const serviceTrack = document.querySelector('.service-section ._3-col-grid');
  const techTrack = document.querySelector('.tech-grid');
  if (!serviceTrack || !techTrack) return;

  const serviceCards = Array.from(serviceTrack.children);
  const techCards = Array.from(techTrack.children);
  const emailInputs = Array.from(document.querySelectorAll('.hero-landing-page input[type="email"], .lead-captuer-section input[type="email"]'));
  emailInputs.forEach(input => input.dataset.homeOriginalPlaceholder = input.placeholder);
  function updatePlaceholders() {
    const compact = window.matchMedia('(max-width: 767px)').matches;
    emailInputs.forEach(input => {input.placeholder = compact ? 'Seu e-mail' : input.dataset.homeOriginalPlaceholder;});
  }
  updatePlaceholders();
  window.addEventListener('resize', updatePlaceholders, {passive: true});

  let destroy = () => {};
  function makeSlider(viewport, track, cards, interval, label, activate) {
    const oldOpacity = cards.map(card => card.style.opacity);
    const oldTransition = cards.map(card => card.style.transition);
    const oldTabindex = cards.map(card => card.getAttribute('tabindex'));
    const oldAriaHidden = cards.map(card => card.getAttribute('aria-hidden'));
    viewport.setAttribute('role', 'region');
    viewport.setAttribute('aria-label', `${label}. Arraste ou use as setas do teclado.`);
    viewport.setAttribute('tabindex', '0');
    const indicator = document.createElement('div');
    indicator.className = 'home-carousel-indicator';
    const counter = document.createElement('span');
    counter.className = 'home-carousel-counter';
    const current = document.createElement('span');
    current.className = 'home-carousel-current';
    const separator = document.createElement('span');
    separator.className = 'home-carousel-separator';
    separator.textContent = ' / ';
    const total = document.createElement('span');
    total.className = 'home-carousel-total';
    total.textContent = String(cards.length).padStart(2, '0');
    counter.append(current, separator, total);
    const hint = document.createElement('span');
    hint.className = 'home-carousel-hint';
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 20 20');
    icon.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M3 10h14M6 7l-3 3 3 3m8-6 3 3-3 3');
    icon.append(path);
    hint.append(icon, document.createTextNode('Arraste para explorar'));
    indicator.append(counter, hint);
    viewport.after(indicator);
    let visible = false, busy = false, interacting = false;
    let autoTimer = 0, transitionTimer = 0, pointer = null, suppressClickUntil = 0;

    function size() {
      if (track === serviceTrack) track.style.setProperty('--home-slide-width', `${viewport.clientWidth}px`);
    }
    function distance() {
      return track.firstElementChild.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
    }
    function access() {
      Array.from(track.children).forEach((card, index) => {
        card.setAttribute('aria-hidden', String(index !== 0));
        card.setAttribute('tabindex', index === 0 && card.matches('a') ? '0' : '-1');
      });
      current.textContent = String(cards.indexOf(track.firstElementChild) + 1).padStart(2, '0');
    }
    function clearAuto() {window.clearTimeout(autoTimer); autoTimer = 0;}
    function canAuto() {return visible && !document.hidden && !reducedMotion.matches && !interacting && !busy;}
    function schedule(delay = interval) {
      clearAuto();
      if (canAuto()) autoTimer = window.setTimeout(() => slide(1, false), delay);
    }
    function finish(direction, manual) {
      window.clearTimeout(transitionTimer);
      transitionTimer = 0;
      track.style.transition = 'none';
      if (direction > 0) track.append(track.firstElementChild);
      track.style.transform = 'translate3d(0,0,0)';
      busy = false;
      access();
      schedule(manual ? 5000 : interval);
    }
    function slide(direction, manual) {
      if (busy || !direction) return;
      activate?.(true);
      clearAuto();
      busy = true;
      const step = distance();
      const duration = reducedMotion.matches ? 0 : 450;
      if (direction < 0) {
        track.style.transition = 'none';
        track.prepend(track.lastElementChild);
        track.style.transform = `translate3d(-${step}px,0,0)`;
        track.getBoundingClientRect();
        track.style.transition = `transform ${duration}ms ease`;
        track.style.transform = 'translate3d(0,0,0)';
      } else {
        track.style.transition = `transform ${duration}ms ease`;
        track.getBoundingClientRect();
        track.style.transform = `translate3d(-${step}px,0,0)`;
      }
      transitionTimer = window.setTimeout(() => finish(direction, manual), duration + 20);
    }
    function pointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      activate?.(true);
      pointer = {id: event.pointerId, x: event.clientX, y: event.clientY};
      interacting = true;
      clearAuto();
    }
    function pointerMove(event) {
      if (!pointer || event.pointerId !== pointer.id) return;
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      if (!pointer.dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        pointer.dragging = true;
        viewport.setPointerCapture(event.pointerId);
        viewport.classList.add('home-carousel-dragging');
      }
      if (pointer.dragging) event.preventDefault();
    }
    function pointerEnd(event) {
      if (!pointer || event.pointerId !== pointer.id) return;
      const delta = event.clientX - pointer.x;
      const dragged = pointer.dragging && event.type !== 'pointercancel';
      if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
      viewport.classList.remove('home-carousel-dragging');
      pointer = null;
      interacting = false;
      if (dragged) suppressClickUntil = Date.now() + 450;
      if (dragged && Math.abs(delta) > 35) slide(delta < 0 ? 1 : -1, true);
      else schedule(5000);
    }
    function click(event) {
      if (Date.now() < suppressClickUntil) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }
    function keydown(event) {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      slide(event.key === 'ArrowRight' ? 1 : -1, true);
    }
    function wheel(event) {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      slide(event.deltaX > 0 ? 1 : -1, true);
    }
    function visibility() {if (document.hidden) clearAuto(); else schedule();}
    function motion() {if (reducedMotion.matches) clearAuto(); else schedule();}
    function focus() {schedule(5000);}
    function dragstart(event) {event.preventDefault();}
    function resize() {size();}
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) {activate?.(false); schedule();}
      else clearAuto();
    }, {threshold: .15});
    size();
    access();
    observer.observe(viewport);
    viewport.addEventListener('pointerdown', pointerDown);
    viewport.addEventListener('pointermove', pointerMove);
    viewport.addEventListener('pointerup', pointerEnd);
    viewport.addEventListener('pointercancel', pointerEnd);
    viewport.addEventListener('click', click, true);
    viewport.addEventListener('keydown', keydown);
    viewport.addEventListener('wheel', wheel, {passive: false});
    viewport.addEventListener('focusin', focus);
    viewport.addEventListener('dragstart', dragstart);
    document.addEventListener('visibilitychange', visibility);
    reducedMotion.addEventListener('change', motion);
    window.addEventListener('resize', resize, {passive: true});

    return () => {
      clearAuto();
      window.clearTimeout(transitionTimer);
      observer.disconnect();
      viewport.removeEventListener('pointerdown', pointerDown);
      viewport.removeEventListener('pointermove', pointerMove);
      viewport.removeEventListener('pointerup', pointerEnd);
      viewport.removeEventListener('pointercancel', pointerEnd);
      viewport.removeEventListener('click', click, true);
      viewport.removeEventListener('keydown', keydown);
      viewport.removeEventListener('wheel', wheel);
      viewport.removeEventListener('focusin', focus);
      viewport.removeEventListener('dragstart', dragstart);
      document.removeEventListener('visibilitychange', visibility);
      reducedMotion.removeEventListener('change', motion);
      window.removeEventListener('resize', resize);
      viewport.classList.remove('home-carousel-dragging');
      track.style.transition = '';
      track.style.transform = '';
      track.style.removeProperty('--home-slide-width');
      cards.forEach((card, index) => {
        track.append(card);
        card.style.opacity = track === serviceTrack ? '1' : oldOpacity[index];
        card.style.transition = oldTransition[index];
        if (oldTabindex[index] === null) card.removeAttribute('tabindex');
        else card.setAttribute('tabindex', oldTabindex[index]);
        if (oldAriaHidden[index] === null) card.removeAttribute('aria-hidden');
        else card.setAttribute('aria-hidden', oldAriaHidden[index]);
      });
      viewport.removeAttribute('role');
      viewport.removeAttribute('aria-label');
      viewport.removeAttribute('tabindex');
      indicator.remove();
    };
  }

  function start() {
    if (!breakpoint.matches) return;
    const serviceViewport = document.createElement('div');
    serviceViewport.className = 'home-service-viewport';
    serviceTrack.before(serviceViewport);
    serviceViewport.append(serviceTrack);
    let revealed = false, revealTimer = 0;
    function reveal(immediate) {
      if (!immediate && revealed) return;
      if (!immediate) {
        revealed = true;
        revealTimer = window.setTimeout(() => reveal(true), 900);
        return;
      }
      serviceCards.forEach(card => {
        if (parseFloat(getComputedStyle(card).opacity) > .05) return;
        // IX2 não inicia os cards fora da janela horizontal; corrigir só esses cards.
        card.style.transition = 'opacity 450ms ease';
        card.style.opacity = '1';
      });
    }
    const stopServices = makeSlider(serviceViewport, serviceTrack, serviceCards, 5000, 'Serviços da Roque Ads', reveal);
    const techViewport = document.createElement('div');
    techViewport.className = 'home-tech-viewport';
    techTrack.before(techViewport);
    techViewport.append(techTrack);
    techTrack.querySelectorAll('img').forEach(img => {
      img.loading = 'eager';
      if (typeof img.decode === 'function') img.decode().catch(() => {});
    });
    const stopTech = makeSlider(techViewport, techTrack, techCards, 2000, 'Tecnologias que usamos');
    destroy = () => {
      window.clearTimeout(revealTimer);
      stopServices();
      stopTech();
      serviceViewport.before(serviceTrack);
      techViewport.before(techTrack);
      serviceViewport.remove();
      techViewport.remove();
    };
  }
  start();
  breakpoint.addEventListener('change', () => {destroy(); destroy = () => {}; start();});
})();
