import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CATEGORIES_CONFIG } from '../utils/categories';
import './HeroCity.css';
import { FRAMES, IS_BLANCA, IS_PINTADA, preloadCity, subscribeCity, cityProgress } from '../utils/cityFrames';

// la ciudad en 3D que se superpone al último cuadro (three.js se carga aparte)
const CityModel = lazy(() => import('./CityModel'));

// Recorrido prerenderizado en Blender (ver utils/cityFrames.js): el scroll elige el cuadro.
// Sin fundido entre cuadros: avanza a saltos, como animación de historieta.

// Un edificio por categoría, en el orden del recorrido (cuadros según ciudad_blanca/build_cb.py)
const STOPS = [
    { key: 'editing', building: 'Teatro Argentino', from: 0, to: 229 },
    { key: 'ai-videos', building: 'Grand Brizzo', from: 230, to: 429 },
    { key: 'apps', building: 'Legislatura', from: 430, to: 639 },
    { key: 'drawing', building: 'MAM · Museo de Arte Municipal', from: 640, to: 839 },
    { key: 'design', building: 'Colegio San José', from: 840, to: 1039 },
    { key: '3d', building: 'Palacio Municipal', from: 1040, to: 1200 },
];

// ciudad pintada: una categoría por tramo del recorrido (sin edificio asignado).
// El último tramo termina antes del cuadro final, donde aparece el texto del modelo 3D.
const STOPS_PINTADA = [
    { key: 'editing', from: 90, to: 250 },
    { key: 'ai-videos', from: 270, to: 450 },
    { key: 'apps', from: 470, to: 640 },
    { key: 'drawing', from: 660, to: 840 },
    { key: 'design', from: 860, to: 1020 },
    { key: '3d', from: 1040, to: 1170 },
];
const STOP_LIST = IS_BLANCA ? STOPS : IS_PINTADA ? STOPS_PINTADA : [];

