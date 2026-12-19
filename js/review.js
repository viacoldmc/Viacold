/* Review view: add ?review=1 to the address. Lists what is still pending and which resources are stand-ins. */
(function (VC) {
  const { $, esc } = VC;

  const COPY = {
    en: {
      title: 'Review view',
      intro: 'Pending inputs and stand-in resources in this version.',
      hide: 'Hide',
      pendingH: 'Pending inputs',
      standH: 'Stand-in resources',
      none: 'Nothing pending.',
      services: (n, t) => 'Service list is provisional (' + n + ' of ' + t + ' entries)',
      invest: (names) => 'Prices awaiting approval: ' + names,
      duration: (names) => 'Estimated delivery time missing: ' + names,
      contactDirect: 'The online survey is suspended until a privacy notice exists. The Contact section shows only email and Instagram. The survey and its Google Sheets connection are kept in a private backup outside the site.',
      covers: (n) => 'Service covers without an image (a drawn stand-in is shown): ' + n,
      generated: (n) => 'Service covers that are AI-generated photos with fictional business names (assets/img/services): ' + n + '. Swap them for real work or approve them.',
      captures: (n, t) => 'Closing captures that are provisional (drawn mock screens or generated images): ' + n + ' of ' + t,
      hero: 'Cover piece (a big jade plant behind the title (the reference picture, assets/img/hero/plant.webp, cut out and animated in the browser), with floating screens of everyday business software around it, in a near-black room): built in the browser; the plant is drawn by js/plant.js and the screens by js/uicards.js with invented data. A frame of the screens (assets/img/hero/screens-dark.webp, screens-dark-mobile.webp) is the still used when WebGL is unavailable (the plant is drawn live either way). The closing scene works the same way, in the same dark room (assets/img/closing/poster-captures*.webp).',
      logo: 'The logo vector was traced from the raster you supplied. Replace it with the original SVG when you have it.',
      fonts: 'Fonts load from Google Fonts. Self-host them if you need zero third-party requests.'
    },
    es: {
      title: 'Vista de revisión',
      intro: 'Insumos pendientes y recursos provisionales de esta versión.',
      hide: 'Ocultar',
      pendingH: 'Insumos pendientes',
      standH: 'Recursos provisionales',
      none: 'Nada pendiente.',
      services: (n, t) => 'La lista de servicios es provisional (' + n + ' de ' + t + ' fichas)',
      invest: (names) => 'Precios por aprobar: ' + names,
      duration: (names) => 'Falta el plazo estimado de entrega: ' + names,
      contactDirect: 'La encuesta en línea está suspendida hasta que exista un aviso de privacidad. La sección Contacto solo muestra correo e Instagram. La encuesta y su conexión con Google Sheets están en un respaldo privado fuera del sitio.',
      covers: (n) => 'Portadas de servicio sin imagen (se muestra una ilustración provisional): ' + n,
      generated: (n) => 'Portadas de servicio que son fotos generadas con IA y nombres de negocio ficticios (assets/img/services): ' + n + '. Cámbialas por trabajo real o apruébalas.',
      captures: (n, t) => 'Capturas de cierre provisionales (pantallas dibujadas o imágenes generadas): ' + n + ' de ' + t,
      hero: 'Pieza de la portada (una planta grande de jade detrás del título (la imagen de referencia, assets/img/hero/plant.webp, recortada y animada en el navegador), con pantallas flotantes de software de negocio a su alrededor, en un cuarto casi negro): se construye en el navegador; la planta la dibuja js/plant.js y las pantallas js/uicards.js con datos inventados. Un fotograma de las pantallas (assets/img/hero/screens-dark.webp, screens-dark-mobile.webp) es la imagen fija cuando no hay WebGL (la planta se dibuja en vivo de todos modos). La escena de cierre funciona igual, en el mismo cuarto oscuro (assets/img/closing/poster-captures*.webp).',
      logo: 'El logotipo vectorial se trazó a partir de la imagen que enviaste. Sustitúyelo por el SVG original cuando lo tengas.',
      fonts: 'Las tipografías se cargan desde Google Fonts. Aloja los archivos si no quieres solicitudes a terceros.'
    }
  };

  function collect(lang) {
    const c = COPY[lang];
    const name = (s) => VC.i18n.pick(s.name);
    const svcs = VC.services;
    const pending = [];
    const stand = [];

    const prov = svcs.filter((s) => s.provisional).length;
    if (prov) pending.push(c.services(prov, svcs.length));

    const noPrice = svcs.filter((s) => !(s.price && s.price.approved === true && (s.price.kind === 'quote' || Number.isFinite(s.price.amount))));
    if (noPrice.length) pending.push(c.invest(noPrice.map(name).join(', ')));

    const noDur = svcs.filter((s) => !(s.delivery && (VC.i18n.pick(s.delivery.value) || '').trim()));
    if (noDur.length) pending.push(c.duration(noDur.map(name).join(', ')));

    pending.push(c.contactDirect);

    const noCover = svcs.filter((s) => !(s.cover && s.cover.src)).length;
    if (noCover) stand.push(c.covers(noCover));
    const generated = svcs.filter((s) => s.cover && s.cover.src && s.cover.provisional).length;
    if (generated) stand.push(c.generated(generated));
    const caps = VC.closing.screenshots;
    const mocks = caps.filter((x) => !x.src || x.provisional).length;
    if (mocks) stand.push(c.captures(mocks, caps.length));
    stand.push(c.hero, c.logo, c.fonts);
    return { pending, stand };
  }

  function init() {
    if (new URLSearchParams(location.search).get('review') !== '1') return;
    document.documentElement.classList.add('review-on');
    const box = document.createElement('aside');
    box.className = 'review';
    box.setAttribute('aria-label', 'Review');
    document.body.appendChild(box);

    const render = () => {
      const lang = VC.i18n.lang;
      const c = COPY[lang];
      const { pending, stand } = collect(lang);
      const list = (items) => (items.length ? '<ul>' + items.map((i) => '<li>' + esc(i) + '</li>').join('') + '</ul>' : '<p>' + esc(c.none) + '</p>');
      box.innerHTML =
        '<div class="review__head"><strong>' + esc(c.title) + '</strong><button type="button" class="review__hide">' + esc(c.hide) + '</button></div>' +
        '<p class="review__intro">' + esc(c.intro) + '</p><h2>' + esc(c.pendingH) + '</h2>' + list(pending) + '<h2>' + esc(c.standH) + '</h2>' + list(stand);
    };
    render();
    VC.i18n.onChange(render);
    box.addEventListener('click', (e) => { if (e.target.closest('.review__hide')) box.remove(); });
  }

  VC.review = { init };
})((window.VIACOLD = window.VIACOLD || {}));
