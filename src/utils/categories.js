export const CATEGORIES_ORDER = ["editing", "apps", "ai-videos", "3d", "design", "drawing"];

const BASE = import.meta.env.BASE_URL;

export const CATEGORIES_CONFIG = {
    "apps": { 
        title: "Apps & Webs", 
        title_en: "Apps & Webs", 
        img: `${BASE}assets/p10_1_thumb.webp`,
        desc: "Proyectos enfocados en el desarrollo de aplicaciones web y de escritorio, optimización de interfaces de usuario y soluciones de software escalables.",
        desc_en: "Projects focused on web and desktop application development, user interface optimization, and scalable software solutions."
    },
    "3d": { 
        title: "3D", 
        title_en: "3D", 
        img: `${BASE}assets/p1_0_thumb.webp`,
        desc: "Exploración tridimensional que abarca desde visualización arquitectónica fotorrealista hasta animaciones procedurales y motion graphics.",
        desc_en: "Three-dimensional exploration ranging from photorealistic architectural visualization to procedural animations and motion graphics."
    },
    "design": { 
        title: "Diseño", 
        title_en: "Design", 
        img: `${BASE}assets/p6_0_thumb.webp`,
        desc: "Proceso completo de diseño: identidad visual, logotipos, diseño de experiencia de usuario (UX) e interfaces de usuario (UI), incluyendo investigación, wireframing y prototipado interactivo.",
        desc_en: "Complete design process: visual identity, logos, user experience (UX) and user interface (UI), including research, wireframing, and interactive prototyping."
    },
    "editing": { 
        title: "Edición de video", 
        title_en: "Video Editing", 
        img: `${BASE}assets/p9_0_thumb.webp`,
        desc: "Post-producción audiovisual integral, destacando corrección de color profesional, motion graphics y diseño sonoro para piezas publicitarias y comerciales.",
        desc_en: "Comprehensive audiovisual post-production, highlighting professional color grading, motion graphics, and sound design for advertising and commercial pieces.",
        intro: "Más de 200 videos editados: más de 100 para clientes freelance, desde emprendimientos locales hasta marcas internacionales como God Is Above, y más de 100 para Yacoub Developers. Entrego en 24 a 48 horas.",
        intro_en: "200+ videos edited: 100+ for freelance clients, from local businesses to international brands such as God Is Above, and 100+ for Yacoub Developers. Delivered in 24 to 48 hours."
    },
    "drawing": { 
        title: "Dibujo", 
        title_en: "Drawing", 
        img: `${BASE}assets/p5_0_thumb.webp`,
        desc: "Ilustraciones y pinturas digitales creadas con tableta gráfica, explorando diversas técnicas y estilos visuales.",
        desc_en: "Digital illustrations and paintings created with a graphics tablet, exploring various techniques and visual styles."
    },
    "ai-videos": { 
        title: "AI Videos", 
        title_en: "AI Videos", 
        img: `${BASE}assets/p23_thumb.jpg`,
        desc: "Generación y experimentación audiovisual impulsada por inteligencia artificial, integrando flujos de trabajo con modelos avanzados de video generativo, animación y diseño sonoro.",
        desc_en: "Audiovisual generation and experimentation driven by artificial intelligence, integrating workflows with advanced generative video models, animation, and sound design.",
        intro: "Una selección de los mejores anuncios B2C que produje con IA. Entrego 10 anuncios por semana, cada uno con 4 hooks distintos para testear, y la IA bajó el tiempo de producción de un día a unas 2 horas por anuncio.",
        intro_en: "A selection of my best B2C ads made with AI. I deliver 10 ads a week, each with 4 different hooks for testing, and AI cut production time from a full day to about 2 hours per ad."
    }
};
