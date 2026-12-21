import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import ProjectViewer from './ProjectViewer';
import projectsData from '../data/projects.json';
import { CATEGORIES_ORDER, CATEGORIES_CONFIG } from '../utils/categories';
import './ProjectPage.css';

const projectsOf = (key) => projectsData.filter(p => p.category.toLowerCase() === key);

const catTitle = (key, lang) => {
    const c = CATEGORIES_CONFIG[key];
    if (!c) return key;
    return lang === 'es' ? c.title : (c.title_en || c.title);
};

// Categories that actually have projects, in display order.
const FILLED = CATEGORIES_ORDER.filter(k => projectsOf(k).length > 0);

// Walk the categories in a loop (step +1 / -1) to find the neighbour that has projects.
const neighbourCategory = (key, step) => {
    if (FILLED.length === 0) return null;
    const i = FILLED.indexOf(key);
    if (i === -1) return FILLED[step > 0 ? 0 : FILLED.length - 1];
    return FILLED[(i + step + FILLED.length) % FILLED.length];
};

export default function CategoryView({ currentLang }) {
    const { category } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const es = currentLang === 'es';

    // AI Videos se unió a Edición de video: los links viejos abren el área unificada
    const ALIASES = { 'ai-videos': 'editing' };
    const key = ALIASES[category.toLowerCase()] || category.toLowerCase();
    const config = CATEGORIES_CONFIG[key];
    const categoryProjects = projectsOf(key);
    const rawIndex = parseInt(searchParams.get('p') || '0', 10);
    const projectIndex = Number.isFinite(rawIndex) && rawIndex >= 0 && rawIndex < categoryProjects.length ? rawIndex : 0;
    const assetIndex = parseInt(searchParams.get('a') || '0', 10) || 0;
    const currentProject = categoryProjects[projectIndex];

    const nextKey = neighbourCategory(key, 1);
    const prevKey = neighbourCategory(key, -1);
    const nextCategoryFirstProject = nextKey ? projectsOf(nextKey)[0] : null;

    // Neighbouring projects, crossing into the next / previous category at the ends.
    const prevProject = projectIndex > 0
        ? { cat: key, idx: projectIndex - 1, proj: categoryProjects[projectIndex - 1] }
        : prevKey && { cat: prevKey, idx: projectsOf(prevKey).length - 1, proj: projectsOf(prevKey).at(-1) };
    const nextProject = projectIndex < categoryProjects.length - 1
        ? { cat: key, idx: projectIndex + 1, proj: categoryProjects[projectIndex + 1] }
        : nextKey && { cat: nextKey, idx: 0, proj: nextCategoryFirstProject };

    const goTo = (target, dir) => {
        if (!target) return;
        if (target.cat === key) {
            setSearchParams(dir === 'prev' ? { p: target.idx, dir: 'prev' } : { p: target.idx, a: 0 });
        } else {
            navigate(`/category/${target.cat}?p=${target.idx}${dir === 'prev' ? '&dir=prev' : ''}`);
        }
    };

    const handleProjectChange = (newIndex, newAssetIndex = 0) => {
        setSearchParams({ p: newIndex, a: newAssetIndex });
    };

    const t = (p, field) => (es ? p[field] : (p[`${field}_en`] || p[field]));

    const chapters = (
        <nav className="pp-chapters" aria-label={es ? 'Áreas de trabajo' : 'Work areas'}>
            {CATEGORIES_ORDER.map((cat, i) => {
                const count = projectsOf(cat).length;
                return (
                    <Link
                        key={cat}
                        to={`/category/${cat}?p=0`}
                        className={`pp-chapter ${cat === key ? 'is-active' : ''}`}
                        aria-current={cat === key ? 'page' : undefined}
                    >
                        <span className="pp-chapter-num">{String(i + 1).padStart(2, '0')}</span>
                        <span className="pp-chapter-name">{catTitle(cat, currentLang)}</span>
                        <span className="pp-chapter-count">{count}</span>
                    </Link>
                );
            })}
        </nav>
    );

    // Unknown category: say so instead of pretending it is "coming soon".
    if (!config) {
        return (
            <div className="pp" key={category}>
                {chapters}
                <section className="pp-empty">
                    <span className="pp-kicker">404</span>
                    <h1 className="pp-title">{es ? 'Esta sección no existe' : 'This section does not exist'}</h1>
                    <p>{es ? 'Puede que el enlace esté mal escrito. Elegí un área arriba o volvé al inicio.' : 'The link may be mistyped. Pick an area above or go back home.'}</p>
                    <Link to="/" className="pp-button">{es ? '← Volver al inicio' : '← Back home'}</Link>
                </section>
            </div>
        );
    }

    if (!currentProject) {
        return (
            <div className="pp" key={category}>
                {chapters}
                <section className="pp-empty">
                    <span className="pp-kicker">{catTitle(key, currentLang)}</span>
                    <h1 className="pp-title">{es ? 'Próximamente' : 'Coming soon'}</h1>
                    <p>{es ? 'Estoy preparando los proyectos de esta sección.' : 'Projects for this section are on the way.'}</p>
                    {nextKey && (
                        <Link to={`/category/${nextKey}?p=0`} className="pp-button">
                            {es ? 'Ver' : 'See'} {catTitle(nextKey, currentLang)} →
                        </Link>
                    )}
                </section>
            </div>
        );
    }

    const subtitle = t(currentProject, 'subtitle');
    const desc = es
        ? (currentProject.desc || config.desc)
        : (currentProject.desc_en || currentProject.desc || config.desc_en || config.desc);

    const pagerCard = (target, dir) => target && target.proj && (
        <button type="button" className={`pp-pager-card pp-pager-${dir}`} onClick={() => goTo(target)}>
            <span className="pp-pager-label">
                {dir === 'prev' ? (es ? '← Anterior' : '← Previous') : (es ? 'Siguiente →' : 'Next →')}
                {target.cat !== key && <em> · {catTitle(target.cat, currentLang)}</em>}
            </span>
            <span className="pp-pager-title">{t(target.proj, 'title')}</span>
        </button>
    );

    return (
        <div className="pp" key={category}>
            {chapters}

            <div className="pp-layout">
                <header className="pp-head" key={`${key}-${projectIndex}`}>
                    <span className="pp-kicker">
                        {catTitle(key, currentLang)} · {es ? 'Proyecto' : 'Project'} {projectIndex + 1}/{categoryProjects.length}
                    </span>
                    <h1 className="pp-title">{t(currentProject, 'title')}</h1>
                    {subtitle && <p className="pp-subtitle">{subtitle}</p>}
                </header>

                <div className="pp-stage">
                    <ProjectViewer
                        project={currentProject}
                        categoryProjects={categoryProjects}
                        projectIndex={projectIndex}
                        assetIndex={assetIndex}
                        onProjectSelect={handleProjectChange}
                        nextCategoryName={nextKey && nextKey !== key ? catTitle(nextKey, currentLang) : null}
                        nextCategoryFirstProject={nextKey && nextKey !== key ? nextCategoryFirstProject : null}
                        onNextCategory={() => nextKey && navigate(`/category/${nextKey}?p=0`)}
                        onPrev={() => goTo(prevProject, 'prev')}
                        onNext={() => goTo(nextProject, 'next')}
                        currentLang={currentLang}
                        dir={searchParams.get('dir')}
                    />
                </div>

                <aside className="pp-notes">
                    {config.intro && (
                        <p className="pp-intro">{es ? config.intro : (config.intro_en || config.intro)}</p>
                    )}
                    <p className="pp-caption">{desc}</p>

                    {currentProject.stack?.length > 0 && (
                        <div className="pp-stack">
                            <span className="pp-stack-label">{es ? 'Herramientas' : 'Tools'}</span>
                            <ul>
                                {currentProject.stack.map((tech) => <li key={tech}>{tech}</li>)}
                            </ul>
                        </div>
                    )}

                    {currentProject.external_link && (
                        <a href={currentProject.external_link} target="_blank" rel="noopener noreferrer" className="pp-button">
                            {es ? 'Ver proyecto en vivo ↗' : 'View live project ↗'}
                        </a>
                    )}
                </aside>
            </div>

            <nav className="pp-pager" aria-label={es ? 'Otros proyectos' : 'Other projects'}>
                {pagerCard(prevProject, 'prev')}
                {pagerCard(nextProject, 'next')}
            </nav>
        </div>
    );
}
