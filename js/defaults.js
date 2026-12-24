/* Valores por defecto de textos y colores. contenido.js (editado desde admin.html) los reemplaza campo por campo.
   Lo usan js/app.js (el sitio) y js/admin.js (para mostrar el valor actual en cada campo). */
window.SITE_DEFAULTS = {
  ui: {
    es: {
      nav: { inicio: "Inicio", sobre: "Sobre mí", proyectos: "Proyectos", habilidades: "Habilidades", experiencia: "Experiencia", contacto: "Contacto" },
      levels: ["Básico", "Intermedio", "Avanzado", "Experto"], yearOne: "año", yearMany: "años",
      demo: "Visitar sitio", repo: "Ver código", mail: "Escribir correo", copy: "Copiar correo", copied: "Correo copiado", cv: "Descargar CV",
      tapHint: "",
      heroTitle: "Sitios web, sistemas y apps Android para tu negocio en Nicaragua.",
      heroLead: "Te acompaño desde la primera conversación hasta que tu proyecto está en línea, con alcance y costo acordados antes de empezar.",
      heroTrust: "Cotización sin costo · Respuesta en menos de 24 h",
      wa: "Pide tu cotización por WhatsApp", seeWork: "Ver casos reales", pvLabel: "Proyectos de la portada", pvGo: "Ver el proyecto ", live: "En línea",
      rotorPre: "Desarrollo de", rotor: ["sistemas a medida", "sitios web", "apps Android", "automatizaciones"],
      statProjects: "proyectos", statReady: "en línea o para descargar", statTech: "tecnologías", techTitle: "Con qué los construyo", techOf: "de {n} proyectos", techOne: "de {n} proyecto",
      dl: { get: "Descargar para", free: "Gratis y de código abierto", mobile: "Copy Count es una herramienta de escritorio: ábrela desde tu computadora con Windows, macOS o Linux y descárgala ahí.", mac: "En Mac elige tu chip (no se puede detectar desde el navegador). Si no sabes cuál es, abre el menú Apple > Acerca de este Mac.", other: "Elige la descarga para tu sistema:", more: "Otras descargas", all: "Todas las versiones en GitHub", features: "Qué incluye", ver: "Versión", win: "Windows 10 y 11 · 64 bits · instalador .exe", desktop: "Se instala en una computadora con Windows. Abre esta página desde la PC del negocio para descargarlo ahí.", manual: "Descargar manual de usuario" },
      mx: { rateQ: "Califica este proyecto", star: "Calificar con {n} de 5 estrellas", of5: "de 5", vote: "voto", votes: "votos", dl: "descarga", dls: "descargas", yours: "Tu calificación: {n} de 5. Puedes cambiarla.", thanks: "¡Gracias por calificar!", changed: "Calificación actualizada. ¡Gracias!", fail: "No se pudo enviar tu calificación. Inténtalo de nuevo en un momento." },
      servicesTitle: "Qué puedo hacer por tu negocio",
      services: [
        { t: "Sitio web o tienda en línea", icon: "web", d: "Una página que muestra tus productos o servicios, recibe pedidos y te conecta con tus clientes por WhatsApp." },
        { t: "Sistema con panel de administración", icon: "sistema", featured: true, d: "Citas, inventario, usuarios o reportes en un sistema web que tú mismo administras desde el navegador." },
        { t: "App Android", icon: "movil", d: "Una aplicación móvil con inicio de sesión y datos en la nube, conectada a tu sistema." }
      ],
      workTitle: "Proyectos recientes", workLead: "", allWork: "Ver en detalle",
      processTitle: "Cómo trabajo",
      process: [
        { t: "Conversamos", d: "Me cuentas qué necesitas y definimos juntos el alcance y el costo." },
        { t: "Diseño", d: "Te muestro cómo se verá antes de empezar a programar." },
        { t: "Construyo", d: "Desarrollo el sitio o el sistema y te enseño los avances." },
        { t: "Publico", d: "Lo dejo en línea y te explico cómo usarlo y actualizarlo." }
      ],
      ctaTitle: "¿Tienes un proyecto en mente?", ctaLead: "Cuéntame qué necesitas y te respondo con una propuesta clara, sin costo.", ctaBtn: "Hablemos de tu proyecto", stickyCta: "Cotiza por WhatsApp",
      aboutTitle: "Sobre mí", aboutLead: "Desarrollador web y móvil en Estelí, Nicaragua.", traits: "Cualidades", photoCaption: "Hackathon Nicaragua",
      projectsTitle: "Proyectos", projectsLead: "Trabajos publicados y en uso. Abre cada uno para verlo funcionando.", built: "Tecnologías", overview: "Vista general", screens: "Pantallas de ",
      carousel: "Proyectos realizados", prevProject: "Proyecto anterior", nextProject: "Proyecto siguiente", of: "de",
      skillsTitle: "Habilidades", skillsLead: "Las herramientas con las que construyo cada proyecto.",
      expTitle: "Experiencia", expLead: "Dónde he trabajado y qué he construido.",
      contactTitle: "Hablemos de tu proyecto", contactAlt: "Otras formas de contacto",
      brief: "Para empezar, cuéntame:", briefItems: ["A qué se dedica tu negocio.", "Qué quieres lograr con la web, el sistema o la app.", "Si tienes una fecha en mente."],
      menu: "Menú", close: "Cerrar menú", themeDark: "Activar modo oscuro", themeLight: "Activar modo claro", langSwitch: "View in English", sections: "Secciones",
      empty: "Pronto agregaré contenido aquí.", noWa: "Escríbeme por correo",
      testimonialsTitle: "Lo que dicen mis clientes", seeProject: "Ver el proyecto",
      svcBtn: "Cotizar por WhatsApp", svcIncludes: "Incluye", svcTime: "Tiempo estimado", waService: "Hola, me interesa: {servicio}",
      caseClient: "Cliente", caseResult: "Resultado", caseYear: "Año", caseDetails: "Ver detalles técnicos"
    },
    en: {
      nav: { inicio: "Home", sobre: "About", proyectos: "Projects", habilidades: "Skills", experiencia: "Experience", contacto: "Contact" },
      levels: ["Beginner", "Intermediate", "Advanced", "Expert"], yearOne: "year", yearMany: "years",
      demo: "Visit site", repo: "View code", mail: "Send email", copy: "Copy email", copied: "Email copied", cv: "Download CV",
      tapHint: "",
      heroTitle: "Websites, systems and Android apps for your business in Nicaragua.",
      heroLead: "I'm with you from the first conversation until your project is live, with scope and cost agreed before we start.",
      heroTrust: "Free quote · Reply in under 24 h",
      wa: "Request your quote on WhatsApp", seeWork: "See real cases", pvLabel: "Homepage projects", pvGo: "Show project ", live: "Live",
      rotorPre: "I build", rotor: ["custom systems", "websites", "Android apps", "automations"],
      statProjects: "projects", statReady: "live or ready to download", statTech: "technologies", techTitle: "What I build them with", techOf: "of {n} projects", techOne: "of {n} project",
      dl: { get: "Download for", free: "Free and open source", mobile: "Copy Count is a desktop tool: open this page on your Windows, macOS or Linux computer to download it.", mac: "On a Mac pick your chip (browsers can't detect it). If unsure, open the Apple menu > About This Mac.", other: "Pick the download for your system:", more: "Other downloads", all: "All releases on GitHub", features: "What it includes", ver: "Version", win: "Windows 10 and 11 · 64-bit · .exe installer", desktop: "It installs on a Windows computer. Open this page on the business PC to download it there.", manual: "Download the user manual" },
      mx: { rateQ: "Rate this project", star: "Rate {n} out of 5 stars", of5: "out of 5", vote: "vote", votes: "votes", dl: "download", dls: "downloads", yours: "Your rating: {n} out of 5. You can change it.", thanks: "Thanks for rating!", changed: "Rating updated. Thank you!", fail: "We couldn't send your rating. Please try again in a moment." },
      servicesTitle: "What I can build for your business",
      services: [
        { t: "Website or online store", icon: "web", d: "A site that shows your products or services, takes orders and connects you with customers on WhatsApp." },
        { t: "System with an admin panel", icon: "sistema", featured: true, d: "Appointments, inventory, users or reports in a web system you manage yourself from the browser." },
        { t: "Android app", icon: "movil", d: "A mobile app with sign-in and cloud data, connected to your system." }
      ],
      workTitle: "Recent projects", workLead: "", allWork: "See details",
      processTitle: "How I work",
      process: [
        { t: "We talk", d: "You tell me what you need and we agree on scope and cost." },
        { t: "Design", d: "I show you how it will look before writing code." },
        { t: "Build", d: "I develop the site or system and share progress with you." },
        { t: "Launch", d: "I put it online and show you how to use and update it." }
      ],
      ctaTitle: "Have a project in mind?", ctaLead: "Tell me what you need and I'll reply with a clear proposal, free of charge.", ctaBtn: "Let's talk about your project", stickyCta: "Get a quote on WhatsApp",
      aboutTitle: "About me", aboutLead: "Web and mobile developer in Estelí, Nicaragua.", traits: "Strengths", photoCaption: "Hackathon Nicaragua",
      projectsTitle: "Projects", projectsLead: "Published work in real use. Open each one to see it running.", built: "Built with", overview: "Overview", screens: "Screens of ",
      carousel: "Finished projects", prevProject: "Previous project", nextProject: "Next project", of: "of",
      skillsTitle: "Skills", skillsLead: "The tools I use to build each project.",
      expTitle: "Experience", expLead: "Where I've worked and what I've built.",
      contactTitle: "Let's talk about your project", contactAlt: "Other ways to reach me",
      brief: "To get started, tell me:", briefItems: ["What your business does.", "What you want the website, system or app to achieve.", "Whether you have a date in mind."],
      menu: "Menu", close: "Close menu", themeDark: "Switch to dark mode", themeLight: "Switch to light mode", langSwitch: "Ver en español", sections: "Sections",
      empty: "Content coming soon.", noWa: "Email me",
      testimonialsTitle: "What my clients say", seeProject: "See the project",
      svcBtn: "Get a quote on WhatsApp", svcIncludes: "Includes", svcTime: "Estimated time", waService: "Hi, I'm interested in: {servicio}",
      caseClient: "Client", caseResult: "Result", caseYear: "Year", caseDetails: "See technical details"
    }
  },
  contactForm: {
    enabled: true,
    title: { es: "Pide tu cotización", en: "Request your quote" },
    intro: { es: "Tres datos y se abre WhatsApp con tu mensaje listo para enviar.", en: "Three details and WhatsApp opens with your message ready to send." },
    business: { es: "Tu negocio", en: "Your business" },
    need: { es: "Qué necesitas", en: "What you need" },
    name: { es: "Tu nombre o WhatsApp", en: "Your name or WhatsApp" },
    phBusiness: { es: "Ej.: Pulpería La Esperanza", en: "E.g. La Esperanza corner shop" },
    phNeed: { es: "Ej.: una página con catálogo y pedidos por WhatsApp", en: "E.g. a catalog site with orders on WhatsApp" },
    phName: { es: "Ej.: María López · 8888 0000", en: "E.g. Maria Lopez · 8888 0000" },
    button: { es: "Enviar por WhatsApp", en: "Send on WhatsApp" },
    template: { es: "Hola, soy {nombre}. Mi negocio: {negocio}. Necesito: {necesidad}", en: "Hi, I'm {nombre}. My business: {negocio}. I need: {necesidad}" }
  },
  /* Íconos disponibles para los servicios (el dibujo vive en js/app.js). */
  serviceIcons: [
    { id: "web", label: "Sitio web" }, { id: "sistema", label: "Sistema" }, { id: "movil", label: "App móvil" }, { id: "tienda", label: "Tienda" },
    { id: "panel", label: "Panel / reportes" }, { id: "nube", label: "Nube" }, { id: "auto", label: "Automatización" }, { id: "chat", label: "Atención / chat" }
  ],
  fx: { particles: true, typer: true, brandIcons: true, preview: { mode: "slide", seconds: 5 } },
  /* Valoraciones por estrellas y conteo de descargas. supabaseUrl y supabaseKey (clave pública) se llenan en admin > Valoraciones; vacíos = sin valoraciones. */
  metrics: { stars: true, downloads: true, supabaseUrl: "", supabaseKey: "" },
  /* Texto corto bajo el título de cada grupo en Habilidades («lo que construyo con esto»). Se cambia en admin > Habilidades. */
  skills: {
    display: "tags",
    lead: {
      tech: { es: "Con esto construyo sitios web, sistemas con panel de administración y apps Android conectadas a una base de datos.", en: "I use these to build websites, admin-panel systems and Android apps connected to a database." },
      tools: { es: "Con esto organizo el código, trabajo con datos y publico cada proyecto en línea.", en: "I use these to organize code, work with data and put each project online." }
    }
  },
  /* Títulos (hasta 60 caracteres) y descripciones (hasta 155) que ven los buscadores y las vistas previas al compartir. */
  seo: {
    inicio: {
      title: { es: "Emilio Monzón · Desarrollador web y móvil en Nicaragua", en: "Emilio Monzón · Web and mobile developer in Nicaragua" },
      desc: { es: "Sitios web, sistemas y apps Android para tu negocio en Nicaragua. Alcance y costo acordados antes de empezar. Cotización sin costo desde Estelí.", en: "Websites, systems and Android apps for your business in Nicaragua. Scope and cost agreed before we start. Free quote from Estelí." }
    },
    sobre: {
      title: { es: "Sobre mí · Emilio Monzón, desarrollador full stack en Estelí", en: "About · Emilio Monzón, full-stack developer in Estelí" },
      desc: { es: "Conoce a Emilio Monzón, desarrollador full stack de Estelí, Nicaragua: crea aplicaciones web y móviles completas, del diseño a la publicación.", en: "Meet Emilio Monzón, a full-stack developer from Estelí, Nicaragua who builds complete web and mobile apps, from design to launch." }
    },
    proyectos: {
      title: { es: "Proyectos · Sitios, sistemas y apps en línea · Emilio Monzón", en: "Projects · Websites, systems and apps · Emilio Monzón" },
      desc: { es: "Proyectos reales: SGE (sistema para salones de belleza), SurtiNica (sistema para distribuidoras y pulperías), Claustro (asistente de IA para docentes), Nutrisev y Facristh.", en: "Real projects: SGE (salon management system), SurtiNica (system for distributors and corner shops), Claustro (AI assistant for teachers), Nutrisev and Facristh." }
    },
    habilidades: {
      title: { es: "Habilidades y tecnologías · Emilio Monzón, desarrollador web", en: "Skills and technologies · Emilio Monzón, web developer" },
      desc: { es: "Tecnologías y herramientas con las que Emilio Monzón construye sitios web, sistemas con panel de administración y apps Android para negocios en Nicaragua.", en: "Technologies and tools Emilio Monzón uses to build websites, admin-panel systems and Android apps for businesses in Nicaragua." }
    },
    experiencia: {
      title: { es: "Experiencia · Emilio Monzón, desarrollador web y móvil", en: "Experience · Emilio Monzón, web and mobile developer" },
      desc: { es: "Experiencia profesional y proyectos de Emilio Monzón: dónde ha trabajado y qué ha construido como desarrollador full stack en Estelí, Nicaragua.", en: "Professional experience and projects of Emilio Monzón: where he has worked and what he has built as a full-stack developer in Estelí, Nicaragua." }
    },
    contacto: {
      title: { es: "Contacto · Cotiza tu sitio web, sistema o app · Emilio Monzón", en: "Contact · Get a quote · Emilio Monzón" },
      desc: { es: "Cuéntame qué necesita tu negocio y lo construimos. Escríbeme por WhatsApp al +505 8616 7163 o por correo para cotizar tu sitio, sistema o app en Nicaragua.", en: "Tell me what your business needs and we'll build it. Write to me on WhatsApp at +505 8616 7163 or by email to get a quote in Nicaragua." }
    }
  },
  theme: {
    dark: { accent: "#28C8E8", accent2: "#8060F0", bg: "#070B16" },
    light: { accent: "#0A7FA0", accent2: "#6A4BE0", bg: "#F5F7FB" }
  }
};
