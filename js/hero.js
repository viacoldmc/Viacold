/* Cover: Viacold, Digital Management and Consulting.
   A jade plant (polished dark-emerald blades with a cream edge of light, js/plant.js) grows up from the bottom of the cover, in front
   of the brand word so the points of its blades cross the letters, and around them float the screens of the work a business runs on
   (revenue, pipeline, plan, menu, customers, messages, loyalty card, launch checklist), drawn as panes of glass over a polished floor.
   After the intro the leaves unfurl one after another, the screens drift in out of focus and settle, and the title arrives in front.
   Then the scene never stops: the leaves sway in a wind that runs up each blade, the screens bob, and everything answers the cursor —
   the room turns toward it, a glint of light follows it, screens near the pointer lean toward it and step aside, leaves near it lean
   away and catch the light. Touch screens keep the ambient motion. Without WebGL2 the page keeps a still poster of the screens (the
   plant is still alive); with reduced motion it rests on one frame. */
(function (VC) {
  const { $, clamp, lerp, ease } = VC;

  const T = { nav: 1.1, h1: 1.6, h2: 2.1, cta: 2.6, glint: 2.4, end: 3.5 };
  const flyEase = VC.bezier(0.16, 0.84, 0.24, 1);
  const camEase = VC.bezier(0.45, 0, 0.14, 1);
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const FOV = 0.5;
  const PANEL = [2.5, 1.5625];

  /* the frame the screens are laid out in: half the height of the stage, in world units (it comes from the glass halo this cover
     used to have; keeping it keeps every screen exactly where it was) */
  const RING_WORLD = 2.25;
  const FLOOR_Y = -(RING_WORLD + 0.18);

  /* the screens, as the frame sees them: x and y on the screen (−1…1), depth behind (−) or in front of (+) the title, turn, tilt, size */
  const DESK = [
    [-0.84, 0.22, -1.5, 0.40, 0.02, 1.0],
    [0.84, 0.30, -2.0, -0.40, -0.02, 1.0],
    [-0.95, -0.28, 1.8, 0.52, 0, 1.05],
    [0.95, -0.24, 1.6, -0.52, 0, 1.05],
    [-0.64, 0.66, -4.8, 0.28, 0.03, 1.1],
    [0.64, 0.68, -5.2, -0.26, 0.03, 1.1],
    [-0.76, -0.52, -3.4, 0.32, 0, 0.95],
    [0.74, -0.54, -3.8, -0.3, 0, 0.95],
    [-0.08, 0.92, -9.5, 0, 0.04, 1.3]
  ];
  const NARROW = [
    [-0.52, 0.72, -3.0, 0.3, 0, 1.0],
    [0.54, 0.84, -5.5, -0.3, 0, 1.1],
    [-0.94, 0.26, -1.0, 0.5, 0, 0.9],
    [0.95, 0.18, -1.5, -0.5, 0, 0.9],
    [0.0, 0.48, -9.0, 0, 0.02, 1.3],
    [-0.9, -0.30, -6, 0.3, 0, 1.0],
    [0.9, -0.38, -6, -0.3, 0, 1.0]
  ];
  /* which picture each screen carries (the ones nearest the title are the ones people will read) */
  const TEX = [0, 1, 5, 6, 2, 3, 4, 7, 3];
  const ENTER = (i) => [(i % 2 ? 1 : -1) * (1.1 + 0.2 * (i % 3)), -0.25 + 0.2 * (i % 2), -3.2 - 0.5 * (i % 3)];

  function init() {
    const hero = $('#top');
    const canvas = $('.hero__canvas', hero);
    const stage = $('.hero__stage', hero);
    const brand = $('.hero__line--brand', hero);
    const poster = $('.hero__poster', hero);
    if (!hero || !canvas) return;

    let gl = VC.glassmark && VC.glassmark.supported() ? VC.glassmark.create(canvas, { panels: PANEL.length, refract: true, shapes: [], centre: [0, 0] }) : null;

    const leavesCanvas = $('.hero__leaves', hero);
    const leaves = VC.plant && leavesCanvas ? VC.plant.create(leavesCanvas) : null;

    let W = 2, H = 2, asp = 1.6, dpr = 1, quality = 1, narrow = false;
    let fit = { d: 11, oy: 0, cx: 0.5, cy: 0.5 };
    let layoutSet = DESK;
    let started = false, introDone = false, running = false, visible = true, raf = 0, lastNow = 0, clock = 0;
    let picturesReady = false, frozen = null, frames = 0, slow = 0, calm = 0;
    const flags = { l1: false, l2: false, cta: false, nav: false };

    /* the cursor: smoothed position (−1…1, y up), how fast it is moving, and whether it is over the cover */
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0, speed: 0, lx: 0, ly: 0 };
    const springs = [];    // one per screen: offset (x, y), lean (yaw, pitch) and their velocities

    function layout() {
      const r = hero.getBoundingClientRect();
      W = Math.max(2, r.width); H = Math.max(2, r.height);
      asp = W / H;
      narrow = VC.isNarrow();
      layoutSet = asp < 0.9 ? NARROW : DESK;
      dpr = Math.min(window.devicePixelRatio || 1, narrow ? 2 : 1.6) * quality;
      if (gl) gl.resize(Math.round(W * dpr), Math.round(H * dpr));
      const s = stage.getBoundingClientRect();
      const th = Math.tan(FOV / 2);
      const ringPx = Math.max(60, Math.min(s.width, s.height));                  // side of the stage (the square the title and the plant are centred in), on screen
      const halfH = (H * RING_WORLD) / ringPx;                                    // half of what the frame holds, in world units
      const cx = (s.left - r.left + s.width / 2) / W, cy = (s.top - r.top + s.height / 2) / H;
      fit = { d: halfH / th, oy: -(cy * 2 - 1), cx, cy: 1 - cy };
      if (leaves) leaves.layout(W, H, Math.min(window.devicePixelRatio || 1, 1.75) * Math.max(0.75, quality), { width: s.width, height: s.height, cx: s.left - r.left + s.width / 2, word: wordBox(r) });
    }

    /* where the brand word is on the cover, and the space between its O and its L (the plant is sized and placed with them) */
    function wordBox(r) {
      if (!brand) return null;
      const b = brand.getBoundingClientRect();
      const box = { top: b.top - r.top, height: b.height, gap: null };
      const text = brand.firstElementChild && brand.firstElementChild.firstChild;
      if (text && text.nodeType === 3 && text.length >= 6) {
        const o = document.createRange();
        o.setStart(text, 4); o.setEnd(text, 5);
        box.gap = o.getBoundingClientRect().right - (parseFloat(getComputedStyle(brand).letterSpacing) || 0) / 2 - r.left;
      }
      return box;
    }

    function loadPictures() {
      if (!gl || !VC.uicards) return;
      VC.uicards.fontsReady().then(() => {
        let i = 0;
        (function next() {
          if (!gl) return;
          if (i >= VC.uicards.count) { picturesReady = true; layout(); onAllReady(); return; }
          gl.addPanelImage(VC.uicards.make(i++));
          setTimeout(next, 0);
        })();
      });
    }
    const waiting = [];
    const glOK = () => !gl || (gl.ready && picturesReady);
    function onAllReady() { if (glOK()) waiting.splice(0).forEach((f) => f()); }
    function whenReady(f) { if (glOK()) f(); else waiting.push(f); }
    if (gl) { gl.onReady(() => { layout(); onAllReady(); }); loadPictures(); }
    if (leaves) leaves.onReady(() => { layout(); redraw(); });

    /* ------------------------------------------------------------------ the room at time t (entrance) and time (the clock that never stops) */
    function stateAt(t, time) {
      const th = Math.tan(FOV / 2);
      const k = camEase(clamp(t / 3.6, 0, 1));
      const idle = sstep(2.0, 4.2, t);
      const px = ptr.x, py = ptr.y;

      /* the screens */
      const n = Math.max(gl ? gl.panelCount : 0, 1);
      const msz = clamp(0.55 + 0.45 * asp / 1.6, 0.62, 1);
      const focusK = lerp(2.0, 0.9, sstep(0.1, 3.2, t));
      const panels = layoutSet.map((q, i) => {
        const depth = fit.d - q[2], hh = depth * th, hw = hh * asp;
        const bx = q[0] * hw, by = (q[1] - fit.oy) * hh;
        const delay = 0.15 + 0.2 * i;
        const alpha = sstep(delay, delay + 1.2, t) * (0.62 + 0.38 * (1 - Math.min(1, Math.abs(q[2]) / 10)));
        const slide = 1 - ease.out(clamp((t - delay) / 3.4, 0, 1));
        const ph = i * 1.9, e = ENTER(i), sp = springs[i] || { x: 0, y: 0, yaw: 0, pitch: 0 };
        const dz = Math.abs(q[2]);
        const lod = clamp(5 * (1 - Math.exp(-Math.max(0, dz - 0.6) * 0.2)) * focusK + (1 - sstep(0, 1.4, t)) * 0.9, 0, 5);
        return {
          tex: TEX[i] % n,
          pos: [
            bx + e[0] * slide + sp.x + Math.sin(time * 0.15 + ph) * 0.07 * idle,
            by + e[1] * slide + sp.y + Math.sin(time * 0.33 + ph) * 0.09 * idle,
            q[2] + e[2] * slide + Math.sin(time * 0.12 + ph * 0.7) * 0.14 * idle
          ],
          rot: [q[4] + sp.pitch + Math.sin(time * 0.21 + ph) * 0.016 * idle, q[3] + Math.sign(q[0] || 1) * 0.4 * slide + sp.yaw + Math.sin(time * 0.19 + ph * 1.3) * 0.04 * idle, Math.sin(time * 0.27 + ph) * 0.014 * idle],
          size: [PANEL[0] * q[5] * msz, PANEL[1] * q[5] * msz],
          alpha,
          lod,
          bright: 1.0
        };
      });

      /* light: a glint across the glass as the title lands, then a slow one every few seconds, and one that follows the cursor */
      let sweepAz = -2.4, sweepGain = 0;
      if (t < T.glint + 2.2) {
        const u = clamp((t - T.glint + 0.7) / 2.3, 0, 1);
        sweepAz = lerp(-2.0, 1.7, ease.inOut(u));
        sweepGain = Math.sin(Math.PI * u) * 0.8;
      } else {
        const cyc = 9.5, run = 2.7, u = ((time - (T.glint + 2.2)) % cyc) / run;
        if (u >= 0 && u <= 1) { sweepAz = lerp(-2.0, 1.8, ease.inOut(u)); sweepGain = Math.sin(Math.PI * u) * 0.7; }
      }
      const follow = ptr.speed * ptr.on * idle;
      if (follow > sweepGain) { sweepAz = px * 1.9; sweepGain = Math.min(0.95, follow); }

      return {
        time,
        blades: [],
        panels,
        yaw: (Math.sin(time * 0.24) * 0.2 + Math.sin(time * 0.1 + 1) * 0.06) * idle + px * 0.2 * idle + (1 - k) * 0.5,
        fade: 1,
        /* a dark room: the green that glows behind the glass is a breath, not a wash */
        glow: lerp(0.14, 0.36, sstep(0.6, 3.4, t)) * (asp < 0.9 ? 0.7 : 1),
        pool: lerp(0.16, 0.4, sstep(0.4, 3.0, t)) * (asp < 0.9 ? 0.7 : 1),
        floor: sstep(0.2, 1.8, t),
        motes: sstep(0.2, 1.6, t),
        bokeh: sstep(1.0, 3.4, t),
        floorY: FLOOR_Y,
        bloom: 0.5,
        exposure: 0.95,
        vignette: 0.8,
        centre: [fit.cx, fit.cy],
        cam: {
          d: lerp(fit.d * 1.28, fit.d, k),
          el: lerp(-0.02, 0.06, k) - py * 0.05 * idle + Math.sin(time * 0.29) * 0.008 * idle,
          az: lerp(-0.4, 0, k) + Math.sin(time * 0.16) * 0.04 * idle + px * 0.14 * idle,
          fov: FOV,
          roll: 0,
          ox: 0,
          oy: fit.oy,
          target: [0, 0.0, 0]
        },
        env: { rot: Math.sin(time * 0.17) * 0.3 + time * 0.022 + px * 0.5 * idle, sweepAz, sweepGain },
        sceneDepth: fit.d + 7
      };
    }

    /* the screens answer the cursor: each leans toward it and steps aside when it comes close */
    function stepSprings(dt) {
      const th = Math.tan(FOV / 2);
      const kS = 70, cD = 11;
      layoutSet.forEach((q, i) => {
        const sp = springs[i] || (springs[i] = { x: 0, y: 0, vx: 0, vy: 0, yaw: 0, pitch: 0, vyaw: 0, vpitch: 0 });
        const depth = fit.d - q[2], hh = depth * th;
        const dx = q[0] - ptr.x, dy = q[1] - ptr.y;
        const dist = Math.hypot(dx * asp, dy);
        const f = ptr.on * sstep(0.62, 0.0, dist);
        const inv = dist > 1e-4 ? 1 / dist : 0;
        const tx = (dx * asp * inv) * f * 0.5 * (hh / 3), ty = (dy * inv) * f * 0.5 * (hh / 3);
        const tyaw = clamp(-dx * 0.55, -0.4, 0.4) * f + ptr.x * 0.1 * ptr.on;
        const tpitch = clamp(dy * 0.4, -0.3, 0.3) * f;
        sp.vx += ((tx - sp.x) * kS - sp.vx * cD) * dt; sp.x += sp.vx * dt;
        sp.vy += ((ty - sp.y) * kS - sp.vy * cD) * dt; sp.y += sp.vy * dt;
        sp.vyaw += ((tyaw - sp.yaw) * kS - sp.vyaw * cD) * dt; sp.yaw += sp.vyaw * dt;
        sp.vpitch += ((tpitch - sp.pitch) * kS - sp.vpitch * cD) * dt; sp.pitch += sp.vpitch * dt;
      });
    }

    function copyAt(t) {
      if (!flags.l1 && t >= T.h1) { flags.l1 = true; hero.classList.add('is-l1'); }
      if (!flags.l2 && t >= T.h2) { flags.l2 = true; hero.classList.add('is-l2'); }
      if (!flags.cta && t >= T.cta) { flags.cta = true; hero.classList.add('is-cta'); }
      if (!flags.nav && t >= T.nav) { flags.nav = true; document.body.classList.add('is-nav-ready'); }
    }
    function showAllCopy() {
      Object.keys(flags).forEach((k) => (flags[k] = true));
      hero.classList.add('is-l1', 'is-l2', 'is-cta', 'is-revealed');
      document.body.classList.add('is-nav-ready');
    }

    /* one picture of the cover; dt = 0 holds the springs still, still = true ignores the cursor */
    function draw(t, time, dt, still) {
      if (gl && gl.ready && picturesReady) gl.draw(stateAt(t, time));
      if (leaves && leaves.ready) leaves.draw(dt || 0, t, time, still ? null : ptr);
    }
    function redraw() {
      if (running) return;
      draw(frozen != null ? frozen : introDone || VC.reduced() ? 99 : 0, frozen != null ? frozen : introDone ? 7.5 : 0, 0, true);
    }

    function finishIntro() {
      if (introDone) return;
      introDone = true;
      showAllCopy();
      document.body.dataset.intro = 'done';
    }

    function frame(now) {
      raf = 0;
      if (!running) return;
      const dt = Math.min(0.05, (now - lastNow) / 1000 || 0.016);
      lastNow = now;
      clock += dt;
      const k = 1 - Math.exp(-dt * 6);
      ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k; ptr.on += (ptr.ton - ptr.on) * (1 - Math.exp(-dt * 4));
      ptr.speed *= Math.exp(-dt * 2.6);
      stepSprings(dt);
      copyAt(clock);
      if (!introDone && clock >= T.end) finishIntro();
      draw(clock, clock, dt);

      /* a weak GPU trades a little resolution for smoothness once the entrance is over, and takes it back as soon as the frames
         are fluid again: one slow moment must not leave the cover blurred for the rest of the visit */
      if (gl && introDone) {
        frames++;
        if (dt > 0.034) slow++;
        if (frames >= 90) {
          calm = slow < 10 ? calm + 1 : 0;
          const q = slow > 60 ? 0.8 : calm >= 2 ? 1 : quality;
          if (q !== quality) { quality = q; layout(); draw(clock, clock, 0); }
          frames = 0; slow = 0;
        }
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running || VC.reduced() || !visible || document.hidden || !started || frozen != null || !glOK()) return;
      running = true;
      lastNow = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function drawStatic() {
      stop();
      finishIntro();
      clock = 99;
      draw(99, 7.5, 0, true);
    }

    /* QA: render the entrance at a fixed time, without the clock */
    function seek(t) {
      stop();
      frozen = t;
      started = true;
      document.body.dataset.intro = t >= T.end ? 'done' : 'playing';
      draw(t, t, 0);
      hero.classList.toggle('is-l1', t >= T.h1);
      hero.classList.toggle('is-l2', t >= T.h2);
      hero.classList.toggle('is-cta', t >= T.cta);
      if (t >= T.nav) document.body.classList.add('is-nav-ready');
    }

    /* no WebGL2 (or the glass could not be built): the poster stays and the copy keeps its timings */
    function stillMode() {
      gl = null;
      hero.classList.remove('has-gl');
      hero.classList.add('no-gl');
      if (poster) poster.hidden = false;
      if (VC.reduced()) { showAllCopy(); document.body.dataset.intro = 'done'; redraw(); return; }
      document.body.dataset.intro = 'playing';
      [[T.h1, 'is-l1'], [T.h2, 'is-l2'], [T.cta, 'is-cta']].forEach(([at, cls]) => setTimeout(() => hero.classList.add(cls), at * 1000));
      setTimeout(() => document.body.classList.add('is-nav-ready'), T.nav * 1000);
      setTimeout(finishIntro, T.end * 1000);
      clock = 0;
      start();                                   // the plant does not need WebGL
    }

    /* the intro has revealed the stage: the entrance starts now */
    function go() {
      if (started) return;
      if (!gl) { started = true; stillMode(); return; }
      if (!glOK()) {
        /* the glass and the screens are still being built: give them a moment, then fall back to the poster */
        let waited = false;
        const t = setTimeout(() => { waited = true; started = true; stillMode(); }, 4500);
        whenReady(() => { if (waited) return; clearTimeout(t); go(); });
        return;
      }
      started = true;
      layout();
      hero.classList.add('has-gl');
      const jumpedPast = window.scrollY > H * 0.6;
      if (VC.reduced() || jumpedPast) { drawStatic(); return; }
      document.body.dataset.intro = 'playing';
      clock = 0;
      draw(0, 0, 0, true);
      start();
    }

    layout();
    hero.classList.add(gl ? 'has-gl' : 'no-gl');
    if (gl) whenReady(() => { layout(); if (!running && !started) { clock = 0; draw(0, 0, 0, true); } });   // first frame is ready before the intro lifts

    const relayout = () => requestAnimationFrame(() => { layout(); redraw(); });
    window.addEventListener('resize', relayout);
    if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(hero);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(layout));

    VC.watchVisible(hero, (v) => { visible = v; if (v) start(); else stop(); }, 0.02);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

    /* cursor: mouse and pen only */
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    hero.addEventListener('pointermove', (e) => {
      if (!fine.matches || VC.reduced() || e.pointerType === 'touch') return;
      const r = hero.getBoundingClientRect();
      ptr.tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      ptr.ty = clamp(-((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      ptr.ton = 1;
      ptr.speed = Math.min(1, ptr.speed + Math.hypot(ptr.tx - ptr.lx, ptr.ty - ptr.ly) * 2.2);
      ptr.lx = ptr.tx; ptr.ly = ptr.ty;
    });
    hero.addEventListener('pointerleave', () => { ptr.tx = 0; ptr.ty = 0; ptr.ton = 0; });

    VC.onReducedChange(() => { if (VC.reduced()) drawStatic(); else if (introDone) { started = true; start(); } });

    /* wait for the brand intro (if there is one) to open the doors */
    VC.hero.go = go;
    VC.hero.seek = seek;
    VC.hero.timeline = T;
    VC.hero.gl = () => gl;
    /* QA: pretend the cursor is at (x, y), in −1…1 with y up, and let the springs settle for a second of simulated time */
    VC.hero.pointer = (x, y, settle) => {
      ptr.x = ptr.tx = x; ptr.y = ptr.ty = y; ptr.on = ptr.ton = 1; ptr.speed = 0;
      for (let i = 0; i < (settle ? 90 : 0); i++) stepSprings(1 / 60);
      if (running) return;
      const t = frozen != null ? frozen : 99, time = frozen != null ? frozen : 7.5;
      if (gl && gl.ready && picturesReady) gl.draw(stateAt(t, time));
      if (leaves && leaves.ready) { if (settle) leaves.settle(t, time, ptr); else leaves.draw(0, t, time, ptr); }
    };
    VC.hero.leaves = () => leaves;
    if (VC.intro && VC.intro.active()) VC.intro.onReveal(go); else go();
  }

  VC.hero = { init };
})((window.VIACOLD = window.VIACOLD || {}));
