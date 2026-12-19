/*
 * Services — one card and one detail view per entry. The list order is the carousel order.
 *
 * Text, prices and delivery times come from the client's document "Viacold — Fichas de servicios" (USD). The ids
 * are that document's stable ids. Edit the wording here; the layout reads these fields as they are.
 *
 * Per service:
 *   art           stand-in cover drawn in code while `cover.src` is empty (menu | web | social | systems | loyalty | crm | store)
 *   cover.src     path to the cover image, 4:3, e.g. 'assets/img/services/menus.webp' (1200x900 WebP)
 *   cover.provisional  true while the image is a generated stand-in (the review view lists it). All seven
 *                 covers are ChatGPT photos with fictional content; originals are kept in
 *                 _source/chatgpt-originals/. If a cover file is missing, the drawn `art` is shown instead.
 *   name, tagline card text. purpose = "what it is for".
 *
 *   delivery      { from, value }  ESTIMATED delivery time. `from: true` shows the "From" tag next to it.
 *   price         { kind, amount, currency, period, approved }
 *                 kind    'from'  starting price (shown with a "From" tag, never as a flat rate)
 *                         'fixed' fixed rate
 *                         'quote' no figure: shows "Custom quote"
 *                 period  'once' (one-time payment) | 'month' (per month) | null
 *                 A figure is published ONLY when `approved: true` and `amount` is a number.
 *   deliverables  what the BASE package includes (add-ons are never listed here)
 *   process       the work flow, one sentence per step
 *   addons        optional extras, NOT in the base price. Quoted separately unless the text shows a price.
 *                 An empty list shows no add-ons section at all (loyalty: standard structure).
 *   notes         fine print that belongs with the base package (domain renewal, indexing). Optional.
 */
