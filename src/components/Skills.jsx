'use client';

import { useEffect, useRef, useState } from 'react';
import { playClickSound, playPopSound } from '../utils/sound';
import './Skills.css';

const layers = [
  {
    id: 'design',
    num: '01',
    title: 'Design & 3D',
    pct: 92,
    accent: '#39653F',
    chips: ['UI/UX', 'Prototyping', '3D Modeling'],
  },
  {
    id: 'backend',
    num: '02',
    title: 'Backend',
    pct: 90,
    accent: '#6C8EBF',
    chips: ['REST APIs', 'Microservices', 'Architecture'],
  },
  {
    id: 'frontend',
    num: '03',
    title: 'Frontend',
    pct: 82,
    accent: '#E8A87C',
    chips: ['Interactive UI', 'Next.js', 'WebGL'],
  },
  {
    id: 'data',
    num: '04',
    title: 'Data & Ops',
    pct: 80,
    accent: '#4F7CAC',
    chips: ['Analytics', 'Databases', 'Containers'],
  },
];

const CUSTOM_ICONS = {
  tinkercad: (
    <svg viewBox="0 0 24 24" className="dock-icon" aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="1.8" fill="#00A3E0" />
      <rect x="13" y="3" width="8" height="8" rx="1.8" fill="#F37021" />
      <rect x="3" y="13" width="8" height="8" rx="1.8" fill="#7AC143" />
      <rect x="13" y="13" width="8" height="8" rx="1.8" fill="#FFC20E" />
    </svg>
  ),
  tableau: (
    <svg viewBox="0 0 24 24" className="dock-icon" aria-hidden="true">
      <path d="M11.2 2h1.6v3.2H16v1.6h-3.2V10h-1.6V6.8H8V5.2h3.2V2zm-6 6h1.6v2.2H9v1.6H6.8V14H5.2v-2.2H3v-1.6h2.2V8zm12 0h1.6v2.2H21v1.6h-2.2V14h-1.6v-2.2H15v-1.6h2.2V8zm-6 5.5h1.6v3H16v1.6h-3.2V22h-1.6v-3.9H8v-1.6h3.2v-3z" fill="#E97627" />
    </svg>
  ),
  office: (
    <svg viewBox="0 0 24 24" className="dock-icon" aria-hidden="true">
      <path d="M14.5 2L5 5.4v13.2l3.5 1.1V7.2l6-1.8v14.8l-9.5-1.6L14.5 22l4.5-1.5V3.5L14.5 2z" fill="#D83B01" />
    </svg>
  ),
  excel: (
    <svg viewBox="0 0 24 24" className="dock-icon" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="2.5" fill="#217346" />
      <rect x="7" y="6.5" width="10" height="2.2" rx="0.6" fill="#fff" opacity="0.9" />
      <rect x="7" y="10.8" width="4.5" height="2.2" rx="0.6" fill="#fff" opacity="0.9" />
      <rect x="12.5" y="10.8" width="4.5" height="2.2" rx="0.6" fill="#fff" opacity="0.9" />
      <rect x="7" y="15.1" width="4.5" height="2.2" rx="0.6" fill="#fff" opacity="0.9" />
      <rect x="12.5" y="15.1" width="4.5" height="2.2" rx="0.6" fill="#fff" opacity="0.9" />
    </svg>
  ),
};

const dockTools = [
  { label: 'Figma', icon: 'figma/F24E1E', layer: 'design', color: '#F24E1E' },
  { label: 'Blender', icon: 'blender/F5792A', layer: 'design', color: '#F5792A' },
  { label: 'Tinkercad', customIcon: 'tinkercad', layer: 'design', color: '#00A3E0' },
  { label: 'Canva', localIcon: '/canva.png', layer: 'design', color: '#00C4CC' },
  { label: 'Java', icon: 'openjdk', layer: 'backend', color: '#ED8B00' },
  { label: 'Spring Boot', icon: 'springboot', layer: 'backend', color: '#6DB33F' },
  { label: 'Python', icon: 'python', layer: 'backend', color: '#3776AB' },
  { label: 'FastAPI', icon: 'fastapi', layer: 'backend', color: '#009688' },
  { label: 'React', icon: 'react', layer: 'frontend', color: '#0EA5E9' },
  { label: 'JavaScript', icon: 'javascript', layer: 'frontend', color: '#EAB308' },
  { label: 'HTML5', icon: 'html5', layer: 'frontend', color: '#E34F26' },
  { label: 'CSS3', icon: 'css', layer: 'frontend', color: '#1572B6' },
  { label: 'Tableau', customIcon: 'tableau', layer: 'data', color: '#E97627' },
  { label: 'MySQL', icon: 'mysql', layer: 'data', color: '#4479A1' },
  { label: 'Docker', icon: 'docker', layer: 'data', color: '#2496ED' },
  { label: 'Git', icon: 'git', layer: 'data', color: '#F05032' },
  { label: 'GitHub', icon: 'github/181717', layer: 'data', color: '#181717' },
  { label: 'Office', customIcon: 'office', layer: 'data', color: '#D83B01' },
  { label: 'Excel', customIcon: 'excel', layer: 'data', color: '#217346' },
];

