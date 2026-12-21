import { useState, useEffect, useRef } from 'react';
import useSwipe from '../hooks/useSwipe';

const ASSETS_PATH = import.meta.env.BASE_URL + 'assets/';

// Still frame generated from each video (p12_v0.mp4 -> p12_v0_poster.webp),
// so thumbnails don't each start downloading a full video.
const posterOf = (src) => src.replace(/\.mp4$/, '_poster.webp');

export default function ProjectViewer({
    project,
    categoryProjects,
    projectIndex,
    assetIndex,
    onProjectSelect,
    nextCategoryName,
    nextCategoryFirstProject,
    onNextCategory,
    onPrev,
    onNext,
    currentLang,
    dir
}) {
    const [currentAssetIndex, setCurrentAssetIndex] = useState(assetIndex || 0);
    const [assets, setAssets] = useState([]);
    const [allCategoryAssets, setAllCategoryAssets] = useState([]);
    const displayRef = useRef(null);
    const trackRef = useRef(null);

    // Load assets from project data
    useEffect(() => {
        if (project.assets && project.assets.length > 0) {
            const loadedAssets = project.assets.map(asset => ({
                type: asset.type,
                src: `${ASSETS_PATH}${asset.src}`,
                isVertical: asset.vertical || false,
                label: asset.label || '',
                labelEn: asset.label_en || asset.label || ''
            }));
            setAssets(loadedAssets);

            // Set to end if coming from backward navigation
            if (dir === 'prev') {
                setCurrentAssetIndex(loadedAssets.length - 1);
            } else {
                setCurrentAssetIndex(assetIndex < loadedAssets.length ? assetIndex : 0);
            }
        }
    }, [project, dir, assetIndex]);

    // Build flattened list of all assets in category
    useEffect(() => {
        const flattened = [];
        categoryProjects.forEach((proj, pIdx) => {
            if (proj.assets && proj.assets.length > 0) {
                proj.assets.forEach((asset, aIdx) => {
                    flattened.push({
                        type: asset.type,
                        src: `${ASSETS_PATH}${asset.src}`,
                        pIdx,
                        aIdx,
                        projTitle: currentLang === 'es' ? proj.title : (proj.title_en || proj.title)
                    });
                });
            }
        });
        setAllCategoryAssets(flattened);
    }, [categoryProjects, currentLang]);

    // Auto-scroll thumbnails track so active item stays in ~3rd position
    useEffect(() => {
        if (trackRef.current) {
            const activeItem = trackRef.current.querySelector('.thumb-item.active');
            if (activeItem) {
                // 3rd place means offset by 2 items (approx 150px each)
                const itemWidth = activeItem.offsetWidth;
                const gap = 10;
                const offset = (itemWidth + gap) * 2;
                const targetScroll = activeItem.offsetLeft - offset;
                
                trackRef.current.scrollTo({
                    left: Math.max(0, targetScroll),
                    behavior: 'smooth'
                });
            }
        }
    }, [currentAssetIndex, projectIndex, allCategoryAssets]);

    // Swipe gestures
    const swipeHandlers = useSwipe(
        () => handleNext(), // swipe left = next
        () => handlePrev()  // swipe right = prev
    );

    const handlePrev = () => {
        if (currentAssetIndex > 0) {
            setCurrentAssetIndex(prev => prev - 1);
        } else {
            // Let parent handle navigation to previous project
            onPrev();
        }
    };

    const handleNext = () => {
        if (currentAssetIndex < assets.length - 1) {
            setCurrentAssetIndex(prev => prev + 1);
        } else {
            // Let parent handle navigation to next project
            onNext();
        }
    };

    const selectThumb = (item) => {
        if (item.pIdx === projectIndex) {
            setCurrentAssetIndex(item.aIdx);
        } else {
            onProjectSelect(item.pIdx, item.aIdx);
        }
    };

    // Every asset of the category, as a strip of small panels
    const es = currentLang === 'es';
    const strip = (
            <div className="thumbnails-track" ref={trackRef}>
                {allCategoryAssets.map((item) => {
                    const isActive = item.pIdx === projectIndex && item.aIdx === currentAssetIndex;
                    const isOwn = item.pIdx === projectIndex;
                    return (
                        <div
                            key={`${item.pIdx}-${item.aIdx}`}
                            className={`thumb-item ${isActive ? 'active' : ''} ${isOwn ? 'is-own' : ''}`}
                            role="button"
                            tabIndex={0}
                            aria-current={isActive ? 'true' : undefined}
                            onClick={() => selectThumb(item)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    selectThumb(item);
                                }
                            }}
                            title={item.projTitle}
                        >
                            <img
                                src={item.type === 'video' ? posterOf(item.src) : item.src}
                                alt={item.projTitle}
                                loading="lazy"
                            />
                            {item.type === 'video' && <span className="thumb-play" aria-hidden="true">▶</span>}
                        </div>
                    );
                })}

                {nextCategoryFirstProject && nextCategoryFirstProject.assets && (
                    <>
                        <div className="thumb-separator-container">
                            <span>{es ? 'Sigue' : 'Next up'}</span>
                            <strong>{nextCategoryName}</strong>
                        </div>
                        {nextCategoryFirstProject.assets.slice(0, 3).map((asset, idx) => (
                            <div
                                key={`next-${idx}`}
                                className="thumb-item next-project-thumb"
                                onClick={() => onNextCategory?.()}
                                title={nextCategoryName}
                            >
                                <img
                                    src={asset.type === 'video' ? posterOf(`${ASSETS_PATH}${asset.src}`) : `${ASSETS_PATH}${asset.src}`}
                                    alt=""
                                    loading="lazy"
                                />
                            </div>
                        ))}
                    </>
                )}
            </div>
    );

    const currentAsset = assets[currentAssetIndex];

    // Varios videos verticales del mismo proyecto: se muestran juntos, en fila, como celulares.
    // Las flechas pasan de proyecto y sólo suena uno a la vez.
    const isWall = assets.length > 1 && assets.every((a) => a.type === 'video' && a.isVertical);
    const wallRef = useRef(null);
    const onWallPlay = (e) => {
        wallRef.current?.querySelectorAll('video').forEach((v) => { if (v !== e.target) v.pause(); });
    };

    if (isWall) {
        return (
            <div className="gallery-wrapper">
                <div className="main-display-container is-wall" ref={displayRef}>
                    <button className="nav-sidebar-btn prev-btn" onClick={onPrev} aria-label={es ? 'Proyecto anterior' : 'Previous project'}>
                        <span className="arrow-icon" aria-hidden="true">←</span>
                    </button>
                    <div className="vertical-wall" ref={wallRef}>
                        {assets.map((a) => (
                            <figure className="wall-item" key={a.src}>
                                <video
                                    src={a.src}
                                    poster={posterOf(a.src)}
                                    preload="none"
                                    controls
                                    loop
                                    playsInline
                                    onPlay={onWallPlay}
                                />
                                {(es ? a.label : a.labelEn) && <figcaption>{es ? a.label : a.labelEn}</figcaption>}
                            </figure>
                        ))}
                    </div>
                    <button className="nav-sidebar-btn next-btn" onClick={onNext} aria-label={es ? 'Proyecto siguiente' : 'Next project'}>
                        <span className="arrow-icon" aria-hidden="true">→</span>
                    </button>
                </div>
                {strip}
            </div>
        );
    }

    return (
        <div className="gallery-wrapper" {...swipeHandlers}>
            <div
                className={`main-display-container ${currentAsset?.isVertical ? 'is-vertical' : ''}`}
                ref={displayRef}
            >
                <button
                    className="nav-sidebar-btn prev-btn"
                    onClick={handlePrev}
                    aria-label={es ? 'Anterior' : 'Previous'}
                >
                    <span className="arrow-icon" aria-hidden="true">←</span>
                </button>

                {currentAsset && (
                    currentAsset.type === 'video' ? (
                        <video
                            key={currentAsset.src}
                            className="main-display-media"
                            src={currentAsset.src}
                            poster={posterOf(currentAsset.src)}
                            preload="metadata"
                            controls
                            autoPlay
                            loop
                            muted
                            playsInline
                        />
                    ) : (
                        <img
                            key={currentAsset.src}
                            className="main-display-media"
                            src={currentAsset.src}
                            alt={`${project.title} - ${currentAssetIndex + 1}`}
                        />
                    )
                )}

                <button
                    className="nav-sidebar-btn next-btn"
                    onClick={handleNext}
                    aria-label={es ? 'Siguiente' : 'Next'}
                >
                    <span className="arrow-icon" aria-hidden="true">→</span>
                </button>

                {assets.length > 1 && (
                    <span className="display-counter">
                        {currentAssetIndex + 1}<small>/{assets.length}</small>
                    </span>
                )}
            </div>

            {strip}
        </div>
    );
}
