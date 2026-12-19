(function (VC) {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  VC.$ = (sel, root) => (root || document).querySelector(sel);
  VC.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ?motion=reduced forces the reduced-motion version, for reviewing it without changing OS settings. */
  const forcedReduced = /[?&]motion=reduced\b/.test(location.search);
  if (forcedReduced) document.documentElement.classList.add('motion-reduced');
  VC.reduced = () => forcedReduced || motionQuery.matches;
  VC.onReducedChange = (fn) => motionQuery.addEventListener('change', fn);

  VC.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  VC.lerp = (a, b, t) => a + (b - a) * t;
  VC.esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Seeded generator so particle layouts are the same on every visit. */
  VC.rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* CSS cubic-bezier as a function, so JS-driven motion shares the curves used in the stylesheet. */
  VC.bezier = (x1, y1, x2, y2) => {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
    const sampleY = (t) => ((ay * t + by) * t + cy) * t;
    const slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const err = sampleX(t) - x;
        if (Math.abs(err) < 1e-5) return sampleY(t);
        const d = slopeX(t);
        if (Math.abs(d) < 1e-6) break;
        t -= err / d;
      }
      let lo = 0, hi = 1;
      t = x;
      while (lo < hi) {
        const v = sampleX(t);
        if (Math.abs(v - x) < 1e-5) break;
        if (x > v) lo = t; else hi = t;
        t = (hi - lo) / 2 + lo;
        if (hi - lo < 1e-6) break;
      }
      return sampleY(t);
    };
  };

  VC.ease = {
    out: VC.bezier(0.23, 1, 0.32, 1),
    inOut: VC.bezier(0.77, 0, 0.175, 1),
    drawer: VC.bezier(0.32, 0.72, 0, 1),
    outQuart: (t) => 1 - Math.pow(1 - VC.clamp(t, 0, 1), 4),
    outCubic: (t) => 1 - Math.pow(1 - VC.clamp(t, 0, 1), 3)
  };

  /* Runs `cb(isVisible)` whenever an element enters or leaves the viewport. */
  VC.watchVisible = (el, cb, threshold, late) => {
    /* while the page veil is closed, a section that comes into view waits for it to open before it starts its own entrance;
       with `late`, until the veil has left the screen altogether (an entrance that must not be covered, like the closing scene) */
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      const hold = e.isIntersecting && VC.veil && (late ? VC.veil.active() : VC.veil.covered());
      if (hold) (late ? VC.veil.whenClear : VC.veil.whenOpen)(() => cb(true, e), el);
      else cb(e.isIntersecting, e);
    }), { threshold: threshold || 0 });
    io.observe(el);
    return io;
  };

  VC.isCoarse = () => window.matchMedia('(pointer: coarse)').matches;
  VC.isNarrow = () => window.matchMedia('(max-width: 719px)').matches;
})((window.VIACOLD = window.VIACOLD || {}));