export default function Skills() {
  const [hoveredLayer, setHoveredLayer] = useState(null);
  const [pinnedLayer, setPinnedLayer] = useState(null);
  const [focusedTool, setFocusedTool] = useState(null);
  const [meterVisible, setMeterVisible] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  const sectionRef = useRef(null);
  const dockRef = useRef(null);
  const tileRefs = useRef([]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let introTimer;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setMeterVisible(true);
          obs.disconnect();
          // Enable focus/unfocus filtering right after fast one-by-one tool entrance completes
          introTimer = setTimeout(() => {
            setIntroDone(true);
          }, dockTools.length * 36 + 260);
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      if (introTimer) clearTimeout(introTimer);
    };
  }, []);

  const activeLayer = introDone ? (hoveredLayer || pinnedLayer) : null;

  // Real-time macOS-style cursor proximity magnification without React re-renders
  const handleDockMove = (e) => {
    const mx = e.clientX;
    const my = e.clientY;
    tileRefs.current.forEach((node) => {
      if (!node) return;
      const r = node.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dist = Math.hypot(mx - cx, my - cy);
      const boost = Math.exp(-(dist * dist) / (115 * 115));
      node.style.setProperty('--mag', boost.toFixed(3));
    });
  };

  const handleDockLeave = () => {
    setFocusedTool(null);
    setHoveredLayer(null);
    tileRefs.current.forEach((node) => {
      if (node) node.style.setProperty('--mag', '0');
    });
  };

  return (
    <section id="skills" ref={sectionRef} className="section section-alt">
      <div className="container">
        <div className="skills-top reveal-up">
          <div>
            <span className="section-tag">What I Know</span>
            <h2 className="section-title" style={{ marginBottom: 0 }}>Skills &amp; Expertise</h2>
          </div>

          <div className="skills-readout" aria-live="polite">
            {focusedTool ? (
              <>
                <span className="readout-dot" style={{ background: focusedTool.color }} />
                <strong>{focusedTool.label}</strong>
                <span className="readout-sep">/</span>
                <span>{layers.find((l) => l.id === focusedTool.layer)?.title}</span>
              </>
            ) : activeLayer ? (
              <>
                <span
                  className="readout-dot"
                  style={{ background: layers.find((l) => l.id === activeLayer)?.accent }}
                />
                <strong>{layers.find((l) => l.id === activeLayer)?.title}</strong>
                <span className="readout-sep">/</span>
                <span>{layers.find((l) => l.id === activeLayer)?.chips.join(' · ')}</span>
              </>
            ) : (
              <>
                <span className="readout-dot" />
                <span>Hover a layer or sweep the dock</span>
              </>
            )}
          </div>
        </div>

        <div className="skills-stage">
          {/* ── Left: Figma-style Interactive Stack Layers ── */}
          <div className="layer-stack reveal-left">
            {layers.map((layer, idx) => {
              const isSelected = activeLayer === layer.id;
              const isDim = activeLayer && !isSelected;
              return (
                <button
                  key={layer.id}
                  type="button"
                  className={`stack-layer ${isSelected ? 'is-active' : ''} ${isDim ? 'is-dim' : ''}`}
                  style={{
                    '--layer-accent': layer.accent,
                    '--layer-idx': idx,
                  }}
                  onMouseEnter={() => setHoveredLayer(layer.id)}
                  onMouseLeave={() => setHoveredLayer(null)}
                  onClick={() => {
                    playClickSound();
                    setPinnedLayer((prev) => (prev === layer.id ? null : layer.id));
                  }}
                  aria-pressed={pinnedLayer === layer.id}
                >
                  <div className="layer-row">
                    <span className="layer-num">{layer.num}</span>
                    <h3>{layer.title}</h3>
                  </div>

                  <div className="layer-meter">
                    <div
                      className="layer-meter-fill"
                      style={{ width: meterVisible ? `${layer.pct}%` : '0%' }}
                    />
                  </div>

                  <div className="layer-chips">
                    {layer.chips.map((c) => (
                      <span key={c}>{c}</span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* ── Right: Proximity-Magnified Squircle App Dock ── */}
          <div
            ref={dockRef}
            className="tool-dock-wrap reveal-right"
            onMouseMove={handleDockMove}
            onMouseLeave={handleDockLeave}
          >
            <div className="tool-dock-grid">
              {dockTools.map((tool, i) => {
                const isMatch = !activeLayer || tool.layer === activeLayer;
                return (
                  <button
                    key={tool.label}
                    ref={(el) => { tileRefs.current[i] = el; }}
                    type="button"
                    className={`dock-tile ${meterVisible ? 'is-entered' : 'is-pre-enter'} ${activeLayer ? (isMatch ? 'is-match' : 'is-hidden') : ''}`}
                    style={{
                      '--tool-color': tool.color,
                      transitionDelay: introDone ? '0ms' : `${i * 36}ms`,
                    }}
                    onMouseEnter={() => {
                      setFocusedTool(tool);
                      setHoveredLayer(tool.layer);
                    }}
                    onFocus={() => {
                      setFocusedTool(tool);
                      setHoveredLayer(tool.layer);
                    }}
                    onClick={() => {
                      playPopSound();
                      setFocusedTool(tool);
                      setPinnedLayer((prev) => (prev === tool.layer ? null : tool.layer));
                    }}
                  >
                    <div className="dock-squircle">
                      {tool.customIcon ? (
                        CUSTOM_ICONS[tool.customIcon]
                      ) : tool.localIcon ? (
                        <img
                          src={tool.localIcon}
                          alt=""
                          aria-hidden="true"
                          className="dock-icon dock-icon--rounded"
                        />
                      ) : (
                        <img
                          src={`https://cdn.simpleicons.org/${tool.icon}`}
                          alt=""
                          aria-hidden="true"
                          className="dock-icon"
                        />
                      )}
                    </div>
                    <span className="dock-label">{tool.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
