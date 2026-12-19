/* Shared pointer motion.
   VC.hover(el, { onFrame(x, y, inside) }): follows the cursor over `el` with inertia (x and y run -1..1 from the
   element's centre) and settles back to 0 after it leaves. One animation frame loop serves every follower and sleeps
   when all of them are at rest. Mouse and pen only: touch screens never get cursor tracking.
   VC.light(): the soft light that follows the cursor inside buttons marked [data-light]. */
(function (VC) {
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  VC.fine = () => finePointer.matches && !VC.reduced();

  const followers = new Set();
  let raf = 0;
  let last = 0;

  function loop(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    followers.forEach((f) => { if (!f.step(dt)) followers.delete(f); });
    if (followers.size) raf = requestAnimationFrame(loop);
  }
  function kick() {
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }

  VC.hover = function (el, cfg) {
    const k = cfg.rate || 6;
    const f = { x: 0, y: 0, tx: 0, ty: 0, inside: false, rect: null };
    f.step = (dt) => {
      const a = 1 - Math.exp(-dt * k);
      f.x += (f.tx - f.x) * a;
      f.y += (f.ty - f.y) * a;
      const rest = !f.inside && Math.abs(f.x) < 0.003 && Math.abs(f.y) < 0.003;
      if (rest) { f.x = 0; f.y = 0; }
      cfg.onFrame(f.x, f.y, f.inside);
      return !rest;
    };
    el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') f.rect = null; });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !VC.fine()) return;
      const r = (cfg.rect ? cfg.rect(el, e) : el.getBoundingClientRect());
      if (!r || !r.width || !r.height) return;
      f.tx = VC.clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      f.ty = VC.clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      f.inside = true;
      followers.add(f);
      kick();
    });
    el.addEventListener('pointerleave', () => {
      f.tx = 0; f.ty = 0; f.inside = false;
      if (followers.has(f) || Math.abs(f.x) > 0.003 || Math.abs(f.y) > 0.003) { followers.add(f); kick(); }
    });
    return f;
  };

  VC.light = function () {
    let target = null;
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !VC.fine()) return;
      const el = e.target.closest && e.target.closest('[data-light]');
      if (!el) return;
      target = el;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left).toFixed(1) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top).toFixed(1) + 'px');
    }, { passive: true });
    document.addEventListener('pointerleave', () => { target = null; }, true);
  };
})((window.VIACOLD = window.VIACOLD || {}));
