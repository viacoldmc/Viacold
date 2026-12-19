/* The veil: how the page changes section.
   A curtain crosses the screen: it closes over the current view, the page is moved to the destination while nothing
   can be seen, a small page of its own is shown for a moment (its name and a scene that belongs to that section),
   and the curtain opens on the new section. Going down the page the curtain travels upward; going up, downward.
   It is used by links (js/scroll.js goTo) and by gestures that leave a section (wheel, touch, keys: js/scroll.js paging).

   VC.veil.run({ dir, page, teleport }) -> Promise      closes, calls teleport() when closed, opens. page: top|work|services|contact
   VC.veil.covered()                                    true from the first frame until the curtain starts to open
   VC.veil.whenOpen(fn)                                 runs fn at once, or when the curtain starts to open
   VC.veil.whenClear(fn)                                runs fn at once, or when the curtain has left the screen
   VC.veil.shield(ms)                                   keeps wheel/touch from reaching the page for a moment (momentum after a gesture)
   (VC.watchVisible uses whenOpen, so a section's own entrance plays as the curtain lifts, not behind it; with its `late` flag it uses
   whenClear, for an entrance that must not be covered at all: the glass scene of Selected Work.)

   The scenes live in SCENES (markup) and css/veil.css (look and motion), keyed by data-page on #veil.
   Reduced motion: no travel and no scene, the screen only dims and clears.
   QA: ?veil=slow plays it six times slower, to look at it frame by frame. */
