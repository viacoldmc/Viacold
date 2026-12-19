/* Brand intro — "the door of light". A full-screen scene that plays before the landing.
   Dark emerald air and drifting dust → a point of light stretches into a streak → a band of light sweeps across the
   screen and, as it passes, lights the official mark → a vertical seam ignites at the centre and the screen opens along
   it like two doors, light spilling out, and the landing is revealed behind. No text: the mark is alone on the screen.
   The screen is two halves (each with its own canvas) so the mark really does split.
   No on-screen button; Esc skips it. Reduced motion, ?intro=0 and deep links skip it (decided in <head>).
   VC.intro: active(), onReveal(cb), skip(), seek(t) (QA), timeline. */
(function (VC) {
  const { $, $$, clamp, lerp, ease } = VC;

  const TL = { spark: 0.25, streak: 0.55, band0: 1.0, band1: 2.6, seam: 3.35, open: 3.95, doors: 1.25, end: 5.3 };
  const PHI = 0.3;                                  // lean of the light band (radians)
  const DX = Math.cos(PHI), DY = Math.sin(PHI);

  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const sweepEase = VC.bezier(0.5, 0, 0.18, 1);
  const doorEase = VC.bezier(0.72, 0, 0.14, 1);

  let root = null, spill = null, hero = null;
  let halves = [];
  let S = null;
  let sprites = null;
  let state = 'off';                                // off | on | done
  let revealed = false, running = false, frozen = false, leaving = false;
  let raf = 0, clock = 0, lastNow = 0;
  let inertEls = [];
  const listeners = [];

  function sprite(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(0.16, `rgba(${rgb},0.62)`);
    g.addColorStop(0.5, `rgba(${rgb},0.12)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return c;
  }

  /* ------------------------------------------------------------------ layout */
  function layout() {
    const W = Math.max(2, Math.round(root.clientWidth));
    const H = Math.max(2, Math.round(root.clientHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const halfL = Math.floor(W / 2), halfR = W - halfL;
    const Lh = clamp(Math.min(H * 0.3, W * 0.56), 96, 300);
    const cx = halfL, cy = Math.round(H * 0.5);                   /* the mark alone: centred on the screen */
    const s = Lh / VC.fx.VH;
    const logoPath = new Path2D();
    logoPath.addPath(VC.fx.paths.full, new DOMMatrix().translate(cx, cy).scale(s).translate(-VC.fx.VW / 2, -VC.fx.VH / 2));
    const n = Math.round(clamp((W * H) / 8500, 80, 220));
    if (!S || S.n !== n) {
      const r = VC.rng(31);
      const P = [];
      for (let i = 0; i < n; i++) {
        P.push({ x0: r(), y0: r(), z: Math.pow(r(), 1.4), ph: r() * 6.28, fx: 0.2 + r() * 0.5, ax: 0.01 + r() * 0.035, vy: 0.012 + r() * 0.03, tw: 0.8 + r() * 2.4, tint: r() < 0.38 ? 1 : 0, sz: 0.6 + r() * 1.4 });
      }
      S = Object.assign(S || {}, { n, P });
    }
    Object.assign(S, { W, H, dpr, halfL, halfR, Lh, cx, cy, s, logoPath, bw: Math.max(W, H) * 0.1, tr: { cx, cy, s } });
    root.style.setProperty('--half-l', halfL + 'px');
    root.style.setProperty('--half-r', halfR + 'px');
    halves[0].off = 0; halves[0].w = halfL;
    halves[1].off = halfL; halves[1].w = halfR;
    halves.forEach((h) => {
      h.canvas.width = Math.round(h.w * dpr);
      h.canvas.height = Math.round(H * dpr);
    });
  }

  /* ------------------------------------------------------------------ one frame of the scene */
  function frameState(t) {
    const e = Math.abs((S.W / 2) * DX) + Math.abs((S.H / 2) * DY);
    const u = sweepEase(clamp((t - TL.band0) / (TL.band1 - TL.band0), 0, 1));
    const open = clamp((t - TL.open) / TL.doors, 0, 1);
    const k = doorEase(open);
    return {
      appear: sstep(0, 0.6, t),
      hz: ease.out(clamp(t / 1.4, 0, 1)),
      fs: lerp(-e - S.bw * 2.2, e + S.bw * 1.6, u),
      bandA: sstep(TL.band0 - 0.05, TL.band0 + 0.25, t) * (1 - sstep(TL.band1 - 0.25, TL.band1 + 0.05, t)),
      charge: sstep(TL.seam - 0.1, TL.open, t),
      open,
      offL: k * (S.halfL + 16),
      offR: k * (S.halfR + 16),
      flare: sstep(TL.seam + 0.2, TL.open, t) * (1 - sstep(TL.open, TL.open + 0.9, t))
    };
  }

  function paint(h, F, t) {
    const ctx = h.ctx;
    const { W, H, cx, cy, dpr, bw } = S;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, h.canvas.width, h.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, -h.off * dpr, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const R = Math.max(W, H);

    /* the air: emerald haze that drifts, warms as the seam charges, and a second pool low on the left */
    const hx = cx + Math.sin(t * 0.35) * W * 0.04;
    let g = ctx.createRadialGradient(hx, cy, 0, hx, cy, R * 0.62);
    g.addColorStop(0, `rgba(${22 + 50 * F.charge},${80 + 70 * F.charge},${62 + 60 * F.charge},${0.64 * F.hz})`);
    g.addColorStop(0.45, `rgba(10,46,35,${0.36 * F.hz})`);
    g.addColorStop(1, 'rgba(3,7,6,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    g = ctx.createRadialGradient(W * 0.1, H * 1.02, 0, W * 0.1, H * 1.02, R * 0.55);
    g.addColorStop(0, `rgba(20,72,56,${0.4 * F.hz})`);
    g.addColorStop(1, 'rgba(3,7,6,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    /* dust: parallax by depth, lit by the band as it passes and pulled toward the seam as it charges */
    ctx.globalCompositeOperation = 'lighter';
    const dust = S.P;
    for (let i = 0; i < dust.length; i++) {
      const p = dust[i];
      let x = (((p.x0 * W + Math.sin(t * p.fx + p.ph) * p.ax * W) % W) + W) % W;
      const y = (((p.y0 * H - t * p.vy * H * (0.5 + p.z)) % H) + H) % H;
      x = lerp(x, cx, F.charge * 0.1 * (0.4 + p.z));
      const ds = ((x - cx) * DX + (y - cy) * DY - F.fs) / bw;
      const band = F.bandA * Math.exp(-ds * ds) * 3.4;
      const seam = F.charge * Math.exp(-Math.pow((x - cx) / (W * 0.06), 2)) * 2.6;
      const a = (0.1 + 0.34 * p.z) * F.appear * (0.62 + 0.38 * Math.sin(t * p.tw + p.ph)) * (1 + band + seam);
      if (a < 0.01) continue;
      const r = (0.9 + 2.3 * p.z) * p.sz * (1 + 0.5 * (band + seam));
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(p.tint ? sprites.em : sprites.iv, x - r * 3, y - r * 3, r * 6, r * 6);
    }
    ctx.globalAlpha = 1;

    /* a vignette keeps the corners dark and the centre alive */
    ctx.globalCompositeOperation = 'source-over';
    g = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.28, cx, cy, Math.hypot(W, H) * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.globalCompositeOperation = 'lighter';

    /* spark: the first point of light, dissolving behind the mark */
    const sparkA = sstep(TL.spark, TL.spark + 0.5, t) * (1 - sstep(1.3, 1.9, t));
    if (sparkA > 0.01) {
      const sr = lerp(8, 90, ease.out(clamp((t - TL.spark) / 0.9, 0, 1)));
      g = ctx.createRadialGradient(cx, cy, 0, cx, cy, sr);
      g.addColorStop(0, `rgba(255,255,255,${sparkA})`);
      g.addColorStop(0.18, `rgba(190,255,228,${0.55 * sparkA})`);
      g.addColorStop(1, 'rgba(60,200,150,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - sr, cy - sr, sr * 2, sr * 2);
    }

    /* streak: that point stretched into a line, which waits as a faint horizon and flares when the doors part */
    const su = ease.out(clamp((t - TL.streak) / 0.9, 0, 1));
    if (su > 0.001) {
      const len = su * W * 0.4 * (1 + 1.1 * F.flare);
      const sa = (t < 1.1 ? sstep(TL.streak, TL.streak + 0.3, t) : lerp(1, 0.2, sstep(1.1, 2.0, t))) + F.flare * 1.1;
      g = ctx.createLinearGradient(cx - len, 0, cx + len, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, `rgba(235,255,246,${clamp(sa, 0, 1)})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.shadowColor = 'rgba(80,225,170,0.95)';
      ctx.shadowBlur = (16 + 24 * F.flare) * dpr;
      ctx.fillStyle = g;
      ctx.fillRect(cx - len, cy - 1, len * 2, 2);
      ctx.restore();
    }

    /* the mark: halo where it has been lit, then ivory behind the band's edge */
    const nx = -DY, ny = DX;
    const fx0 = cx + DX * F.fs, fy0 = cy + DY * F.fs;
    ctx.save();
    ctx.beginPath();
    const L1 = R * 2;
    ctx.moveTo(fx0 + nx * L1, fy0 + ny * L1);
    ctx.lineTo(fx0 - nx * L1, fy0 - ny * L1);
    ctx.lineTo(fx0 - nx * L1 - DX * L1, fy0 - ny * L1 - DY * L1);
    ctx.lineTo(fx0 + nx * L1 - DX * L1, fy0 + ny * L1 - DY * L1);
    ctx.closePath();
    ctx.clip();
    const haloA = (0.4 + 0.1 * Math.sin(t * 2.2)) * sstep(TL.band0, TL.band0 + 0.6, t) + 0.6 * F.charge;
    VC.fx.drawHalo(ctx, S.tr, haloA);
    ctx.restore();

    ctx.globalCompositeOperation = 'source-over';
    if (t >= TL.band1 + 0.1) {
      ctx.fillStyle = '#F5F3EC';
    } else {
      g = ctx.createLinearGradient(cx + DX * (F.fs - bw * 1.6), cy + DY * (F.fs - bw * 1.6), cx + DX * (F.fs + bw * 0.35), cy + DY * (F.fs + bw * 0.35));
      g.addColorStop(0, 'rgba(245,243,236,1)');
      g.addColorStop(0.7, 'rgba(245,243,236,1)');
      g.addColorStop(0.8, 'rgba(255,255,255,1)');
      g.addColorStop(0.9, 'rgba(160,255,215,0.6)');
      g.addColorStop(1, 'rgba(111,227,188,0)');
      ctx.fillStyle = g;
    }
    if (t >= TL.band0 - 0.2) ctx.fill(S.logoPath);
    if (F.charge > 0.01) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = F.charge * 0.34;
      ctx.fillStyle = 'rgb(150,255,215)';
      ctx.fill(S.logoPath);
      ctx.globalAlpha = 1;
    }

    /* the band: a soft body of light with a hairline at its leading edge, brightest where it crosses the mark */
    ctx.globalCompositeOperation = 'lighter';
    if (F.bandA > 0.01) {
      g = ctx.createLinearGradient(cx + DX * (F.fs - bw * 1.4), cy + DY * (F.fs - bw * 1.4), cx + DX * (F.fs + bw), cy + DY * (F.fs + bw));
      g.addColorStop(0, 'rgba(111,227,188,0)');
      g.addColorStop(0.5, `rgba(190,255,228,${0.2 * F.bandA})`);
      g.addColorStop(0.72, `rgba(255,255,255,${0.5 * F.bandA})`);
      g.addColorStop(0.8, `rgba(235,255,246,${0.22 * F.bandA})`);
      g.addColorStop(1, 'rgba(111,227,188,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const fxp = cx + DX * (F.fs + bw * 0.08), fyp = cy + DY * (F.fs + bw * 0.08);
      const half = R * 0.62;
      g = ctx.createLinearGradient(fxp - nx * half, fyp - ny * half, fxp + nx * half, fyp + ny * half);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, `rgba(255,255,255,${0.95 * F.bandA})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.5;
      ctx.shadowColor = 'rgba(111,227,188,0.95)';
      ctx.shadowBlur = 18 * dpr;
      ctx.beginPath();
      ctx.moveTo(fxp - nx * half, fyp - ny * half);
      ctx.lineTo(fxp + nx * half, fyp + ny * half);
      ctx.stroke();
      ctx.restore();
    }

    /* the seam: a vertical line of light growing out of the centre; the doors will part along it */
    const sp = ease.out(clamp((t - TL.seam) / 0.5, 0, 1));
    if (sp > 0.001) {
      const len = sp * H * 0.62;
      g = ctx.createLinearGradient(0, cy - len, 0, cy + len);
      const a = 0.55 + 0.45 * F.charge;
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, `rgba(240,255,248,${a})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.shadowColor = 'rgba(70,225,170,0.95)';
      ctx.shadowBlur = (14 + 26 * F.charge) * dpr;
      ctx.fillStyle = g;
      ctx.fillRect(cx - 1.6, cy - len, 3.2, len * 2);
      ctx.restore();
    }
    if (F.flare > 0.01) {
      const fr = lerp(40, 360, F.flare);
      g = ctx.createRadialGradient(cx, cy, 0, cx, cy, fr);
      g.addColorStop(0, `rgba(255,255,255,${0.85 * F.flare})`);
      g.addColorStop(0.3, `rgba(150,255,215,${0.4 * F.flare})`);
      g.addColorStop(1, 'rgba(60,200,150,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - fr, cy - fr, fr * 2, fr * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ------------------------------------------------------------------ DOM layers: the doors and the light that spills between them */
  function dom(t, F) {
    halves[0].el.style.transform = F.offL > 0.01 ? `translate3d(${(-F.offL).toFixed(2)}px,0,0)` : 'none';
    halves[1].el.style.transform = F.offR > 0.01 ? `translate3d(${F.offR.toFixed(2)}px,0,0)` : 'none';
    const gap = F.offL + F.offR;
    if (gap > 0.01) {
      spill.style.width = gap.toFixed(2) + 'px';
      spill.style.transform = `translate3d(${(S.halfL - F.offL).toFixed(2)}px,0,0)`;
      spill.style.opacity = clamp(Math.exp(-gap / Math.max(S.W * 0.085, 120)) * 1.05 * sstep(0, 14, gap), 0, 1).toFixed(3);
    } else {
      spill.style.opacity = '0';
    }
    root.classList.toggle('is-open', t >= TL.open);
  }

  function render(t) {
    if (!S || !root) return;
    const F = frameState(t);
    for (let i = 0; i < halves.length; i++) paint(halves[i], F, t);
    dom(t, F);
  }

  /* ------------------------------------------------------------------ hand-over to the landing */
  function revealHero() {
    if (revealed) return;
    revealed = true;
    if (hero && hero.animate && !VC.reduced()) {
      hero.animate(
        [
          { transform: 'scale(1.07)', filter: 'brightness(2.4) saturate(0.85)' },
          { transform: 'scale(1)', filter: 'brightness(1) saturate(1)' }
        ],
        { duration: 1600, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
    }
    listeners.splice(0).forEach((cb) => { try { cb(); } catch (e) { console.warn(e); } });
  }

  function setInert(on) {
    if (on) {
      inertEls = $$('.skip-link, .site-header, #main, .scroll-progress');
      inertEls.forEach((el) => { el.inert = true; });
    } else {
      inertEls.forEach((el) => { el.inert = false; });
      inertEls = [];
    }
  }

  function finish() {
    if (state === 'done') return;
    state = 'done';
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    revealHero();
    setInert(false);
    document.documentElement.classList.remove('intro-on');
    document.documentElement.classList.add('intro-off');
    window.removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKey);
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null;
  }

  function skip() {
    if (state !== 'on' || leaving) return;
    leaving = true;
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    revealHero();
    root.classList.add('is-leaving');
    setTimeout(finish, 460);
  }

  function frame(now) {
    raf = 0;
    if (!running) return;
    const dt = Math.min(0.05, (now - lastNow) / 1000 || 0.016);
    lastNow = now;
    clock += dt;
    render(clock);
    if (clock >= TL.open) revealHero();
    if (clock >= TL.end) { finish(); return; }
    raf = requestAnimationFrame(frame);
  }

  function run() {
    if (running || frozen || state !== 'on') return;
    running = true;
    lastNow = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function onResize() {
    if (state !== 'on') return;
    layout();
    render(frozen ? clock : Math.min(clock, TL.end));
  }
  function onKey(e) {
    if (e.key === 'Escape') skip();
  }

  /* QA: draw one moment of the scene and hold there */
  function seek(t) {
    if (state !== 'on') return;
    running = false;
    frozen = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    clock = t;
    root.classList.add('is-on');
    render(t);
  }

  function cleanup() {
    state = 'done';
    const el = $('#intro');
    if (el) el.remove();
    document.documentElement.classList.remove('intro-on');
    document.documentElement.classList.add('intro-off');
  }

  function init() {
    root = $('#intro');
    if (!root) { state = 'done'; return; }
    const wanted = document.documentElement.classList.contains('intro-on');
    if (!wanted || VC.reduced() || window.scrollY > 80 || !window.CanvasRenderingContext2D || !('addPath' in Path2D.prototype)) {
      cleanup();
      return;
    }
    state = 'on';
    hero = $('#top');
    spill = $('.intro__spill', root);
    document.body.dataset.intro = 'playing';
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    sprites = { iv: sprite('245,243,236'), em: sprite('111,227,188') };
    halves = $$('.intro__half', root).map((el) => {
      const canvas = $('.intro__canvas', el);
      return { el, canvas, ctx: canvas.getContext('2d'), off: 0, w: 0 };
    });
    layout();
    setInert(true);
    render(0);

    window.addEventListener('resize', onResize);
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; } else run(); });
    /* ?intro=hold: review mode — the scene waits at its first frame until VC.intro.seek(t) is called */
    if (/[?&]intro=hold\b/.test(location.search)) { frozen = true; root.style.animation = 'none'; document.documentElement.style.animation = 'none'; root.classList.add('is-on'); return; }
    setTimeout(finish, 16000);

    /* no text in the scene, so there is nothing to wait for (fonts): the first frame is drawn right away */
    requestAnimationFrame(() => { if (state !== 'on') return; root.classList.add('is-on'); run(); });
  }

  VC.intro = {
    init,
    active: () => state === 'on',
    onReveal: (cb) => { if (revealed) setTimeout(cb, 0); else listeners.push(cb); },
    skip,
    seek,
    timeline: TL,
    state: () => state
  };
})((window.VIACOLD = window.VIACOLD || {}));
