import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import Loader from './components/Loader';
import Header from './components/Header';
import HeroCity from './components/HeroCity';
import ContactModal from './components/ContactModal';
import CategoryView from './components/CategoryView';
import WorkAreas from './components/WorkAreas';
import CustomCursor from './components/CustomCursor';
// three.js pesa ~480 kB: el efecto de ondas se carga aparte, sin demorar la portada
const WaterRipple = lazy(() => import('./components/WaterRipple'));
import useSmoothScroll from './hooks/useSmoothScroll';
import useScrollReveal from './hooks/useScrollReveal';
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
    const [currentLang, setCurrentLang] = useState('en');
    const [showContactModal, setShowContactModal] = useState(false);
    const location = useLocation();

    useEffect(() => {
        document.documentElement.lang = currentLang;
    }, [currentLang]);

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
            <Suspense fallback={null}><WaterRipple /></Suspense>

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

// Herramientas agrupadas, todas a la vista
const TOOL_GROUPS = [
    { es: 'Edición', en: 'Editing', items: 'Premiere Pro, DaVinci Resolve, After Effects' },
    { es: 'Diseño y 3D', en: 'Design & 3D', items: 'Photoshop, Illustrator, Blender, Figma' },
    { es: 'IA generativa', en: 'Generative AI', items: 'Kling, Higgsfield, Seedance, Google Flow, ElevenLabs, Suno' },
    { es: 'Web', en: 'Web', items: 'React / Next.js, JS / TS, HTML, CSS' },
];

function HomePage({ currentLang, onContactClick }) {
    const es = currentLang === 'es';

    return (
        <>
            <HeroCity currentLang={currentLang} />

            <WorkAreas currentLang={currentLang} />

            <section className="cv-section">
                <div className="cv-header">
                    <h2>// {es ? 'Sobre mí' : 'About me'}</h2>
                </div>
                <p className="cv-intro">
                    {es
                        ? 'Soy diseñador multimedia y editor de video en Buenos Aires. Edité más de 200 videos, entre anuncios y contenido para redes de emprendimientos locales y marcas internacionales, y produzco anuncios de performance con IA generativa: 10 por semana, cada uno con 4 hooks para testear. Desde el diseño también hago 3D en Blender y apps web en React que negocios usan en su operación diaria. Trabajo de forma remota, en español e inglés (C2).'
                        : "I'm a multimedia designer and video editor based in Buenos Aires. I've edited 200+ videos, from ads to social content for local businesses and international brands, and I produce performance ads with generative AI: 10 a week, each with 4 hooks for testing. My design background also covers 3D in Blender and React web apps that businesses run on every day. I work remotely in English (C2) and Spanish."}
                </p>
                <div className="cv-grid">
                    <div className="cv-col">
                        <h4 className="cv-label">{es ? 'Herramientas' : 'Tools'}</h4>
                        <ul className="tech-list">
                            {TOOL_GROUPS.map((g) => (
                                <li key={g.en} className="tech-group">
                                    <span className="tech-group-name">{es ? g.es : g.en}</span>
                                    <span className="tech-group-items">{g.items}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="cv-col">
                        <h4 className="cv-label">{es ? 'Experiencia' : 'Experience'}</h4>
                        <div className="cv-entry">
                            <span className="year">{es ? 'FEB - AGO 2026' : 'FEB - AUG 2026'}</span>
                            <p>Filmmaker & Video Editor</p>
                            <small>Yacoub Developers ({es ? 'desarrolladora inmobiliaria' : 'real estate developer'}), Buenos Aires</small>
                        </div>
                        <div className="cv-entry">
                            <span className="year">{es ? 'SEP 2022 - HOY' : 'SEP 2022 - PRESENT'}</span>
                            <p>{es ? 'Editor de Video & Diseñador Multimedia Freelance' : 'Freelance Video Editor & Multimedia Designer'}</p>
                            <small>{es ? 'Remoto · clientes en Argentina, Países Bajos y EE. UU.' : 'Remote · clients in Argentina, the Netherlands and the US'}</small>
                        </div>
                        <div className="cv-entry">
                            <span className="year">{es ? '2020 - HOY' : '2020 - PRESENT'}</span>
                            <p>{es ? 'Diseño Multimedial (en curso)' : 'Multimedia Design (in progress)'}</p>
                            <small>Universidad Nacional de La Plata</small>
                        </div>
                    </div>

                    <div className="cv-col action-col">
                        <h4 className="cv-label">{es ? 'Contacto' : 'Contact'}</h4>
                        <p className="contact-text">
                            {es ? 'Disponible para trabajo remoto.' : 'Available for remote work.'}
                        </p>
                        <ul className="contact-links">
                            <li><a href="mailto:waltercustodio.dm@gmail.com">waltercustodio.dm@gmail.com</a></li>
                            <li><a href="https://www.linkedin.com/in/walter-custodio-95a1b6217/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></li>
                        </ul>
                        <button
                            className="contact-btn-red interactive-btn open-contact-trigger"
                            aria-label={es ? 'Abrir formulario de contacto' : 'Open contact form'}
                            onClick={onContactClick}
                        >
                            {es ? 'Escribime →' : 'Get in touch →'}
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