export default function HeroCity({ currentLang }) {
    const trackRef = useRef(null);
    const canvasRef = useRef(null);
    const [loaded, setLoaded] = useState(0);
    const [ready, setReady] = useState(false);
    const [progress, setProgress] = useState(0);
    const [stageOut, setStageOut] = useState(0);
    const [shownFrame, setShownFrame] = useState(0); // cuadro que se ve: el rótulo lo sigue
    const [showRetlaw, setShowRetlaw] = useState(false);
    const [hover, setHover] = useState(null); // { name, cat, x, y } del edificio bajo el mouse
    const [atEnd, setAtEnd] = useState(false); // se ve el último cuadro: entra el modelo 3D
    const shownRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        let alive = true;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let dirty = true;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d', { alpha: false });
        // los cuadros ya los precarga la pantalla de carga; si se llega sin ella, se cargan acá
        const city = preloadCity();
        const images = city.images;
        let bmap = city.bmap;
        const sync = () => {
            if (!alive) return;
            bmap = city.bmap;
            setLoaded(cityProgress());
            if (images[0]) setReady(true);
            dirty = true;
        };
        sync();
        const unsubscribe = subscribeCity(sync);
        const shown = { i: 0, x: 0, y: 0, w: 1, h: 1, dpr: 1 };
        shownRef.current = shown;
        let lastEnd = false;
        const pointer = { x: -1, y: -1, inside: false };
        let lastHover = '';

        // tamaño del canvas acorde a la pantalla (tope 2x)
        let W = 0, H = 0;
        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            shown.dpr = dpr;
            W = canvas.width = Math.round(window.innerWidth * dpr);
            H = canvas.height = Math.round(window.innerHeight * dpr);
            dirty = true;
        };
        resize();
        window.addEventListener('resize', resize);

        const nearestLoaded = (i, dir) => {
            for (let k = i; k >= 0 && k < images.length; k += dir) if (images[k]) return k;
            return -1;
        };

        // dibuja la imagen cubriendo el canvas, con un leve zoom y desplazamiento
        const draw = (img, alpha, zoom, ox, oy) => {
            const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * zoom;
            const w = img.naturalWidth * s, h = img.naturalHeight * s;
            ctx.globalAlpha = alpha;
            ctx.drawImage(img, (W - w) / 2 + ox, (H - h) / 2 + oy, w, h);
            Object.assign(shown, { x: (W - w) / 2 + ox, y: (H - h) / 2 + oy, w, h });
        };

        let smooth = 0, out = 0, lastKey = '';
        const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
        const t0 = performance.now();
        let raf;
        const loop = () => {
            raf = requestAnimationFrame(loop);
            const el = trackRef.current;
            if (!el) return;

            const r = el.getBoundingClientRect();
            const span = r.height - window.innerHeight;
            // el último 8% del tramo deja quieto el cuadro final: ahí se usa el modelo 3D
            const target = Math.min(1, Math.max(0, -r.top / (span * 0.92)));
            const o = Math.min(1, Math.max(0, (-r.top - span) / (window.innerHeight * 0.6)));
            if (o !== out) { out = o; setStageOut(o); }
            setProgress((v) => (Math.abs(v - target) > 0.002 ? target : v));
            if (out >= 1) return;

            smooth = still ? target : smooth + (target - smooth) * 0.12;
            if (Math.abs(target - smooth) < 0.0002) smooth = target;
            mouse.sx += (mouse.x - mouse.sx) * 0.06;
            mouse.sy += (mouse.y - mouse.sy) * 0.06;

            // portada viva: respiración lenta mientras se está arriba de todo
            const idle = still ? 0 : Math.max(0, 1 - smooth / 0.06);
            const t = (performance.now() - t0) / 1000;
            const zoom = 1.04 + idle * 0.025 * Math.sin(t * 0.35);
            const par = still ? 0 : 0.012;
            const ox = -mouse.sx * W * par, oy = -mouse.sy * H * par;

            const f = Math.round(smooth * (FRAMES.length - 1));
            const key = `${f}|${zoom.toFixed(4)}|${ox.toFixed(1)}|${oy.toFixed(1)}`;
            if (!dirty && key === lastKey) return;
            dirty = false; lastKey = key;

            const a = nearestLoaded(f, -1);
            if (a < 0) return;
            draw(images[a], 1, zoom, ox, oy);
            shown.i = a;
            const end = a === FRAMES.length - 1;
            if (end !== lastEnd) { lastEnd = end; setAtEnd(end); }
            setShownFrame(FRAMES[f]);
            pick();
        };

        // qué edificio hay bajo el mouse en el cuadro que se ve
        const pick = () => {
            let hit = null;
            if (bmap && pointer.inside && bmap.cells[shown.i]) {
                const u = (pointer.x * shown.dpr - shown.x) / shown.w;
                const v = (pointer.y * shown.dpr - shown.y) / shown.h;
                if (u >= 0 && u < 1 && v >= 0 && v < 1) {
                    const id = bmap.cells[shown.i][Math.floor(v * bmap.h) * bmap.w + Math.floor(u * bmap.w)];
                    if (id) hit = { name: bmap.names[id - 1], cat: STOPS[id - 1].key, x: pointer.x, y: pointer.y };
                }
            }
            const k = hit ? `${hit.name}|${Math.round(hit.x)}|${Math.round(hit.y)}` : '';
            if (k !== lastHover) { lastHover = k; setHover(hit); }
        };
        loop();

        const onMouse = (e) => {
            mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
            const cr = canvas.getBoundingClientRect();
            pointer.x = e.clientX - cr.left; pointer.y = e.clientY - cr.top;
            const over = document.elementFromPoint(e.clientX, e.clientY);
            pointer.inside = !!over && (over === canvas || over.classList.contains('city-vignette'));
            pick();
        };
        window.addEventListener('mousemove', onMouse);

        return () => {
            alive = false;
            unsubscribe();
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', resize);
            window.removeEventListener('mousemove', onMouse);
        };
    }, []);

    const titleOut = Math.min(1, progress / 0.12);
    const es = currentLang === 'es';
    const frameNow = shownFrame;
    const stopIdx = STOP_LIST.findIndex((s) => frameNow >= s.from && frameNow <= s.to + 0.5);
    const stop = stopIdx >= 0 ? STOP_LIST[stopIdx] : null;
    const showStop = stop && progress > 0.07 && stageOut < 0.5;
    const cat = stop ? CATEGORIES_CONFIG[stop.key] : null;

    return (
        <section className="city-track" ref={trackRef}>
            <div
                className="city-stage"
                style={{ opacity: 1 - stageOut, visibility: stageOut >= 1 ? 'hidden' : 'visible' }}
            >
                <canvas
                    ref={canvasRef}
                    className={`city-canvas ${ready ? 'is-ready' : ''} ${hover ? 'is-pointing' : ''}`}
                    onClick={() => hover && navigate(`/category/${hover.cat}?p=0`)}
                />
                {IS_PINTADA && (
                    <Suspense fallback={null}>
                        <CityModel active={atEnd && stageOut < 1} shownRef={shownRef} currentLang={currentLang} />
                    </Suspense>
                )}
                <div className={`city-vignette ${IS_BLANCA ? 'is-light' : ''}`} />

                {showStop && cat && (
                    <div key={stop.key} className="city-stop">
                        <span className="city-stop-num">
                            {String(stopIdx + 1).padStart(2, '0')}<small> / {String(STOP_LIST.length).padStart(2, '0')}</small>
                        </span>
                        <h2 className="city-stop-title">{es ? cat.title : cat.title_en}</h2>
                        <Link to={`/category/${stop.key}?p=0`} className="city-stop-cta">
                            {es ? 'Ver proyectos' : 'See projects'} <span aria-hidden="true">→</span>
                        </Link>
                    </div>
                )}

                {hover && (
                    <div className="city-hover" style={{ left: hover.x, top: hover.y }} aria-hidden="true">
                        <b>{hover.name}</b>
                        <span>{es ? CATEGORIES_CONFIG[hover.cat].title : CATEGORIES_CONFIG[hover.cat].title_en}</span>
                    </div>
                )}

                {!ready && (
                    <div className="city-loading">
                        <span>{es ? 'LEVANTANDO LA CIUDAD' : 'RAISING THE CITY'}</span>
                        <span className="city-loading-bar"><i style={{ transform: `scaleX(${Math.min(1, loaded * 20)})` }} /></span>
                    </div>
                )}

                <div
                    className="hero-content city-hero-content"
                    style={{
                        opacity: 1 - titleOut,
                        transform: `translateY(${-titleOut * 8}vh)`,
                        pointerEvents: titleOut > 0.5 ? 'none' : 'auto',
                    }}
                >
                    <h1
                        className="hero-title reveal-text city-title"
                        onMouseEnter={() => setShowRetlaw(true)}
                        onMouseLeave={() => setShowRetlaw(false)}
                        onTouchStart={() => setShowRetlaw((v) => !v)}
                    >
                        <span className={`city-name ${showRetlaw ? 'is-off' : ''}`}>WALTER{'\n'}CUSTODIO</span>
                        <span className={`city-alias ${showRetlaw ? 'is-on' : ''}`}>@Retlaw</span>
                    </h1>
                    <p className="hero-subtitle reveal-text" style={{ transitionDelay: '0.2s' }}>
                        PORTFOLIO <span className="glitch">2026</span>
                    </p>
                    <p className="hero-role reveal-text" style={{ transitionDelay: '0.3s' }}>
                        {es ? 'DISEÑADOR MULTIMEDIA & VIDEO EDITOR' : 'MULTIMEDIA DESIGNER & VIDEO EDITOR'}
                    </p>
                    <div className="location reveal-text" style={{ transitionDelay: '0.5s' }}>
                        BASED IN ARGENTINA
                    </div>
                </div>

                <div className="city-progress"><i style={{ transform: `scaleY(${progress})` }} /></div>

                <div className="scroll-indicator" style={{ display: progress > 0.03 ? 'none' : undefined }}>
                    SCROLL
                    <span className="scroll-arrow">&#8964;</span>
                </div>
            </div>
        </section>
    );
}
