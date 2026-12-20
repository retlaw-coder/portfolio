import { useState, useEffect, useRef } from 'react';
import { preloadCity, subscribeCity, cityProgress, FRAMES } from '../utils/cityFrames';
import './Loader.css';

// La pantalla de carga avanza con lo que realmente terminó de cargar:
// las fuentes y, en la portada, todos los cuadros del recorrido (ver utils/cityFrames.js).
// La barra se acerca al valor real con suavidad, nunca retrocede y no llega a 100 hasta que está todo.

const LOG_THRESHOLDS = [
    { progress: 0, message: "> INITIALIZING_CORE..." },
    { progress: 3, message: "> LOADING_FONTS..." },
    { progress: 8, message: "> RAISING_THE_CITY..." },
    { progress: 60, message: "> DECODING_FRAMES..." },
    { progress: 100, message: "> SYSTEM_READY." }
];

const isHome = () => {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    const path = window.location.pathname.replace(/\/$/, '');
    return path === base || path === '';
};

export default function Loader({ onComplete }) {
    const [progress, setProgress] = useState(0);
    const [frames, setFrames] = useState(0);
    const [isHidden, setIsHidden] = useState(false);
    const target = useRef(0);
    const done = useRef(onComplete);
    done.current = onComplete;

    useEffect(() => {
        let alive = true;
        let fontsDone = false;
        const home = isHome();
        const total = FRAMES.length;

        // 5% fuentes, 95% ciudad (fuera de la portada la ciudad no se carga acá)
        const update = () => {
            const c = home ? cityProgress() : 1;
            target.current = (fontsDone ? 5 : 0) + c * 95;
            if (home) setFrames(Math.round(c * total));
        };
        (document.fonts?.ready || Promise.resolve()).then(() => { fontsDone = true; update(); });

        let unsubscribe = () => {};
        if (home) {
            preloadCity();
            unsubscribe = subscribeCity(update);
        }
        update();

        let shown = 0;
        let finished = false;
        const interval = setInterval(() => {
            if (!alive || finished) return;
            const goal = target.current;
            // se acerca al valor real: rápido si está lejos, nunca lo pasa
            shown = Math.min(goal, shown + Math.max(0.4, (goal - shown) * 0.15));
            setProgress(shown);
            if (shown >= 100) {
                finished = true;
                clearInterval(interval);
                setTimeout(() => {
                    setIsHidden(true);
                    setTimeout(() => done.current?.(), 300);
                }, 250);
            }
        }, 30);

        return () => {
            alive = false;
            clearInterval(interval);
            unsubscribe();
        };
    }, []);

    const logs = LOG_THRESHOLDS.filter(t => progress >= t.progress).map((t) =>
        t.progress === 8 && frames > 0 ? `${t.message} ${frames}/${FRAMES.length}` : t.message
    );

    return (
        <div className={`loader-container ${isHidden ? 'loader-hidden' : ''}`} id="loader">
            <div className="loader-box">
                <div className="loader-title">LOADING SYSTEM</div>
                <div className="boot-log" id="boot-log">
                    {logs.map((log, index) => (
                        <p key={index} style={{ opacity: 1 }}>{log}</p>
                    ))}
                </div>
                <div className="loader-bar-wrapper">
                    <div className="loader-bar" style={{ width: `${progress}%` }}></div>
                </div>
                <div className="loader-progress">{Math.floor(progress).toString().padStart(2, '0')}%</div>
            </div>
        </div>
    );
}
