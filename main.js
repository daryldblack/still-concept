(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header hairline
  const bar = $('.bar');
  const onScroll = () => bar.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Mobile menu
  const btn = $('.menu-btn'), menu = $('#menu'), rest = [$('main'), $('.foot')];
  const setMenu = open => {
    btn.setAttribute('aria-expanded', open);
    $('.menu-label').textContent = open ? 'Close' : 'Menu';
    menu.hidden = !open;
    document.body.classList.toggle('locked', open);
    rest.forEach(el => { el.inert = open; });
  };
  btn.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); btn.focus(); } });
  matchMedia('(min-width:1120px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  // FAQ
  $$('.faq-list button').forEach(b => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', open);
    document.getElementById(b.getAttribute('aria-controls')).classList.toggle('open', open);
  }));

  // Reveals + current section in the nav
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(el => seen.observe(el));
  const links = $$('.nav a');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    const a = links.find(l => l.hash === '#' + e.target.id);
    if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(l => { const s = $(l.hash); s && spy.observe(s); });

  // Hero: the poster is always there first. WebGL is an upgrade, never a requirement.
  const stage = $('.stage'), canvas = $('#chain'), phone = matchMedia('(max-width: 899px)').matches;
  const fallback = why => {
    stage.classList.remove('live'); stage.dataset.mode = why;
    $$('source', stage).forEach(s => s.remove());
    $('.poster').src = phone ? 'img/chain-closed-m.webp' : 'img/chain-closed.webp';
  };
  if (reduced) { stage.dataset.mode = 'reduced-motion'; return; }
  // No GPU (software rendering) would stutter, so those visitors keep the still image. ?force3d overrides for testing.
  const force = new URLSearchParams(location.search).has('force3d');
  const hasGL = () => {
    try { const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !force }); if (!g) return false;
      const info = g.getExtension('WEBGL_debug_renderer_info');
      const name = String(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER));
      g.getExtension('WEBGL_lose_context')?.loseContext();
      return force || !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name); }
    catch { return false; }
  };
  const boot = () => {
    if (!hasGL()) return fallback('no-webgl');
    import('./hero.js').then(m => {
      window.__chain = m.start(canvas, {
        phone,
        onReady: () => { stage.classList.add('live'); stage.dataset.mode = 'webgl'; },
        onLost: () => fallback('context-lost')
      });
    }).catch(() => fallback('error'));
  };
  const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
  const later = () => idle(boot, { timeout: 1500 });
  document.readyState === 'complete' ? later() : addEventListener('load', later, { once: true });
})();
