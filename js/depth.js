/* Depth between sections while scrolling normally (wheel, touch, keyboard, the soft snap).
   Nothing here changes how the page rests: at rest every value is zero and the styles are removed.
   While one section leaves and the next one arrives:
     - the content of the section that is leaving steps back (a little smaller, dimmer);
     - the content of the one arriving settles in (a little smaller, dimmer and lagging behind, then at rest);
     - where a light section meets a dark one, a soft shade rises on the light side of the seam, so the change
       of brightness is a gradient and not a cut.
   Only opacity, scale and translate are touched (never `transform`, which other code uses), and only on the
   containers listed in MAP. Reduced motion: off. */
(function (VC) {
  const { $$, clamp } = VC;

  /* fade: dimmed containers; move: containers that also scale and lag. The hero keeps its stage still (hero.js measures it). */
  const MAP = {
    /* the cover's words one by one: a shared container would become a stacking context and drop them all behind the plant */
    top: { fade: ['.hero__line', '.hero__actions'], move: ['.hero__line', '.hero__actions'], arrive: false },
    services: { fade: ['.services__inner'], move: ['.services__inner'], arrive: true }
  };

  let list = [], seams = [], seamEl = null, seamH = 0, vh = 0, ticking = false, idle = true;

  function build() {
    list = Object.keys(MAP).map((id) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const cfg = MAP[id];
      const pick = (sels) => sels.flatMap((s) => $$(s, el));
      return { el, arrive: cfg.arrive, fade: pick(cfg.fade), move: pick(cfg.move), on: false };
    }).filter(Boolean);

    const secs = $$('[data-section]');
    seams = [];
    secs.forEach((a, i) => {
      const b = secs[i + 1];
      if (b && a.dataset.theme !== b.dataset.theme) seams.push({ b, side: a.dataset.theme === 'light' ? 'above' : 'below' });
    });

    seamEl = document.createElement('div');
    seamEl.className = 'seam';
    seamEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(seamEl);
  }

  function rest(s) {
    if (!s.on) return;
    s.on = false;
    s.fade.forEach((n) => { n.style.opacity = ''; n.style.willChange = ''; });
    s.move.forEach((n) => { n.style.scale = ''; n.style.translate = ''; n.style.willChange = ''; });
  }

  function clearAll() {
    if (idle) return;
    idle = true;
    list.forEach(rest);
    if (seamEl) seamEl.style.opacity = '0';
  }

  function update() {
    ticking = false;
    if (VC.reduced()) { clearAll(); return; }
    idle = false;
    vh = window.innerHeight;

    list.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      const leave = clamp(1 - r.bottom / vh, 0, 1);                 // its bottom edge rising out through the top
      const arrive = s.arrive ? clamp(r.top / vh, 0, 1) : 0;        // its top edge still below the top of the screen
      if (leave < 0.002 && arrive < 0.002) { rest(s); return; }
      s.on = true;
      const o = Math.max(0.12, 1 - 0.6 * arrive - 0.62 * Math.pow(leave, 1.1));
      const k = 1 - 0.03 * arrive - 0.04 * leave;
      const ty = arrive * vh * 0.045;
      /* a layer of its own only while the section is actually moving on screen; fully out of sight it keeps its end values and no memory */
      const moving = (arrive > 0.002 && arrive < 0.998) || (leave > 0.002 && leave < 0.998);
      const wc = moving ? 'opacity, scale, translate' : '';
      s.fade.forEach((n) => { n.style.willChange = wc; n.style.opacity = o.toFixed(3); });
      s.move.forEach((n) => { n.style.willChange = wc; n.style.scale = k.toFixed(4); n.style.translate = '0 ' + ty.toFixed(1) + 'px'; });
    });

    /* the shade on the light side of a light/dark seam: none when the seam is at an edge of the screen, most when it is in the middle */
    let best = null, bestK = 0;
    seams.forEach((s) => {
      const y = s.b.getBoundingClientRect().top;
      const p = y / vh;
      if (p <= 0 || p >= 1) return;
      const k = Math.min(1, 1.5 * Math.sin(Math.PI * p));
      if (k > bestK) { bestK = k; best = { s, y }; }
    });
    if (best) {
      seamEl.dataset.side = best.s.side;
      seamEl.style.opacity = bestK.toFixed(3);
      seamEl.style.transform = 'translate3d(0,' + (best.s.side === 'below' ? best.y : best.y - seamH).toFixed(1) + 'px,0)';
    } else {
      seamEl.style.opacity = '0';
    }
  }

  function request() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  function init() {
    build();
    seamH = seamEl.offsetHeight;
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', () => { seamH = seamEl.offsetHeight; request(); });
    if (VC.onReducedChange) VC.onReducedChange(request);
    request();
  }

  VC.depth = { init, update: request };
})((window.VIACOLD = window.VIACOLD || {}));
