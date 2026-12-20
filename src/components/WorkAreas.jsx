import { useRef } from 'react';
import { Link } from 'react-router-dom';
import projectsData from '../data/projects.json';
import { CATEGORIES_CONFIG } from '../utils/categories';
import './WorkAreas.css';

const BASE = import.meta.env.BASE_URL;

// Una tarjeta por área; la grilla da más lugar a edición, el trabajo principal.
const PANELS = [
    { key: 'editing', area: 'a' },
    { key: 'apps', area: 'b' },
    { key: 'ai-videos', area: 'c' },
    { key: '3d', area: 'd' },
    { key: 'design', area: 'e' },
    { key: 'drawing', area: 'f' },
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
            className={`area-card area-card--${panel.area}`}
            onMouseEnter={play}
            onMouseLeave={stop}
            onFocus={play}
            onBlur={stop}
        >
            <span className="area-media">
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
            </span>
            <span className="area-label">
                <span className="area-label-title">{title}</span>
                <span className="area-label-count">
                    {n} {es ? (n === 1 ? 'proyecto' : 'proyectos') : n === 1 ? 'project' : 'projects'}
                </span>
            </span>
        </Link>
    );
}

export default function WorkAreas({ currentLang }) {
    const es = currentLang === 'es';
    return (
        <section className="areas-page" id="projects-start">
            <h2 className="areas-page-title">{es ? 'Áreas de trabajo' : 'Work areas'}</h2>
            <div className="areas-grid">
                {PANELS.map((p) => (
                    <Panel key={p.key} panel={p} es={es} />
                ))}
            </div>
        </section>
    );
}
