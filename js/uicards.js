/* UI cards — the screens that float around the cover. Each one is a small piece of the kind of software a business runs
   on (revenue, pipeline, weekly plan, menu, customers, messages, loyalty card, launch checklist), drawn on a 2D canvas in
   the brand palette and handed to the glass renderer as a texture. They carry no client data: names and figures are invented
   and the words are the same in English and Spanish, so nothing has to be redrawn when the language changes.
   VC.uicards.count → how many there are · VC.uicards.make(i) → a 1280×800 canvas. */
(function (VC) {
  const W = 1280, H = 800;
  const SANS = '"Instrument Sans", "Segoe UI", system-ui, -apple-system, sans-serif';
  const SERIF = '"Instrument Serif", Georgia, "Times New Roman", serif';
  const C = {
    ink: '#0b1a14', deep: '#0e211a', panel: '#173229', panel2: '#1d3d32', ivory: '#f3efe3', paper: '#fbf8ef',
    mute: 'rgba(243,239,227,0.56)', faint: 'rgba(243,239,227,0.12)', inkMute: 'rgba(11,26,20,0.55)', inkFaint: 'rgba(11,26,20,0.1)',
    em: '#2fbf93', em3: '#6fe3bc', em6: '#14805f', amber: '#e3b06a', coral: '#ff9c7e', sky: '#8fd4c3'
  };

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  }
  function box(c, x, y, w, h, r, fill, stroke) {
    rr(c, x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
  }
  function txt(c, s, x, y, size, color, o) {
    o = o || {};
    c.font = (o.weight || 500) + ' ' + size + 'px ' + (o.serif ? SERIF : SANS);
    c.fillStyle = color;
    c.textAlign = o.align || 'left';
    c.textBaseline = o.base || 'alphabetic';
    c.fillText(s, x, y);
  }
  function dot(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); }
  function check(c, x, y, s, color, w) {
    c.beginPath(); c.moveTo(x - s * 0.5, y); c.lineTo(x - s * 0.12, y + s * 0.38); c.lineTo(x + s * 0.55, y - s * 0.42);
    c.strokeStyle = color; c.lineWidth = w || 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  function avatar(c, x, y, r, hue, label) {
    const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, 'hsl(' + hue + ' 55% 62%)'); g.addColorStop(1, 'hsl(' + (hue + 30) + ' 60% 38%)');
    dot(c, x, y, r, g);
    txt(c, label, x, y + r * 0.36, r * 0.9, 'rgba(255,255,255,0.92)', { align: 'center', weight: 600 });
  }
  function bg(c, dark) {
    const g = c.createLinearGradient(0, 0, W, H);
    if (dark) { g.addColorStop(0, '#0d1d17'); g.addColorStop(1, '#143027'); } else { g.addColorStop(0, '#fbf8ef'); g.addColorStop(1, '#ebe5d2'); }
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function header(c, title, pill, dark) {
    txt(c, title, 64, 96, 46, dark ? C.ivory : C.ink, { weight: 600 });
    c.font = '500 26px ' + SANS;
    const w = c.measureText(pill).width + 52;
    box(c, W - 64 - w, 56, w, 52, 26, null, dark ? 'rgba(243,239,227,0.3)' : 'rgba(11,26,20,0.28)');
    txt(c, pill, W - 64 - w / 2, 91, 26, dark ? C.mute : C.inkMute, { align: 'center' });
    c.fillStyle = dark ? C.faint : C.inkFaint; c.fillRect(64, 132, W - 128, 2);
  }
  function smooth(c, pts) {
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], mx = (x0 + x1) / 2;
      c.bezierCurveTo(mx, y0, mx, y1, x1, y1);
    }
  }

  /* 0 · revenue (dark) */
  function revenue(c) {
    bg(c, true); header(c, 'Revenue', 'Last 30 days', true);
    txt(c, '$48,200', 64, 262, 132, C.ivory, { serif: true, weight: 400 });
    box(c, 580, 196, 168, 56, 28, 'rgba(47,191,147,0.2)');
    txt(c, '+18.4%', 664, 234, 30, C.em3, { align: 'center', weight: 600 });
    const ys = [0.62, 0.55, 0.6, 0.48, 0.5, 0.42, 0.46, 0.36, 0.4, 0.3, 0.33, 0.22, 0.26, 0.12];
    const x0 = 64, x1 = W - 64, top = 300, bot = 560;
    c.strokeStyle = C.faint; c.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const y = top + ((bot - top) / 3) * i; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
    const pts = ys.map((v, i) => [x0 + ((x1 - x0) / (ys.length - 1)) * i, top + (bot - top) * v]);
    c.beginPath(); smooth(c, pts); c.lineTo(x1, bot); c.lineTo(x0, bot); c.closePath();
    const ag = c.createLinearGradient(0, top, 0, bot); ag.addColorStop(0, 'rgba(47,191,147,0.5)'); ag.addColorStop(1, 'rgba(47,191,147,0)');
    c.fillStyle = ag; c.fill();
    c.beginPath(); smooth(c, pts); c.strokeStyle = C.em3; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
    const last = pts[pts.length - 1];
    dot(c, last[0], last[1], 22, 'rgba(111,227,188,0.28)'); dot(c, last[0], last[1], 11, C.em3);
    [['Orders', '1,284'], ['Avg. ticket', '$37.5'], ['Returning', '42%']].forEach(([a, b], i) => {
      const x = 64 + i * 392;
      box(c, x, 610, 368, 128, 22, 'rgba(255,255,255,0.05)', 'rgba(243,239,227,0.1)');
      txt(c, a, x + 30, 662, 26, C.mute);
      txt(c, b, x + 30, 712, 50, C.ivory, { weight: 600 });
    });
  }

  /* 1 · pipeline (light) */
  function pipeline(c) {
    bg(c, false); header(c, 'Pipeline', 'This quarter', false);
    const cols = [['Lead', 8], ['Proposal', 5], ['Active', 12]];
    const cards = [
      [['Menu redesign', 'Brasa & Co.', 'M', 24], ['Brand audit', 'Taller Norte', 'T', 190], ['Loyalty card', 'Café Brisa', 'C', 150]],
      [['Website refresh', 'Atelier Nube', 'A', 280], ['Order system', 'Fonda Brasa', 'F', 24]],
      [['Social calendar', 'Clínica Aura', 'C', 170], ['QR menus', 'The Corner', 'T', 40], ['Dashboard', 'Taller Norte', 'T', 200]]
    ];
    cols.forEach(([name, n], i) => {
      const x = 64 + i * 400;
      txt(c, name.toUpperCase(), x, 190, 24, C.inkMute, { weight: 600 });
      box(c, x + 150 + (name.length > 5 ? 40 : 0), 166, 44, 34, 17, 'rgba(11,26,20,0.08)');
      txt(c, String(n), x + 172 + (name.length > 5 ? 40 : 0), 191, 22, C.inkMute, { align: 'center', weight: 600 });
      cards[i].forEach(([t, s, a, hue], j) => {
        const y = 222 + j * 184;
        box(c, x, y, 368, 164, 24, '#ffffff', 'rgba(11,26,20,0.08)');
        txt(c, t, x + 28, y + 58, 32, C.ink, { weight: 600 });
        txt(c, s, x + 28, y + 96, 24, C.inkMute);
        avatar(c, x + 52, y + 128, 20, hue, a);
        box(c, x + 242, y + 106, 100, 38, 19, j % 2 ? 'rgba(227,176,106,0.28)' : 'rgba(47,191,147,0.2)');
        txt(c, j % 2 ? 'Draft' : 'On track', x + 292, y + 133, 21, j % 2 ? '#8a5a1b' : C.em6, { align: 'center', weight: 600 });
      });
    });
  }

  /* 2 · weekly plan (dark) */
  function plan(c) {
    bg(c, true); header(c, 'This week', 'Dec 8 – 12', true);
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const cw = 214, x0 = 150;
    days.forEach((d, i) => {
      const x = x0 + i * (cw + 8);
      if (i === 2) box(c, x - 6, 154, cw + 12, 600, 22, 'rgba(47,191,147,0.07)');
      txt(c, d, x + cw / 2, 190, 28, i === 2 ? C.em3 : C.mute, { align: 'center', weight: 600 });
      txt(c, String(8 + i), x + cw / 2, 232, 40, i === 2 ? C.ivory : C.mute, { align: 'center', weight: 500 });
    });
    ['9', '11', '13', '15'].forEach((t, i) => {
      const y = 296 + i * 112;
      txt(c, t + ':00', 110, y + 10, 22, C.mute, { align: 'right' });
      c.fillStyle = C.faint; c.fillRect(x0 - 8, y, W - x0 - 56, 2);
    });
    const ev = [[0, 296, 150, 'Kickoff', C.em, '#06251b'], [1, 408, 190, 'Design', C.amber, '#3b2508'], [2, 296, 260, 'Menu launch', C.em3, '#06251b'], [2, 580, 130, 'Review', C.coral, '#3c140a'], [3, 360, 200, 'Build', C.sky, '#08302a'], [4, 296, 120, 'Handoff', C.em, '#06251b'], [4, 470, 170, 'Training', C.amber, '#3b2508'], [0, 500, 200, 'Photos', C.coral, '#3c140a'], [1, 640, 90, 'Call', C.sky, '#08302a'], [3, 600, 130, 'QA', C.em3, '#06251b']];
    ev.forEach(([d, y, h, t, col, ink]) => {
      const x = x0 + d * (cw + 8);
      box(c, x + 6, y, cw - 12, h, 18, col);
      txt(c, t, x + 24, y + 42, 26, ink, { weight: 600 });
      c.fillStyle = ink; c.globalAlpha = 0.35; c.fillRect(x + 24, y + 62, 90, 6); c.globalAlpha = 1;
    });
  }

  /* 3 · menu manager (light) */
  function menu(c) {
    bg(c, false); header(c, 'Menu', 'Published', false);
    ['Starters', 'Mains', 'Desserts', 'Drinks'].forEach((t, i) => {
      c.font = '600 26px ' + SANS;
      const w = c.measureText(t).width + 48, x = 64 + [0, 190, 340, 520][i];
      box(c, x, 156, w, 52, 26, i === 1 ? C.ink : null, i === 1 ? null : 'rgba(11,26,20,0.2)');
      txt(c, t, x + w / 2, 191, 26, i === 1 ? C.ivory : C.inkMute, { align: 'center', weight: 600 });
    });
    const items = [['Grilled ribeye', 'Charcoal, chimichurri, fries', '$248', 24, true], ['Wild mushroom risotto', 'Parmesan, thyme oil', '$186', 120, true], ['Sea bass', 'Citrus butter, seasonal greens', '$232', 200, true], ['Roasted cauliflower', 'Tahini, pomegranate', '$142', 90, false], ['Short rib tacos', 'Pickled onion, salsa verde', '$164', 14, true]];
    items.forEach(([n, d, p, hue, on], i) => {
      const y = 236 + i * 106;
      box(c, 64, y, W - 128, 92, 22, '#ffffff', 'rgba(11,26,20,0.07)');
      const g = c.createRadialGradient(124, y + 36, 4, 124, y + 46, 46);
      g.addColorStop(0, 'hsl(' + hue + ' 70% 68%)'); g.addColorStop(1, 'hsl(' + (hue + 18) + ' 60% 38%)');
      dot(c, 124, y + 46, 34, g);
      txt(c, n, 184, y + 44, 31, C.ink, { weight: 600 });
      txt(c, d, 184, y + 76, 23, C.inkMute);
      txt(c, p, 980, y + 58, 34, C.ink, { align: 'right', weight: 600 });
      box(c, 1030, y + 28, 104, 38, 19, on ? C.em : 'rgba(11,26,20,0.16)');
      dot(c, on ? 1115 : 1049, y + 47, 15, '#fff');
    });
  }

  /* 4 · customers (dark) */
  function customers(c) {
    bg(c, true); header(c, 'Customers', '1,942 total', true);
    const rows = [['Ana Ruiz', 'AR', 24, 18, 0.92, '$1,240'], ['Luis Mora', 'LM', 200, 12, 0.7, '$860'], ['Sofía Vega', 'SV', 300, 9, 0.55, '$610'], ['Diego Paz', 'DP', 150, 15, 0.84, '$1,050'], ['Marta Gil', 'MG', 40, 6, 0.38, '$420'], ['Iván Soto', 'IS', 260, 4, 0.26, '$280']];
    txt(c, 'CUSTOMER', 140, 184, 21, C.mute, { weight: 600 }); txt(c, 'VISITS', 600, 184, 21, C.mute, { weight: 600 });
    txt(c, 'REWARD PROGRESS', 720, 184, 21, C.mute, { weight: 600 }); txt(c, 'SPEND', W - 64, 184, 21, C.mute, { weight: 600, align: 'right' });
    rows.forEach(([n, a, hue, v, p, s], i) => {
      const y = 208 + i * 92;
      if (i % 2 === 0) box(c, 48, y, W - 96, 80, 20, 'rgba(255,255,255,0.04)');
      avatar(c, 96, y + 40, 28, hue, a);
      txt(c, n, 140, y + 50, 31, C.ivory, { weight: 600 });
      txt(c, String(v), 600, y + 50, 31, C.mute, { weight: 500 });
      box(c, 720, y + 30, 300, 18, 9, 'rgba(255,255,255,0.1)');
      const g = c.createLinearGradient(720, 0, 1020, 0); g.addColorStop(0, C.em); g.addColorStop(1, C.em3);
      box(c, 720, y + 30, 300 * p, 18, 9, g);
      txt(c, s, W - 64, y + 50, 31, C.ivory, { align: 'right', weight: 600 });
    });
  }

  /* 5 · messages (dark) */
  function messages(c) {
    bg(c, true); header(c, 'Messages', '3 new', true);
    const list = [['Café Brisa', 24, 'Menu looks great!'], ['Taller Norte', 200, 'Can we add parts?'], ['Atelier Nube', 300, 'Invoice received'], ['Fonda Brasa', 14, 'See you Thursday']];
    list.forEach(([n, h, m], i) => {
      const y = 156 + i * 148;
      if (i === 0) box(c, 40, y, 360, 132, 22, 'rgba(47,191,147,0.14)');
      avatar(c, 96, y + 66, 32, h, n[0]);
      txt(c, n, 148, y + 62, 28, C.ivory, { weight: 600 });
      txt(c, m, 148, y + 98, 22, C.mute);
    });
    c.fillStyle = C.faint; c.fillRect(420, 156, 2, 590);
    const bub = (x, y, w, h, out, t, t2) => {
      box(c, x, y, w, h, 28, out ? C.em : C.panel2);
      txt(c, t, x + 32, y + 54, 29, out ? '#04231a' : C.ivory, { weight: 500 });
      if (t2) txt(c, t2, x + 32, y + 94, 29, out ? '#04231a' : C.ivory, { weight: 500 });
    };
    bub(460, 168, 520, 124, false, 'Can we add the lunch menu', 'before Friday?');
    bub(640, 318, 560, 124, true, 'Done — it goes live in ten', 'minutes, QR included.');
    bub(460, 468, 420, 76, false, 'Perfect, thank you!');
    bub(780, 570, 420, 76, true, 'Anytime. ✓✓');
    box(c, 460, 676, 740, 72, 36, null, 'rgba(243,239,227,0.22)');
    txt(c, 'Write a message', 500, 722, 26, C.mute);
    dot(c, 1160, 712, 24, C.em); check(c, 1160, 712, 22, '#04231a', 5);
  }

  /* 6 · loyalty card (light) */
  function loyalty(c) {
    bg(c, false); header(c, 'Loyalty', 'Café Brisa Club', false);
    box(c, 64, 164, 820, 570, 36, '#ffffff', 'rgba(11,26,20,0.08)');
    txt(c, 'Your card', 112, 252, 32, C.inkMute, { weight: 500 });
    txt(c, '6 of 10', 112, 340, 92, C.ink, { serif: true, weight: 400 });
    for (let i = 0; i < 10; i++) {
      const cx = 160 + (i % 5) * 150, cy = 480 + Math.floor(i / 5) * 130;
      if (i < 6) { dot(c, cx, cy, 52, C.em); check(c, cx, cy + 2, 40, '#04231a', 8); }
      else { c.beginPath(); c.arc(cx, cy, 52, 0, Math.PI * 2); c.setLineDash([10, 10]); c.strokeStyle = 'rgba(11,26,20,0.25)'; c.lineWidth = 4; c.stroke(); c.setLineDash([]); }
    }
    txt(c, 'Free coffee at 10', 112, 700, 28, C.em6, { weight: 600 });
    const g = c.createLinearGradient(920, 164, 1216, 734); g.addColorStop(0, '#133a2d'); g.addColorStop(1, '#0a1f18');
    box(c, 920, 164, 296, 570, 36, g);
    txt(c, 'Scan to', 1068, 250, 30, C.mute, { align: 'center' });
    txt(c, 'collect', 1068, 288, 30, C.mute, { align: 'center' });
    const q = 13, s = 14, qx = 1068 - (q * s) / 2, qy = 330;
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    c.fillStyle = C.ivory;
    for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) {
      const corner = (x < 4 && y < 4) || (x > q - 5 && y < 4) || (x < 4 && y > q - 5);
      if (corner ? (x % 3 !== 1 || y % 3 !== 1) && !(x === 1 && y === 1) : rnd() > 0.52) c.fillRect(qx + x * s, qy + y * s, s - 2, s - 2);
    }
    txt(c, 'No app needed', 1068, 640, 24, C.em3, { align: 'center', weight: 600 });
  }

  /* 7 · launch checklist (light) */
  function launch(c) {
    bg(c, false); header(c, 'Site launch', 'Friday', false);
    const cx = 250, cy = 400, r = 130;
    c.lineWidth = 34; c.lineCap = 'round';
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.strokeStyle = 'rgba(11,26,20,0.1)'; c.stroke();
    const g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, C.em3); g.addColorStop(1, C.em6);
    c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.72); c.strokeStyle = g; c.stroke();
    txt(c, '72%', cx, cy + 30, 92, C.ink, { align: 'center', serif: true, weight: 400 });
    txt(c, 'Ready to publish', cx, 620, 28, C.inkMute, { align: 'center', weight: 500 });
    const items = [['Domain connected', true], ['Menu and prices', true], ['Contact form tested', true], ['Photos optimised', true], ['Social links', false], ['Analytics', false]];
    items.forEach(([t, d], i) => {
      const y = 180 + i * 96;
      box(c, 500, y, 716, 80, 22, '#ffffff', 'rgba(11,26,20,0.07)');
      if (d) { dot(c, 556, y + 40, 22, C.em); check(c, 556, y + 41, 20, '#04231a', 5); } else { c.beginPath(); c.arc(556, y + 40, 22, 0, Math.PI * 2); c.strokeStyle = 'rgba(11,26,20,0.25)'; c.lineWidth = 4; c.stroke(); }
      txt(c, t, 606, y + 51, 30, d ? C.inkMute : C.ink, { weight: d ? 500 : 600 });
      if (!d) { box(c, 1090, y + 22, 100, 38, 19, 'rgba(227,176,106,0.28)'); txt(c, 'Next', 1140, y + 49, 21, '#8a5a1b', { align: 'center', weight: 600 }); }
    });
  }

  const DRAW = [revenue, pipeline, plan, menu, customers, messages, loyalty, launch];

  function make(i) {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    DRAW[((i % DRAW.length) + DRAW.length) % DRAW.length](c);
    return cv;
  }

  /* waits (briefly) for the page fonts, so the text is drawn in them rather than in the fallback */
  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const load = Promise.all([document.fonts.load('600 40px "Instrument Sans"'), document.fonts.load('500 40px "Instrument Sans"'), document.fonts.load('400 100px "Instrument Serif"')]).catch(() => {});
    return Promise.race([load, new Promise((r) => setTimeout(r, 2200))]);
  }

  VC.uicards = { count: DRAW.length, make, fontsReady };
})((window.VIACOLD = window.VIACOLD || {}));