(function (VC) {

  VC.services = [
    {
      id: 'digital-menu',
      art: 'menu',
      cover: { src: 'assets/img/services/menus.webp', provisional: true, alt: { en: 'A hand holding a phone that shows a digital restaurant menu', es: 'Una mano sostiene un teléfono con un menú digital de restaurante' } },
      name: { en: 'Digital Menu', es: 'Menú digital' },
      tagline: { en: 'A menu your guests enjoy opening.', es: 'Un menú que tus clientes disfrutan abrir.' },
      purpose: {
        en: 'Showcase your dishes with a premium design, make your menu easy to browse before and during visits, and help attract new customers and increase average order value.',
        es: 'Presenta tus platillos con una estética premium, facilita la consulta antes y durante la visita y ayuda a captar nuevos clientes y elevar el ticket promedio.'
      },
      delivery: { from: false, value: { en: '24–48 hours', es: '24–48 horas' } },
      price: { kind: 'from', amount: 150, currency: 'USD', period: 'once', approved: true },
      deliverables: {
        en: [
          'A digital menu based on your existing menu, preserving all options and its identity; if none exists, a design based on your restaurant’s aesthetic.',
          'Premium design tailored to your brand.',
          'Links to your social channels and restaurant location.'
        ],
        es: [
          'Menú digital basado en el menú existente, con todas sus opciones y respetando su identidad; si no existe, diseño a partir de la estética del restaurante.',
          'Diseño premium adaptado a la marca.',
          'Enlaces a redes sociales y a la ubicación del restaurante.'
        ]
      },
      process: {
        en: ['Get to know the restaurant and receive the existing menu.', 'Present an initial version.', 'Agree on revisions.', 'Deliver the final version.'],
        es: ['Conocemos el restaurante y recibimos el menú.', 'Presentamos una primera versión.', 'Acordamos los cambios.', 'Entregamos la versión final.']
      },
      addons: {
        en: ['Automated ordering system.', 'Individual product detail pages.', 'Print-ready physical menu with the same design.', 'Menu for digital displays.', 'On-page review section.'],
        es: ['Sistema automatizado de pedidos.', 'Ficha individual de cada producto.', 'Menú físico listo para impresión con el mismo diseño.', 'Menú para pantallas.', 'Sección de reseñas en la página.']
      }
    },
    {
      id: 'website',
      art: 'web',
      cover: { src: 'assets/img/services/websites.webp', provisional: true, alt: { en: 'Hands on a laptop that shows a small-business website', es: 'Manos sobre una laptop que muestra el sitio web de un negocio' } },
      name: { en: 'Website', es: 'Sitio web' },
      tagline: { en: 'A home online that earns trust fast.', es: 'Un hogar en línea que gana confianza rápido.' },
      purpose: {
        en: 'Build a digital identity that inspires trust, reaches a wider audience, showcases your products and services, and supports online conversions.',
        es: 'Construye una identidad digital que genere confianza, acerque tu negocio a más personas, presente tus productos y servicios y favorezca la conversión en línea.'
      },
      delivery: { from: true, value: { en: '1 week', es: '1 semana' } },
      price: { kind: 'from', amount: 900, currency: 'USD', period: null, approved: true },
      deliverables: {
        en: [
          'Custom website: redesign an existing site or create an entirely new concept.',
          'Landing page, information section, entrance animation, and footer with social and contact links.',
          'Responsive browsing on desktop and mobile.',
          'Basic Google Search Console setup and Google indexing request.',
          'One year of your own web domain included.',
          'Relevant security reviews.'
        ],
        es: [
          'Sitio personalizado: rediseño de tu web existente o un concepto completamente nuevo.',
          'Landing page, sección informativa, animación de entrada y pie de página con redes y vías de contacto.',
          'Navegación adaptada a computadora y teléfono.',
          'Configuración básica de Google Search Console y solicitud de indexación en Google.',
          'Un año de dominio web propio incluido.',
          'Revisiones de seguridad pertinentes.'
        ]
      },
      notes: {
        en: ['The included domain covers the first year; it does not imply free renewal afterwards.', 'Indexing depends on Google: no position or timeframe is promised.'],
        es: ['El dominio incluido cubre el primer año; no implica renovación gratuita después.', 'La indexación depende de Google: no se promete una posición ni un plazo.']
      },
      process: {
        en: ['Define goals, brand identity and requirements with the client.', 'Develop an initial version.', 'Review and agree on revisions.', 'Deliver the final version.'],
        es: ['Definimos objetivos, identidad y necesidades con el cliente.', 'Desarrollamos una primera versión.', 'Revisamos y acordamos cambios.', 'Entregamos la versión final.']
      },
      addons: {
        en: ['3D elements.', 'Booking system connected to an external calendar.', 'Custom calendar.', 'AI assistant.', 'Subpages with restricted or subscription-based access.'],
        es: ['Elementos 3D.', 'Sistema de reservas conectado a un calendario externo.', 'Calendario personalizado.', 'Asistente de inteligencia artificial.', 'Subpáginas con acceso limitado o por suscripción.']
      }
    },
    {
      id: 'online-store',
      art: 'store',
      cover: { src: 'assets/img/services/store.webp', provisional: true, alt: { en: 'A hand holding a phone that shows an online store with a grid of products and add-to-cart buttons', es: 'Una mano sostiene un teléfono con una tienda en línea, una cuadrícula de productos y botones para agregar al carrito' } },
      name: { en: 'Online Store', es: 'Tienda digital' },
      tagline: { en: 'Your sales channel, open online.', es: 'Tu canal de ventas, abierto en línea.' },
      purpose: {
        en: 'Launch or strengthen your online sales channel with a reliable platform that is easy to use for customers and for the team managing products, availability and basic insights.',
        es: 'Abre o potencia tu canal de ventas en línea con una plataforma confiable y sencilla para tus clientes y para el equipo que administra tus productos, disponibilidad y métricas básicas.'
      },
      delivery: { from: true, value: { en: '10 days', es: '10 días' } },
      price: { kind: 'from', amount: 1100, currency: 'USD', period: null, approved: true },
      deliverables: {
        en: [
          'Custom design based on your brand identity.',
          'Payment system and shopping cart.',
          'Admin panel to add, edit or remove products based on availability.',
          'Basic store insights and metrics.',
          'One year of a .com domain included.'
        ],
        es: [
          'Diseño personalizado basado en la identidad de la marca.',
          'Sistema de pagos y carrito de compras.',
          'Panel de administración para agregar, editar o retirar productos según disponibilidad.',
          'Información y métricas básicas de la tienda.',
          'Dominio .com incluido durante un año.'
        ]
      },
      notes: {
        en: ['The included domain covers the first year; it does not imply free renewal afterwards.'],
        es: ['El dominio incluido cubre el primer año; no implica renovación gratuita después.']
      },
      process: {
        en: [
          'Agree on the design and identity with the client and present the visual concept.',
          'Register products and build the admin panel.',
          'Let the client test the panel and review final details.',
          'Deliver the final version.'
        ],
        es: [
          'Acordamos diseño e identidad con el cliente y presentamos la propuesta visual.',
          'Registramos los productos y construimos el panel de administración.',
          'El cliente prueba el panel y revisamos los últimos detalles.',
          'Entregamos la versión final.'
        ]
      },
      addons: {
        en: [
          'AI assistant.',
          '3D product models.',
          'Order notifications.',
          'Advanced visitor behavior insights.',
          'Conversion optimization and advanced A/B testing over an agreed period.',
          'Intelligent cart recovery.',
          'Integrations with ERP, external supplier catalogs, accounting systems and existing warehouse systems.'
        ],
        es: [
          'Asistente de inteligencia artificial.',
          'Modelos 3D para productos.',
          'Notificaciones de pedidos.',
          'Métricas avanzadas del comportamiento de los visitantes.',
          'Optimización de conversión y pruebas A/B avanzadas durante un periodo acordado.',
          'Recuperación inteligente de carritos.',
          'Integraciones con ERP, catálogos de proveedores externos, sistemas contables y sistemas de almacén existentes.'
        ]
      }
    },
    {
      id: 'social-media',
      art: 'social',
      cover: { src: 'assets/img/services/social.webp', provisional: true, alt: { en: 'A hand holding a phone that shows a café social media profile', es: 'Una mano sostiene un teléfono con el perfil de redes de una cafetería' } },
      name: { en: 'Social Media', es: 'Redes sociales' },
      tagline: { en: 'A feed that looks like your business feels.', es: 'Un perfil que se ve como se siente tu negocio.' },
      purpose: {
        en: 'Bring your brand closer to customers, increase visibility, create a direct communication channel and showcase products, services and launches to build trust and support sales.',
        es: 'Acerca tu marca a los clientes, amplía su visibilidad, crea un canal de comunicación directo y presenta productos, servicios y lanzamientos para fortalecer la confianza y apoyar las ventas.'
      },
      delivery: { from: false, value: { en: '3 days', es: '3 días' } },
      price: { kind: 'from', amount: 350, currency: 'USD', period: null, approved: true },
      deliverables: {
        en: [
          'Ready-to-publish profiles on the agreed social platforms.',
          'Platform-appropriate bios and descriptions.',
          'Logo optimized for profile formats.',
          'Cross-platform connections through Linktree.',
          '9 posts based on the business’s products or services.'
        ],
        es: [
          'Perfiles listos para publicar en las redes sociales acordadas.',
          'Biografías y descripciones adecuadas para cada plataforma.',
          'Logo optimizado para los formatos de perfil.',
          'Conexión entre redes mediante Linktree.',
          '9 publicaciones basadas en los productos o servicios del negocio.'
        ]
      },
      process: {
        en: [
          'Identify which social channels the business uses and needs.',
          'Receive the existing logo, if available, and define the brand identity.',
          'Create and present the profiles.',
          'Agree on revisions and deliver the final package.'
        ],
        es: [
          'Identificamos las redes que el negocio utiliza y necesita.',
          'Recibimos el logotipo, si existe, y definimos la identidad.',
          'Creamos y presentamos los perfiles.',
          'Acordamos ajustes y hacemos la entrega final.'
        ]
      },
      addons: {
        en: [
          'Video series for a product, service or new feature launch.',
          'Optional content plan subscription from $15 USD per month: ideas, templates and current niche trends.'
        ],
        es: [
          'Serie de videos para el lanzamiento de un producto, servicio o nueva implementación.',
          'Suscripción opcional a un plan de contenido desde $15 USD al mes: ideas, plantillas y tendencias actuales del nicho.'
        ]
      }
    },
    {
      id: 'inventory-system',
      art: 'systems',
      cover: { src: 'assets/img/services/systems.webp', provisional: true, alt: { en: 'A hand holding a tablet that shows orders, bookings and reminders', es: 'Una mano sostiene una tablet con pedidos, reservas y recordatorios' } },
      name: { en: 'Inventory System', es: 'Sistema de inventario' },
      tagline: { en: 'Your products and stock, under control.', es: 'Tus productos y existencias, bajo control.' },
      purpose: {
        en: 'Centralize product and stock control with tailored software that saves time, reduces errors and costs, supports staff and provides useful data for decision-making.',
        es: 'Centraliza el control de productos y existencias con software a medida para ahorrar tiempo, reducir errores y costos, facilitar el trabajo del equipo y aportar datos útiles para la toma de decisiones.'
      },
      delivery: { from: true, value: { en: '15 days', es: '15 días' } },
      price: { kind: 'from', amount: 2500, currency: 'USD', period: null, approved: true },
      deliverables: {
        en: [
          'Custom local inventory management software.',
          'Core inventory features tailored to business requirements.',
          'Initial product registration and editing capabilities.',
          'Additional deliverables according to the agreed scope.',
          'Functional warranty for the delivered software, provided it is not modified by third parties or affected by external factors.'
        ],
        es: [
          'Software local personalizado de gestión de inventario.',
          'Funciones básicas de inventario, adaptadas a las necesidades del negocio.',
          'Registro inicial de productos y posibilidad de editarlos.',
          'Entregables adicionales según el alcance acordado.',
          'Garantía de funcionamiento del software entregado, siempre que no sea alterado por terceros ni por factores externos.'
        ]
      },
      process: {
        en: [
          'Identify problems, requirements and scope.',
          'Develop and present an initial version.',
          'Review for errors and security issues.',
          'Present the final version and agree on delivery and maintenance if needed.'
        ],
        es: [
          'Identificamos problemas, necesidades y alcance.',
          'Desarrollamos y presentamos una primera versión.',
          'Inspeccionamos errores y seguridad.',
          'Presentamos la versión final y acordamos entrega y mantenimiento si es necesario.'
        ]
      },
      addons: {
        en: ['Automations.', 'AI assistants.', 'Multiple access levels.', 'Network connectivity.', 'Security assessments with authorized simulated attacks.', 'Private website or application.'],
        es: ['Automatizaciones.', 'Asistentes de inteligencia artificial.', 'Múltiples accesos según nivel de usuario.', 'Conexión del software mediante red.', 'Revisiones de seguridad con pruebas de ataque simuladas y autorizadas.', 'Página web o aplicación privada.']
      }
    },
    {
      id: 'crm-system',
      art: 'crm',
      cover: { src: 'assets/img/services/crm.webp', provisional: true, alt: { en: 'A hand holding a tablet that shows a customer list and a sales pipeline', es: 'Una mano sostiene una tableta con una lista de clientes y un flujo de ventas' } },
      name: { en: 'CRM System', es: 'Sistema CRM' },
      tagline: { en: 'Your customers, organized for your team.', es: 'Tus clientes, organizados para tu equipo.' },
      purpose: {
        en: 'Organize customer management with tailored software that reduces administrative work, supports your team, improves business operations and provides metrics to identify opportunities for improvement.',
        es: 'Organiza la gestión de clientes con un software personalizado que reduce tareas administrativas, facilita el trabajo del equipo, mejora la gestión del negocio y aporta estadísticas para identificar oportunidades de mejora.'
      },
      delivery: { from: true, value: { en: '15 days', es: '15 días' } },
      price: { kind: 'quote', amount: null, currency: 'USD', period: null, approved: true },
      deliverables: {
        en: [
          'Custom local CRM software.',
          'Core CRM features based on agreed requirements, with no automation in the base package.',
          'Specific deliverables defined around business processes.',
          'Functional warranty for the delivered software, provided it is not modified by third parties or affected by external factors.'
        ],
        es: [
          'Software CRM local hecho a medida.',
          'Funciones básicas de CRM según las necesidades acordadas, sin automatizaciones en el paquete base.',
          'Entregables específicos definidos según los procesos del negocio.',
          'Garantía de funcionamiento del software entregado, siempre que no sea alterado por terceros ni por factores externos.'
        ]
      },
      process: {
        en: [
          'Identify problems, requirements and scope.',
          'Develop and present an initial version.',
          'Review for errors and security issues.',
          'Present the final version and agree on delivery and maintenance if needed.'
        ],
        es: [
          'Identificamos problemas, necesidades y alcance.',
          'Desarrollamos y presentamos una primera versión.',
          'Inspeccionamos errores y seguridad.',
          'Presentamos la versión final y acordamos entrega y mantenimiento si es necesario.'
        ]
      },
      addons: {
        en: ['Automations.', 'AI assistants.', 'Multiple access levels.', 'Network connectivity.', 'Security assessments with authorized simulated attacks.', 'Private website or application.'],
        es: ['Automatizaciones.', 'Asistentes de inteligencia artificial.', 'Múltiples accesos según nivel de usuario.', 'Conexión del software mediante red.', 'Revisiones de seguridad con pruebas de ataque simuladas y autorizadas.', 'Página web o aplicación privada.']
      }
    },
    {
      id: 'loyalty-system',
      art: 'loyalty',
      cover: { src: 'assets/img/services/loyalty.webp', provisional: true, alt: { en: 'A hand holding a phone that shows a loyalty card with stamps and a reward', es: 'Una mano sostiene un teléfono con una tarjeta de lealtad con sellos y una recompensa' } },
      name: { en: 'Loyalty System', es: 'Sistema de fidelización' },
      tagline: { en: 'Encourage repeat visits and reward customer loyalty', es: 'Incentiva que tus clientes vuelvan y recompensa su preferencia' },
      purpose: {
        en: 'Give customers a reason to return and remember your business through rewards for repeat purchases or visits.',
        es: 'Motiva a tus clientes a regresar y recordar tu negocio mediante recompensas por compras o visitas recurrentes.'
      },
      delivery: { from: false, value: { en: '24 hours', es: '24 horas' } },
      price: { kind: 'fixed', amount: 80, currency: 'USD', period: 'month', approved: true },
      deliverables: {
        en: [
          'Digital loyalty card compatible with Google Wallet and Apple Wallet.',
          'Insights and metrics dashboard.',
          'Purchase-based stamp system.',
          'Phone notifications and location-based reminders near your business, subject to device compatibility, permissions and configuration.',
          'Custom QR code and usage instructions.'
        ],
        es: [
          'Tarjeta digital compatible con Google Wallet y Apple Wallet.',
          'Panel de información y métricas.',
          'Sistema de sellos por compra.',
          'Notificaciones al teléfono y alertas de proximidad al negocio, según compatibilidad, permisos y configuración del dispositivo.',
          'QR personalizado e instrucciones de uso.'
        ]
      },
      process: {
        en: [
          'Define the color palette and design details.',
          'Configure and deliver the system, cards, QR code and instructions.',
          'Enable the insights dashboard.',
          'The subscription renews monthly.'
        ],
        es: [
          'Definimos la paleta de colores y los detalles de diseño.',
          'Configuramos y entregamos el sistema, las tarjetas, el QR y las instrucciones.',
          'Habilitamos el panel de métricas.',
          'La suscripción se renueva mensualmente.'
        ]
      },
      addons: { en: [], es: [] }
    }
  ];
})((window.VIACOLD = window.VIACOLD || {}));
