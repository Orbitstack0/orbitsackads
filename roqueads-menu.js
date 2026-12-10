/* Roque Ads: comportamento do menu lateral em telas abaixo de 992px.
   Submenus por toque, fechamento por X, arraste para a esquerda, toque fora e Escape,
   bloqueio/restauração da rolagem e ícones sociais reaproveitados do rodapé. */
(function () {
  'use strict';

  var MQ = window.matchMedia('(max-width: 991px)');

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    var nav = document.querySelector('.navbar-rounded.w-nav') || document.querySelector('.w-nav');
    if (!nav) return;
    var menu = nav.querySelector('.w-nav-menu');
    if (!menu) return;
    var openBtn = nav.querySelector('.hamburger-menu.w-nav-button');
    var closeBtn = menu.querySelector('.close-navbar-icon.w-nav-button');
    var html = document.documentElement;
    var returnFocus = false;

    function isOpen() {
      return menu.hasAttribute('data-nav-menu-open');
    }

    function closeMenu() {
      if (!isOpen()) return;
      var btn = closeBtn || openBtn;
      if (btn) btn.click();
    }

    /* ---------- Logo no topo do painel (mesma imagem WebP usada no cabeçalho da Home) ----------
       O tamanho e o recorte da área visível (sem as margens transparentes do arquivo) ficam
       definidos no CSS, em .rq-menu-logo / .rq-menu-logo img. */
    (function addLogo() {
      if (menu.querySelector('.rq-menu-logo')) return;
      var a = document.createElement('a');
      a.className = 'rq-menu-logo';
      a.href = './index.html';
      a.setAttribute('aria-label', 'Roque Ads - Início');
      var img = document.createElement('img');
      img.src = './Logo-ROQUE-ADS-Branco-e-Azul.webp';
      img.alt = 'Roque Ads';
      img.loading = 'lazy';
      a.appendChild(img);
      menu.insertBefore(a, menu.firstChild);
    })();

    /* ---------- Redes sociais (mesmos ícones, estilos e links do rodapé) ---------- */
    (function addSocial() {
      if (menu.querySelector('.rq-menu-social')) return;
      var links = Array.prototype.slice.call(document.querySelectorAll('footer a.social-link-block, .footer a.social-link-block, a.social-link-block'));
      var pick = function (re) {
        for (var i = 0; i < links.length; i++) {
          if (re.test(links[i].getAttribute('href') || '') || re.test(links[i].getAttribute('aria-label') || '')) return links[i];
        }
        return null;
      };
      var items = [pick(/instagram/i), pick(/facebook/i)].filter(Boolean);
      if (!items.length) return;
      var box = document.createElement('div');
      box.className = 'rq-menu-social';
      items.forEach(function (a) {
        var c = a.cloneNode(true);
        c.removeAttribute('data-w-id');
        c.removeAttribute('id');
        c.style.transform = '';
        c.style.transformStyle = '';
        box.appendChild(c);
      });
      var ctas = menu.querySelectorAll('.cta-session-button');
      var anchor = ctas.length ? ctas[ctas.length - 1] : null;
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor.nextSibling);
      else (menu.querySelector('.nav-menu-left-sidebar') || menu).appendChild(box);
    })();

    /* ---------- Fundo para toque fora do menu ---------- */
    var backdrop = document.createElement('div');
    backdrop.className = 'rq-menu-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      closeMenu();
    });

    /* ---------- Submenus ---------- */
    var dropdowns = Array.prototype.slice.call(menu.querySelectorAll('.w-dropdown'));

    function setDropdown(dd, open) {
      var toggle = dd.querySelector('.w-dropdown-toggle');
      var list = dd.querySelector('.w-dropdown-list');
      dd.classList.toggle('rq-open', open);
      if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (list) list.style.maxHeight = open ? list.scrollHeight + 'px' : '0px';
    }

    function closeAllDropdowns() {
      dropdowns.forEach(function (dd) { setDropdown(dd, false); });
    }

    function toggleFromEvent(e) {
      if (!MQ.matches) return false;
      var toggle = e.target && e.target.closest ? e.target.closest('.w-dropdown-toggle') : null;
      if (!toggle || !menu.contains(toggle)) return false;
      var dd = toggle.closest('.w-dropdown');
      if (!dd) return false;
      e.preventDefault();
      e.stopImmediatePropagation();
      var willOpen = !dd.classList.contains('rq-open');
      dropdowns.forEach(function (other) { if (other !== dd) setDropdown(other, false); });
      setDropdown(dd, willOpen);
      return true;
    }

    // Captura no documento: o comportamento de hover do Webflow não participa no toque.
    document.addEventListener('click', toggleFromEvent, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { toggleFromEvent(e); return; }
      if ((e.key === 'Escape' || e.key === 'Esc') && MQ.matches && isOpen()) {
        e.preventDefault();
        e.stopImmediatePropagation(); // o Webflow não deve alternar o menu de novo
        closeMenu();
        returnFocus = true;
      }
    }, true);
    ['mouseover', 'mouseenter', 'mouseout', 'mouseleave'].forEach(function (type) {
      menu.addEventListener(type, function (e) {
        if (MQ.matches && e.target && e.target.closest && e.target.closest('.w-dropdown')) e.stopPropagation();
      }, true);
    });

    /* ---------- Arraste para a esquerda ---------- */
    var startX = 0, startY = 0, dx = 0, lock = null, tracking = false, startT = 0;

    function resetDrag(animate) {
      menu.classList.remove('rq-swipe-out');
      menu.classList.toggle('rq-snap', !!animate);
      menu.style.removeProperty('--rq-drag');
      if (animate) setTimeout(function () { menu.classList.remove('rq-snap'); }, 220);
    }

    menu.addEventListener('touchstart', function (e) {
      if (!MQ.matches || !isOpen() || e.touches.length !== 1) { tracking = false; return; }
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startT = Date.now();
      dx = 0;
      lock = null;
      tracking = true;
      menu.classList.remove('rq-snap');
    }, { passive: true });

    menu.addEventListener('touchmove', function (e) {
      if (!tracking || e.touches.length !== 1) return;
      var x = e.touches[0].clientX - startX;
      var y = e.touches[0].clientY - startY;
      if (lock === null) {
        if (Math.abs(x) < 10 && Math.abs(y) < 10) return;
        lock = (x < 0 && Math.abs(x) > Math.abs(y) * 1.3) ? 'x' : 'y';
      }
      if (lock !== 'x') return;
      dx = Math.min(0, x);
      menu.style.setProperty('--rq-drag', dx + 'px');
    }, { passive: true });

    function endDrag() {
      if (!tracking) return;
      tracking = false;
      if (lock !== 'x') return;
      lock = null;
      if (dx < -10) suppressUntil = Date.now() + 350;
      var width = menu.getBoundingClientRect().width || 260;
      var fast = dx < -40 && (Date.now() - startT) < 250;
      if (dx < -Math.min(90, width * 0.3) || fast) {
        menu.classList.add('rq-swipe-out');
        setTimeout(closeMenu, 190);
      } else {
        resetDrag(true);
      }
    }
    menu.addEventListener('touchend', endDrag, { passive: true });
    menu.addEventListener('touchcancel', endDrag, { passive: true });

    // Evita que o toque que encerra um arraste dispare um link ou submenu.
    var suppressUntil = 0;
    menu.addEventListener('click', function (e) {
      if (e.isTrusted && Date.now() < suppressUntil) { e.preventDefault(); e.stopPropagation(); }
    }, true);

    /* ---------- Sincronização com o estado do Webflow ---------- */
    var wasOpen = false;
    function sync() {
      var open = isOpen() && MQ.matches;
      if (open === wasOpen) return;
      wasOpen = open;
      html.classList.toggle('rq-menu-open', open);
      if (open) {
        resetDrag(false);
        menu.scrollTop = 0;
      } else {
        closeAllDropdowns();
        if (returnFocus && openBtn) { returnFocus = false; requestAnimationFrame(function () { openBtn.focus(); }); }
      }
    }
    new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['data-nav-menu-open'] });
    if (MQ.addEventListener) MQ.addEventListener('change', function () {
      if (!MQ.matches) {
        dropdowns.forEach(function (dd) {
          dd.classList.remove('rq-open');
          var l = dd.querySelector('.w-dropdown-list');
          if (l) l.style.maxHeight = '';
        });
      }
      sync();
    });
    closeAllDropdowns();
    if (!MQ.matches) dropdowns.forEach(function (dd) { var l = dd.querySelector('.w-dropdown-list'); if (l) l.style.maxHeight = ''; });
    sync();
  });
})();

