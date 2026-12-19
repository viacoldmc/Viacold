/* Selected Work — a dark studio with the work hanging in it (section #work).
   The captures from content/closing.js are panes of glass floating in the room, reflected in the polished floor, and out of focus
   at first. The camera drifts in and around them while the focus finds each one in turn, then the three blades of the mark come
   out of the depths, pass between the screens (which bend behind the glass) and lock into the Viacold mark. The focus settles
   on the mark; the work stays around it as a soft gallery. After that the scene keeps breathing: the mark floats and sways, the
   screens drift, a glint crosses the glass every few seconds. No streaks, no rays — only the room, the glass and its light.
   Everything is a function of time, so VC.closingUI.seek(t) draws any frame.
   The screens are the buttons: once the scene has settled, every screen with an href is a real link (<a>) laid over its place on
   the glass (glassmark's project() gives the corners, a matrix3d bends the box onto them, every frame). The screen under the cursor
   — or the focused one — comes forward along the line to the eye, turns toward the cursor, sharpens and brightens while the others
   dim a little, and a label with the project's name follows the cursor. A touch is simply a tap on the link.
   Plays once when ≥55% of the section is on screen. Without WebGL2 a still picture of the final frame takes its place, and the
   projects are plain links under it. */
(function (VC) {
  const { $, clamp, lerp, ease } = VC;

  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-arrow"/></svg>';

  /* a destination counts only if it is http(s), mailto/tel, or a relative path; anything else (javascript:, data:, empty, "#") is not a link */
  const hasTarget = (href) => {
    if (typeof href !== 'string') return false;
    const h = href.trim();
    if (!h || h === '#') return false;
    if (/^[a-z][a-z0-9+.-]*:/i.test(h)) return /^(https?:|mailto:|tel:)/i.test(h);
    return !h.startsWith('//');
  };

  /* the box (w × h, origin top-left) bent onto the four corners of a pane [TL, TR, BR, BL]: a CSS matrix3d that carries the unit
     square onto a quadrilateral (a projective map), so the link has the pane's perspective and is hit-tested as such */
  function bend(q, w, h) {
    const [p0, p1, p2, p3] = q;
    const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dx3 = p0[0] - p1[0] + p2[0] - p3[0];
    const dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], dy3 = p0[1] - p1[1] + p2[1] - p3[1];
    const den = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(den) < 1e-6) return null;
    const g = (dx3 * dy2 - dx2 * dy3) / den, k = (dx1 * dy3 - dx3 * dy1) / den;
    const a = p1[0] - p0[0] + g * p1[0], b = p3[0] - p0[0] + k * p3[0];
    const d = p1[1] - p0[1] + g * p1[1], e = p3[1] - p0[1] + k * p3[1];
    const n = (v) => Number(v.toPrecision(9));
    return 'matrix3d(' + [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, p0[0], p0[1], 0, 1].map(n).join(',') + ')';
  }
  const TL = { blades: [3.2, 3.45, 3.75], fly: 2.6, cam: 6.4, glint: 5.0, done: 6.0, end: 7.0 };
  const camEase = VC.bezier(0.42, 0, 0.12, 1);
  const flyEase = VC.bezier(0.2, 0.8, 0.22, 1);

  const FOV = 0.5;
  const HALF_H = 3.05, HALF_W = 2.2;     // what the frame holds around the mark at rest, in world units
  const PANEL = [2.5, 1.5625];           // 16:10, like the captures

  /* the room, as the frame sees it: x and y on the screen (-1…1), depth behind (−) or in front of (+) the mark, turn, tilt, size */
  const DESK = [
    [-0.80, 0.16, -2.4, 0.44, 0.02, 1.0],
    [0.80, 0.34, -3.2, -0.40, -0.02, 1.0],
    [-0.50, 0.64, -6.0, 0.28, 0.03, 1.1],
    [0.97, -0.06, 1.6, -0.50, 0, 1.05],
    [-0.98, -0.08, 1.4, 0.52, 0, 1.0],
    [0.08, 0.70, -7.5, 0, 0.04, 1.25],
    [0.52, 0.66, -5.0, -0.22, 0.03, 0.95],
    [-0.93, 0.62, -5.6, 0.45, 0, 1.0]
  ];
  const NARROW = [
    [-0.58, 0.64, -3.6, 0.26, 0, 1.0],
    [0.62, 0.76, -6.5, -0.26, 0, 1.1],
    [-0.74, 0.30, -5.2, 0.42, 0, 1.0],
    [0.78, 0.38, -3.4, -0.46, 0, 0.95],
    [-0.80, -0.06, 1.4, 0.5, 0, 0.85],
    [0.0, 0.72, -10.0, 0, 0, 1.4],
    [0.82, -0.06, 1.0, -0.5, 0, 0.85],
    [-0.1, 0.54, -9.0, 0.12, 0, 1.2]
  ];
  const COUNT = DESK.length;             // the screens hanging in the room (DESK and NARROW both place eight)
  /* where each pane comes from, relative to its place: sideways, down, back */
  const ENTER = (i) => [(i % 2 ? 1 : -1) * (0.7 + 0.12 * (i % 3)), -0.3, -2.8 - 0.4 * (i % 3)];

  /* a stand-in screen, for a capture without a picture */
  const MOCKS = [['#0d3b30', '#f3efe3', '#2fbf93'], ['#f3efe3', '#173a31', '#b98b4d'], ['#10201c', '#e7e1cf', '#6fe3bc'], ['#e8e3d4', '#0b4639', '#d0a15f'], ['#14282a', '#efe9d8', '#8fd4c3'], ['#f0ebdd', '#1b4a3c', '#c97b5b']];
  function drawMock(ctx, w, h, i) {
    const [bg, fg, ac] = MOCKS[i % MOCKS.length];
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ac; ctx.beginPath(); ctx.arc(w * 0.07, h * 0.09, h * 0.035, 0, 6.3); ctx.fill();
    ctx.globalAlpha = 0.4; ctx.fillStyle = fg;
    [0.7, 0.8, 0.9].forEach((x) => ctx.fillRect(w * x, h * 0.085, w * 0.07, h * 0.012));
    ctx.globalAlpha = 0.35; ctx.fillStyle = ac; ctx.fillRect(w * 0.07, h * 0.2, w * 0.86, h * 0.36);
    ctx.globalAlpha = 0.3; ctx.fillStyle = fg;
    [0.64, 0.7, 0.76].forEach((y, k) => ctx.fillRect(w * 0.07, h * y, w * (0.62 - k * 0.14), h * 0.016));
    ctx.globalAlpha = 1; ctx.fillStyle = ac; ctx.fillRect(w * 0.07, h * 0.86, w * 0.24, h * 0.06);
  }

  /* a capture cropped the way content/closing.js asks (focus = object-position, zoom ≥ 1), on a 16:10 canvas */
  function cropTo(img, focus, zoom, w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const iw = img.naturalWidth, ih = img.naturalHeight, A = w / h;
    let bw = iw, bh = ih;
    if (iw / ih > A) bw = ih * A; else bh = iw / A;
    const z = Math.max(1, zoom || 1);
    const sw = bw / z, sh = bh / z;
    const f = String(focus || '50% 0%').split(/\s+/).map((v) => clamp(parseFloat(v) / 100, 0, 1));
    const fx = isNaN(f[0]) ? 0.5 : f[0], fy = isNaN(f[1]) ? 0 : f[1];
    ctx.drawImage(img, (iw - sw) * fx, (ih - sh) * fy, sw, sh, 0, 0, w, h);
    return c;
  }

  function init() {
    const section = $('#work');
    if (!section) return;
    const canvas = $('.closing__canvas', section);
    const poster = $('.closing__poster', section);
    const linksBox = $('.closing__links', section);
    const tag = $('.closing__tag', section);
    const fallback = $('.closing__fallback', section);
    if (!canvas) return;

    let gl = null, glWanted = !!(VC.glassmark && VC.glassmark.supported());
    let W = 2, H = 2, dpr = 1, quality = 1, narrow = false, asp = 1.6;
    let fit = { d: 12, oy: 0.1 };
    let layoutSet = DESK;
    let clock = 0, started = false, finished = false, running = false, visible = false, raf = 0, lastNow = 0;
    let texCount = 0, picturesReady = false, loadingPictures = false, failed = false;
    let frames = 0, slow = 0, calm = 0, frozen = null;
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');

    /* the work as buttons: one link per screen, laid over it. hot = the screen under the cursor (hotPtr) or focused from the keyboard
       (hotKey); hov = how far each one has come forward (0…1, with inertia); aim = where on it the cursor is (−1…1) */
    const hov = new Array(COUNT).fill(0);
    const aim = Array.from({ length: COUNT }, () => ({ x: 0, y: 0 }));
    const rel = { x: 0, y: 0 };
    let anchors = [], quads = [], hotPtr = -1, hotKey = -1, hot = -1, hovAny = 0, live = false, tagW = 0, tagH = 0;
    const entryOf = (i) => { const l = VC.closing.screenshots || []; return l.length ? l[i % l.length] : null; };

    /* ------------------------------------------------------------------ the glass, built when the section comes near */
    function create() {
      if (gl || failed || !glWanted) return;
      gl = VC.glassmark.create(canvas, { panels: PANEL.length, refract: true });
      if (!gl) { glWanted = false; showPoster(); return; }
      layout();
      gl.onReady(() => { layout(); loadPictures(); });
    }
    function showPoster() {
      section.classList.add('no-gl');
      section.classList.remove('has-gl');
      if (poster) poster.hidden = false;
    }

    function loadPictures() {
      if (!gl || !gl.ready || loadingPictures || picturesReady) return;
      loadingPictures = true;
      const list = VC.closing.screenshots || [];
      const jobs = list.map((c, i) => new Promise((resolve) => {
        const m = (narrow && c.mobile) || c;
        const done = (canvasEl) => resolve(canvasEl);
        if (!c.src) { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; drawMock(cv.getContext('2d'), 1024, 640, c.mock != null ? c.mock : i); done(cv); return; }
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => done(cropTo(img, m.focus, Number(m.zoom) || 1, 1280, 800));
        img.onerror = () => { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; drawMock(cv.getContext('2d'), 1024, 640, i); done(cv); };
        img.src = c.src;
      }));
      Promise.all(jobs).then((cvs) => {
        if (!gl) return;
        if (!cvs.length) { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; drawMock(cv.getContext('2d'), 1024, 640, 0); cvs.push(cv); }
        cvs.forEach((cv) => gl.addPanelImage(cv));
        texCount = cvs.length;
        picturesReady = true;
        section.classList.add('has-gl');
        if (frozen != null) draw(frozen, frozen);
        else if (VC.reduced()) showFinal();
        else if (visible && started) play();
        else if (!started) draw(0, 0);
      });
    }

    /* ------------------------------------------------------------------ everything that depends on the screen size */
    function layout() {
      const r = section.getBoundingClientRect();
      W = Math.max(2, r.width); H = Math.max(2, r.height);
      narrow = VC.isNarrow();
      asp = W / H;
      layoutSet = asp < 0.9 ? NARROW : DESK;
      /* the thin lit edges of the glass break into dots at 1×, so a desktop draws at least 1.5× (within a budget of pixels) */
      const screen = window.devicePixelRatio || 1;
      dpr = Math.min(narrow ? Math.min(screen, 2) : Math.min(Math.max(screen, 1.5), 2), Math.max(1, Math.sqrt(6e6 / (W * H)))) * quality;
      if (gl) gl.resize(Math.round(W * dpr), Math.round(H * dpr));
      const th = Math.tan(FOV / 2);
      fit.d = Math.max(HALF_H / th, HALF_W / (th * asp)) * (asp > 2 ? 1 : 1);
      fit.oy = asp < 0.9 ? 0.2 : 0.12;
    }

    /* ------------------------------------------------------------------ the room at time t (entrance) and time (the clock that never stops) */
    function stateAt(t, time) {
      const k = camEase(clamp(t / TL.cam, 0, 1));
      const idle = sstep(4.2, 6.6, t);
      const sway = (Math.sin(time * 0.27) * 0.3 + Math.sin(time * 0.11 + 1.0) * 0.08) * idle;

      /* the focus: soft at the start, finding the screens, then settling on the mark */
      const focusK = t < 2.6 ? lerp(2.1, 0.42, sstep(0.1, 2.5, t)) : lerp(0.42, 1.45, sstep(3.0, 5.6, t));
      const bright = lerp(1.0, 0.8, sstep(3.4, 6.0, t));

      /* the camera, worked out first: a screen that comes forward travels along the line to the eye */
      const camD = lerp(fit.d * 1.34, fit.d, k);
      const camEl = lerp(0.0, 0.07, k) - tilt.y * 0.05 * idle + Math.sin(time * 0.29) * 0.008 * idle;
      const camAz = lerp(-0.46, 0, k) + Math.sin(time * 0.16) * 0.045 * idle + tilt.x * 0.16 * idle;
      const tgt = [0, -0.06 + Math.sin(time * 0.4) * 0.02 * idle, 0];
      const eye = [tgt[0] + camD * Math.sin(camAz) * Math.cos(camEl), tgt[1] + camD * Math.sin(camEl), tgt[2] + camD * Math.cos(camAz) * Math.cos(camEl)];
      const on = t >= TL.glint;                       // from here the work can be pressed
      const move = VC.reduced() ? 0 : 1;

      const panels = [];
      const n = Math.max(texCount, 1);
      const th = Math.tan(FOV / 2), msz = clamp(0.55 + 0.45 * asp / 1.6, 0.62, 1);
      layoutSet.forEach((q, i) => {
        const depth = fit.d - q[2], hh = depth * th, hw = hh * asp;
        const p = [q[0] * hw, (q[1] - fit.oy) * hh, q[2], q[3], q[4], q[5] * msz];
        const delay = 0.1 + 0.3 * i;
        const alpha = sstep(delay, delay + 1.3, t) * (0.6 + 0.4 * (1 - Math.min(1, Math.abs(p[2]) / 9)));
        const slide = 1 - ease.out(clamp((t - delay) / 3.6, 0, 1));
        const ph = i * 1.9;
        const e = ENTER(i);
        const dz = Math.abs(p[2]);
        const lod = clamp(5 * (1 - Math.exp(-dz * 0.2)) * focusK + (1 - sstep(0, 1.2, t)) * 0.8, 0, 5);
        /* the pane under the cursor: closer to the eye (it stays where it was on the screen, only larger), turned toward the cursor,
           sharp, bright; the rest of the room dims a little. Reduced motion keeps the light and the focus, not the movement. */
        const h = on ? hov[i] : 0;
        let pos = [
          p[0] + e[0] * slide + Math.sin(time * 0.15 + ph) * 0.06 * idle,
          p[1] + e[1] * slide + Math.sin(time * 0.33 + ph) * 0.07 * idle,
          p[2] + e[2] * slide + Math.sin(time * 0.12 + ph * 0.7) * 0.12 * idle
        ];
        if (h > 0.001 && move) pos = pos.map((v, j) => v + (eye[j] - v) * 0.085 * h);
        panels.push({
          tex: i % n,
          pos,
          rot: [
            p[4] + Math.sin(time * 0.21 + ph) * 0.015 * idle + aim[i].y * 0.08 * h * move,
            p[3] + Math.sign(p[0] || 1) * 0.35 * slide + Math.sin(time * 0.19 + ph * 1.3) * 0.035 * idle + aim[i].x * 0.11 * h * move,
            Math.sin(time * 0.27 + ph) * 0.012 * idle
          ],
          size: [PANEL[0] * p[5] * (1 + 0.03 * h * move), PANEL[1] * p[5] * (1 + 0.03 * h * move)],
          alpha: alpha + (1 - alpha) * h,
          lod: lod * (1 - 0.92 * h),
          bright: bright * (1 + 0.3 * h) * (1 - 0.2 * hovAny * (1 - h))
        });
      });

      /* the three blades come out of the depths, between the screens */
      const FROM = [
        { pos: [-1.7, 0.5, -8.0], rot: [0.5, -1.3, 0.7] },
        { pos: [1.8, 0.3, -8.6], rot: [-0.4, 1.3, -0.6] },
        { pos: [0.2, 1.4, -10.0], rot: [0.9, 0.5, -0.9] }
      ];
      const FLOAT = [{ a: [0.010, 0.020, 0.040], r: [0.020, 0.040, 0.015], s: 0.5, p: 0.5 }, { a: [0.010, 0.022, 0.040], r: [0.020, 0.040, 0.015], s: 0.45, p: 2.6 }, { a: [0.034, 0.055, 0.130], r: [0.050, 0.080, 0.040], s: 0.4, p: 4.6 }];
      const blades = FROM.map((f, i) => {
        const p = flyEase(clamp((t - TL.blades[i]) / TL.fly, 0, 1));
        const q = 1 - p, fl = FLOAT[i], b = idle;
        return {
          pos: [f.pos[0] * q + Math.sin(time * fl.s * 0.6 + fl.p) * fl.a[0] * b, f.pos[1] * q + Math.sin(time * fl.s + fl.p) * fl.a[1] * b, f.pos[2] * q + Math.sin(time * fl.s * 0.8 + fl.p * 1.7) * fl.a[2] * b],
          rot: [f.rot[0] * q + Math.sin(time * fl.s * 0.7 + fl.p) * fl.r[0] * b, f.rot[1] * q + Math.sin(time * fl.s * 0.55 + fl.p * 1.3) * fl.r[1] * b, f.rot[2] * q + Math.sin(time * fl.s * 0.45 + fl.p * 0.6) * fl.r[2] * b],
          scale: lerp(0.8, 1, p),
          alpha: sstep(TL.blades[i], TL.blades[i] + 0.7, t)
        };
      });

      /* light: a glint across the glass as it locks, then one every few seconds */
      let sweepAz = -2.4, sweepGain = 0;
      if (t < TL.glint + 2.7) {
        const u = clamp((t - TL.glint) / 2.5, 0, 1);
        sweepAz = lerp(-2.0, 1.7, ease.inOut(u));
        sweepGain = Math.sin(Math.PI * u) * 0.8;
      } else {
        const cyc = 10, run = 2.7, u = ((time - (TL.glint + 2.7)) % cyc) / run;
        if (u >= 0 && u <= 1) { sweepAz = lerp(-2.0, 1.8, ease.inOut(u)); sweepGain = Math.sin(Math.PI * u) * 0.7; }
      }

      return {
        time,
        blades,
        panels,
        yaw: sway,
        fade: 1,
        /* the same dark room as the cover: the glow is a breath, the glass and its light carry the scene */
        glow: lerp(0.12, 0.4, sstep(3.0, 5.6, t)),
        pool: lerp(0.16, 0.42, sstep(0.5, 4.5, t)),
        floor: sstep(0.2, 1.8, t),
        motes: sstep(0.2, 1.6, t),
        bokeh: sstep(1.0, 3.4, t),
        floorY: -1.64,
        bloom: 0.5,
        exposure: 0.95,
        vignette: 0.8,
        centre: [0.5, 0.5 + fit.oy / 2],
        cam: {
          d: camD,
          el: camEl,
          az: camAz,
          fov: FOV,
          roll: 0,
          ox: 0,
          oy: fit.oy,
          target: tgt
        },
        env: { rot: Math.sin(time * 0.17) * 0.3 + time * 0.022, sweepAz, sweepGain },
        sceneDepth: fit.d + 6
      };
    }

    function draw(t, time) {
      if (!(gl && gl.ready && picturesReady)) return;
      const st = stateAt(t, time);
      gl.draw(st);
      setLive(t >= TL.glint);
      placeLinks(st);
    }
    function reveal() { section.classList.add('is-done'); }

    /* ------------------------------------------------------------------ the work as buttons */
    /* one link per screen, from the list in content/closing.js; rebuilt when the language changes (names and labels) */
    function buildLinks() {
      const { t, pick } = VC.i18n;
      const list = VC.closing.screenshots || [];
      anchors = [];
      if (linksBox) linksBox.innerHTML = '';
      for (let i = 0; i < COUNT; i++) {
        const c = entryOf(i);
        if (!linksBox || !c || !hasTarget(c.href)) { anchors.push(null); continue; }
        const href = c.href.trim(), name = (pick(c.name) || '').trim(), view = (pick(c.view) || '').trim();
        const a = document.createElement('a');
        a.className = 'closing__link';
        a.href = href;
        if (/^https?:\/\//i.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
        a.dataset.i = String(i);
        a.hidden = true;
        a.setAttribute('aria-label', name ? t('work.viewIn', { name, view: view || name }) : t('work.viewShort'));
        linksBox.appendChild(a);
        anchors.push(a);
      }
      /* the still picture has no panes to press: the projects, once each, as plain links under it */
      if (fallback) {
        fallback.innerHTML = '';
        const seen = new Set();
        list.forEach((c) => {
          if (!c || !hasTarget(c.href) || seen.has(c.href.trim())) return;
          seen.add(c.href.trim());
          const name = (pick(c.name) || '').trim();
          const li = document.createElement('li');
          const a = document.createElement('a');
          a.className = 'btn btn--line';
          a.href = c.href.trim();
          if (/^https?:\/\//i.test(a.href)) { a.target = '_blank'; a.rel = 'noopener'; }
          a.setAttribute('aria-label', t('work.view', { name }));
          a.innerHTML = '<span></span><svg class="btn__icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-arrow"/></svg>';
          a.firstChild.textContent = name;
          li.appendChild(a);
          fallback.appendChild(li);
        });
      }
    }

    /* the links follow the glass: each one is a box the size of its pane, bent onto the pane's four corners; the nearer pane is on top */
    function placeLinks(st) {
      if (!anchors.length || !gl || !gl.project) return;
      const pr = gl.project(st, W, H);
      for (let i = 0; i < COUNT; i++) {
        const a = anchors[i];
        if (!a) continue;
        const p = pr[i];
        const q = live && p && p.ok && st.panels[i].alpha > 0.35 ? p.pts : null;
        quads[i] = q;
        let m = null, w = 0, h = 0;
        if (q) {
          const xs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
          if (Math.max(...xs) > 0 && Math.min(...xs) < W && Math.max(...ys) > 0 && Math.min(...ys) < H) {
            w = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2;
            h = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2;
            if (w > 8 && h > 8) m = bend(q, w, h);
          }
        }
        if (!m) { if (!a.hidden) a.hidden = true; continue; }
        if (a.hidden) a.hidden = false;
        a.style.width = w.toFixed(1) + 'px';
        a.style.height = h.toFixed(1) + 'px';
        a.style.borderRadius = (0.075 * Math.min(w, h)).toFixed(1) + 'px';
        a.style.transform = m;
        a.style.zIndex = String(Math.round(5000 - p.z * 100));
      }
    }

    /* the scene can be pressed once it has settled; going back before that (QA seek) clears everything */
    function setLive(v) {
      if (v === live) return;
      live = v;
      section.classList.toggle('is-live', v);
      if (!v) { hotPtr = hotKey = hot = -1; hov.fill(0); hovAny = 0; showTag(); }
    }

    /* inertia: each screen eases toward 1 while it is the hot one and back to 0 after; k = 1 snaps (when nothing is animating) */
    function stepHover(k) {
      for (let i = 0; i < COUNT; i++) {
        const want = live && i === hot ? 1 : 0;
        hov[i] += (want - hov[i]) * k;
        if (!want && hov[i] < 0.002) hov[i] = 0;
        aim[i].x += ((i === hotPtr ? rel.x : 0) - aim[i].x) * k;
        aim[i].y += ((i === hotPtr ? rel.y : 0) - aim[i].y) * k;
      }
      hovAny += ((live && hot >= 0 ? 1 : 0) - hovAny) * k;
      if (hot < 0 && hovAny < 0.002) hovAny = 0;
    }
    /* while the clock is stopped (reduced motion, a held frame) a change of the hot screen is drawn at once */
    function refresh() {
      if (running || !picturesReady) return;
      stepHover(1);
      draw(frozen != null ? frozen : finished ? 99 : clock, frozen != null ? frozen : finished ? 8.5 : clock);
    }

    /* the label: the project's name and which view this is, near the cursor (or under the focused screen) */
    function showTag() {
      const c = hot >= 0 && live ? entryOf(hot) : null;
      if (!tag) return;
      if (!c) { tag.classList.remove('is-on'); return; }
      const { pick } = VC.i18n;
      const name = (pick(c.name) || '').trim(), view = (pick(c.view) || '').trim();
      tag.innerHTML = '<b>' + VC.esc(name) + '</b>' + (view ? '<span>' + VC.esc(view) + '</span>' : '') + ARROW;
      tagW = tag.offsetWidth; tagH = tag.offsetHeight;
      tag.classList.add('is-on');
    }
    function putTag(x, y) {
      if (!tag) return;
      tag.style.transform = 'translate3d(' + Math.round(clamp(x, 8, Math.max(8, W - tagW - 8))) + 'px,' + Math.round(clamp(y, 8, Math.max(8, H - tagH - 8))) + 'px,0)';
    }
    function setHot() {
      const h = hotPtr >= 0 ? hotPtr : hotKey;
      if (h === hot) return;
      hot = h;
      showTag();
      refresh();
    }

    /* ------------------------------------------------------------------ clock */
    function frame(now) {
      raf = 0;
      if (!running) return;
      const dt = Math.min(0.05, (now - lastNow) / 1000 || 0.016);
      lastNow = now;
      clock += dt;
      const k = 1 - Math.exp(-dt * 4);
      tilt.x += (tilt.tx - tilt.x) * k; tilt.y += (tilt.ty - tilt.y) * k;
      stepHover(1 - Math.exp(-dt * 9));
      if (clock >= TL.done) reveal();
      if (!finished && clock >= TL.end) finished = true;
      draw(clock, clock);
      /* a machine that cannot keep up draws it a little smaller, and goes back to full as soon as the frames are fluid again:
         one slow moment (a background tab, a busy computer) must not leave the mark blurred for the rest of the visit */
      if (gl && finished) {
        frames++;
        if (dt > 0.034) slow++;
        if (frames >= 90) {
          calm = slow < 10 ? calm + 1 : 0;
          const q = slow > 60 ? 0.7 : calm >= 2 ? 1 : quality;
          if (q !== quality) { quality = q; layout(); draw(clock, clock); }
          frames = 0; slow = 0;
        }
      }
      raf = requestAnimationFrame(frame);
    }
    function play() {
      if (running || !started || !picturesReady || frozen != null || failed) return;
      running = true;
      lastNow = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function pause() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    /* the final state: the mark, at rest, with contact within reach */
    function showFinal() {
      pause();
      finished = true; started = true;
      clock = 99;
      layout();
      draw(99, 8.5);
      reveal();
    }

    /* QA: draw the scene at a fixed time */
    function seek(t) {
      pause();
      create();
      if (gl && gl.ready) loadPictures();
      frozen = t; started = true;
      finished = t >= TL.end;
      clock = t;
      section.classList.toggle('is-done', t >= TL.done);
      draw(t, t);
    }

    /* ------------------------------------------------------------------ wiring */
    layout();
    buildLinks();
    VC.i18n.onChange(() => { buildLinks(); showTag(); });
    section.classList.add(glWanted ? 'is-pending' : 'no-gl');
    if (!glWanted) { showPoster(); reveal(); }

    const relayout = () => requestAnimationFrame(() => { layout(); if (!running) draw(frozen != null ? frozen : finished ? 99 : clock, finished ? 8.5 : clock); });
    window.addEventListener('resize', relayout);
    if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(section);
    VC.onReducedChange(() => { if (VC.reduced() && !finished) showFinal(); });

    /* build the glass and fetch the pictures ahead of the visit. The section sits right under the cover now, so it waits until the
       cover has finished its own entrance (two scenes building at once would stutter); reaching the section sooner builds it at once. */
    const t0 = performance.now();
    const warm = () => {
      if (gl || failed) return;
      if (document.body.dataset.intro === 'done' || performance.now() - t0 > 14000) { setTimeout(create, 700); return; }
      setTimeout(warm, 400);
    };
    warm();

    VC.watchVisible(section, (v, entry) => {
      visible = v;
      if (!glWanted) return;
      if (!v) {
        pause();
        if (started && !finished && picturesReady) {
          /* left before it ended: a glimpse starts over next time, a long look is not made to wait again */
          if (clock > 1.2) { clock = 99; finished = true; draw(99, 8.5); reveal(); }
          else { started = false; clock = 0; draw(0, 0); }
        }
        return;
      }
      create();
      if (VC.reduced()) { if (picturesReady && !finished) showFinal(); started = true; return; }
      if (!started && entry.intersectionRatio >= 0.55) { started = true; if (picturesReady) play(); }
      else if (started) play();
    }, [0, 0.55], true);                                   /* late: the veil must have left before the animation begins, it is never covered */
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
      else if (visible && started) play();
    });

    /* cursor: the room turns a little toward it, with inertia (touch screens keep it still), and the screen under it comes forward */
    section.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = section.getBoundingClientRect();
      if (fine.matches && !VC.reduced()) {
        tilt.tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
        tilt.ty = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      }
      const a = live && e.target.closest ? e.target.closest('.closing__link') : null;
      const i = a ? Number(a.dataset.i) : -1;
      if (a) {
        const b = a.getBoundingClientRect();
        rel.x = clamp((e.clientX - (b.left + b.width / 2)) / (b.width / 2), -1, 1);
        rel.y = clamp((e.clientY - (b.top + b.height / 2)) / (b.height / 2), -1, 1);
      }
      if (i !== hotPtr) { hotPtr = i; setHot(); }
      if (i >= 0) { const x = e.clientX - r.left, y = e.clientY - r.top; putTag(x + 18 + tagW > W - 10 ? x - 18 - tagW : x + 18, y + 22 + tagH > H - 10 ? y - 22 - tagH : y + 22); }
    });
    section.addEventListener('pointerleave', () => { tilt.tx = 0; tilt.ty = 0; if (hotPtr >= 0) { hotPtr = -1; setHot(); } });
    /* from the keyboard: the focused screen comes forward too, with its label under it */
    linksBox.addEventListener('focusin', (e) => {
      const a = e.target.closest('.closing__link');
      if (!a || !a.matches(':focus-visible')) return;
      hotKey = Number(a.dataset.i);
      setHot();
      const q = quads[hotKey];
      if (q) putTag((q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4 - tagW / 2, Math.max(q[0][1], q[1][1], q[2][1], q[3][1]) + 14);
    });
    linksBox.addEventListener('focusout', () => { if (hotKey >= 0) { hotKey = -1; setHot(); } });

    VC.closingUI.seek = seek;
    VC.closingUI.timeline = () => TL;
    VC.closingUI.gl = () => gl;
    VC.closingUI.links = () => anchors;
    VC.closingUI.hover = (i) => { hotPtr = i; if (i >= 0) { rel.x = 0; rel.y = 0; } setHot(); };   // QA: force the hot screen
  }

  VC.closingUI = { init };
})((window.VIACOLD = window.VIACOLD || {}));
