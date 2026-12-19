/*
 * Selected Work — the screens that float around the Viacold mark. Each one is a link to the work it shows.
 *
 * Add, remove or reorder entries freely: the choreography reads this list and adapts (eight screens hang in the room; if there are
 * fewer entries they repeat in order, and entries after the eighth are left out).
 * The ORDER is the seating plan. Wide screen: 4 (right) and 5 (left) hang nearest the eye and are cut by the edge of the frame, 1 (left)
 * and 2 (right) hang whole just behind them, 3, 6, 7 and 8 are far and dim. Phone: 5 (left) and 7 (right) are nearest, 1, 3 and 4 are
 * in the middle, 2, 6 and 8 are far. Give every project a seat among the first five and put pictures that survive being cut in 4 and 5.
 *
 * Per entry:
 *   src      image path (e.g. 'assets/img/closing/cota-menu.webp'). Empty = a stand-in mock screen is drawn.
 *   name     project name (en / es): shown on the label that follows the cursor and in the link's accessible name
 *   view     which part of the project this screen shows (en / es): the second half of that label
 *   href     where a click leads: a published page ('https://…') or a page of the site. A screen without one is not a link.
 *   alt      short description of the picture (en / es)
 *   focus    CSS object-position of the approved crop, e.g. '50% 0%' (keeps the work in frame)
 *   zoom     1 = whole image. Above 1 crops in, e.g. to leave out a client name or logo
 *   mobile   optional { focus, zoom } overriding the crop on narrow screens
 *
 * These are captures of work Viacold published itself (COTA, Dr. Alejandro Vidal, The Iron Cave and Botez), so client names and
 * logos may show. Retake them as README.md section V6.15 explains; after changing them, regenerate the stills
 * assets/img/closing/poster-captures*.webp (README section V6.17).
 */
(function (VC) {
  const COTA = { name: { en: 'COTA', es: 'COTA' }, href: 'https://viacoldmc.github.io/Cota/' };
  const VIDAL = { name: { en: 'Dr. Alejandro Vidal', es: 'Dr. Alejandro Vidal' }, href: 'https://viacoldmc.github.io/AlejandroVidalDentista/' };
  const IRON = { name: { en: 'The Iron Cave', es: 'The Iron Cave' }, href: 'https://viacoldmc.github.io/TheIronCaveGym/' };
  const BOTEZ = { name: { en: 'Botez', es: 'Botez' }, href: 'https://viacoldmc.github.io/BotezClothing/' };

  /* four published pages, two views each. The order is the seating plan (see the top): on a wide screen the two nearest screens are cut by the
     edge of the frame, so they carry pictures that survive it (a floor photo, a doctor's portrait) and the covers with a name to read hang
     where they show whole. */
  const shot = (file, project, view, en, es, extra) =>
    Object.assign({ src: 'assets/img/closing/' + file + '.webp', name: project.name, href: project.href, view, alt: { en, es }, focus: '50% 0%', zoom: 1 }, extra || {});

  VC.closing = {
    screenshots: [
      shot('ironcave-portada', IRON, { en: 'Cover', es: 'Portada' }, 'The Iron Cave gym website: the cover with the giant title over the dark training floor', 'Sitio web del gimnasio The Iron Cave: la portada con el título gigante sobre la sala de entrenamiento oscura'),
      shot('botez-portada', BOTEZ, { en: 'Cover', es: 'Portada' }, 'Botez clothing brand website: the cover with the name over arches of pastel glass', 'Sitio web de la marca de ropa Botez: la portada con el nombre sobre arcos de cristal en tonos pastel'),
      shot('cota-portada', COTA, { en: 'Cover', es: 'Portada' }, 'COTA restaurant website: the cover with the logo and the line "The city, from another perspective"', 'Sitio web del restaurante COTA: la portada con el logotipo y la frase "La ciudad, desde otra perspectiva"'),
      shot('alejandro-especialista', VIDAL, { en: 'Doctor profile', es: 'Perfil del doctor' }, 'Website of Dr. Alejandro Vidal: the profile of the doctor', 'Sitio web del Dr. Alejandro Vidal: el perfil del doctor'),
      shot('cota-piso', COTA, { en: 'Floor tour', es: 'Recorrido por el piso' }, 'COTA website: the floor tour with the bar and the dining room', 'Sitio web de COTA: el recorrido por el piso, con la barra y el comedor'),
      shot('ironcave-instalaciones', IRON, { en: 'Floor map', es: 'Mapa de las plantas' }, 'The Iron Cave gym website: the interactive map of the two floors with its zones', 'Sitio web del gimnasio The Iron Cave: el mapa interactivo de las dos plantas con sus zonas'),
      shot('botez-perchero', BOTEZ, { en: 'Garment rack', es: 'Perchero de prendas' }, 'Botez website: the garment rack with the whole collection in pastel colors', 'Sitio web de Botez: el perchero con toda la colección en tonos pastel'),
      shot('alejandro-portada', VIDAL, { en: 'Cover', es: 'Portada' }, 'Website of Dr. Alejandro Vidal: the cover with the practice reception', 'Sitio web del Dr. Alejandro Vidal: la portada con la recepción del consultorio')
    ]
  };
})((window.VIACOLD = window.VIACOLD || {}));
