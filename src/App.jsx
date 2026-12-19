import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import Loader from './components/Loader';
import Header from './components/Header';
import Hero from './components/Hero';
import ContactModal from './components/ContactModal';
import CategoryView from './components/CategoryView';
import CustomCursor from './components/CustomCursor';
import WaterRipple from './components/WaterRipple';
import useSmoothScroll from './hooks/useSmoothScroll';
import useScrollReveal from './hooks/useScrollReveal';
import { CATEGORIES_ORDER, CATEGORIES_CONFIG } from './utils/categories';
import './index.css';

// Scroll reset component
function ScrollToTop() {
    const { pathname } = useLocation();

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [pathname]);

    return null;
}

// Wrapper to apply hooks that need routing context
function AppContent() {
    const [isLoading, setIsLoading] = useState(true);
    const [currentLang, setCurrentLang] = useState('es');
    const [showContactModal, setShowContactModal] = useState(false);
    const location = useLocation();

    // Initialize global hooks
    useSmoothScroll();
    useScrollReveal();

    // Manage Body Classes and Nav Visibility
    useEffect(() => {
        const body = document.body;
        const isHome = location.pathname === '/';

        // Set classes
        if (isHome) {
            body.classList.add('home-page');
            body.classList.remove('category-page');
        } else {
            body.classList.add('category-page');
            body.classList.remove('home-page');
        }

        // Scroll handler for nav visibility on Home
        const handleScroll = () => {
            const nav = document.querySelector('.sticky-nav');
            if (!nav) return;

            if (isHome) {
                if (window.scrollY > 100) {
                    nav.classList.add('visible');
                } else {
                    nav.classList.remove('visible');
                }
            } else {
                nav.classList.add('visible');
            }
        };

        window.addEventListener('scroll', handleScroll);
        // Initial check
        handleScroll();

        return () => window.removeEventListener('scroll', handleScroll);
    }, [location.pathname, isLoading]); // Re-run on route change or when loading finishes

    const handleLoaderComplete = () => {
        setIsLoading(false);
    };

    const toggleLang = () => {
        setCurrentLang(prev => prev === 'es' ? 'en' : 'es');
    };

    return (
        <>
            <ScrollToTop />
            <CustomCursor />
            <WaterRipple />

            {isLoading && <Loader onComplete={handleLoaderComplete} />}

            {!isLoading && (
                <>
                    <Header
                        currentLang={currentLang}
                        onLangChange={toggleLang}
                        onContactClick={() => setShowContactModal(true)}
                    />

                    <Routes>
                        <Route
                            path="/"
                            element={
                                <HomePage
                                    currentLang={currentLang}
                                    onContactClick={() => setShowContactModal(true)}
                                />
                            }
                        />
                        <Route
                            path="/category/:category"
                            element={<CategoryView currentLang={currentLang} />}
                        />
                    </Routes>

                    {showContactModal && (
                        <ContactModal
                            currentLang={currentLang}
                            onClose={() => setShowContactModal(false)}
                        />
                    )}
                </>
            )}
        </>
    );
}

