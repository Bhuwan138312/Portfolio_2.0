'use client';

import { useEffect, useRef, useState } from 'react';
import useMagnetic from '../hooks/useMagnetic';
import Image from 'next/image';
import './Projects.css';

import { projects, dataVizProjects, models3DProjects } from '../data/projectsData';
import { playClickSound } from '../utils/sound';
import ModelViewer3D from './ModelViewer3D';

const DV_VIRTUAL_WIDTH = 1400;
const DV_VIRTUAL_HEIGHT = 900;

function ProjectCard({ p, className = '' }) {
  const cardRef = useRef(null);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${e.clientX - r.left}px`);
    el.style.setProperty('--spot-y', `${e.clientY - r.top}px`);
  };

  return (
    <article
      ref={cardRef}
      className={`project-card ${className}`}
      onMouseMove={handleMouseMove}
    >
      <div className="card-spotlight" aria-hidden="true" />
      <div className="card-img-wrap">
        <div
          className="card-img-placeholder"
          style={{ background: `linear-gradient(135deg, ${p.gradient[0]}, ${p.gradient[1]})` }}
        >
          {p.letter}
        </div>
        <div className="card-overlay">
          {p.live !== '#' && (
            <a href={p.live} className="overlay-btn" target="_blank" rel="noreferrer">↗ Live Demo</a>
          )}
          {p.figma ? (
            <a href={p.figma} className="overlay-btn" target="_blank" rel="noreferrer">🎨 Figma</a>
          ) : (
            <a href={p.code} className="overlay-btn" target="_blank" rel="noreferrer">⌥ Source</a>
          )}
        </div>
      </div>

      <div className="card-body">
        <h3>{p.title}</h3>
        <p>{p.desc}</p>
        <div className="card-tags">
          {p.tags.map((t) => <span key={t}>{t}</span>)}
        </div>
      </div>
    </article>
  );
}

/* ── Featured UX Project Card with Interactive Screen Inspector ─── */
function FeaturedUXCard({ p, className = '' }) {
  const [activeScreen, setActiveScreen] = useState(1);
  const visualsRef = useRef(null);
  const count = p.images?.length || 0;

  const getSlotClass = (i) => {
    if (count < 2) return 'slot-center';
    if (i === activeScreen) return 'slot-center';
    const prevIdx = (activeScreen - 1 + count) % count;
    return i === prevIdx ? 'slot-left' : 'slot-right';
  };

  const handleVisualMove = (e) => {
    const el = visualsRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    el.style.setProperty('--mx', nx.toFixed(3));
    el.style.setProperty('--my', ny.toFixed(3));
  };

  const handleVisualLeave = () => {
    const el = visualsRef.current;
    if (!el) return;
    el.style.setProperty('--mx', '0');
    el.style.setProperty('--my', '0');
  };

  return (
    <article
      className={`featured-ux-card ${className}`}
      style={{ '--ux-accent': p.accent || 'var(--accent)' }}
    >
      <div className="featured-content" style={{ position: 'relative', overflow: 'hidden', borderRadius: 'inherit' }}>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="featured-badge">Featured UI/UX Design</div>
          <h3>{p.title}</h3>
          <p className="featured-desc">{p.desc}</p>

          <ul className="featured-features">
            {p.features?.map((f, i) => (
              <li key={i}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ux-accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                {f}
              </li>
            ))}
          </ul>

          <div className="featured-actions">
            {p.figma ? (
              <a
                href={p.figma}
                className="btn btn-primary"
                target="_blank"
                rel="noreferrer"
                style={p.isWIP ? { opacity: 0.85, borderStyle: 'dashed', borderWidth: '2px' } : {}}
              >
                {p.isWIP ? '🚧 Work in Progress' : '🎨 View in Figma'}
              </a>
            ) : (
              <button className="btn btn-primary" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }}>
                🚧 Work in Progress
              </button>
            )}
          </div>
        </div>
      </div>

      {p.deviceType === 'desktop' ? (
        <div
          ref={visualsRef}
          className="desktop-visuals"
          onMouseMove={handleVisualMove}
          onMouseLeave={handleVisualLeave}
        >
          <div className="ux-aura" aria-hidden="true" />
          {p.images?.map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setActiveScreen(i);
                playClickSound();
              }}
              className={`desktop-frame ${getSlotClass(i)}`}
              aria-label={`Inspect ${p.title} screen ${i + 1}`}
            >
              <Image src={img} alt={`${p.title} screen ${i + 1}`} style={{ width: '100%', height: 'auto' }} priority />
            </button>
          ))}
          {count > 1 && (
            <div className="ux-screen-pill" aria-hidden="true">
              Screen {activeScreen + 1}/{count} · Click screen to focus
            </div>
          )}
        </div>
      ) : (
        <div
          ref={visualsRef}
          className="featured-visuals"
          onMouseMove={handleVisualMove}
          onMouseLeave={handleVisualLeave}
        >
          <div className="ux-aura" aria-hidden="true" />
          {p.images?.map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setActiveScreen(i);
                playClickSound();
              }}
              className={`mockup-frame ${getSlotClass(i)}`}
              aria-label={`Inspect ${p.title} screen ${i + 1}`}
            >
              <Image src={img} alt={`${p.title} screen ${i + 1}`} style={{ width: '100%', height: 'auto' }} priority />
            </button>
          ))}
          {count > 1 && (
            <div className="ux-screen-pill" aria-hidden="true">
              Screen {activeScreen + 1}/{count} · Click screen to focus
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/* ── Data Visualization Studio Frame ─────────────────── */
function DataVizStage({ dv, onExpand }) {
  const [loaded, setLoaded] = useState(false);
  const [scale, setScale] = useState(0.6);
  const stageRef = useRef(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / DV_VIRTUAL_WIDTH);
      }
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stageHeight = Math.round(DV_VIRTUAL_HEIGHT * scale);

  return (
    <article className="dv-studio-card">
      <div className="dv-studio-bar">
        <div className="dv-studio-title">
          <span className="dv-live-dot" aria-hidden="true" />
          <div>
            <h3>{dv.title}</h3>
            <div className="card-tags" style={{ marginTop: '0.35rem' }}>
              {dv.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="dv-card-actions">
          <button
            type="button"
            className="btn btn-ghost dv-btn"
            onClick={() => onExpand(dv)}
            aria-label={`Expand ${dv.title}`}
          >
            Expand ⤢
          </button>
          <a
            href={dv.url}
            className="btn btn-primary dv-btn"
            target="_blank"
            rel="noreferrer"
          >
            Tableau ↗
          </a>
        </div>
      </div>

      <div
        ref={stageRef}
        className="dv-stage"
        style={{ height: `${stageHeight}px` }}
      >
        {!loaded && (
          <div className="dv-iframe-placeholder" aria-hidden="true">
            <div className="dv-spinner" />
            <span>Loading Tableau…</span>
          </div>
        )}
        <iframe
          src={dv.embedUrl}
          title={dv.title}
          className={`dv-scaled-iframe ${loaded ? 'is-loaded' : ''}`}
          style={{
            width: `${DV_VIRTUAL_WIDTH}px`,
            height: `${DV_VIRTUAL_HEIGHT}px`,
            transform: `scale(${scale})`,
          }}
          allowFullScreen
          onLoad={() => setLoaded(true)}
        />
      </div>
    </article>
  );
}

/* ── Interactive 3D Diorama Bento ───────────────────── */
function Model3DStudio({ model, onExpand }) {
  const [resetSignal, setResetSignal] = useState(0);
  const [atmosphere, setAtmosphere] = useState('sunset');
  const [autoRotate, setAutoRotate] = useState(false);
  const [cameraPreset, setCameraPreset] = useState(null);

  const atmospheres = [
    { id: 'sunset', label: 'Sunset' },
    { id: 'night', label: 'Night' },
    { id: 'sunrise', label: 'Sunrise' },
  ];

  const presets = [
    { id: 'front', label: 'Front' },
    { id: 'iso', label: 'Isometric' },
    { id: 'roof', label: 'Roof & Dormer' },
    { id: 'porch', label: 'Porch & Lamp' },
  ];

  const triggerPreset = (id) => {
    playClickSound();
    setCameraPreset((prev) => ({ id, seq: (prev?.seq || 0) + 1 }));
  };

  return (
    <article className="three-bento">
      <div className="three-bento-stage">
        <span className="three-badge-top">360° Interactive</span>
        <ModelViewer3D
          modelUrl={model.modelUrl}
          title={model.title}
          resetSignal={resetSignal}
          atmosphere={atmosphere}
          cameraPreset={cameraPreset}
          autoRotate={autoRotate}
        />
      </div>

      <aside className="three-controls-panel">
        <div className="three-panel-head">
          <span className="featured-badge" style={{ marginBottom: '0.65rem' }}>Blender 3D Diorama</span>
          <h3>{model.title}</h3>
          <div className="card-tags" style={{ marginTop: '0.6rem' }}>
            {model.tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>

        <div className="three-control-group">
          <span className="three-control-label">Lighting &amp; Time</span>
          <div className="three-pill-row">
            {atmospheres.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`three-pill ${atmosphere === a.id ? 'active' : ''}`}
                onClick={() => {
                  playClickSound();
                  setAtmosphere(a.id);
                }}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div className="three-control-group">
          <span className="three-control-label">Camera Angles</span>
          <div className="three-pill-grid">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`three-pill ${cameraPreset?.id === p.id ? 'active' : ''}`}
                onClick={() => triggerPreset(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="three-panel-actions">
          <button
            type="button"
            className={`btn dv-btn ${autoRotate ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => {
              playClickSound();
              setAutoRotate((v) => !v);
            }}
          >
            {autoRotate ? 'Pause Spin' : 'Auto-Rotate'}
          </button>
          <button
            type="button"
            className="btn btn-ghost dv-btn"
            onClick={() => {
              playClickSound();
              setResetSignal((n) => n + 1);
              setCameraPreset(null);
            }}
          >
            Reset
          </button>
          <button
            type="button"
            className="btn btn-primary dv-btn"
            onClick={() => onExpand({ model, atmosphere })}
          >
            Expand ⤢
          </button>
        </div>
      </aside>
    </article>
  );
}

