(function (VC) {
  const { $, $$ } = VC;

  function reveal() {
    const els = $$('[data-reveal]');
    if (VC.reduced() || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
  }

  function start() {
    VC.i18n.init();
    const year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());
    const rights = $('#footer-rights');
    if (rights) {
      const fill = () => (rights.textContent = VC.i18n.t('footer.rights', { year: new Date().getFullYear() }));
      fill();
      VC.i18n.onChange(fill);
    }

    VC.light();
    VC.services_ui.init();
    VC.closingUI.init();
    VC.contactUI.init();
    VC.veil.init();
    VC.scroll.init();
    VC.depth.init();
    VC.intro.init();
    VC.hero.init();
    VC.review.init();
    reveal();
    document.documentElement.classList.add('js-ready');
    setTimeout(() => document.body.classList.add('is-nav-ready'), 11000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})((window.VIACOLD = window.VIACOLD || {}));
