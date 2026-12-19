/* Contact: direct contact (email and Instagram, from content/contact.js).
   The online survey is suspended until the privacy notice exists: its code, design and Google Sheets connection are kept
   in the private backup outside this folder (see README, "V6.22"). Everything else of the section stays: the halo of glass
   behind the block (the cover's halo, in two dimensions) that drifts, glints and follows the cursor, and the way the words
   and the channels arrive. */
(function (VC) {
  const { $, $$, esc, clamp } = VC;
  const i18n = VC.i18n;
  const t = (k, v) => i18n.t(k, v);

  let root, brief, halo, light;

  /* ---------- the halo ---------- */
  function buildHalo() {
    const RO = 250, GAP = 14, THICK = 70;
    const HH = Math.sqrt(RO * RO - GAP * GAP), SI = RO - GAP - THICK, RI = (HH * HH + SI * SI) / (2 * SI);
    const f = (n) => n.toFixed(2);
    const L = 'M ' + f(-GAP) + ' ' + f(-HH) + ' A ' + RO + ' ' + RO + ' 0 0 0 ' + f(-GAP) + ' ' + f(HH) + ' A ' + f(RI) + ' ' + f(RI) + ' 0 0 1 ' + f(-GAP) + ' ' + f(-HH) + ' Z';
    const R = 'M ' + f(GAP) + ' ' + f(-HH) + ' A ' + RO + ' ' + RO + ' 0 0 1 ' + f(GAP) + ' ' + f(HH) + ' A ' + f(RI) + ' ' + f(RI) + ' 0 0 0 ' + f(GAP) + ' ' + f(-HH) + ' Z';
    const GL = 'M ' + f(-GAP) + ' ' + f(-HH) + ' A ' + RO + ' ' + RO + ' 0 0 0 ' + f(-GAP) + ' ' + f(HH);
    const GR = 'M ' + f(GAP) + ' ' + f(-HH) + ' A ' + RO + ' ' + RO + ' 0 0 1 ' + f(GAP) + ' ' + f(HH);
    halo.innerHTML =
      '<svg viewBox="-290 -290 580 580" focusable="false"><defs>' +
      '<linearGradient id="bh-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fe3bc" stop-opacity=".26"/><stop offset=".6" stop-color="#2fbf93" stop-opacity=".07"/><stop offset="1" stop-color="#2fbf93" stop-opacity=".02"/></linearGradient>' +
      '<linearGradient id="bh-line" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5f3ec" stop-opacity=".75"/><stop offset=".5" stop-color="#6fe3bc" stop-opacity=".42"/><stop offset="1" stop-color="#2fbf93" stop-opacity=".1"/></linearGradient>' +
      '<linearGradient id="bh-fill-r" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fe3bc" stop-opacity=".26"/><stop offset=".6" stop-color="#2fbf93" stop-opacity=".07"/><stop offset="1" stop-color="#2fbf93" stop-opacity=".02"/></linearGradient>' +
      '<linearGradient id="bh-line-r" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5f3ec" stop-opacity=".75"/><stop offset=".5" stop-color="#6fe3bc" stop-opacity=".42"/><stop offset="1" stop-color="#2fbf93" stop-opacity=".1"/></linearGradient>' +
      '</defs><g class="brief__spin">' +
      '<g class="brief__arc brief__arc--l"><path class="brief__body" d="' + L + '"/><path class="brief__glint" d="' + GL + '" pathLength="100"/></g>' +
      '<g class="brief__arc brief__arc--r"><path class="brief__body brief__body--r" d="' + R + '"/><path class="brief__glint brief__glint--b" d="' + GR + '" pathLength="100"/></g>' +
      '</g></svg>';
  }

  /* ---------- rendering ---------- */
  const words = (s) => String(s).split(/\s+/).filter(Boolean).map((w, i) => '<span class="w" style="--w:' + i + '">' + esc(w) + '</span>').join(' ');

  function linkHTML(i, href, icon, label, value, external) {
    return (
      '<li><a class="direct__link" style="--o:' + i + '" href="' + esc(href) + '"' + (external ? ' target="_blank" rel="noopener"' : '') + '>' +
      '<svg class="direct__icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#' + icon + '"/></svg>' +
      '<span class="direct__text"><span class="direct__label">' + esc(label) + '</span><span class="direct__value">' + esc(value) + '</span></span>' +
      '<svg class="direct__go" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-arrow"/></svg></a></li>'
    );
  }

  /* only the first drawing arrives with its animation; a language change redraws the block still */
  function render(fresh) {
    const c = VC.contact;
    root.className = 'direct' + (fresh ? ' is-fresh' : '');
    root.innerHTML =
      '<p class="direct__eyebrow">' + esc(t('contact.channels')) + '</p>' +
      '<h3 class="direct__title">' + words(t('contact.directTitle')) + '</h3>' +
      '<ul class="direct__list">' +
      linkHTML(0, 'mailto:' + c.email, 'i-mail', t('contact.email'), c.email, false) +
      linkHTML(1, c.instagram, 'i-ig', t('contact.instagram'), c.instagramHandle || c.instagram, true) +
      '</ul>';
  }

  /* ---------- the halo follows the cursor ---------- */
  function followCursor(section) {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const P = { x: 0, y: 0, tx: 0, ty: 0, mx: null, my: null, raf: 0 };
    function tick() {
      P.raf = 0;
      P.x += (P.tx - P.x) * 0.09; P.y += (P.ty - P.y) * 0.09;
      halo.style.setProperty('--px', P.x.toFixed(3));
      halo.style.setProperty('--py', P.y.toFixed(3));
      if (P.mx != null) {
        light.style.setProperty('--mx', P.mx.toFixed(1) + 'px');
        light.style.setProperty('--my', P.my.toFixed(1) + 'px');
      }
      if (Math.abs(P.tx - P.x) > 0.002 || Math.abs(P.ty - P.y) > 0.002) P.raf = requestAnimationFrame(tick);
    }
    const kick = () => { if (!P.raf) P.raf = requestAnimationFrame(tick); };
    section.addEventListener('pointermove', (e) => {
      if (!fine.matches || VC.reduced() || e.pointerType === 'touch') return;
      const r = brief.getBoundingClientRect();
      P.tx = clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth * 0.5), -1, 1);
      P.ty = clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight * 0.5), -1, 1);
      const lr = light.getBoundingClientRect();
      P.mx = e.clientX - lr.left;
      P.my = e.clientY - lr.top;
      kick();
    }, { passive: true });
    section.addEventListener('pointerleave', () => { P.tx = 0; P.ty = 0; kick(); });
  }

  function init() {
    root = $('#direct');
    if (!root) return;
    brief = $('#brief') || root.parentElement;
    halo = document.createElement('div');
    halo.className = 'brief__halo';
    halo.setAttribute('aria-hidden', 'true');
    light = document.createElement('div');
    light.className = 'brief__light';
    light.setAttribute('aria-hidden', 'true');
    brief.prepend(halo);
    ($('#contact') || brief).prepend(light);                    // the light belongs to the whole section, not to the block's column
    buildHalo();
    halo.style.setProperty('--open', 1);

    const section = $('#contact');
    /* the two halves of the halo start wide apart and close a little once the section arrives */
    const arrive = () => {
      if (section.classList.contains('is-in')) return;
      section.classList.add('is-in');
      setTimeout(() => halo.style.setProperty('--open', 0.25), VC.reduced() ? 0 : 450);
    };
    if (VC.reduced()) arrive();
    else VC.watchVisible(section, (v) => { if (v) arrive(); }, 0.1);
    /* the halo only drifts while the section is on screen */
    VC.watchVisible(section, (v) => brief.classList.toggle('is-live', v), 0.04);
    followCursor(section);

    /* the channels are panes of glass: a light follows the pointer inside them, a ripple leaves from where they are pressed */
    root.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const o = e.target.closest && e.target.closest('.direct__link');
      if (!o) return;
      const r = o.getBoundingClientRect();
      o.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
      o.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
    }, { passive: true });
    root.addEventListener('pointerdown', (e) => {
      const o = e.target.closest && e.target.closest('.direct__link');
      if (!o || VC.reduced()) return;
      const r = o.getBoundingClientRect();
      o.style.setProperty('--bx', (e.clientX - r.left).toFixed(0) + 'px');
      o.style.setProperty('--by', (e.clientY - r.top).toFixed(0) + 'px');
      o.classList.remove('is-burst');
      void o.offsetWidth;
      o.classList.add('is-burst');
    }, { passive: true });
    root.addEventListener('animationend', (e) => { if (e.animationName === 'opt-burst') e.target.classList.remove('is-burst'); });

    render(true);
    i18n.onChange(() => render(false));
  }

  VC.contactUI = { init };
})((window.VIACOLD = window.VIACOLD || {}));
