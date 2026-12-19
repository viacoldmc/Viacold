/*
 * Interface text, English and Spanish. Keys are looked up with dots: t('hero.cta').
 * `{name}` style placeholders are filled by the code. Strings ending in "Html" may hold <em>.
 */
(function (VC) {
  VC.translations = {
    en: {
      meta: {
        title: 'Viacold | Digital Management and Consulting',
        description: 'Viacold designs and builds menus, websites, social presence and practical systems for businesses of every kind.'
      },
      a11y: {
        skip: 'Skip to content',
        home: 'Viacold, back to top',
        mainNav: 'Primary',
        language: 'Language',
        scrollProgress: 'Page progress'
      },
      nav: { work: 'Work', services: 'Services', contact: 'Contact' },
      hero: {
        line1Html: 'Digital <em>Management</em>',
        line2Html: 'and <em>Consulting</em>',
        cta: 'See selected work'
      },
      work: {
        title: 'Selected Work',
        hint: 'Select a screen to open the project',
        view: 'View project — {name}',
        viewIn: 'View project — {name}: {view}. Opens in a new tab'
      },
      services: {
        title: 'Services',
        lede: 'Open a service to see what it includes, how we work and what to expect.',
        carousel: 'Services',
        slide: 'Service {n} of {total}',
        provisional: 'Provisional',
        open: 'Open details: {name}',
        hint: 'View details',
        prev: 'Previous service',
        next: 'Next service',
        pause: 'Pause automatic rotation',
        play: 'Resume automatic rotation',
        close: 'Close details',
        closeShort: 'Close',
        purpose: 'What it is for',
        deliverables: 'What you get',
        deliverablesTag: 'Base package',
        process: 'How we work',
        addons: 'Optional add-ons',
        addonsTag: 'Not in the base price',
        addonsNote: 'Quoted separately unless a price is shown.',
        customNote: 'Specific features you need can be studied, with scope and quote agreed with you.',
        standardNote: 'Standard structure, no add-ons.',
        duration: 'Estimated delivery time',
        durationPending: 'Shared with your proposal',
        from: 'From',
        fixed: 'Fixed rate',
        quote: 'Custom quote',
        once: 'One-time payment',
        perMonth: 'Per month',
        investTitle: 'Delivery and investment',
        investLabel: 'Investment',
        pending: 'Defined in your proposal',
        cta: 'Request a proposal'
      },
      closing: {
        label: 'Selected work in glass around the Viacold mark',
        cta: 'Request a proposal'
      },
      contact: {
        title: 'Request a proposal',
        lede: 'Write to us and tell us what your business needs.',
        channels: 'Direct contact',
        directTitle: 'Choose how to reach us',
        email: 'Email',
        instagram: 'Instagram'
      },
      footer: { rights: '© {year} Viacold. All rights reserved.' },
      review: {
        title: 'Review view',
        close: 'Hide',
        intro: 'Pending inputs and stand-in resources in this version.',
        none: 'Nothing pending.'
      }
    },

    es: {
      meta: {
        title: 'Viacold | Gestión Digital y Consultoría',
        description: 'Viacold diseña y construye menús, sitios web, presencia en redes y sistemas prácticos para todo tipo de negocio.'
      },
      a11y: {
        skip: 'Saltar al contenido',
        home: 'Viacold, volver al inicio',
        mainNav: 'Principal',
        language: 'Idioma',
        scrollProgress: 'Progreso de la página'
      },
      nav: { work: 'Trabajo', services: 'Servicios', contact: 'Contacto' },
      hero: {
        line1Html: 'Gestión <em>Digital</em>',
        line2Html: 'y <em>Consultoría</em>',
        cta: 'Ver trabajos seleccionados'
      },
      work: {
        title: 'Trabajos seleccionados',
        hint: 'Elige una pantalla para abrir el proyecto',
        view: 'Ver proyecto — {name}',
        viewIn: 'Ver proyecto — {name}: {view}. Se abre en una pestaña nueva'
      },
      services: {
        title: 'Servicios',
        lede: 'Abre un servicio para ver qué incluye, cómo trabajamos y qué esperar.',
        carousel: 'Servicios',
        slide: 'Servicio {n} de {total}',
        provisional: 'Provisional',
        open: 'Abrir detalle: {name}',
        hint: 'Ver detalle',
        prev: 'Servicio anterior',
        next: 'Servicio siguiente',
        pause: 'Pausar la rotación automática',
        play: 'Reanudar la rotación automática',
        close: 'Cerrar detalle',
        closeShort: 'Cerrar',
        purpose: 'Para qué sirve',
        deliverables: 'Qué obtienes',
        deliverablesTag: 'Paquete base',
        process: 'Cómo trabajamos',
        addons: 'Agregables opcionales',
        addonsTag: 'Fuera del precio base',
        addonsNote: 'Se cotizan por separado, salvo que se indique un importe.',
        customNote: 'Se pueden estudiar funcionalidades específicas que necesites, con alcance y cotización acordados.',
        standardNote: 'Estructura estándar, sin agregables.',
        duration: 'Plazo estimado de entrega',
        durationPending: 'Se comparte con tu propuesta',
        from: 'Desde',
        fixed: 'Tarifa fija',
        quote: 'Cotización personalizada',
        once: 'Pago único',
        perMonth: 'Al mes',
        investTitle: 'Entrega e inversión',
        investLabel: 'Inversión',
        pending: 'Se define en tu propuesta',
        cta: 'Solicitar una propuesta'
      },
      closing: {
        label: 'Trabajos seleccionados en vidrio alrededor de la marca de Viacold',
        cta: 'Solicitar una propuesta'
      },
      contact: {
        title: 'Solicita una propuesta',
        lede: 'Escríbenos y cuéntanos qué necesita tu negocio.',
        channels: 'Contacto directo',
        directTitle: 'Elige cómo escribirnos',
        email: 'Correo',
        instagram: 'Instagram'
      },
      footer: { rights: '© {year} Viacold. Todos los derechos reservados.' },
      review: {
        title: 'Vista de revisión',
        close: 'Ocultar',
        intro: 'Insumos pendientes y recursos provisionales de esta versión.',
        none: 'Nada pendiente.'
      }
    }
  };
})((window.VIACOLD = window.VIACOLD || {}));