function HomePage({ currentLang, onContactClick }) {
    const [adobeOpen, setAdobeOpen] = useState(false);
    const [aiToolsOpen, setAiToolsOpen] = useState(false);
    const es = currentLang === 'es';

    return (
        <>
            <Hero currentLang={currentLang} />

            {/* Glass UI Transition Divider */}
            <div className="glass-divider">
                <div className="glass-divider-inner">
                    <div className="glass-line"></div>
                    <div className="glass-dot"></div>
                    <div className="glass-dot"></div>
                    <div className="glass-dot"></div>
                    <div className="glass-line"></div>
                </div>
            </div>

            <section className="projects-container" id="projects-start">
                <div className="projects-layout">
                    <div className="projects-sidebar">
                        <h3 className="section-title heavy-title sticky-title">
                            {currentLang === 'es' ? 'ÁREAS DE TRABAJO' : 'WORK AREAS'}
                        </h3>
                    </div>
                    <div className="projects-list" id="dynamic-categories-list">
                        {CATEGORIES_ORDER.map(key => {
                            const data = CATEGORIES_CONFIG[key];
                            return (
                                <Link
                                    to={`/category/${key}?p=0`}
                                    key={key}
                                    className="project-item interactive-card link-transition"
                                >
                                    <div className="project-media">
                                        <img src={data.img} alt={data.title} loading="lazy" />
                                    </div>
                                    <div className="project-info">
                                        <h3>{data.title}</h3>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </section>

            <section className="cv-section">
                <div className="cv-header">
                    <h2>// ABOUT_ME</h2>
                    <span className="cv-id">ID:2026 v3.1</span>
                </div>
                <p className="cv-intro">
                    {es
                        ? 'Soy editor de video y diseñador multimedia en Buenos Aires. Edito anuncios, contenido para redes y videos inmobiliarios, produzco anuncios con IA generativa y también diseño y programo apps web. Trabajo de forma remota, en español e inglés (C2).'
                        : "I'm a video editor and multimedia designer based in Buenos Aires. I edit ads, social media content and real estate videos, produce ads with generative AI, and also design and build web apps. I work remotely, in English (C2) and Spanish."}
                </p>
                <div className="cv-grid">
                    <div className="cv-col">
                        <h4 className="cv-label">STACK_TOOLS</h4>
                        <ul className="tech-list">
                            <li><span>DAVINCI RESOLVE</span></li>
                            <li><span>BLENDER</span></li>

                            {/* Adobe Dropdown */}
                            <li className={`tech-dropdown-item ${adobeOpen ? 'open' : ''}`}>
                                <button
                                    type="button"
                                    onClick={() => setAdobeOpen(prev => !prev)}
                                    className="tech-dropdown-trigger interactive-btn"
                                    aria-expanded={adobeOpen}
                                >
                                    <span>Adobe <span className="dropdown-caret">{adobeOpen ? '▾' : '▸'}</span></span>
                                </button>
                                {adobeOpen && (
                                    <ul className="tech-sublist">
                                        <li><span>PREMIERE PRO</span></li>
                                        <li><span>AFTER EFFECTS</span></li>
                                        <li><span>PHOTOSHOP</span></li>
                                        <li><span>ILLUSTRATOR</span></li>
                                    </ul>
                                )}
                            </li>

                            {/* AI Tools Dropdown */}
                            <li className={`tech-dropdown-item ${aiToolsOpen ? 'open' : ''}`}>
                                <button
                                    type="button"
                                    onClick={() => setAiToolsOpen(prev => !prev)}
                                    className="tech-dropdown-trigger interactive-btn"
                                    aria-expanded={aiToolsOpen}
                                >
                                    <span>AI TOOLS <span className="dropdown-caret">{aiToolsOpen ? '▾' : '▸'}</span></span>
                                </button>
                                {aiToolsOpen && (
                                    <ul className="tech-sublist">
                                        <li><span>KLING</span></li>
                                        <li><span>HIGGSFIELD</span></li>
                                        <li><span>SEEDANCE</span></li>
                                        <li><span>GOOGLE FLOW STUDIO</span></li>
                                        <li><span>ELEVEN LABS</span></li>
                                        <li><span>SUNO</span></li>
                                    </ul>
                                )}
                            </li>

                            <li><span>JS / TS, HTML, CSS</span></li>
                            <li><span>REACT / NEXT.JS</span></li>
                            <li><span>FIGMA</span></li>
                        </ul>
                    </div>

                    <div className="cv-col">
                        <h4 className="cv-label">HISTORIAL_LOG</h4>
                        <div className="cv-entry">
                            <span className="year">/// {es ? 'FEB - AGO 2026' : 'FEB - AUG 2026'}</span>
                            <p>Filmmaker & Video Editor</p>
                            <small>Yacoub Developers ({es ? 'desarrolladora inmobiliaria' : 'real estate developer'}), Buenos Aires</small>
                        </div>
                        <div className="cv-entry">
                            <span className="year">/// {es ? 'SEP 2022 - HOY' : 'SEP 2022 - PRESENT'}</span>
                            <p>{es ? 'Editor de Video & Diseñador Multimedia Freelance' : 'Freelance Video Editor & Multimedia Designer'}</p>
                            <small>{es ? 'Remoto · clientes en Argentina, Países Bajos y EE. UU.' : 'Remote · clients in Argentina, the Netherlands and the US'}</small>
                        </div>
                        <div className="cv-entry">
                            <span className="year">/// 2021 - 2025</span>
                            <p>{es ? 'Ayudante de Cátedra, Desarrollo de Juegos y Diseño Interactivo' : 'Teaching Assistant, Game Development & Interactive Design'}</p>
                            <small>{es ? 'Facultad de Artes, UNLP · más de 300 estudiantes' : 'Facultad de Artes, UNLP · 300+ students'}</small>
                        </div>
                        <div className="cv-entry">
                            <span className="year">/// {es ? '80% APROBADO' : '80% COMPLETED'}</span>
                            <p>{es ? 'Diseño Multimedial' : 'Multimedia Design'}</p>
                            <small>Universidad Nacional de La Plata</small>
                        </div>
                    </div>

                    <div className="cv-col action-col">
                        <h4 className="cv-label">INITIATE_CONTACT</h4>
                        <p className="contact-text">
                            {es ? 'Disponible para trabajo remoto.' : 'Available for remote work.'}
                        </p>
                        <ul className="contact-links">
                            <li><a href="mailto:waltercustodio.dm@gmail.com">waltercustodio.dm@gmail.com</a></li>
                            <li><a href="https://www.linkedin.com/in/walter-custodio-95a1b6217/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></li>
                            <li><a href={`${import.meta.env.BASE_URL}CV_EN.pdf`} target="_blank" rel="noopener noreferrer">{es ? 'Descargar CV (PDF) ↓' : 'Download CV (PDF) ↓'}</a></li>
                        </ul>
                        <button
                            className="contact-btn-red interactive-btn open-contact-trigger"
                            aria-label={currentLang === 'es' ? 'Iniciar nuevo proyecto' : 'Start a new project'}
                            onClick={onContactClick}
                        >
                            {currentLang === 'es' ? 'INICIAR PROYECTO ->' : 'START PROJECT ->'}
                        </button>
                    </div>
                </div>
            </section>
        </>
    );
}

function App() {
    return (
        <BrowserRouter basename={import.meta.env.BASE_URL}>
            <AppContent />
        </BrowserRouter>
    );
}

export default App;
