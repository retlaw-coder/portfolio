import { useRef } from 'react';
import { Link } from 'react-router-dom';
import projectsData from '../data/projects.json';
import { CATEGORIES_CONFIG } from '../utils/categories';
import './WorkAreas.css';

const BASE = import.meta.env.BASE_URL;

// Página de historieta: cada área es una viñeta. Los cortes en diagonal de bordes vecinos
// son paralelos, así la calle entre viñetas tiene siempre el mismo ancho.
const PANELS = [
    { key: 'editing', area: 'a', clip: 'polygon(0 0, 100% 0, calc(100% - 28px) 100%, 0 100%)' },
    { key: 'apps', area: 'b', clip: 'polygon(28px 0, 100% 0, 100% calc(100% - 22px), 14px 100%)' },
    { key: 'ai-videos', area: 'c', clip: 'polygon(14px 22px, 100% 0, 100% 100%, 0 100%)' },
    { key: '3d', area: 'd', clip: 'polygon(0 0, 100% 0, calc(100% - 24px) 100%, 0 100%)' },
    { key: 'design', area: 'e', clip: 'polygon(24px 0, calc(100% - 24px) 0, 100% 100%, 0 100%)' },
    { key: 'drawing', area: 'f', clip: 'polygon(0 0, 100% 0, 100% 100%, 24px 100%)' },
];

// Clips cortos (5 s, sin audio) que se reproducen al pasar el mouse
const PREVIEWS = { editing: 1, apps: 1, 'ai-videos': 1, '3d': 1, design: 1 };

const countOf = (key) => projectsData.filter((p) => p.category.toLowerCase() === key).length;

function Panel({ panel, es }) {
    const videoRef = useRef(null);
    const data = CATEGORIES_CONFIG[panel.key];
    const title = es ? data.title : data.title_en || data.title;
    const n = countOf(panel.key);
    const hasPreview = PREVIEWS[panel.key];

    const play = () => {
        const v = videoRef.current;
        if (!v || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        v.play().catch(() => {});
    };
    const stop = () => {
        const v = videoRef.current;
        if (v) v.pause();
    };

    return (
        <Link
            to={`/category/${panel.key}?p=0`}
            className={`comic-panel comic-panel--${panel.area}`}
            onMouseEnter={play}
            onMouseLeave={stop}
            onFocus={play}
            onBlur={stop}
        >
            <span className="comic-ink" style={{ clipPath: panel.clip }}>
                <img src={data.img} alt="" loading="lazy" />
                {hasPreview && (
                    <video
                        ref={videoRef}
                        src={`${BASE}assets/areas/${panel.key}.mp4`}
                        muted
                        loop
                        playsInline
                        preload="none"
                        aria-hidden="true"
                    />
                )}
                <span className="comic-dots" aria-hidden="true" />
            </span>
            <span className="comic-caption">
                <span className="comic-caption-title">{title}</span>
                <span className="comic-caption-count">
                    {n} {es ? (n === 1 ? 'proyecto' : 'proyectos') : n === 1 ? 'project' : 'projects'}
                </span>
            </span>
        </Link>
    );
}

export default function WorkAreas({ currentLang }) {
    const es = currentLang === 'es';
    return (
        <section className="comic-page" id="projects-start">
            <h2 className="comic-page-title">{es ? 'Áreas de trabajo' : 'Work areas'}</h2>
            <div className="comic-grid">
                {PANELS.map((p) => (
                    <Panel key={p.key} panel={p} es={es} />
                ))}
            </div>
        </section>
    );
}
