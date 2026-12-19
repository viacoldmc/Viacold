/* Site-wide settings. Everything visitors can read lives in the other files of /content. */
(function (VC) {
  VC.config = {
    defaultLang: 'en',
    langs: ['en', 'es'],
    storageKey: 'viacold.lang',

    carousel: {
      intervalMs: 8000
    },

    currency: 'MXN'
  };
})((window.VIACOLD = window.VIACOLD || {}));
