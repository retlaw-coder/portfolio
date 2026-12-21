export const CATEGORIES_ORDER = ["editing", "apps", "3d", "design", "drawing"];

const BASE = import.meta.env.BASE_URL;

export const CATEGORIES_CONFIG = {
    "apps": { 
        title: "Apps & Webs", 
        title_en: "Apps & Webs", 
        img: `${BASE}assets/p10_1_thumb.webp`,
        desc: "Apps que diseñé y programé para negocios reales: un sistema de caja para una hamburguesería y una carta digital con QR que hoy usan dos restaurantes.",
        desc_en: "Apps I designed and built for real businesses: a point-of-sale system for a burger shop and a QR digital menu now used by two restaurants."
    },
    "3d": { 
        title: "3D", 
        title_en: "3D", 
        img: `${BASE}assets/p30_0_thumb.webp`,
        desc: "Exploración tridimensional que abarca desde visualización arquitectónica fotorrealista hasta animaciones procedurales y motion graphics.",
        desc_en: "Three-dimensional exploration ranging from photorealistic architectural visualization to procedural animations and motion graphics."
    },
    "design": { 
        title: "Diseño", 
        title_en: "Design", 
        img: `${BASE}assets/p6_card_thumb.webp`,
        desc: "Interfaces, diseño editorial e identidad: el prototipo de una app de recetas, una revista con instalación interactiva y una selección de logos.",
        desc_en: "Interfaces, editorial design and identity: a recipe app prototype, a magazine with an interactive installation and a selection of logos."
    },
    "editing": { 
        title: "Edición de video e IA", 
        title_en: "Video Editing & AI", 
        img: `${BASE}assets/p14_v0_poster.webp`,
        desc: "Post-producción audiovisual integral, destacando corrección de color profesional, motion graphics y diseño sonoro para piezas publicitarias y comerciales.",
        desc_en: "Comprehensive audiovisual post-production, highlighting professional color grading, motion graphics, and sound design for advertising and commercial pieces.",
        intro: "Más de 200 videos editados: más de 100 para clientes freelance, desde emprendimientos locales hasta marcas internacionales como God Is Above, y más de 100 para Yacoub Developers. Para God Is Above produzco anuncios con IA: 10 por semana, cada uno con 4 hooks para testear, y la IA bajó el tiempo de producción de un día a unas 2 horas por anuncio. Entrego en 24 a 48 horas.",
        intro_en: "200+ videos edited: 100+ for freelance clients, from local businesses to international brands such as God Is Above, and 100+ for Yacoub Developers. For God Is Above I produce AI ads: 10 a week, each with 4 hooks for testing, and AI cut production time from a full day to about 2 hours per ad. Delivered in 24 to 48 hours."
    },
    "drawing": { 
        title: "Dibujo", 
        title_en: "Drawing", 
        img: `${BASE}assets/p32_0_thumb.webp`,
        desc: "Pintura y dibujo digital con tableta gráfica: estudios de objetos y ambientes, un desafío de 100 retratos y bocetos rápidos de gatos.",
        desc_en: "Digital painting and drawing with a graphics tablet: object and environment studies, a 100-portrait challenge and quick cat sketches."
    }
};
