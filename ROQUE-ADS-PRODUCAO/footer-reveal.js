/* Revela somente o bloco inferior do rodapÃ©, antecipando a entrada na viewport. */
(() => {
  const footer = document.querySelector('.footer-container');
  if (!footer || !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const visible = () => {
    footer.style.opacity = '1';
    footer.style.transform = 'translate3d(0, 0, 0)';
  };
  const nearViewport = () => footer.getBoundingClientRect().top < innerHeight + 160;
  if (nearViewport()) return;

  footer.style.opacity = '0';
  footer.style.transform = 'translate3d(0, 24px, 0)';
  footer.style.transition = 'opacity 380ms ease-out, transform 380ms ease-out';

  let revealed = false;
  let observer;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    visible();
    observer?.disconnect();
    window.removeEventListener('scroll', check);
    window.removeEventListener('resize', check);
  };
  const check = () => { if (nearViewport()) reveal(); };
  try {
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) reveal();
    }, { rootMargin: '0px 0px 160px 0px', threshold: 0 });
    observer.observe(footer);
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
  } catch (_) {
    reveal();
  }
})();