/* ================= Cabeçalho inteligente (mobile e tablet) =================
   Lê apenas scrollY dentro de requestAnimationFrame e altera classes somente
   quando o estado muda (sem cálculos de layout durante a rolagem). */
(function () {
  'use strict';

  var MQ = window.matchMedia('(max-width: 991px)');
  var html = document.documentElement;
  var TOP_ZONE = 80;   // até aqui: sempre visível e transparente
  var TOLERANCE = 12;  // movimento acumulado mínimo para trocar de direção

  var lastY = Math.max(0, window.scrollY || 0);
  var acc = 0;
  var ticking = false;
  var hidden = false;
  var solid = false;

  function setHidden(v) {
    if (v === hidden) return;
    hidden = v;
    html.classList.toggle('rq-head-hidden', v);
  }

  function setSolid(v) {
    if (v === solid) return;
    solid = v;
    html.classList.toggle('rq-head-solid', v);
  }

  function menuOpen() {
    return html.classList.contains('rq-menu-open') || html.classList.contains('sd-form-open');
  }

  function update() {
    ticking = false;
    if (!MQ.matches) { setHidden(false); setSolid(false); return; }
    var y = Math.max(0, window.scrollY || 0);
    var dy = y - lastY;
    lastY = y;

    if (menuOpen()) { setHidden(false); acc = 0; return; }

    setSolid(y > TOP_ZONE);

    if (y <= TOP_ZONE) { setHidden(false); acc = 0; return; }

    if ((dy > 0 && acc < 0) || (dy < 0 && acc > 0)) acc = 0;
    acc += dy;
    if (acc > TOLERANCE) setHidden(true);
    else if (acc < -TOLERANCE) setHidden(false);
  }

  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  if (MQ.addEventListener) MQ.addEventListener('change', onScroll);

  // Foco por teclado dentro do cabeçalho: mostra-o.
  document.addEventListener('focusin', function (e) {
    if (MQ.matches && e.target && e.target.closest && e.target.closest('.navbar-rounded')) { setHidden(false); acc = 0; }
  });

  update();
})();