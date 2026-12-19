/* Drawing helpers for the Viacold mark: particles that converge on its silhouette, its three leaf
   pieces sliding home, a light pulse and a soft halo. Used by the opening and the closing. */
(function (VC) {
  const { clamp, lerp } = VC;
  const L = VC.logo;
  const VW = L.viewBox[2];
  const VH = L.viewBox[3];
  const TAU = Math.PI * 2;

  const paths = {
    full: new Path2D(L.full),
    left: new Path2D(L.parts.left),
    right: new Path2D(L.parts.right),
    top: new Path2D(L.parts.top)
  };

  /* Where each leaf comes from before it settles (logo units / radians). */
  const PIECES = [
    { key: 'left', pivot: [150, 330], from: [-78, 64], rot: -0.14, scale: 0.96 },
    { key: 'right', pivot: [300, 330], from: [70, 78], rot: 0.14, scale: 0.96 },
    { key: 'top', pivot: [340, 130], from: [34, -96], rot: 0.18, scale: 0.9 }
  ];

  let targets = null;
  function ensureTargets() {
    if (targets) return targets;
    const W = 200;
    const H = Math.round((W * VH) / VW);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.scale(W / VW, H / VH);
    x.fillStyle = '#fff';
    x.fill(paths.full);
    const data = x.getImageData(0, 0, W, H).data;
    const pts = [];
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        if (data[(j * W + i) * 4 + 3] > 128) pts.push([((i + 0.5) / W) * VW, ((j + 0.5) / H) * VH]);
      }
    }
    const r = VC.rng(7);
    for (let i = pts.length - 1; i > 0; i--) {
      const k = Math.floor(r() * (i + 1));
      [pts[i], pts[k]] = [pts[k], pts[i]];
    }
    targets = pts;
    return targets;
  }

  /* `startFn(i, rand)` returns the [x, y] (canvas CSS px) a particle starts from. */
  function makeParticles(n, startFn, seed) {
    const pts = ensureTargets();
    const r = VC.rng(seed || 11);
    const P = {
      n,
      tx: new Float32Array(n), ty: new Float32Array(n),
      sx: new Float32Array(n), sy: new Float32Array(n),
      delay: new Float32Array(n), dur: new Float32Array(n),
      size: new Float32Array(n), swirl: new Float32Array(n),
      tint: new Uint8Array(n)
    };
    for (let i = 0; i < n; i++) {
      const p = pts[i % pts.length];
      const s = startFn(i, r);
      P.tx[i] = p[0]; P.ty[i] = p[1];
      P.sx[i] = s[0]; P.sy[i] = s[1];
      P.delay[i] = r() * 0.6;
      P.dur[i] = 0.75 + r() * 0.6;
      P.size[i] = 0.7 + r() * 1.5;
      P.swirl[i] = (r() - 0.5) * 2.4;
      P.tint[i] = r() < 0.32 ? 1 : 0;
    }
    return P;
  }

  /* Canvas context is pre-scaled to CSS pixels. `tr` = { cx, cy, s }: where the mark's centre sits and its scale. */
  function drawParticles(ctx, P, t, tr, fade) {
    if (fade <= 0) return;
    const appear = clamp(t / 0.3, 0, 1);
    ctx.globalCompositeOperation = 'lighter';
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? 'rgb(111,227,188)' : 'rgb(245,243,236)';
      for (let i = 0; i < P.n; i++) {
        if (P.tint[i] !== pass) continue;
        const u = clamp((t - P.delay[i]) / P.dur[i], 0, 1);
        const e = 1 - Math.pow(1 - u, 4);
        const Tx = tr.cx + (P.tx[i] - VW / 2) * tr.s;
        const Ty = tr.cy + (P.ty[i] - VH / 2) * tr.s;
        const vx = (P.sx[i] - Tx) * (1 - e);
        const vy = (P.sy[i] - Ty) * (1 - e);
        const a = P.swirl[i] * (1 - e);
        const ca = Math.cos(a), sa = Math.sin(a);
        const px = Tx + vx * ca - vy * sa;
        const py = Ty + vx * sa + vy * ca;
        const flick = 0.7 + 0.3 * Math.sin(t * 9 + i);
        ctx.globalAlpha = (0.35 + 0.6 * e) * appear * fade * flick;
        const sz = P.size[i] * (1.25 - 0.35 * e);
        ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* progress: [left, right, top] each 0..1 (already eased). null or all-ones draws the whole silhouette. */
  function drawMark(ctx, tr, progress, alpha) {
    const done = !progress || progress.every((p) => p >= 1);
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.translate(tr.cx, tr.cy);
    ctx.scale(tr.s, tr.s);
    ctx.translate(-VW / 2, -VH / 2);
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, '#FBFAF4');
    g.addColorStop(1, '#DCE7DE');
    ctx.fillStyle = g;
    if (done) {
      ctx.globalAlpha = alpha == null ? 1 : alpha;
      ctx.fill(paths.full);
    } else {
      PIECES.forEach((pc, i) => {
        const p = progress[i];
        if (p <= 0) return;
        const k = 1 - p;
        ctx.save();
        ctx.globalAlpha = clamp(p * 1.5, 0, 1) * (alpha == null ? 1 : alpha);
        ctx.translate(pc.pivot[0] + pc.from[0] * k, pc.pivot[1] + pc.from[1] * k);
        ctx.rotate(pc.rot * k);
        const sc = lerp(1, pc.scale, k);
        ctx.scale(sc, sc);
        ctx.translate(-pc.pivot[0], -pc.pivot[1]);
        ctx.fill(paths[pc.key]);
        ctx.restore();
      });
    }
    ctx.restore();
  }

  let halo = null;
  function ensureHalo() {
    if (halo) return halo;
    const px = 360;
    const pad = px * 0.6;
    const w = Math.ceil((px * VW) / VH + pad * 2);
    const h = Math.ceil(px + pad * 2);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    x.translate(w / 2, h / 2);
    const s = px / VH;
    x.scale(s, s);
    x.translate(-VW / 2, -VH / 2);
    x.shadowColor = 'rgba(70,214,168,0.9)';
    x.fillStyle = 'rgba(111,227,188,0.5)';
    x.shadowBlur = px * 0.18;
    x.fill(paths.full);
    x.shadowBlur = px * 0.42;
    x.fill(paths.full);
    halo = { c, w, h, px };
    return halo;
  }

  function drawHalo(ctx, tr, alpha) {
    if (alpha <= 0) return;
    const hl = ensureHalo();
    const k = (tr.s * VH) / hl.px;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(hl.c, tr.cx - (hl.w * k) / 2, tr.cy - (hl.h * k) / 2, hl.w * k, hl.h * k);
    ctx.restore();
  }

  function drawPulse(ctx, cx, cy, r, a) {
    if (a <= 0.002 || r <= 1) return;
    const g = ctx.createRadialGradient(cx, cy, r * 0.74, cx, cy, r);
    g.addColorStop(0, 'rgba(111,227,188,0)');
    g.addColorStop(0.62, 'rgba(111,227,188,' + a + ')');
    g.addColorStop(0.86, 'rgba(245,243,236,' + a * 0.85 + ')');
    g.addColorStop(1, 'rgba(245,243,236,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawBloom(ctx, cx, cy, r, a) {
    if (a <= 0.002) return;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(70,214,168,' + a + ')');
    g.addColorStop(0.45, 'rgba(11,110,86,' + a * 0.45 + ')');
    g.addColorStop(1, 'rgba(11,70,57,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
  }

  VC.fx = { VW, VH, paths, makeParticles, drawParticles, drawMark, drawHalo, drawPulse, drawBloom };
})((window.VIACOLD = window.VIACOLD || {}));