(function (VC) {
  const { $ } = VC;
  const EASE = 'cubic-bezier(0.77, 0, 0.175, 1)';
  const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const K = /[?&]veil=slow\b/.test(location.search) ? 6 : 1;
  const T = { cover: 210 * K, lag: 20 * K, hold: 170 * K, exit: 250 * K, fade: 90 * K };

  const PAGES = ['top', 'work', 'services', 'contact'];
  /* decoration only: each section's own little scene, drawn by css/veil.css */
  const SCENES = {
    top: '',
    work: '<i class="vs-win vs-win--a"></i><i class="vs-win vs-win--b"></i><i class="vs-win vs-win--c"></i>',
    services: '<span class="vs-dots"><i></i><i></i><i></i><i></i><i></i></span>',
    contact: '<span class="vs-route"><b></b><b></b><b></b></span>'
  };

  let el, sheet, panel, label, edge, tail, scene, nName, nNote;
  let busy = null, phase = '', current = null, queued = null, covered = false, waiters = [], clearWaiters = [], shieldTimer = 0;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const settled = (a) => a.finished.catch(() => {});
  const fx = (node, frames, opt) => node.animate(frames, Object.assign({ fill: 'both' }, opt));
  const strip = (html) => String(html).replace(/<[^>]+>/g, '');

  /* what each page says about itself: only text the site already has, in the current language */
  function describe(key) {
    const t = VC.i18n.t;
    if (key === 'work') return { name: t('work.title') };
    if (key === 'services') return { name: t('services.title') };
    if (key === 'contact') return { name: t('contact.title') };
    return { name: 'Viacold', note: strip(t('hero.line1Html')) + ' ' + strip(t('hero.line2Html')) };
  }

  function setPage(cfg) {
    const key = PAGES.includes(cfg.page) ? cfg.page : 'top';
    const d = describe(key);
    el.dataset.page = key;
    nName.textContent = d.name;
    nNote.textContent = d.note || '';
    scene.innerHTML = SCENES[key];
  }

  function inView(node) {
    const r = node.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }

  function open() {
    covered = false;
    const w = waiters;
    waiters = [];
    w.forEach((f) => f());
  }

  function flushClear() {
    const w = clearWaiters;
    clearWaiters = [];
    w.forEach((f) => f());
  }

  function release() {
    [el, sheet, panel, label, edge, tail].forEach((n) => n.getAnimations().forEach((a) => a.cancel()));
    el.classList.remove('is-on', 'is-flat', 'is-shield');
    el.hidden = true;
    document.documentElement.classList.remove('is-veiled');
  }

  async function play(cfg) {
    clearTimeout(shieldTimer);
    current = cfg;
    phase = 'cover';
    covered = true;
    const flat = VC.reduced();
    const dir = cfg.dir >= 0 ? 1 : -1;
    el.dataset.dir = dir > 0 ? 'up' : 'down';
    el.classList.remove('is-shield');
    el.classList.toggle('is-flat', flat);
    setPage(cfg);
    el.hidden = false;
    el.classList.add('is-on');
    document.documentElement.classList.add('is-veiled');
    void el.offsetWidth;

    if (flat) {
      await settled(fx(el, [{ opacity: 0 }, { opacity: 1 }], { duration: T.fade, easing: 'ease-out' }));
      current.teleport();
      await sleep(20 * K);
      phase = 'exit';
      open();
      await settled(fx(el, [{ opacity: 1 }, { opacity: 0 }], { duration: T.fade + 30 * K, easing: 'ease-out' }));
    } else {
      const from = 'translate3d(0,' + dir * 100 + '%,0)';
      const mid = 'translate3d(0,0,0)';
      const to = 'translate3d(0,' + -dir * 100 + '%,0)';
      const move = (node, a, b, opt) => fx(node, [{ transform: a }, { transform: b }], Object.assign({ easing: EASE }, opt));
      fx(label, [
        { opacity: 0, transform: 'translate3d(0,14px,0)', filter: 'blur(6px)' },
        { opacity: 1, transform: 'translate3d(0,0,0)', filter: 'blur(0px)' }
      ], { duration: 150 * K, delay: T.cover * 0.2, easing: EASE_OUT });
      fx(edge, [{ opacity: 1 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }], { duration: T.cover, easing: 'linear' });
      await Promise.all([
        settled(move(sheet, from, mid, { duration: T.cover })),
        settled(move(panel, from, mid, { duration: T.cover, delay: T.lag }))
      ]);
      phase = 'hold';
      /* closed: this is where the page moves. The latest request wins if another link was used meanwhile. */
      current.teleport();
      await sleep(T.hold);
      phase = 'exit';
      fx(label, [{ opacity: 1 }, { opacity: 0 }], { duration: 100 * K, easing: 'ease-out' });
      fx(edge, [{ opacity: 0 }, { opacity: 1 }], { duration: T.exit * 0.3, easing: 'ease-out' });
      fx(tail, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.72 }, { opacity: 0 }], { duration: T.exit, delay: T.lag, easing: 'linear' });
      open();
      await Promise.all([
        settled(move(sheet, mid, to, { duration: T.exit })),
        settled(move(panel, mid, to, { duration: T.exit, delay: T.lag }))
      ]);
    }

    release();
    phase = '';
    covered = false;
    if (queued) {
      const next = queued;
      queued = null;
      return play(next);
    }
    flushClear();
  }

  function run(cfg) {
    if (!el) { cfg.teleport(); return Promise.resolve(); }
    if (busy) {
      if (phase === 'cover') { current = cfg; setPage(cfg); } /* still closing: change where it is going */
      else queued = cfg;                                      /* already opening: go again when it is over */
      return busy;
    }
    busy = play(cfg).catch(() => {}).then(() => { busy = null; });
    return busy;
  }

  /* an invisible pane that swallows wheel and touch for a moment, so the momentum of the gesture that started a change
     does not carry the new section away */
  function shield(ms) {
    if (!el || busy) return;
    clearTimeout(shieldTimer);
    el.hidden = false;
    el.classList.add('is-on', 'is-shield');
    document.documentElement.classList.add('is-veiled');
    shieldTimer = setTimeout(() => { if (!busy) release(); }, ms);
  }

  function init() {
    el = $('#veil');
    if (!el) return;
    sheet = $('.veil__sheet', el);
    panel = $('.veil__panel', el);
    label = $('.veil__label', el);
    edge = $('.veil__edge', el);
    tail = $('.veil__tail', el);
    scene = $('.veil__scene', el);
    nName = $('.veil__name', el);
    nNote = $('.veil__note', el);
    /* while the curtain is up the page underneath does not scroll */
    el.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
    el.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    window.addEventListener('keydown', (e) => {
      if ((busy || el.classList.contains('is-shield')) && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) e.preventDefault();
    });
  }

  VC.veil = {
    init,
    run,
    shield,
    pages: PAGES,
    covered: () => covered,
    active: () => !!busy,
    whenOpen(fn, node) {
      if (!covered) { fn(); return; }
      waiters.push(() => { if (!node || inView(node)) fn(); });
    },
    whenClear(fn, node) {
      if (!busy) { fn(); return; }
      clearWaiters.push(() => { if (!node || inView(node)) fn(); });
    }
  };
})((window.VIACOLD = window.VIACOLD || {}));
