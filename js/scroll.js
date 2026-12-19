/* Page scrolling: a gesture that leaves a section changes page through the veil (js/veil.js), soft snap to the start of a
   section when a gesture ends, animated jumps from links, the progress hairline, and the active section for the navigation.
   Scrolling inside a section that is taller than the screen stays native, and so does everything that is not a person's
   gesture (the scrollbar, focus moving, scripts), which keeps the plain soft snap.
   The gesture that leaves a section is stopped at the edge BEFORE the page moves (wheel, touch and key handlers below), so the
   next section is never seen before the curtain closes; the scroll event is only a fallback for a gesture already under way. */
(function (VC) {
  const { $, $$, clamp } = VC;
  const snapEase = VC.bezier(0.23, 1, 0.32, 1);
  const linkEase = VC.bezier(0.77, 0, 0.175, 1);

  const state = {
    sections: [],
    stops: [],
    vh: 0,
    maxY: 0,
    tween: null,
    idleTimer: 0,
    gestureStart: null,
    pointerDown: false,
    quietUntil: 0,
    locked: false,
    lastInput: 0,
    lastKind: '',
    touching: false,
    paging: false,
    pageCool: 0,
    lastWheel: 0,
    wheelGesture: 0,
    pagedGesture: -1,
    edgeAcc: 0,
    edgeDir: 0,
    touchY: null,
    touchX: null,
    touchSpent: false
  };
  const PAGING = true;                                  /* set to false to bring back plain scrolling between sections */
  const SCROLL_KEYS = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '];

  function sectionTop(el) {
    return el.getBoundingClientRect().top + window.scrollY;
  }

  function measure() {
    state.vh = window.innerHeight;
    state.maxY = Math.max(0, document.documentElement.scrollHeight - state.vh);
    const stops = [];
    state.sections.forEach((el, i) => {
      const top = sectionTop(el);
      stops.push({ y: top, sec: i });
      if (el.offsetHeight > state.vh * 1.04) stops.push({ y: top + el.offsetHeight - state.vh, sec: i });
    });
    state.stops = stops
      .map((s) => ({ y: clamp(Math.round(s.y), 0, state.maxY), sec: s.sec }))
      .sort((a, b) => a.y - b.y)
      .filter((s, i, arr) => i === 0 || s.y - arr[i - 1].y > 2);
  }

  function cancelTween() {
    if (state.tween) {
      cancelAnimationFrame(state.tween);
      state.tween = null;
    }
  }

  function scrollToY(target, opts) {
    cancelTween();
    target = clamp(Math.round(target), 0, state.maxY);
    const from = window.scrollY;
    const dist = target - from;
    if (Math.abs(dist) < 2) return Promise.resolve();
    if (VC.reduced() || (opts && opts.instant)) {
      window.scrollTo(0, target);
      state.lastSettledY = target;
      state.gestureStart = null;
      return Promise.resolve();
    }
    const curve = opts && opts.curve === 'link' ? linkEase : snapEase;
    const ms = opts && opts.ms ? opts.ms : clamp(380 + Math.abs(dist) * 0.32, 420, 1100);
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now) => {
        const p = clamp((now - t0) / ms, 0, 1);
        window.scrollTo(0, from + dist * curve(p));
        if (p < 1) state.tween = requestAnimationFrame(step);
        else {
          state.tween = null;
          state.lastSettledY = target;
          state.gestureStart = null;
          resolve();
        }
      };
      state.tween = requestAnimationFrame(step);
    });
  }

  function blocked() {
    if (state.locked || state.pointerDown || state.paging || document.hidden || (VC.veil && VC.veil.active())) return true;
    if (performance.now() < state.quietUntil) return true;
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) return true;
    return false;
  }

  function settle() {
    state.idleTimer = 0;
    const start = state.gestureStart;
    state.gestureStart = null;
    if (state.tween || blocked()) return;
    measure();
    const y = window.scrollY;
    const stops = state.stops;
    if (!stops.length) return;

    let lower = null, upper = null;
    for (const s of stops) {
      if (s.y <= y) lower = s;
      if (s.y >= y && !upper) upper = s;
    }
    const vh = state.vh;
    const nearest = [lower, upper].filter(Boolean).sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y))[0];
    if (!nearest || Math.abs(nearest.y - y) < 2) return;

    const insideTall = lower && upper && lower !== upper && lower.sec === upper.sec;
    let target = nearest;
    let limit = vh * 0.5;
    if (insideTall) limit = vh * 0.16;
    else if (start != null) {
      const moved = y - start;
      if (Math.abs(moved) > vh * 0.05) {
        const lean = moved > 0 ? upper : lower;
        /* a deliberate gesture goes on to the neighbouring section, however short it was */
        if (lean && Math.abs(lean.y - y) <= vh * 1.02) { target = lean; limit = vh * 1.02; }
      }
    }
    if (Math.abs(target.y - y) > limit) return;
    scrollToY(target.y);
  }

  /* ----- paging: a gesture that leaves a section goes to the next one through the veil ----- */
  function nearestStop(y) {
    let best = 0;
    state.stops.forEach((s, i) => { if (Math.abs(s.y - y) < Math.abs(state.stops[best].y - y)) best = i; });
    return best;
  }

  const introOn = () => document.documentElement.classList.contains('intro-on');
  const canNav = () => PAGING && VC.veil && !state.locked && !introOn();
  const canPage = () => canNav() && !document.hidden && !VC.reduced();
  const busy = () => state.paging || VC.veil.active();

  /* Is the page resting at the edge of its section in direction `dir`, with another section beyond? Says where it would go.
     A section taller than the screen has two edges (its start and its end); inside it the answer is no and scrolling stays native. */
  function edgeNext(dir) {
    if (!state.stops.length) measure();
    const stops = state.stops;
    if (!stops.length) return null;
    const y = window.scrollY;
    const cur = stops[nearestStop(y)].sec;
    const own = stops.filter((s) => s.sec === cur);
    const edge = dir > 0 ? own[own.length - 1] : own[0];
    const next = stops[stops.indexOf(edge) + dir];
    const tol = state.vh * 0.03;
    const at = dir > 0 ? y >= edge.y - tol : y <= edge.y + tol;
    return at && next && next.sec !== cur ? { sec: next.sec, edgeY: edge.y } : null;
  }

  /* wheel: at an edge the page does not move at all; a deliberate push (not the momentum of a gesture already used) starts the veil */
  function onWheel(e) {
    const now = performance.now();
    if (now - state.lastWheel > 200) { state.wheelGesture++; state.edgeAcc = 0; }   /* a pause is a new gesture; momentum is the same one */
    state.lastWheel = now;
    state.lastInput = now;
    state.lastKind = 'wheel';
    if (!canPage() || e.ctrlKey || e.defaultPrevented || busy()) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * state.vh : e.deltaY;
    if (Math.abs(dy) < 1 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const dir = dy > 0 ? 1 : -1;
    const next = edgeNext(dir);
    if (!next) { state.edgeAcc = 0; return; }
    e.preventDefault();
    if (state.pagedGesture === state.wheelGesture || now < state.pageCool) return;
    if (dir !== state.edgeDir) { state.edgeDir = dir; state.edgeAcc = 0; }
    state.edgeAcc += Math.abs(dy);
    if (state.edgeAcc < 40) return;                                              /* a grazing touch of the trackpad is not a page */
    state.pagedGesture = state.wheelGesture;
    pageTo(next.sec, dir, next.edgeY);
  }

  /* touch: the same, from the first movement of the finger */
  function onTouchStart(e) {
    state.touching = true;
    state.lastKind = 'touch';
    state.touchSpent = false;
    const t = e.touches.length === 1 ? e.touches[0] : null;
    state.touchY = t ? t.clientY : null;
    state.touchX = t ? t.clientX : null;
  }
  function onTouchMove(e) {
    state.lastInput = performance.now();
    state.lastKind = 'touch';
    if (canNav() && busy()) { if (e.cancelable) e.preventDefault(); return; }
    if (state.touchY == null || !canPage()) return;
    const t = e.touches[0];
    if (!t) return;
    const dy = state.touchY - t.clientY;
    if (Math.abs(t.clientX - state.touchX) > Math.abs(dy) || Math.abs(dy) < 6) return;
    const dir = dy > 0 ? 1 : -1;
    const next = edgeNext(dir);
    if (!next) return;
    if (e.cancelable) e.preventDefault();                                        /* the page does not move at the edge */
    if (state.touchSpent || performance.now() < state.pageCool) return;
    if (e.cancelable && Math.abs(dy) < 28) return;                               /* a light touch at the edge is only a touch */
    state.touchSpent = true;
    pageTo(next.sec, dir, next.edgeY);
  }

  /* keys: Space, arrows and Page keys at an edge; not when the key belongs to a widget (a button, a radio group, a text field) */
  const KEY_OWNERS = '[role="radio"], [role="radiogroup"], [role="tab"], [role="tablist"], [role="slider"], [role="listbox"], [role="menu"], [contenteditable]';
  const SPACE_OWNERS = 'button, summary, [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [contenteditable]';
  function keyPage(e) {
    const t = e.target && e.target.closest ? e.target : null;
    if (t && t.closest(e.key === ' ' ? SPACE_OWNERS : KEY_OWNERS)) return false;
    const dir = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1 : -1;
    const next = edgeNext(dir);
    if (!next) return false;
    e.preventDefault();
    if (!e.repeat && !busy() && performance.now() >= state.pageCool) pageTo(next.sec, dir, next.edgeY);
    return true;
  }

  /* fallback: the page already moved (a touch that began inside a tall section and reached its edge, say) */
  function maybePage() {
    if (state.paging || (VC.veil && VC.veil.active())) return true;
    if (!canPage() || performance.now() < state.pageCool) return false;
    const now = performance.now();
    if (!state.touching && now - state.lastInput > 400) return false;           /* not a person's gesture: the scrollbar, focus, a script */
    const a = document.activeElement;
    if (state.lastKind === 'key' && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    const y = window.scrollY;
    const rest = state.lastSettledY != null ? state.lastSettledY : y;
    const moved = y - rest;
    if (Math.abs(moved) < state.vh * 0.03) return false;
    measure();
    const stops = state.stops;
    if (!stops.length) return false;
    const dir = moved > 0 ? 1 : -1;
    const cur = stops[nearestStop(rest)].sec;                                   /* the section the page was resting in */
    const own = stops.filter((s) => s.sec === cur);                             /* a tall section has two stops: its start and its end */
    const tol = state.vh * 0.03;
    let next, edgeY = null;
    if (Math.abs(moved) > state.vh * 1.2) next = stops[nearestStop(y)];         /* it jumped (a key, the rail): take the section it landed on */
    else if (dir > 0) { edgeY = own[own.length - 1].y; next = y > edgeY + tol ? stops[stops.indexOf(own[own.length - 1]) + 1] : null; }
    else { edgeY = own[0].y; next = y < edgeY - tol ? stops[stops.indexOf(own[0]) - 1] : null; }   /* only once the gesture crosses the edge of the section */
    if (!next || next.sec === cur) return false;                                /* still inside a tall section, or at the end of the page */
    pageTo(next.sec, next.sec > cur ? 1 : -1, edgeY);
    return true;
  }

  function pageTo(sec, going, edgeY) {
    const el = state.sections[sec];
    state.paging = true;
    state.touchSpent = true;
    state.gestureStart = null;
    clearTimeout(state.idleTimer);
    /* if the page has already gone past the edge, bring it back before the curtain closes: the next section is not shown early */
    if (edgeY != null && (going > 0 ? window.scrollY > edgeY : window.scrollY < edgeY)) window.scrollTo(0, edgeY);
    VC.veil.run({
      dir: going,
      page: el.id,
      teleport() {
        measure();
        const own = state.stops.filter((s) => s.sec === sec);
        const y = going > 0 ? own[0].y : own[own.length - 1].y;                 /* arriving from above you meet the top; from below, the end */
        window.scrollTo(0, y);
        state.lastSettledY = y;
        state.gestureStart = null;
        if (history.replaceState) history.replaceState(null, '', el.id === 'top' ? location.pathname + location.search : '#' + el.id);
        requestUI();
        updateUI();
      }
    }).then(() => {
      state.paging = false;
      state.pageCool = performance.now() + 450;
      VC.veil.shield(450);                                                       /* the momentum of the gesture dies here */
    });
  }

  function onScroll() {
    if (state.tween) return;
    if (PAGING && maybePage()) return;
    if (state.gestureStart == null) state.gestureStart = state.lastSettledY != null ? state.lastSettledY : window.scrollY;
    clearTimeout(state.idleTimer);
    state.idleTimer = setTimeout(() => {
      settle();
      state.lastSettledY = window.scrollY;
    }, 150);
  }

  /* ----- navigation state ----- */
  let ticking = false;
  function updateUI() {
    ticking = false;
    const y = window.scrollY;
    const bar = $('.scroll-progress__bar');
    if (bar) bar.style.transform = 'scaleX(' + (state.maxY ? clamp(y / state.maxY, 0, 1) : 0) + ')';

    const mid = y + state.vh * 0.5;
    let current = state.sections[0];
    state.sections.forEach((el) => { if (sectionTop(el) <= mid) current = el; });
    const key = current && current.dataset.navKey;
    $$('[data-nav-link]').forEach((a) => {
      const on = a.dataset.navLink === key;
      a.classList.toggle('is-current', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });

    const headerY = y + 36;
    let under = state.sections[0];
    state.sections.forEach((el) => { if (sectionTop(el) <= headerY) under = el; });
    const header = $('.site-header');
    if (header && under) { header.dataset.theme = under.dataset.theme || 'dark'; header.dataset.over = under.id; }
  }
  function requestUI() {
    if (!ticking) { ticking = true; requestAnimationFrame(updateUI); }
  }

  /* ----- links ----- */
  function focusSection(el) {
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }

  /* A link to a section that is more than a glance away does not scroll through everything in between:
     the veil closes over the screen, the page is moved while nothing is visible, and the veil opens on the destination. */
  function veiledJump(id, el) {
    cancelTween();
    state.quietUntil = 0;
    const target = () => {
      measure();
      return clamp(Math.round(id === 'top' ? 0 : sectionTop(el)), 0, state.maxY);
    };
    return VC.veil.run({
      dir: target() >= window.scrollY ? 1 : -1,
      page: el.id,
      teleport() {
        const y = target();
        window.scrollTo(0, y);
        state.lastSettledY = y;
        state.gestureStart = null;
        requestUI();
        updateUI();
      }
    }).then(() => focusSection(el));
  }

  function goTo(id, opts) {
    const el = document.getElementById(id);
    if (!el) return;
    measure();
    const y = id === 'top' ? 0 : sectionTop(el);
    const instant = opts && opts.instant;
    if (history.replaceState) history.replaceState(null, '', id === 'top' ? location.pathname + location.search : '#' + id);
    if (!instant && VC.veil && Math.abs(clamp(y, 0, state.maxY) - window.scrollY) > state.vh * 0.35) {
      veiledJump(id, el);
      return;
    }
    state.quietUntil = 0;
    scrollToY(y, { curve: 'link', ms: instant ? 0 : clamp(520 + Math.abs(y - window.scrollY) * 0.28, 640, 1250), instant }).then(() => focusSection(el));
  }

  function init() {
    state.sections = $$('[data-section]');
    measure();

    state.lastSettledY = window.scrollY; /* resting position, so the first gesture knows which way it moved */
    window.addEventListener('scroll', () => { onScroll(); requestUI(); }, { passive: true });
    window.addEventListener('resize', () => { measure(); requestUI(); });
    if ('ResizeObserver' in window) new ResizeObserver(() => { measure(); requestUI(); }).observe(document.body);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); requestUI(); });

    /* these are not passive on purpose: at the edge of a section they stop the page from moving before the curtain closes */
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    ['touchend', 'touchcancel'].forEach((ev) => window.addEventListener(ev, () => { state.touching = false; state.lastInput = performance.now(); }, { passive: true }));

    ['wheel', 'touchstart', 'pointerdown'].forEach((ev) =>
      window.addEventListener(ev, () => cancelTween(), { passive: true })
    );
    window.addEventListener('pointerdown', () => (state.pointerDown = true), { passive: true });
    ['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach((ev) =>
      window.addEventListener(ev, () => {
        state.pointerDown = false;
        onScroll();
      }, { passive: true })
    );

    window.addEventListener('keydown', (e) => {
      cancelTween();
      if (SCROLL_KEYS.includes(e.key)) { state.lastInput = performance.now(); state.lastKind = 'key'; }
      const typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      const plain = !typing && !e.metaKey && !e.ctrlKey && !e.altKey && !e.defaultPrevented;
      if (plain && canNav() && (e.key === 'Home' || e.key === 'End')) {
        e.preventDefault();
        if (!busy()) goTo(e.key === 'Home' ? 'top' : state.sections[state.sections.length - 1].id);
        return;
      }
      if (plain && canPage() && SCROLL_KEYS.includes(e.key) && keyPage(e)) return;
      if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) state.quietUntil = performance.now() + 1600;
      else if (e.key === 'Tab') state.quietUntil = performance.now() + 1600;
    });

    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-goto]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      goTo(a.dataset.goto);
    });

    updateUI();
    if (location.hash.length > 1) {
      const id = location.hash.slice(1);
      if (document.getElementById(id)) requestAnimationFrame(() => goTo(id, { instant: true }));
    }
  }

  VC.scroll = {
    init,
    goTo,
    measure,
    lock(on) { state.locked = !!on; },
    refresh() { measure(); requestUI(); }
  };
})((window.VIACOLD = window.VIACOLD || {}));
