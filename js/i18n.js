(function (VC) {
  const { $, $$ } = VC;
  const cfg = VC.config;
  const listeners = [];
  let lang = cfg.defaultLang;

  function lookup(dict, key) {
    return key.split('.').reduce((o, k) => (o == null ? o : o[k]), dict);
  }

  function t(key, vars) {
    let s = lookup(VC.translations[lang], key);
    if (s == null) s = lookup(VC.translations[cfg.defaultLang], key);
    if (s == null) return key;
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s;
  }

  /* Picks the current language from a { en, es } object (or returns plain values untouched). */
  function pick(v) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if (lang in v) return v[lang];
      return v[cfg.defaultLang] != null ? v[cfg.defaultLang] : '';
    }
    return v;
  }

  function apply(root) {
    const scope = root || document;
    $$('[data-i18n]', scope).forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$('[data-i18n-html]', scope).forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    $$('[data-i18n-attr]', scope).forEach((el) => {
      el.dataset.i18nAttr.split(';').forEach((pair) => {
        const [attr, key] = pair.split(':').map((s) => s.trim());
        if (attr && key) el.setAttribute(attr, t(key));
      });
    });
  }

  function set(next, opts) {
    if (!cfg.langs.includes(next)) next = cfg.defaultLang;
    const changed = next !== lang;
    lang = next;
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
    document.title = t('meta.title');
    const meta = $('meta[name="description"]');
    if (meta) meta.setAttribute('content', t('meta.description'));
    $$('[data-lang-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.langSet === lang)));
    apply();
    if (!(opts && opts.silent)) {
      try { localStorage.setItem(cfg.storageKey, lang); } catch (e) { /* storage blocked: preference lasts for this visit only */ }
    }
    if (changed || (opts && opts.force)) listeners.forEach((fn) => fn(lang));
  }

  function init() {
    let saved = null;
    try { saved = localStorage.getItem(cfg.storageKey); } catch (e) { /* ignore */ }
    set(cfg.langs.includes(saved) ? saved : cfg.defaultLang, { silent: true, force: false });
    $$('[data-lang-set]').forEach((b) => b.addEventListener('click', () => set(b.dataset.langSet)));
  }

  VC.i18n = {
    init,
    t,
    pick,
    set,
    apply,
    get lang() { return lang; },
    onChange: (fn) => listeners.push(fn)
  };
})((window.VIACOLD = window.VIACOLD || {}));
