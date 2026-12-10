import { useEffect, useRef, useState } from 'react';
import './HeroCity.css';

// Recorrido prerenderizado en Blender: una imagen cada 8 cuadros del 0 al 1200.
// El scroll elige el cuadro. Sin fundido entre cuadros: avanza a saltos, como animación de historieta.
// Versión actual: ciudad Spider-Verse (Eevee, AVIF). Con ?ciudad=v1 se ve la versión anterior (Cycles, WebP).
const FRAME_STEP = 8;
const FRAME_LAST = 1200;
const FRAMES = Array.from({ length: FRAME_LAST / FRAME_STEP + 1 }, (_, i) => i * FRAME_STEP);
const FRAME_SET = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('ciudad') === 'v1'
    ? { dir: 'recorrido', ext: 'webp' }
    : { dir: 'recorrido-sv', ext: 'avif' };
const frameUrl = (f) => `${import.meta.env.BASE_URL}assets/${FRAME_SET.dir}/f_${String(f).padStart(4, '0')}.${FRAME_SET.ext}`;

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

export default function HeroCity({ currentLang }) {
    const trackRef = useRef(null);
    const canvasRef = useRef(null);
    const [loaded, setLoaded] = useState(0);
    const [ready, setReady] = useState(false);
    const [progress, setProgress] = useState(0);
    const [stageOut, setStageOut] = useState(0);
    const [showRetlaw, setShowRetlaw] = useState(false);

    useEffect(() => {
        let alive = true;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let dirty = true;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d', { alpha: false });
        const images = new Array(FRAMES.length).fill(null);
        let count = 0;

        // carga progresiva, de a 4 en paralelo
        const order = loadOrder(FRAMES.length);
        let next = 0;
        const loadNext = () => {
            if (!alive || next >= order.length) return;
            const i = order[next++];
            const img = new Image();
            img.decoding = 'async';
            img.src = frameUrl(FRAMES[i]);
            img.decode().then(() => {
                if (!alive) return;
                images[i] = img;
                count++;
                setLoaded(count / FRAMES.length);
                if (i === 0) setReady(true);
                dirty = true;
            }).catch(() => {}).finally(loadNext);
        };
        for (let k = 0; k < 4; k++) loadNext();

        // tamaño del canvas acorde a la pantalla (tope 2x)
        let W = 0, H = 0;
        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
            const target = Math.min(1, Math.max(0, -r.top / span));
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
        };
        loop();

        const onMouse = (e) => {
            mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
        };
        window.addEventListener('mousemove', onMouse);

        return () => {
            alive = false;
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', resize);
            window.removeEventListener('mousemove', onMouse);
        };
    }, []);

    const titleOut = Math.min(1, progress / 0.12);
    const es = currentLang === 'es';

    return (
        <section className="city-track" ref={trackRef}>
            <div
                className="city-stage"
                style={{ opacity: 1 - stageOut, visibility: stageOut >= 1 ? 'hidden' : 'visible' }}
            >
                <canvas ref={canvasRef} className={`city-canvas ${ready ? 'is-ready' : ''}`} />
                <div className="city-vignette" />
                <div className="city-halftone" aria-hidden="true" />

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
