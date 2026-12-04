/* Carrosséis exclusivos da Home em telas menores; preserva os cards originais. */
(() => {
  const query = window.matchMedia('(max-width: 1199px)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const serviceTrack = document.querySelector('.service-section ._3-col-grid');
  const techTrack = document.querySelector('.tech-grid');
  if (!serviceTrack || !techTrack) return;
  const techCards = Array.from(techTrack.children);
  const emailInputs = Array.from(document.querySelectorAll('.hero-landing-page input[type="email"], .lead-captuer-section input[type="email"]'));
  emailInputs.forEach(input => input.dataset.homeOriginalPlaceholder = input.placeholder);
  let cleanup = () => {};

  function updatePlaceholders() {
    emailInputs.forEach(input => {
      input.placeholder = window.matchMedia('(max-width: 767px)').matches ? 'Seu e-mail' : input.dataset.homeOriginalPlaceholder;
    });
  }
  updatePlaceholders();
  window.addEventListener('resize', updatePlaceholders, {passive: true});

  function controls(label, count, onSelect, arrows = true) {
    const root = document.createElement('div');
    root.className = 'home-carousel-controls';
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', label);
    const dots = document.createElement('div');
    dots.className = 'home-carousel-dots';
    const buttons = Array.from({length: count}, (_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'home-carousel-dot';
      dot.setAttribute('aria-label', `${label}: item ${i + 1} de ${count}`);
      dot.addEventListener('click', () => onSelect(i));
      dots.append(dot);
      return dot;
    });
    const arrow = (text, name, direction) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'home-carousel-arrow';
      button.textContent = text;
      button.setAttribute('aria-label', name);
      button.addEventListener('click', () => onSelect(direction));
      return button;
    };
    const prev = arrows ? arrow('‹', `Anterior: ${label}`, -1) : null;
    const next = arrows ? arrow('›', `Próximo: ${label}`, 1) : null;
    if (prev) root.append(prev);
    root.append(dots);
    if (next) root.append(next);
    return {root, buttons, prev, next};
  }

  function start() {
    if (!query.matches) return;
    const disposers = [];
    const serviceCards = Array.from(serviceTrack.children);
    serviceTrack.setAttribute('role', 'region');
    serviceTrack.setAttribute('aria-label', 'Serviços da Roque Ads');
    serviceTrack.setAttribute('tabindex', '0');
    let serviceIndex = 0;
    const serviceCount = () => Math.max(1, Math.round(serviceTrack.clientWidth / (serviceCards[0]?.getBoundingClientRect().width + 16)));
    const serviceMax = () => Math.max(0, serviceCards.length - serviceCount());
    const serviceUI = controls('Serviços', serviceCards.length, target => {
      serviceIndex = Math.max(0, Math.min(serviceMax(), target === -1 || target === 1 ? serviceIndex + target : target));
      serviceCards[serviceIndex].scrollIntoView({behavior: reduced.matches ? 'instant' : 'smooth', block: 'nearest', inline: 'start'});
      serviceUpdate();
    });
    function serviceUpdate() {
      const itemWidth = serviceCards[0].getBoundingClientRect().width + 16;
      serviceIndex = Math.max(0, Math.min(serviceMax(), Math.round(serviceTrack.scrollLeft / itemWidth)));
      serviceUI.buttons.forEach((dot, i) => {
        dot.setAttribute('aria-current', String(i === serviceIndex));
        dot.hidden = i > serviceMax();
      });
      serviceUI.prev.disabled = serviceIndex === 0;
      serviceUI.next.disabled = serviceIndex >= serviceMax();
    }
    const serviceKeys = event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        serviceUI.buttons[Math.max(0, Math.min(serviceMax(), serviceIndex + (event.key === 'ArrowRight' ? 1 : -1)))].click();
      }
    };
    serviceTrack.addEventListener('scroll', serviceUpdate, {passive: true});
    serviceTrack.addEventListener('keydown', serviceKeys);
    serviceTrack.after(serviceUI.root);
    serviceUpdate();
    disposers.push(() => {serviceTrack.removeEventListener('scroll', serviceUpdate); serviceTrack.removeEventListener('keydown', serviceKeys); serviceUI.root.remove(); serviceTrack.removeAttribute('tabindex'); serviceTrack.removeAttribute('role'); serviceTrack.removeAttribute('aria-label');});

    const viewport = document.createElement('div');
    viewport.className = 'home-tech-viewport';
    viewport.setAttribute('role', 'region');
    viewport.setAttribute('aria-label', 'Tecnologias que usamos');
    viewport.setAttribute('tabindex', '0');
    techTrack.before(viewport);
    viewport.append(techTrack);
    let position = 0, busy = false, visible = false, pauseUntil = 0, timer = 0, dragStart = null, desiredPosition = null;
    const techUI = controls('Tecnologias', techCards.length, target => {
      pauseUntil = Date.now() + 10000;
      if (target === -1 || target === 1) {desiredPosition = null; step(target);}
      else {
        desiredPosition = target;
        const delta = (target - position + techCards.length) % techCards.length;
        if (delta) step(delta > techCards.length / 2 ? -1 : 1);
      }
    });
    viewport.after(techUI.root);
    function distance() {return techCards[0].getBoundingClientRect().width + 20;}
    function render() {techUI.buttons.forEach((dot, i) => dot.setAttribute('aria-current', String(i === position)));}
    function step(direction) {
      if (busy) return;
      busy = true;
      const amount = distance();
      techTrack.style.transition = 'none';
      if (direction < 0) {
        techTrack.prepend(techTrack.lastElementChild);
        techTrack.style.transform = `translateX(-${amount}px)`;
        techTrack.getBoundingClientRect();
        techTrack.style.transition = reduced.matches ? 'none' : '';
        techTrack.style.transform = 'translateX(0)';
      } else {
        techTrack.getBoundingClientRect();
        techTrack.style.transition = reduced.matches ? 'none' : '';
        techTrack.style.transform = `translateX(-${amount}px)`;
      }
      position = (position + direction + techCards.length) % techCards.length;
      render();
      window.setTimeout(() => {
        techTrack.style.transition = 'none';
        if (direction > 0) techTrack.append(techTrack.firstElementChild);
        techTrack.style.transform = 'translateX(0)';
        techTrack.getBoundingClientRect();
        techTrack.style.transition = '';
        busy = false;
        if (desiredPosition !== null && position !== desiredPosition) {
          const delta = (desiredPosition - position + techCards.length) % techCards.length;
          step(delta > techCards.length / 2 ? -1 : 1);
        } else desiredPosition = null;
      }, reduced.matches ? 20 : 470);
    }
    const observer = new IntersectionObserver(entries => {visible = entries[0].isIntersecting;}, {threshold: .2});
    observer.observe(viewport);
    timer = window.setInterval(() => {if (visible && !reduced.matches && Date.now() > pauseUntil && !busy) step(1);}, 4000);
    const pause = () => {pauseUntil = Date.now() + 10000;};
    const down = event => {dragStart = event.clientX; pause();};
    const up = event => {if (dragStart == null) return; const delta = event.clientX - dragStart; dragStart = null; if (Math.abs(delta) > 35) step(delta < 0 ? 1 : -1);};
    const keys = event => {if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {event.preventDefault(); pause(); step(event.key === 'ArrowRight' ? 1 : -1);}};
    viewport.addEventListener('pointerdown', down);
    viewport.addEventListener('pointerup', up);
    viewport.addEventListener('pointercancel', pause);
    viewport.addEventListener('keydown', keys);
    viewport.addEventListener('focusin', pause);
    viewport.addEventListener('mouseenter', pause);
    render();
    disposers.push(() => {window.clearInterval(timer); observer.disconnect(); viewport.removeEventListener('pointerdown', down); viewport.removeEventListener('pointerup', up); viewport.removeEventListener('keydown', keys); viewport.removeEventListener('focusin', pause); viewport.removeEventListener('mouseenter', pause); techTrack.style.transition = ''; techTrack.style.transform = ''; techCards.forEach(card => techTrack.append(card)); viewport.before(techTrack); viewport.remove(); techUI.root.remove();});
    cleanup = () => disposers.forEach(fn => fn());
  }

  start();
  query.addEventListener('change', () => {cleanup(); cleanup = () => {}; start();});
})();
