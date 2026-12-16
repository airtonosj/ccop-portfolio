/* ===========================================================================
   PORTFÓLIO CCOP — comportamento da página
   ---------------------------------------------------------------------------
   Sem dependências e sem build. Cada bloco é independente: se a página não
   tem o elemento, o bloco não faz nada. O movimento em si mora no CSS
   (motion.css); aqui só se marcam estados (data-*) que o CSS lê.
   =========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var fullMotion = root.getAttribute('data-motion') === 'full';
  var scrollTimeline = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return [].slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---- Endereços antigos -------------------------------------------------
     O <head> já redireciona #/tempus e #/ratchet ao abrir a página; isto
     cobre a troca só do hash, sem recarregar (link colado na mesma aba). */
  window.addEventListener('hashchange', function () {
    var antigo = location.hash.match(/^#\/(tempus|ratchet)\b/);
    if (antigo) location.replace(antigo[1] + '/' + location.search);
  });

  /* ---- Cabeçalho: fundo translúcido depois que a página rola ------------ */
  var header = $('.site-header');
  if (header) {
    var ticking = false;
    var paintHeader = function () {
      ticking = false;
      header.toggleAttribute('data-scrolled', window.scrollY > 24);
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(paintHeader); }
    }, { passive: true });
    paintHeader();
  }

  /* ---- Menu do celular -------------------------------------------------- */
  var menuBtn = $('.menu-btn');
  var nav = $('#nav');
  if (menuBtn && nav) {
    var setMenu = function (open) {
      nav.toggleAttribute('data-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? 'Fechar' : 'Menu';
    };
    menuBtn.addEventListener('click', function () { setMenu(!nav.hasAttribute('data-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.hasAttribute('data-open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  /* ---- Menu marca a seção em leitura ------------------------------------ */
  if (nav && 'IntersectionObserver' in window) {
    var links = {};
    $$('a[href^="#"]', nav).forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        Object.keys(links).forEach(function (id) { links[id].removeAttribute('aria-current'); });
        if (links[en.target.id]) links[en.target.id].setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    $$('main > section[id]').forEach(function (s) { spy.observe(s); });
  }

  /* ---- Texto do setor acende palavra por palavra ------------------------
     Só quebra o texto quando o CSS vai de fato animar; caso contrário o
     parágrafo fica intacto (e o leitor de tela lê igual nos dois casos). */
  if (fullMotion && scrollTimeline) {
    $$('[data-words]').forEach(function (el) {
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (node) {
        var frag = document.createDocumentFragment();
        node.nodeValue.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement('span');
          w.className = 'w';
          w.textContent = part;
          frag.appendChild(w);
        });
        node.parentNode.replaceChild(frag, node);
      });
    });
  }

  /* ---- Fluxo "Do campo ao fechamento" ------------------------------------
     A etapa cujo texto cruza a linha de leitura vira a ativa: acende o
     texto, troca a ilustração e avança o progresso. A linha fica no meio da
     tela no computador e abaixo do palco no celular. */
  var flow = $('[data-flow]');
  if (flow && 'IntersectionObserver' in window) {
    var steps = $$('.flow__text', flow);
    var figs = $$('.flow__fig', flow);
    var segs = $$('.flow__segs i', flow);
    var count = $('.flow__count b', flow);
    var frame = $('.flow__frame', flow);
    var current = -1;

    var activate = function (i) {
      if (i < 0 || i === current) return;
      current = i;
      steps.forEach(function (s, k) { s.toggleAttribute('data-active', k === i); });
      figs.forEach(function (f, k) { f.toggleAttribute('data-active', k === i); });
      segs.forEach(function (g, k) { g.toggleAttribute('data-on', k <= i); });
      if (count) count.textContent = String(i + 1).padStart(2, '0');
    };

    var mobile = window.matchMedia('(max-width: 900px)');
    var reader = null;
    var watchSteps = function () {
      if (reader) reader.disconnect();
      reader = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) activate(steps.indexOf(en.target)); });
      }, { rootMargin: mobile.matches ? '-74% 0px -25% 0px' : '-50% 0px -49% 0px' });
      steps.forEach(function (s) { reader.observe(s); });
    };
    watchSteps();
    if (mobile.addEventListener) mobile.addEventListener('change', watchSteps);

    // A coreografia interna só roda com o palco visível.
    new IntersectionObserver(function (entries) {
      flow.toggleAttribute('data-inview', entries[0].isIntersecting);
    }, { threshold: 0.2 }).observe(frame);

    // A prancheta (560×460) escala para caber no palco.
    var fit = function () {
      var r = frame.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var s = Math.min(r.width / 560, r.height / 460, 1.25);
      frame.style.setProperty('--vis-s', s.toFixed(3));
    };
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(frame);
    fit();

    activate(0);
    flow.setAttribute('data-flow-ready', '');
  }

  /* ---- Filtro das rotinas ------------------------------------------------
     Os botões nascem das próprias rotinas (data-tag), então incluir uma
     rotina no HTML já atualiza filtros e contagens. */
  var acts = $('[data-acts]');
  var filters = $('[data-filters]');
  if (acts && filters) {
    var items = $$('.act', acts);
    var status = $('[data-acts-status]');
    var tags = ['Todas'];
    items.forEach(function (it) {
      var t = it.getAttribute('data-tag');
      if (tags.indexOf(t) < 0) tags.push(t);
    });
    var plural = new Intl.PluralRules('pt-BR');
    var apply = function (tag, announce) {
      var n = 0;
      items.forEach(function (it) {
        var show = tag === 'Todas' || it.getAttribute('data-tag') === tag;
        it.hidden = !show;
        if (show) n++;
      });
      $$('.filter', filters).forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === tag));
      });
      if (status && announce) status.textContent = n + (plural.select(n) === 'one' ? ' rotina' : ' rotinas') + (tag === 'Todas' ? '' : ' em ' + tag);
    };
    tags.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'filter';
      b.setAttribute('data-value', t);
      var n = t === 'Todas' ? items.length : items.filter(function (it) { return it.getAttribute('data-tag') === t; }).length;
      b.innerHTML = '';
      b.appendChild(document.createTextNode(t + ' '));
      var c = document.createElement('span');
      c.textContent = n;
      b.appendChild(c);
      b.addEventListener('click', function () { apply(t, true); });
      filters.appendChild(b);
    });
    filters.hidden = false;
    apply('Todas');
  }
})();
