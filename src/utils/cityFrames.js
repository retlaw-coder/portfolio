// Cuadros del recorrido de la portada y su precarga.
// La pantalla de carga llama a preloadCity() y avanza con lo que realmente terminó de cargar;
// HeroCity usa las mismas imágenes ya decodificadas, sin volver a pedirlas.
//
// Recorrido prerenderizado en Blender: una imagen cada 8 cuadros del 0 al 1200.
// Versión actual: ciudad pintada (ver claude/render_pintada.py).
// Otras versiones: ?ciudad=blanca (maqueta blanca con un edificio por categoría),
// ?ciudad=sv (Spider-Verse) y ?ciudad=v1 (la primera, Cycles).
export const FRAME_STEP = 8;
export const FRAME_LAST = 1200;
export const FRAMES = Array.from({ length: FRAME_LAST / FRAME_STEP + 1 }, (_, i) => i * FRAME_STEP);
const SETS = {
    blanca: { dir: 'recorrido-blanca', ext: 'avif' },
    pintada: { dir: 'recorrido-pintada', ext: 'avif' },
    sv: { dir: 'recorrido-sv', ext: 'avif' },
    v1: { dir: 'recorrido', ext: 'webp' },
};
const SET_KEY = (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('ciudad')) || 'pintada';
export const FRAME_SET = SETS[SET_KEY] || SETS.pintada;
export const IS_BLANCA = FRAME_SET === SETS.blanca;
export const IS_PINTADA = FRAME_SET === SETS.pintada;

const BASE = import.meta.env.BASE_URL;
export const frameUrl = (f) => `${BASE}assets/${FRAME_SET.dir}/f_${String(f).padStart(4, '0')}.${FRAME_SET.ext}`;

// orden de carga: primero el cuadro de portada, después cada vez más denso (16, 8, 4, 2, 1)
function loadOrder(n) {
    const seen = new Set([0]);
    const order = [0];
    for (const stride of [16, 8, 4, 2, 1]) {
        for (let i = 0; i < n; i += stride) {
            if (!seen.has(i)) { seen.add(i); order.push(i); }
        }
    }
    return order;
}

// mapa de edificios por cuadro (grilla de rayos desde la cámara, ver ciudad_blanca/hovermap.py)
function decodeMap(m) {
    m.cells = m.frames.map((rle) => {
        const a = new Uint8Array(m.w * m.h);
        for (let i = 0, k = 0; i < rle.length; i += 2) { a.fill(rle[i], k, k + rle[i + 1]); k += rle[i + 1]; }
        return a;
    });
    return m;
}

// estado compartido: una sola carga por visita
const city = {
    images: new Array(FRAMES.length).fill(null),
    bmap: null,
    done: 0,                                  // piezas terminadas (cuadros + mapa)
    total: FRAMES.length + (IS_BLANCA ? 1 : 0),
    started: false,
    listeners: new Set(),
};
const emit = () => city.listeners.forEach((fn) => fn(city));
const finishOne = () => { city.done++; emit(); };

export function preloadCity() {
    if (city.started) return city;
    city.started = true;

    const order = loadOrder(FRAMES.length);
    let next = 0;
    const loadNext = () => {
        if (next >= order.length) return;
        const i = order[next++];
        const img = new Image();
        img.decoding = 'async';
        // listo cuando bajó; la decodificación se espera pero con tope, porque decode()
        // puede quedar colgado si la pestaña no se está dibujando
        const loaded = new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; });
        img.src = frameUrl(FRAMES[i]);
        loaded
            .then(() => Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]))
            .then(() => { city.images[i] = img; })
            .catch(() => {})                  // un cuadro roto no traba la carga: se usa el vecino
            .finally(() => { finishOne(); loadNext(); });
    };
    for (let k = 0; k < 6; k++) loadNext();   // de a 6 en paralelo

    if (IS_BLANCA) {
        fetch(`${BASE}assets/recorrido-blanca/edificios.json`)
            .then((r) => r.json())
            .then((m) => { city.bmap = decodeMap(m); })
            .catch(() => {})
            .finally(finishOne);
    }
    return city;
}

// avisa en cada pieza que termina; devuelve la función para dejar de escuchar
export function subscribeCity(fn) {
    city.listeners.add(fn);
    return () => city.listeners.delete(fn);
}

export const cityProgress = () => (city.total ? city.done / city.total : 1);