/* ── Section ──────────────────────────────────── */
export default function Projects() {
  const [showAll, setShowAll] = useState(false);
  const [activeCategory, setActiveCategory] = useState('UI/UX');
  const [activeCarouselIndex, setActiveCarouselIndex] = useState(0);
  const [activeDvIndex, setActiveDvIndex] = useState(0);
  const [expandedViz, setExpandedViz] = useState(null);
  const [expanded3D, setExpanded3D] = useState(null);
  const [modalResetSignal, setModalResetSignal] = useState(0);
  const magToggle = useMagnetic(0.35);

  useEffect(() => {
    if (!expandedViz && !expanded3D) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setExpandedViz(null);
        setExpanded3D(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [expandedViz, expanded3D]);

  const categories = ['UI/UX', 'Backend'];

  const filteredProjects = projects.filter(
    (p) => p.category === activeCategory
  );

  const featuredProjects = filteredProjects.filter(p => p.isFeatured);
  const regularProjects = filteredProjects.filter(p => !p.isFeatured);

  const handleCarouselScroll = (e) => {
    const el = e.target;
    const snapPoint = el.scrollWidth - el.clientWidth;
    if (snapPoint > 0) {
      const index = Math.round((el.scrollLeft / snapPoint) * (featuredProjects.length - 1));
      if (index !== activeCarouselIndex) {
        setActiveCarouselIndex(index);
      }
    }
  };

  const goToFeaturedSlide = (i) => {
    const el = document.getElementById('featured-carousel-scroll');
    if (el && featuredProjects.length > 1) {
      const snapPoint = el.scrollWidth - el.clientWidth;
      const scrollPos = (i / (featuredProjects.length - 1)) * snapPoint;
      el.scrollTo({ left: scrollPos, behavior: 'smooth' });
      setActiveCarouselIndex(i);
      playClickSound();
    }
  };

  const scrollCarousel = (dir) => {
    const nextIdx = Math.max(0, Math.min(featuredProjects.length - 1, activeCarouselIndex + dir));
    goToFeaturedSlide(nextIdx);
  };

  const handleDvCarouselScroll = (e) => {
    const el = e.target;
    const snapPoint = el.scrollWidth - el.clientWidth;
    if (snapPoint > 0 && dataVizProjects.length > 1) {
      const index = Math.round((el.scrollLeft / snapPoint) * (dataVizProjects.length - 1));
      if (index !== activeDvIndex) {
        setActiveDvIndex(index);
      }
    }
  };

  const goToDvSlide = (index) => {
    const el = document.getElementById('dv-carousel-scroll');
    if (!el || dataVizProjects.length <= 1) return;
    const clamped = Math.max(0, Math.min(dataVizProjects.length - 1, index));
    const snapPoint = el.scrollWidth - el.clientWidth;
    const scrollPos = (clamped / (dataVizProjects.length - 1)) * snapPoint;
    el.scrollTo({ left: scrollPos, behavior: 'smooth' });
    setActiveDvIndex(clamped);
    playClickSound();
  };

  return (
    <section id="projects" className="section">
      <div className="container">
        <div className="projects-header reveal-up">
          <div>
            <span className="section-tag">My Work</span>
            <h2 className="section-title" style={{ marginBottom: 0 }}>UI/UX &amp; Backend</h2>
          </div>

          <div className="projects-filter">
            <div
              className="filter-slider"
              style={{
                transform: activeCategory === 'UI/UX' ? 'translateX(0)' : 'translateX(100%)'
              }}
            />
            {categories.map((cat) => (
              <button
                key={cat}
                className={`filter-btn ${activeCategory === cat ? 'active' : ''}`}
                onClick={() => {
                  playClickSound();
                  setActiveCategory(cat);
                  setShowAll(false);
                  setActiveCarouselIndex(0);
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="projects-content reveal-up">
          {featuredProjects.length > 0 && (
            <div className="featured-carousel-wrap tab-transition" key={`feat-${activeCategory}`}>
              {featuredProjects.length > 1 && (
                <div className="ux-rail" role="tablist" aria-label="Featured UI/UX Projects">
                  {featuredProjects.map((fp, i) => (
                    <button
                      key={fp.title}
                      type="button"
                      role="tab"
                      aria-selected={activeCarouselIndex === i}
                      className={`ux-rail-btn ${activeCarouselIndex === i ? 'active' : ''}`}
                      onClick={() => goToFeaturedSlide(i)}
                    >
                      <span className="ux-rail-num">0{i + 1}</span>
                      <span>{fp.title}</span>
                    </button>
                  ))}
                </div>
              )}

              <div
                id="featured-carousel-scroll"
                className="featured-carousel"
                onScroll={handleCarouselScroll}
              >
                {featuredProjects.map((p, i) => (
                  <div key={p.title} className={`carousel-item ${activeCarouselIndex === i ? 'active' : ''}`}>
                    <FeaturedUXCard p={p} />
                  </div>
                ))}
              </div>

              {activeCarouselIndex > 0 && (
                <button
                  className="carousel-prev-btn"
                  onClick={() => scrollCarousel(-1)}
                  aria-label="Previous Featured Project"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="15 18 9 12 15 6"></polyline>
                  </svg>
                </button>
              )}

              {activeCarouselIndex < featuredProjects.length - 1 && (
                <button
                  className="carousel-next-btn"
                  onClick={() => scrollCarousel(1)}
                  aria-label="Next Featured Project"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                </button>
              )}
            </div>
          )}

          {regularProjects.length > 0 && (
            <div className="projects-grid tab-transition" key={`reg-${activeCategory}`} style={{ marginTop: featuredProjects.length > 0 ? '3rem' : '0' }}>
              {regularProjects.slice(0, 6).map((p) => (
                <div key={p.title} className="stagger-item visible">
                  <ProjectCard p={p} />
                </div>
              ))}
            </div>
          )}

          <div className={`projects-more-wrap ${showAll ? 'expanded' : ''}`}>
            <div className="projects-more-inner">
              <div className="projects-grid" style={{ paddingTop: '1.75rem' }}>
                {regularProjects.slice(6).map((p) => (
                  <div key={p.title} className="stagger-item visible">
                    <ProjectCard p={p} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {regularProjects.length > 6 && (
          <div style={{ textAlign: 'center', marginTop: '3rem' }} className="reveal-up">
            <button
              ref={magToggle.ref}
              {...magToggle.magneticProps}
              className="btn btn-ghost"
              style={{ willChange: 'transform' }}
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? 'Show Less ↑' : 'Show More ↓'}
            </button>
          </div>
        )}

        {/* ── Data Visualization Section (Full-width Interactive Studio Switcher) ── */}
        <div id="data-visualization" className="dv-section">
          <div className="dv-header-row reveal-up">
            <div>
              <span className="section-tag">Analytics</span>
              <h2 className="section-title" style={{ marginBottom: 0 }}>Data Visualization</h2>
            </div>

            <div className="dv-switcher" role="tablist" aria-label="Tableau Dashboards">
              {dataVizProjects.map((dv, i) => (
                <button
                  key={dv.id}
                  type="button"
                  role="tab"
                  aria-selected={activeDvIndex === i}
                  className={`dv-switch-btn ${activeDvIndex === i ? 'active' : ''}`}
                  onClick={() => goToDvSlide(i)}
                >
                  <span className="ux-rail-num">0{i + 1}</span>
                  <span>{dv.shortLabel || dv.title}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="dv-carousel-wrap reveal-up">
            <div
              id="dv-carousel-scroll"
              className="dv-carousel"
              onScroll={handleDvCarouselScroll}
            >
              {dataVizProjects.map((dv, i) => (
                <div
                  key={dv.id}
                  className={`dv-carousel-item ${activeDvIndex === i ? 'active' : ''}`}
                  onClick={() => {
                    if (activeDvIndex !== i) goToDvSlide(i);
                  }}
                >
                  <DataVizStage dv={dv} onExpand={setExpandedViz} />
                </div>
              ))}
            </div>

            {activeDvIndex > 0 && (
              <button
                type="button"
                className="carousel-prev-btn"
                onClick={() => goToDvSlide(activeDvIndex - 1)}
                aria-label="Previous Data Visualization"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
              </button>
            )}

            {activeDvIndex < dataVizProjects.length - 1 && (
              <button
                type="button"
                className="carousel-next-btn"
                onClick={() => goToDvSlide(activeDvIndex + 1)}
                aria-label="Next Data Visualization"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* ── 3D Modeling Section (Interactive Diorama Studio) ── */}
        <div id="models-3d" className="dv-section">
          <div className="dv-header-row reveal-up">
            <div>
              <span className="section-tag">3D Art</span>
              <h2 className="section-title" style={{ marginBottom: 0 }}>3D Modeling</h2>
            </div>
          </div>

          <div className="reveal-up">
            {models3DProjects.map((model) => (
              <Model3DStudio
                key={model.id}
                model={model}
                onExpand={(payload) => {
                  setModalResetSignal(0);
                  setExpanded3D(payload);
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {expandedViz && (
        <div
          className="dv-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={expandedViz.title}
          onClick={() => setExpandedViz(null)}
        >
          <div className="dv-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dv-modal-header">
              <h3>{expandedViz.title}</h3>
              <div className="dv-modal-controls">
                <a
                  href={expandedViz.url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary dv-btn"
                >
                  Open in Tableau ↗
                </a>
                <button
                  type="button"
                  className="dv-modal-close"
                  onClick={() => setExpandedViz(null)}
                  aria-label="Close dashboard preview"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="dv-modal-body">
              <iframe
                src={expandedViz.embedUrl.replace(':toolbar=no', ':toolbar=yes')}
                title={`${expandedViz.title} Full Preview`}
                className="dv-modal-iframe"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      {expanded3D && (
        <div
          className="dv-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={expanded3D.model.title}
          onClick={() => setExpanded3D(null)}
        >
          <div className="dv-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dv-modal-header">
              <h3>{expanded3D.model.title}</h3>
              <div className="dv-modal-controls">
                <button
                  type="button"
                  className="btn btn-ghost dv-btn"
                  onClick={() => setModalResetSignal((n) => n + 1)}
                >
                  Reset View
                </button>
                <button
                  type="button"
                  className="dv-modal-close"
                  onClick={() => setExpanded3D(null)}
                  aria-label="Close 3D preview"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="dv-modal-body three-modal-body">
              <ModelViewer3D
                modelUrl={expanded3D.model.modelUrl}
                title={expanded3D.model.title}
                atmosphere={expanded3D.atmosphere}
                resetSignal={modalResetSignal}
                eager
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
