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

  // Interactive 3D Jewellery Studio pill controls (always functional, with or without WebGL)
  const metalLabels = { gold: '14K Gold-Filled', silver: 'Sterling Silver', mixed: 'Mixed Metals (Gold & Silver)' };
  const charmLabels = { star: '8-Point Star Charm', triangle: 'Triangle Charm', disc: 'Minimalist Disc Charm' };
  let activeMetal = 'gold', activeCharm = 'star', studioCtrl = null;
  const readout = $('#studio-readout');
  const updateReadout = () => {
    if (readout) readout.textContent = `${metalLabels[activeMetal]} · ${charmLabels[activeCharm]}`;
  };
  $$('[data-metal]').forEach(b => b.addEventListener('click', () => {
    activeMetal = b.dataset.metal;
    $$('[data-metal]').forEach(x => x.setAttribute('aria-pressed', x === b));
    updateReadout();
    studioCtrl && studioCtrl.setMetal(activeMetal);
  }));
  $$('[data-charm]').forEach(b => b.addEventListener('click', () => {
    activeCharm = b.dataset.charm;
    $$('[data-charm]').forEach(x => x.setAttribute('aria-pressed', x === b));
    updateReadout();
    studioCtrl && studioCtrl.setCharm(activeCharm);
  }));

  // Hero & Jewellery 3D: high-res WebP posters are always rendered first. WebGL is an upgrade.
  const stage = $('.stage'), canvas = $('#chain'), phone = matchMedia('(max-width: 899px)').matches;
  const studioStage = $('.studio-stage'), studioCanvas = $('#studio-canvas');

  const fallbackHero = why => {
    stage.classList.remove('live'); stage.dataset.mode = why;
    $$('source', stage).forEach(s => s.remove());
    $('.poster').src = phone ? 'img/hand-bracelet-v2-m.webp?v=20261210b' : 'img/hand-bracelet-v2.webp?v=20261210b';
  };
  const fallbackStudio = why => {
    if (!studioStage) return;
    studioStage.classList.remove('live'); studioStage.dataset.mode = why;
  };

  if (reduced) {
    stage.dataset.mode = 'reduced-motion';
    if (studioStage) studioStage.dataset.mode = 'reduced-motion';
    return;
  }

  // No GPU (software rendering) would stutter, so those visitors keep the crisp WebP posters. ?force3d overrides for testing.
  const force = new URLSearchParams(location.search).has('force3d');
  const hasGL = () => {
    try {
      const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !force });
      if (!g) return false;
      const info = g.getExtension('WEBGL_debug_renderer_info');
      const name = String(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER));
      g.getExtension('WEBGL_lose_context')?.loseContext();
      return force || !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    } catch {
      return false;
    }
  };

  let studioBooted = false;
  const bootStudio = () => {
    if (studioBooted || !studioCanvas) return;
    studioBooted = true;
    import('./jewellery3d.js').then(m => {
      studioCtrl = m.start(studioCanvas, {
        phone,
        onReady: () => {
          studioStage.classList.add('live');
          studioStage.dataset.mode = 'webgl';
        },
        onLost: () => fallbackStudio('context-lost')
      });
      window.__studio = studioCtrl;
      studioCtrl.setMetal(activeMetal);
      studioCtrl.setCharm(activeCharm);
    }).catch(() => fallbackStudio('error'));
  };

  const boot = () => {
    if (!hasGL()) {
      fallbackHero('no-webgl');
      fallbackStudio('no-webgl');
      return;
    }
    import('./hero.js?v=20261210b').then(m => {
      window.__chain = m.start(canvas, {
        phone,
        onReady: () => { stage.classList.add('live'); stage.dataset.mode = 'webgl'; },
        onLost: () => fallbackHero('context-lost')
      });
    }).catch(() => fallbackHero('error'));

    if (studioStage) {
      if (force) {
        bootStudio();
      } else {
        const obs = new IntersectionObserver(([e]) => {
          if (e.isIntersecting) { obs.disconnect(); bootStudio(); }
        }, { rootMargin: '400px 0px' });
        obs.observe(studioStage);
      }
    }
  };

  const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
  const later = () => idle(boot, { timeout: 1500 });
  document.readyState === 'complete' ? later() : addEventListener('load', later, { once: true });
})();
