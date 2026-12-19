/* Services: large floating windows in a 2.5D carousel, automatic rotation, and the card that flips open into its detail. */
(function (VC) {
  const { $, $$, esc, clamp } = VC;
  const i18n = VC.i18n;

  const ART = {
    menu: '<svg viewBox="0 0 400 300" aria-hidden="true"><rect x="140" y="26" width="120" height="248" rx="20" fill="none" stroke="currentColor" stroke-opacity=".7" stroke-width="2"/><circle cx="200" cy="96" r="36" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-opacity=".6" stroke-width="2"/><path d="M162 150h76M162 172h56M162 206h76M162 228h40" stroke="currentColor" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/><circle cx="200" cy="96" r="14" fill="var(--glow)"/></svg>',
    web: '<svg viewBox="0 0 400 300" aria-hidden="true"><rect x="48" y="44" width="304" height="212" rx="14" fill="none" stroke="currentColor" stroke-opacity=".7" stroke-width="2"/><path d="M48 80h304" stroke="currentColor" stroke-opacity=".5" stroke-width="2"/><rect x="72" y="104" width="150" height="26" rx="6" fill="currentColor" fill-opacity=".5"/><rect x="72" y="142" width="110" height="10" rx="5" fill="currentColor" fill-opacity=".3"/><rect x="72" y="162" width="130" height="10" rx="5" fill="currentColor" fill-opacity=".3"/><rect x="72" y="192" width="64" height="24" rx="12" fill="var(--glow)"/><rect x="244" y="104" width="86" height="112" rx="10" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-opacity=".45" stroke-width="2"/></svg>',
    social: '<svg viewBox="0 0 400 300" aria-hidden="true"><g stroke="currentColor" stroke-opacity=".6" stroke-width="2" fill="currentColor"><rect x="78" y="40" width="72" height="72" rx="10" fill-opacity=".16"/><rect x="164" y="40" width="72" height="72" rx="10" fill-opacity=".34"/><rect x="250" y="40" width="72" height="72" rx="10" fill-opacity=".1"/><rect x="78" y="126" width="72" height="72" rx="10" fill-opacity=".34"/><rect x="164" y="126" width="72" height="72" rx="10" fill="var(--glow)" stroke="none"/><rect x="250" y="126" width="72" height="72" rx="10" fill-opacity=".2"/><rect x="78" y="212" width="72" height="48" rx="10" fill-opacity=".1"/><rect x="164" y="212" width="72" height="48" rx="10" fill-opacity=".22"/><rect x="250" y="212" width="72" height="48" rx="10" fill-opacity=".38"/></g></svg>',
    systems: '<svg viewBox="0 0 400 300" aria-hidden="true"><g stroke="currentColor" stroke-opacity=".55" stroke-width="2" fill="none"><path d="M96 80 200 150 304 80M96 220 200 150 304 220M96 80v140M304 80v140"/></g><g fill="currentColor"><circle cx="96" cy="80" r="20" fill-opacity=".22" stroke="currentColor" stroke-opacity=".7" stroke-width="2"/><circle cx="304" cy="80" r="20" fill-opacity=".22" stroke="currentColor" stroke-opacity=".7" stroke-width="2"/><circle cx="96" cy="220" r="20" fill-opacity=".22" stroke="currentColor" stroke-opacity=".7" stroke-width="2"/><circle cx="304" cy="220" r="20" fill-opacity=".22" stroke="currentColor" stroke-opacity=".7" stroke-width="2"/></g><circle cx="200" cy="150" r="30" fill="var(--glow)"/></svg>',
    loyalty: '<svg viewBox="0 0 400 300" aria-hidden="true"><rect x="70" y="62" width="260" height="176" rx="18" fill="none" stroke="currentColor" stroke-opacity=".7" stroke-width="2"/><g fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-opacity=".55" stroke-width="2"><circle cx="118" cy="122" r="17"/><circle cx="170" cy="122" r="17"/><circle cx="222" cy="122" r="17"/><circle cx="118" cy="178" r="17"/><circle cx="170" cy="178" r="17"/></g><circle cx="222" cy="178" r="17" fill="none" stroke="var(--glow)" stroke-width="3" stroke-dasharray="4 5"/><circle cx="282" cy="150" r="22" fill="var(--glow)"/></svg>',
    crm: '<svg viewBox="0 0 400 300" aria-hidden="true"><rect x="64" y="42" width="272" height="216" rx="16" fill="none" stroke="currentColor" stroke-opacity=".7" stroke-width="2"/><g stroke="currentColor" stroke-opacity=".55" stroke-width="2"><rect x="84" y="62" width="232" height="52" rx="10" fill="currentColor" fill-opacity=".1"/><rect x="84" y="124" width="232" height="52" rx="10" fill="currentColor" fill-opacity=".18"/><rect x="84" y="186" width="232" height="52" rx="10" fill="currentColor" fill-opacity=".1"/></g><g fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-opacity=".6" stroke-width="2"><circle cx="112" cy="88" r="14"/><circle cx="112" cy="150" r="14"/><circle cx="112" cy="212" r="14"/></g><g stroke="currentColor" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"><path d="M142 82h86M142 96h54M142 144h98M142 158h62M142 206h72M142 220h46"/></g><rect x="262" y="76" width="38" height="16" rx="8" fill="currentColor" fill-opacity=".35"/><rect x="262" y="138" width="38" height="16" rx="8" fill="var(--glow)"/><rect x="262" y="200" width="38" height="16" rx="8" fill="currentColor" fill-opacity=".35"/></svg>',
    store: '<svg viewBox="0 0 400 300" aria-hidden="true"><rect x="48" y="40" width="304" height="220" rx="14" fill="none" stroke="currentColor" stroke-opacity=".7" stroke-width="2"/><path d="M48 76h304" stroke="currentColor" stroke-opacity=".5" stroke-width="2"/><g stroke="currentColor" stroke-opacity=".55" stroke-width="2" fill="currentColor"><rect x="70" y="98" width="84" height="84" rx="10" fill-opacity=".16"/><rect x="158" y="98" width="84" height="84" rx="10" fill-opacity=".3"/><rect x="246" y="98" width="84" height="84" rx="10" fill-opacity=".12"/></g><g stroke="currentColor" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"><path d="M72 202h50M160 202h56M248 202h40M72 220h30M160 220h38M248 220h26"/></g><circle cx="318" cy="58" r="11" fill="var(--glow)"/><rect x="262" y="212" width="68" height="28" rx="14" fill="var(--glow)"/></svg>'
  };
  const ICON_CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_TAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.2V5.5A1.5 1.5 0 0 1 5.5 4h6.7a1.5 1.5 0 0 1 1.06.44l6.3 6.3a1.5 1.5 0 0 1 0 2.12l-6.7 6.7a1.5 1.5 0 0 1-2.12 0l-6.3-6.3A1.5 1.5 0 0 1 4 12.2Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="8.6" cy="8.6" r="1.2" fill="currentColor"/></svg>';

  let root, stage, track, dotsEl, timerBar, toggleBtn, liveEl, overlay;
  let services = [];
  let cards = [];
  let n = 0;
  let active = 0;
  let step = 300;
  const holds = new Set();
  let timer = null;
  let dragState = null;
  let suppressClick = false;

  const pick = (v) => i18n.pick(v);
  const t = (k, v) => i18n.t(k, v);
  const wrap = (x) => x - n * Math.round(x / n);
  const fmt = (v) => new Intl.NumberFormat(i18n.lang === 'es' ? 'es-MX' : 'en-US').format(v);

  /* Delivery time and price, read from the data once and worded in one place so the card and the sheet always agree.
     A starting price ("from") is never worded or styled like a fixed rate. */
  function deliveryInfo(s) {
    const d = s.delivery || {};
    const value = (pick(d.value) || '').trim();
    return value ? { from: d.from === true, value } : null;
  }
  function priceInfo(s) {
    const p = s.price || {};
    if (p.approved !== true) return null;
    if (p.kind === 'quote') return { quote: true };
    if (!Number.isFinite(p.amount)) return null;
    return { kind: p.kind, amount: '$' + fmt(p.amount), cur: p.currency || VC.config.currency, period: p.period || '' };
  }
  const deliveryShort = (d) => (d ? (d.from ? t('services.from') + ' ' : '') + d.value : t('services.durationPending'));
  function priceShort(p) {
    if (!p) return t('services.pending');
    if (p.quote) return t('services.quote');
    return (p.kind === 'from' ? t('services.from') + ' ' : '') + p.amount + ' ' + p.cur + (p.period === 'month' ? ' ' + t('services.perMonth').toLowerCase() : '') + (p.period === 'once' ? ' · ' + t('services.once').toLowerCase() : '');
  }

  function coverHTML(s) {
    const alt = esc(pick(s.cover && s.cover.alt) || '');
    const art = '<div class="cover cover--art cover--' + esc(s.art || 'web') + '" role="img" aria-label="' + alt + '">' + (ART[s.art] || ART.web) + '</div>';
    if (s.cover && s.cover.src) {
      return '<img src="' + esc(s.cover.src) + '" alt="' + alt + '" width="1200" height="900" decoding="async" data-art="' + esc(s.art || 'web') + '">';
    }
    return art;
  }

  /* if a cover file is missing, the drawn stand-in takes its place instead of a broken image */
  function guardCovers(scope) {
    $$('img[data-art]', scope).forEach((img) => {
      const swap = () => {
        const s = services.find((x) => x.cover && img.getAttribute('src') === x.cover.src);
        const holder = document.createElement('div');
        holder.innerHTML = '<div class="cover cover--art cover--' + esc(img.dataset.art) + '" role="img" aria-label="' + esc(img.alt) + '">' + (ART[img.dataset.art] || ART.web) + '</div>';
        img.replaceWith(holder.firstChild);
        if (s) s.cover = Object.assign({}, s.cover, { src: '' });
      };
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) swap();
      else img.addEventListener('error', swap, { once: true });
    });
  }

  function windowHTML(s) {
    return '<span class="svc-card__bar" aria-hidden="true"><i></i><i></i><i></i></span><span class="svc-card__cover">' + coverHTML(s) + '<span class="svc-card__sheen" aria-hidden="true"></span></span>';
  }

  function cardHTML(s, i) {
    const name = pick(s.name);
    return (
      '<li class="svc-card' + (s.provisional ? ' is-prov' : '') + '" data-index="' + i + '" role="group" aria-roledescription="slide" aria-label="' + esc(t('services.slide', { n: i + 1, total: n })) + '">' +
      '<div class="svc-card__tilt">' +
      '<span class="svc-card__shadow" aria-hidden="true"></span>' +
      '<button type="button" class="svc-card__btn" aria-label="' + esc(t('services.open', { name })) + '" aria-describedby="svc-tag-' + i + ' svc-facts-' + i + '">' +
      '<span class="svc-card__window">' + windowHTML(s) + '</span>' +
      '<span class="svc-card__meta">' +
      '<span class="svc-card__name">' + esc(name) + '</span>' +
      '<span class="svc-card__tag" id="svc-tag-' + i + '">' + esc(pick(s.tagline)) + '</span>' +
      '<span class="svc-card__foot">' +
      '<span class="svc-card__facts" id="svc-facts-' + i + '">' +
      '<span class="svc-fact"><span class="sr-only">' + esc(t('services.duration')) + ': </span>' + ICON_CLOCK + '<span>' + esc(deliveryShort(deliveryInfo(s))) + '</span></span>' +
      '<span class="svc-fact"><span class="sr-only">' + esc(t('services.investLabel')) + ': </span>' + ICON_TAG + '<span>' + esc(priceShort(priceInfo(s))) + '</span></span>' +
      '</span>' +
      '<span class="svc-card__hint" aria-hidden="true">' + esc(t('services.hint')) + '<svg viewBox="0 0 24 24"><use href="#i-arrow"/></svg></span>' +
      '</span></span></button></div></li>'
    );
  }

  /* ---------- layout: where every card sits relative to the active one ---------- */
  function place(el, o) {
    const ao = Math.abs(o);
    const dir = Math.sign(o) || 0;
    const narrow = VC.isNarrow();
    const x = dir * (Math.min(ao, 1) * step + Math.max(0, ao - 1) * step * 0.6);
    const scale = 1 - Math.min(ao, 2) * (narrow ? 0.07 : 0.1);
    const ry = clamp(-o * (narrow ? 20 : 26), -36, 36);
    const z = -Math.min(ao, 2) * (narrow ? 90 : 170);
    const opacity = ao <= 1 ? 1 - ao * 0.42 : Math.max(0, 0.58 - (ao - 1) * 0.58);
    el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) rotateY(' + ry.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
    el.style.opacity = opacity.toFixed(3);
    el.style.zIndex = String(100 - Math.round(ao * 10));
    el.style.pointerEvents = ao <= 1.6 ? 'auto' : 'none';
    /* the window floats highest when it is the active one: its shadow is farthest below it, softer and wider */
    el.style.setProperty('--lift', (1 - Math.min(ao, 1) * 0.72).toFixed(3));
    el.style.setProperty('--ry-n', (ry / 36).toFixed(3));
    const isActive = ao < 0.5;
    el.classList.toggle('is-active', isActive);
    el.setAttribute('aria-hidden', isActive ? 'false' : 'true');
    el.querySelector('.svc-card__btn').tabIndex = isActive ? 0 : -1;
  }

  function measure() {
    const first = cards[0];
    if (!first) return;
    step = first.offsetWidth * (VC.isNarrow() ? 0.93 : 0.8);
  }

  function layout(shift) {
    const f = shift || 0;
    cards.forEach((el, i) => place(el, wrap(i - active - f)));
  }

  function updateDots() {
    $$('i', dotsEl).forEach((d, i) => d.classList.toggle('is-on', i === active));
  }

  function announce() {
    if (!liveEl) return;
    liveEl.textContent = t('services.slide', { n: active + 1, total: n }) + ': ' + pick(services[active].name);
  }

  /* one pass of light over the window that just arrived */
  function glint(card) {
    if (VC.reduced() || !card) return;
    const sheen = card.querySelector('.svc-card__sheen');
    if (sheen && sheen.animate) {
      sheen.animate(
        [{ transform: 'translateX(-70%)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'translateX(70%)', opacity: 0 }],
        { duration: 1300, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', delay: 180 }
      );
    }
  }

  function go(index, manual) {
    const next = ((index % n) + n) % n;
    const changed = next !== active;
    active = next;
    layout();
    updateDots();
    if (changed) { glint(cards[active]); resetCursor(); }
    if (changed && manual) announce();
    if (manual) restartTimer();
    else startTimer();
  }

  /* ---------- automatic rotation: one linear animation drives both the progress bar and the advance ---------- */
  function startTimer() {
    stopTimer();
    if (!timerBar) return;
    timer = timerBar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: VC.config.carousel.intervalMs,
      easing: 'linear',
      fill: 'forwards'
    });
    if (holds.size) timer.pause();
    timer.onfinish = () => go(active + 1, false);
  }
  function stopTimer() {
    if (timer) { timer.onfinish = null; timer.cancel(); timer = null; }
  }
  function restartTimer() { startTimer(); }
  function hold(reason) {
    holds.add(reason);
    if (timer) timer.pause();
    syncUI();
  }
  function release(reason, restart) {
    holds.delete(reason);
    if (!holds.size) {
      if (restart || !timer) startTimer();
      else timer.play();
    }
    syncUI();
  }
  function syncUI() {
    const paused = holds.has('user');
    root.classList.toggle('is-paused', holds.size > 0);
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-label', t(paused ? 'services.play' : 'services.pause'));
      toggleBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-' + (paused ? 'play' : 'pause') + '"/></svg>';
    }
    if (track) track.setAttribute('aria-live', holds.size ? 'polite' : 'off');
  }

  /* ---------- the cursor: the active window tilts in depth, its shadow and the picture inside answer ---------- */
  function resetCursor() {
    cards.forEach((c) => {
      c.querySelector('.svc-card__tilt').style.transform = '';
      c.querySelector('.svc-card__shadow').style.translate = '';
      const img = c.querySelector('.svc-card__cover > img, .svc-card__cover > .cover');
      if (img) img.style.translate = '';
      c.querySelector('.svc-card__sheen').style.translate = '';
    });
  }
  function bindCursor() {
    VC.hover(stage, {
      rate: 7,
      onFrame(x, y) {
        const card = cards[active];
        if (!card || dragState || detail.open) return;
        card.querySelector('.svc-card__tilt').style.transform = 'rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 5).toFixed(2) + 'deg)';
        card.querySelector('.svc-card__shadow').style.translate = (-x * 30).toFixed(1) + 'px ' + (-y * 8).toFixed(1) + 'px';
        const img = card.querySelector('.svc-card__cover > img, .svc-card__cover > .cover');
        if (img) img.style.translate = (-x * 16).toFixed(1) + 'px ' + (-y * 10).toFixed(1) + 'px';
        card.querySelector('.svc-card__sheen').style.translate = (x * 22).toFixed(1) + '%';
      }
    });
  }

  /* ---------- swipe / drag ---------- */
  function bindDrag() {
    stage.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (dragState) return;
      dragState = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), dx: 0, moved: false };
    });
    stage.addEventListener('pointermove', (e) => {
      const d = dragState;
      if (!d || e.pointerId !== d.id) return;
      d.dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (!d.moved) {
        if (Math.abs(d.dx) < 7) return;
        if (Math.abs(dy) > Math.abs(d.dx)) { dragState = null; return; }
        d.moved = true;
        stage.setPointerCapture(e.pointerId);
        stage.classList.add('is-dragging');
        hold('drag');
        resetCursor();
      }
      const raw = -d.dx / step;
      const soft = Math.sign(raw) * (1 - Math.exp(-Math.abs(raw) * 1.3)) * 1.05;
      layout(soft);
    });
    const end = (e) => {
      const d = dragState;
      if (!d || e.pointerId !== d.id) return;
      dragState = null;
      if (!d.moved) return;
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 0);
      stage.classList.remove('is-dragging');
      const dt = Math.max(1, performance.now() - d.t0);
      const v = d.dx / dt;
      const raw = -d.dx / step;
      let dir = 0;
      if (Math.abs(raw) > 0.2 || Math.abs(v) > 0.35) dir = raw > 0 ? 1 : -1;
      release('drag', false);
      go(active + dir, true);
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    track.addEventListener('click', (e) => {
      if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
      const li = e.target.closest('.svc-card');
      if (!li) return;
      const i = Number(li.dataset.index);
      if (i === active) openDetail(i);
      else go(i, true);
    }, true);
  }

  /* ---------- detail (the flip) ---------- */
  const detail = { open: false, closing: false, index: -1, anim: null, opener: null, pushed: false, guard: 0 };
  const FLIP_MS = 760;
  const CLOSE_MS = 520;
  const FLIP_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';

  /* Delivery time and investment share one panel at the foot of the sheet.
     "From" and "Fixed rate" are tags on the figure itself; a figure never appears without its tag. */
  function investHTML(s) {
    const di = deliveryInfo(s);
    const pi = priceInfo(s);
    const tag = (label) => '<span class="chip chip--lead">' + esc(label) + '</span>';

    const timeCell =
      '<div class="svc-invest__cell"><p class="svc-invest__label">' + esc(t('services.duration')) + '</p>' +
      '<p class="svc-invest__value' + (di ? '' : ' is-pending') + '">' + (di && di.from ? tag(t('services.from')) : '') + '<span class="svc-invest__fig">' + esc(di ? di.value : t('services.durationPending')) + '</span></p></div>';

    let priceValue;
    let priceSub = '';
    if (!pi) {
      priceValue = '<p class="svc-invest__value is-pending"><span class="svc-invest__fig">' + esc(t('services.pending')) + '</span></p>';
    } else if (pi.quote) {
      priceValue = '<p class="svc-invest__value"><span class="svc-invest__fig">' + esc(t('services.quote')) + '</span></p>';
    } else {
      const lead = pi.kind === 'from' ? tag(t('services.from')) : pi.kind === 'fixed' ? tag(t('services.fixed')) : '';
      priceValue = '<p class="svc-invest__value">' + lead + '<span class="svc-invest__fig">' + esc(pi.amount) + ' <small>' + esc(pi.cur) + '</small></span></p>';
      const sub = pi.period === 'once' ? t('services.once') : pi.period === 'month' ? t('services.perMonth') : '';
      if (sub) priceSub = '<p class="svc-invest__sub">' + esc(sub) + '</p>';
    }
    const priceCell = '<div class="svc-invest__cell"><p class="svc-invest__label">' + esc(t('services.investLabel')) + '</p>' + priceValue + priceSub + '</div>';

    return (
      '<aside class="svc-invest" aria-labelledby="svc-invest-title">' +
      '<h4 class="svc-invest__title" id="svc-invest-title">' + esc(t('services.investTitle')) + '</h4>' +
      '<div class="svc-invest__grid">' + timeCell + priceCell + '</div>' +
      '</aside>'
    );
  }

  const list = (items, cls) => '<ul class="svc-list' + (cls ? ' ' + cls : '') + '">' + items.map((d) => '<li>' + esc(d) + '</li>').join('') + '</ul>';

  function backHTML(s) {
    const deliverables = pick(s.deliverables) || [];
    const addons = pick(s.addons) || [];
    const notes = pick(s.notes) || [];
    const steps = (pick(s.process) || [])
      .map((p) => '<li><span class="svc-steps__n" aria-hidden="true"></span><span>' + (typeof p === 'string' ? esc(p) : '<b>' + esc(p.title) + '</b><br>' + esc(p.text)) + '</span></li>')
      .join('');

    /* the optional part: a list when there are add-ons, one line of "standard structure" when there are none (never an empty section) */
    const scope = addons.length
      ? '<section class="svc-addons"><h4>' + esc(t('services.addons')) + '<span class="svc-tagline">' + esc(t('services.addonsTag')) + '</span></h4>' + list(addons, 'svc-list--add') +
        '<p class="svc-fine">' + esc(t('services.addonsNote')) + ' ' + esc(t('services.customNote')) + '</p></section>'
      : '<p class="svc-fine svc-fine--solo">' + esc(t('services.standardNote')) + '</p>';

    return (
      '<div class="svc-back__head"><div>' +
      '<h3 class="svc-back__title" id="svc-title">' + esc(pick(s.name)) + '</h3></div>' +
      '<button type="button" class="icon-btn svc-back__close" data-light aria-label="' + esc(t('services.close')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-close"/></svg></button></div>' +
      '<div class="svc-back__scroll" tabindex="0" role="region" aria-labelledby="svc-title"><div class="svc-back__cols">' +
      '<div><section><h4>' + esc(t('services.purpose')) + '</h4><p class="svc-purpose">' + esc(pick(s.purpose)) + '</p></section>' +
      '<section><h4>' + esc(t('services.deliverables')) + '<span class="svc-tagline">' + esc(t('services.deliverablesTag')) + '</span></h4>' + list(deliverables) +
      (notes.length ? '<ul class="svc-fine svc-fine--list">' + notes.map((n) => '<li>' + esc(n) + '</li>').join('') + '</ul>' : '') + '</section></div>' +
      '<div><section><h4>' + esc(t('services.process')) + '</h4><ol class="svc-steps" role="list">' + steps + '</ol></section>' + scope + '</div>' +
      '</div></div>' +
      investHTML(s) +
      '<div class="svc-back__foot"><button type="button" class="btn btn--ghost btn--sm svc-back__dismiss" data-light><span>' + esc(t('services.closeShort')) + '</span></button>' +
      '<button type="button" class="btn btn--primary btn--sm svc-back__cta" data-light><span>' + esc(t('services.cta')) + '</span><svg class="btn__icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-arrow"/></svg></button></div>'
    );
  }

  function setInert(on) {
    ['main', '.site-header'].forEach((sel) => {
      const el = $(sel);
      if (el) el.inert = on;
    });
    document.documentElement.classList.toggle('is-modal', on);
    VC.scroll.lock(on);
  }

  const EDGE = '<span class="svc-flip__edge" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>';
  const box = (r) => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });

  /* the sheet takes one history entry while it is open, so the phone's Back gesture closes the sheet instead of leaving the page */
  function pushSheetState() {
    try { history.pushState({ viacoldSheet: true }, ''); detail.pushed = true; } catch (e) { detail.pushed = false; }
  }
  function leaveSheetState() {
    if (!detail.pushed) return;
    detail.pushed = false;
    try { history.back(); } catch (e) { /* nothing to undo */ }
  }

  /* the card comes toward you, turns on its vertical axis and opens to full size: one gesture, not two */
  function openDetail(i) {
    if (detail.open) return;
    const card = cards[i];
    if (!card) return;
    detail.open = true;
    detail.closing = false;
    detail.index = i;
    detail.opener = card.querySelector('.svc-card__btn');
    hold('detail');
    resetCursor();

    const s = services[i];
    const win = card.querySelector('.svc-card__window');
    const from = win.getBoundingClientRect();

    overlay.innerHTML =
      '<div class="svc-detail__backdrop"></div>' +
      '<div class="svc-flip" role="dialog" aria-modal="true" aria-labelledby="svc-title">' + EDGE +
      '<div class="svc-flip__face svc-flip__front"><span class="svc-card__window">' + windowHTML(s) + '</span></div>' +
      '<div class="svc-flip__face svc-flip__back">' + backHTML(s) + '<span class="svc-flip__glare" aria-hidden="true"></span></div></div>';
    overlay.hidden = false;
    guardCovers(overlay);
    const flip = $('.svc-flip', overlay);
    const backdrop = $('.svc-detail__backdrop', overlay);
    card.classList.add('is-lifted');
    setInert(true);
    pushSheetState();
    /* the way out is in focus from the first frame: Escape works while the card is still turning, not only after */
    const exitBtn = $('.svc-back__close', overlay);
    if (exitBtn) exitBtn.focus({ preventScroll: true });

    /* once the card has turned it is flattened (is-flat): a flat sheet takes taps reliably in every browser */
    const settle = () => {
      if (!detail.open || detail.closing || overlay.classList.contains('is-ready')) return;
      clearTimeout(detail.guard);
      flip.removeAttribute('style');
      flip.classList.add('is-final');
      overlay.classList.add('is-ready', 'is-flat');
      if (!overlay.contains(document.activeElement)) {
        const closeBtn = $('.svc-back__close', overlay);
        if (closeBtn) closeBtn.focus({ preventScroll: true });
      }
    };

    if (VC.reduced()) {
      overlay.classList.add('is-fade');
      flip.classList.add('is-final');
      requestAnimationFrame(() => overlay.classList.add('is-in'));
      setTimeout(settle, 20);
      return;
    }

    flip.classList.add('is-final');
    const to = flip.getBoundingClientRect();
    flip.classList.remove('is-final');
    Object.assign(flip.style, box(from));

    backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out', fill: 'both' });
    detail.anim = flip.animate(
      [
        { ...box(from), transform: 'translateZ(0px) rotateY(0deg)' },
        { offset: 0.5, transform: 'translateZ(190px) rotateY(92deg)' },
        { ...box(to), transform: 'translateZ(0px) rotateY(180deg)' }
      ],
      { duration: FLIP_MS, easing: FLIP_EASE, fill: 'both' }
    );
    const glare = $('.svc-flip__glare', overlay);
    if (glare) glare.animate([{ opacity: 0, transform: 'translateX(-60%)' }, { opacity: 0.9, offset: 0.45 }, { opacity: 0, transform: 'translateX(60%)' }], { duration: FLIP_MS + 160, easing: 'ease-out', delay: FLIP_MS * 0.35 });
    const arrived = () => {
      if (detail.closing) return;
      if (detail.anim) { try { detail.anim.cancel(); } catch (e) { /* already gone */ } detail.anim = null; }
      settle();
    };
    detail.anim.onfinish = arrived;
    /* a slow phone or a stalled animation must never leave the card half turned: past the expected time it jumps to the end */
    detail.guard = setTimeout(arrived, FLIP_MS + 450);
  }

  function finishClose() {
    if (!detail.open) return;
    clearTimeout(detail.guard);
    if (detail.anim) { try { detail.anim.cancel(); } catch (e) { /* already gone */ } }
    const card = cards[detail.index];
    overlay.hidden = true;
    overlay.className = 'svc-detail';
    overlay.innerHTML = '';
    if (card) card.classList.remove('is-lifted');
    setInert(false);
    const opener = detail.opener;
    detail.open = false;
    detail.closing = false;
    detail.anim = null;
    if (opener && document.contains(opener)) opener.focus();
    if (card && !VC.reduced()) glint(card);
    release('detail', true);
  }

  function closeDetail() {
    if (!detail.open || detail.closing) return;
    detail.closing = true;
    /* whatever happens to the animation, the sheet is gone shortly after */
    clearTimeout(detail.guard);
    detail.guard = setTimeout(finishClose, CLOSE_MS + 700);
    leaveSheetState();
    const flip = $('.svc-flip', overlay);
    const backdrop = $('.svc-detail__backdrop', overlay);
    const card = cards[detail.index];
    if (!flip) { finishClose(); return; }

    if (VC.reduced()) {
      overlay.classList.remove('is-in');
      setTimeout(finishClose, 170);
      return;
    }

    backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'ease-out', fill: 'both' });

    if (detail.anim && detail.anim.playState === 'running') {
      detail.anim.onfinish = finishClose;
      detail.anim.playbackRate = -1.4;
      detail.anim.play();
      return;
    }

    const win = card.querySelector('.svc-card__window');
    const to = win.getBoundingClientRect();
    const from = flip.getBoundingClientRect();
    flip.classList.remove('is-final');
    overlay.classList.remove('is-ready', 'is-flat');
    Object.assign(flip.style, box(from));
    const anim = flip.animate(
      [
        { ...box(from), transform: 'translateZ(0px) rotateY(180deg)' },
        { offset: 0.5, transform: 'translateZ(150px) rotateY(88deg)' },
        { ...box(to), transform: 'translateZ(0px) rotateY(0deg)' }
      ],
      { duration: CLOSE_MS, easing: FLIP_EASE, fill: 'both' }
    );
    anim.onfinish = finishClose;
    detail.anim = anim;
  }

  function bindDetail() {
    overlay.addEventListener('click', (e) => {
      if (e.target.closest('.svc-back__close, .svc-back__dismiss') || e.target.classList.contains('svc-detail__backdrop')) closeDetail();
      else if (e.target.closest('.svc-back__cta')) {
        closeDetail();
        const wait = () => (detail.open ? setTimeout(wait, 40) : VC.scroll.goTo('contact'));
        setTimeout(wait, 60);
      }
    });
    /* on the document, not on the sheet: Escape and Tab must work even when focus has fallen back to the page */
    document.addEventListener('keydown', (e) => {
      if (!detail.open) return;
      if (e.key === 'Escape') { e.preventDefault(); closeDetail(); return; }
      if (e.key !== 'Tab') return;
      const f = $$('button, [href], [tabindex]:not([tabindex="-1"])', $('.svc-flip__back', overlay)).filter((el) => !el.disabled && el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (!overlay.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    /* the Back gesture or button closes the sheet; the history entry it took is already gone */
    window.addEventListener('popstate', () => {
      if (!detail.open || detail.closing) return;
      detail.pushed = false;
      closeDetail();
    });
  }

  /* ---------- build / rebuild ---------- */
  function build() {
    services = VC.services;
    n = services.length;
    track.innerHTML = services.map(cardHTML).join('');
    cards = $$('.svc-card', track);
    guardCovers(track);
    dotsEl.innerHTML = services.map(() => '<i></i>').join('');
    root.hidden = n === 0;
    root.classList.toggle('is-single', n < 2);
    active = clamp(active, 0, Math.max(0, n - 1));
    stage.classList.add('is-instant');
    measure();
    layout();
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('is-instant')));
    updateDots();
    syncUI();
    if (detail.open) {
      const card = cards[detail.index];
      if (card) { card.classList.add('is-lifted'); detail.opener = card.querySelector('.svc-card__btn'); }
      const back = $('.svc-flip__back', overlay);
      if (back) {
        const sc = $('.svc-back__scroll', back);
        const top = sc ? sc.scrollTop : 0;
        const glare = $('.svc-flip__glare', back);
        back.innerHTML = backHTML(services[detail.index]);
        if (glare) back.appendChild(glare);
        const sc2 = $('.svc-back__scroll', back);
        if (sc2) sc2.scrollTop = top;
        const c = $('.svc-back__close', back);
        if (c) c.focus({ preventScroll: true });
      }
    }
  }

  function init() {
    root = $('#svc');
    if (!root) return;
    stage = $('.svc__stage', root);
    track = $('#svc-track');
    dotsEl = $('.svc__dots', root);
    timerBar = $('.svc__timer i', root);
    toggleBtn = $('[data-svc="toggle"]', root);
    liveEl = $('#svc-live');
    overlay = $('#svc-detail');

    if (VC.reduced()) holds.add('user');
    build();
    bindDrag();
    bindCursor();
    bindDetail();

    $('[data-svc="prev"]', root).addEventListener('click', () => go(active - 1, true));
    $('[data-svc="next"]', root).addEventListener('click', () => go(active + 1, true));
    toggleBtn.addEventListener('click', () => {
      if (holds.has('user')) release('user', true);
      else hold('user');
    });

    root.addEventListener('keydown', (e) => {
      if (detail.open) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1, true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1, true); }
      else if (e.key === 'Home') { e.preventDefault(); go(0, true); }
      else if (e.key === 'End') { e.preventDefault(); go(n - 1, true); }
    });
    root.addEventListener('focusin', (e) => {
      if (detail.open) return;
      if (e.target.matches && e.target.matches(':focus-visible')) hold('keyboard');
    });
    root.addEventListener('focusout', (e) => {
      if (detail.open) return;
      if (!root.contains(e.relatedTarget)) release('keyboard', true);
    });

    VC.watchVisible(root, (v) => (v ? release('offscreen', false) : hold('offscreen')), 0.35);
    hold('offscreen');
    document.addEventListener('visibilitychange', () => (document.hidden ? hold('hidden') : release('hidden', false)));

    let resizeRaf = 0;
    window.addEventListener('resize', () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        stage.classList.add('is-instant');
        measure();
        layout();
        requestAnimationFrame(() => stage.classList.remove('is-instant'));
      });
    });

    i18n.onChange(build);
    VC.onReducedChange(() => { if (VC.reduced()) hold('user'); });
    startTimer();
  }

  VC.services_ui = { init };
})((window.VIACOLD = window.VIACOLD || {}));
