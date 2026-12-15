'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import './About.css';
import useMagnetic from '../hooks/useMagnetic';
import { playClickSound } from '../utils/sound';

const bhuwanImg = '/bhuwan.jpeg';
const cvPdf = '/CV.pdf';

const lenses = [
  {
    id: 'design',
    label: 'Design',
    lead: 'Crafting intuitive, accessibility-first interfaces.',
    copy: (
      <>
        I design human-centered products in <strong>Figma</strong>—focusing on clarity,
        micro-interactions, and inclusive flows that make complex tools feel effortless.
      </>
    ),
    chips: ['Accessibility-First', 'Figma Systems', 'Micro-Interactions'],
  },
  {
    id: 'engineering',
    label: 'Engineering',
    lead: 'Engineering reliable, scalable backend systems.',
    copy: (
      <>
        I build dependable server and desktop software using <strong>Java, Spring Boot &amp; Python</strong>,
        combining clean API design with structured data persistence.
      </>
    ),
    chips: ['Spring Boot', 'FastAPI', 'System Design'],
  },
  {
    id: 'visual',
    label: '3D & Data',
    lead: 'Turning raw data and 3D scenes into stories.',
    copy: (
      <>
        I explore environmental and geospatial datasets through <strong>Tableau Public</strong> and craft
        stylized <strong>Blender</strong> scenes optimized for interactive web viewing.
      </>
    ),
    chips: ['Tableau Public', 'Blender GLB', 'Three.js'],
  },
];

const stats = [
  { num: 15, suffix: '+', label: 'Projects' },
  { num: 4, suffix: '', label: 'Disciplines' },
];

// Computes high-res Pencil Sketch & Structural Blueprint variants directly from /bhuwan.jpeg
function usePortraitVariants(src) {
  const [variants, setVariants] = useState({ sketchUrl: null, blueprintUrl: null });

  useEffect(() => {
    let cancelled = false;
    const img = new window.Image();
    img.src = src;

    img.onload = () => {
      if (cancelled) return;
      const W = 495;
      const H = 588;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      // Match CSS: object-fit: cover; object-position: center top;
      const scale = Math.max(W / img.width, H / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (W - dw) / 2;
      const dy = 0;

      ctx.drawImage(img, dx, dy, dw, dh);
      const srcData = ctx.getImageData(0, 0, W, H);
      const data = srcData.data;
      const total = W * H;

      const lum = new Float32Array(total);
      const inv = new Float32Array(total);
      for (let i = 0; i < total; i++) {
        const p = i * 4;
        const l = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
        lum[i] = l;
        inv[i] = 255 - l;
      }

      // Fast 2-pass separable box blur (approximates Gaussian blur cleanly)
      const blurH = new Float32Array(total);
      const blurV = new Float32Array(total);
      const runBoxBlur = (input, r) => {
        const win = r * 2 + 1;
        for (let y = 0; y < H; y++) {
          const row = y * W;
          for (let x = 0; x < W; x++) {
            let sum = 0;
            for (let k = -r; k <= r; k++) {
              const cx = x + k < 0 ? 0 : x + k >= W ? W - 1 : x + k;
              sum += input[row + cx];
            }
            blurH[row + x] = sum / win;
          }
        }
        for (let x = 0; x < W; x++) {
          for (let y = 0; y < H; y++) {
            let sum = 0;
            for (let k = -r; k <= r; k++) {
              const cy = y + k < 0 ? 0 : y + k >= H ? H - 1 : y + k;
              sum += blurH[cy * W + x];
            }
            blurV[y * W + x] = sum / win;
          }
        }
      };

      runBoxBlur(inv, 5);
      const pass2In = new Float32Array(blurV);
      runBoxBlur(pass2In, 4);

      const sketchOut = ctx.createImageData(W, H);
      const blueOut = ctx.createImageData(W, H);
      const sd = sketchOut.data;
      const bd = blueOut.data;

      for (let y = 0; y < H; y++) {
        const ym = y > 0 ? y - 1 : 0;
        const yp = y < H - 1 ? y + 1 : H - 1;
        for (let x = 0; x < W; x++) {
          const xm = x > 0 ? x - 1 : 0;
          const xp = x < W - 1 ? x + 1 : W - 1;
          const idx = y * W + x;
          const p = idx * 4;

          const l = lum[idx];
          const b = blurV[idx];
          const dodge = b >= 253.5 ? 255 : Math.min(255, (l * 255) / (255 - b));

          // Sobel gradient for crisp portrait & glasses/jacket edges
          const gx =
            -lum[ym * W + xm] + lum[ym * W + xp] +
            -2 * lum[y * W + xm] + 2 * lum[y * W + xp] +
            -lum[yp * W + xm] + lum[yp * W + xp];
          const gy =
            -lum[ym * W + xm] - 2 * lum[ym * W + x] - lum[ym * W + xp] +
            lum[yp * W + xm] + 2 * lum[yp * W + x] + lum[yp * W + xp];
          const edge = Math.min(1, Math.hypot(gx, gy) / 145);

          // 1) Graphite Pencil Sketch on warm ivory sketchbook paper
          const grain = (((x * 19 + y * 43 + (x ^ y) * 7) % 13) - 6) * 0.7;
          const softShadow = l < 105 ? 112 + l * 0.62 : 162 + l * 0.36;
          const blended = l < 105 ? dodge * 0.68 + softShadow * 0.32 : dodge * 0.88 + softShadow * 0.12;
          const pencil = Math.max(24, Math.min(255, blended - edge * 64 + grain));

          sd[p] = Math.min(255, pencil * 0.99);
          sd[p + 1] = Math.min(255, pencil * 0.975);
          sd[p + 2] = Math.min(255, pencil * 0.94);
          sd[p + 3] = 255;

          // 2) Architectural / Structural Blueprint render of exact same portrait
          const lineStrength = Math.min(1, ((255 - dodge) * 1.15) / 255 + edge * 0.78);
          const massTone = Math.max(0, (1 - l / 255) * 0.24);
          const gridLine = x % 30 === 0 || y % 30 === 0 ? 0.08 : 0;
          const glow = Math.min(1, lineStrength * 0.95 + massTone * 0.3 + gridLine);

          // Deep blueprint navy (#0e1c2f) -> glowing crisp cyan-white lines (#d8f2ff)
          bd[p] = Math.round(14 + glow * 196);
          bd[p + 1] = Math.round(28 + glow * 214);
          bd[p + 2] = Math.round(47 + glow * 208);
          bd[p + 3] = 255;
        }
      }

      ctx.putImageData(sketchOut, 0, 0);
      const sketchUrl = canvas.toDataURL('image/png');

      ctx.putImageData(blueOut, 0, 0);
      const blueprintUrl = canvas.toDataURL('image/png');

      if (!cancelled) {
        setVariants({ sketchUrl, blueprintUrl });
      }
    };

    return () => {
      cancelled = true;
    };
  }, [src]);

  return variants;
}

// Hand-drawn pencil contour strokes calibrated to Bhuwan's portrait landmarks in 330x392
function DesignSketchLinesSvg({ active }) {
  return (
    <svg
      viewBox="0 0 330 392"
      className={`stage-overlay-svg stage-sketch-svg ${active ? 'is-drawing' : ''}`}
      aria-hidden="true"
    >
      {/* Faint sketchbook artist horizon & alignment guide */}
      <line pathLength="100" x1="18" y1="200" x2="312" y2="200" className="sk-guide" style={{ '--d': '0.02s', '--t': '0.45s' }} />
      <line pathLength="100" x1="165" y1="110" x2="165" y2="275" className="sk-guide" style={{ '--d': '0.06s', '--t': '0.45s' }} />

      {/* Tousled hair wave outline */}
      <path
        pathLength="100"
        d="M142 174 C135 162, 125 154, 128 145 C134 139, 146 144, 154 138 C164 131, 178 134, 189 140 C203 144, 214 156, 214 176 C214 195, 206 218, 192 238"
        className="sk-line"
        style={{ '--d': '0.08s', '--t': '0.72s' }}
      />
      <path
        pathLength="100"
        d="M134 156 Q155 142 184 150 Q198 156 205 172"
        className="sk-line sk-soft"
        style={{ '--d': '0.2s', '--t': '0.52s' }}
      />

      {/* Side profile: forehead, nose, lips, chin, jaw */}
      <path
        pathLength="100"
        d="M142 174 C139 183, 136 189, 136 196 L126 212 C125 215, 130 217, 132 221 C128 224, 129 228, 133 230 C131 236, 135 243, 144 245 C161 246, 176 239, 188 224"
        className="sk-line"
        style={{ '--d': '0.26s', '--t': '0.68s' }}
      />

      {/* Round glasses frame & temple */}
      <circle pathLength="100" cx="141" cy="200" r="10.5" className="sk-line" style={{ '--d': '0.42s', '--t': '0.45s' }} />
      <path pathLength="100" d="M151 198 L188 205" className="sk-line" style={{ '--d': '0.48s', '--t': '0.35s' }} />
      <path pathLength="100" d="M187 205 C195 203, 198 214, 190 222 C186 225, 182 221, 184 214" className="sk-line sk-soft" style={{ '--d': '0.52s', '--t': '0.38s' }} />

      {/* Neck & t-shirt neckline */}
      <path pathLength="100" d="M149 246 L148 271 Q166 279 186 263 L190 240" className="sk-line sk-soft" style={{ '--d': '0.56s', '--t': '0.52s' }} />

      {/* Denim jacket collar, lapels & shoulders */}
      <path pathLength="100" d="M147 252 L126 274 L112 325 L98 392" className="sk-line" style={{ '--d': '0.62s', '--t': '0.6s' }} />
      <path pathLength="100" d="M189 245 L208 272 L201 304 L186 274" className="sk-line" style={{ '--d': '0.68s', '--t': '0.55s' }} />
      <path pathLength="100" d="M126 272 Q96 288 80 342 L69 392" className="sk-line" style={{ '--d': '0.72s', '--t': '0.55s' }} />
      <path pathLength="100" d="M196 256 Q244 288 259 342 L266 392" className="sk-line" style={{ '--d': '0.76s', '--t': '0.55s' }} />

      {/* Distant mountain ridges behind */}
      <path pathLength="100" d="M0 212 Q52 217 125 215" className="sk-line sk-faint" style={{ '--d': '0.82s', '--t': '0.45s' }} />
      <path pathLength="100" d="M212 208 Q266 188 330 174" className="sk-line sk-faint" style={{ '--d': '0.86s', '--t': '0.45s' }} />
    </svg>
  );
}

// Precision structural geometry & wireframe construction anchored to Bhuwan's portrait
function EngineeringStructureSvg({ active }) {
  return (
    <svg
      viewBox="0 0 330 392"
      className={`stage-overlay-svg stage-eng-svg ${active ? 'is-drawing' : ''}`}
      aria-hidden="true"
    >
      {/* Architectural axis datums intersecting optical focal center (141, 200) */}
      <line pathLength="100" x1="141" y1="24" x2="141" y2="372" className="eng-axis" style={{ '--d': '0.02s', '--t': '0.55s' }} />
      <line pathLength="100" x1="18" y1="200" x2="312" y2="200" className="eng-axis" style={{ '--d': '0.06s', '--t': '0.55s' }} />

      {/* Cranial bounding frame & proportional radial construction rings */}
      <rect pathLength="100" x="116" y="128" width="108" height="126" rx="4" className="eng-box" style={{ '--d': '0.12s', '--t': '0.65s' }} />
      <circle pathLength="100" cx="169" cy="191" r="56" className="eng-ring" style={{ '--d': '0.18s', '--t': '0.68s' }} />
      <circle pathLength="100" cx="141" cy="200" r="24" className="eng-ring eng-ring--accent" style={{ '--d': '0.26s', '--t': '0.55s' }} />
      <circle pathLength="100" cx="141" cy="200" r="10.5" className="eng-wire eng-wire--bright" style={{ '--d': '0.32s', '--t': '0.42s' }} />

      {/* Polygonal facial & torso wireframe triangulation */}
      <path
        pathLength="100"
        d="M165 134 L138 175 L141 200 L126 212 L144 245 L188 224 L189 205 L212 176 L165 134 Z"
        className="eng-wire eng-wire--bright"
        style={{ '--d': '0.34s', '--t': '0.78s' }}
      />
      <path
        pathLength="100"
        d="M141 200 L189 205 L165 134 M141 200 L144 245 M144 245 L148 271 L186 263 L188 224"
        className="eng-wire"
        style={{ '--d': '0.46s', '--t': '0.68s' }}
      />
      <path
        pathLength="100"
        d="M148 271 L93 294 L72 384 L112 325 L148 271 M186 263 L244 292 L262 384 L201 304 L186 263"
        className="eng-wire"
        style={{ '--d': '0.56s', '--t': '0.72s' }}
      />

      {/* Structural elevation truss along horizon */}
      <path
        pathLength="100"
        d="M16 212 L72 216 L126 212 M212 206 L272 186 L316 175"
        className="eng-axis"
        style={{ '--d': '0.68s', '--t': '0.52s' }}
      />

      {/* Key structural vertices */}
      {[
        [165, 134], [141, 200], [126, 212], [144, 245],
        [189, 205], [148, 271], [186, 263], [93, 294], [244, 292],
      ].map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r="2.4"
          className="eng-node"
          style={{ '--d': `${0.48 + idx * 0.04}s` }}
        />
      ))}

      {/* Subtle CAD drafting metadata ticks */}
      <text x="20" y="34" className="eng-label">STAGE 02 · STRUCTURAL MESH</text>
      <text x="232" y="34" className="eng-label">OPTIC 141,200</text>
      <text x="20" y="376" className="eng-label">GRID 1:1 · 330×392</text>
    </svg>
  );
}

// Persistent 3-stage portrait stack ("Making of my photo from scratch")
// Allows silky-smooth morphing across Design -> Engineering -> 3D & Data + universal zoom
function PortraitStageView({ activeLens, variants, animTokens, zoomed = false }) {
  const isDesign = activeLens === 'design';
  const isEngineering = activeLens === 'engineering';
  const isVisual = activeLens === 'visual';

  return (
    <div
      className={`portrait-stage stage-${activeLens} ${zoomed ? 'is-zoomed' : ''}`}
      data-has-sketch={Boolean(variants.sketchUrl)}
    >
      {/* Stage 1 (Base): Hand-Drawn Pencil Sketch of Bhuwan's photo */}
      <div className={`stage-layer stage-layer--sketch ${isDesign ? 'is-active' : ''}`}>
        {variants.sketchUrl ? (
          <img
            src={variants.sketchUrl}
            alt={zoomed ? '' : 'Bhuwan Shrestha — pencil sketch'}
            className="stage-img stage-img--sketch"
            draggable={false}
          />
        ) : (
          <Image
            src={bhuwanImg}
            alt={zoomed ? '' : 'Bhuwan Shrestha — pencil sketch'}
            className="stage-img stage-img--sketch-fallback"
            width={600}
            height={600}
            priority
          />
        )}
        <DesignSketchLinesSvg key={`sk-${animTokens.design}`} active={isDesign} />
      </div>

      {/* Stage 2: Engineering Structural Blueprint overlaid & crossfading on exact same portrait */}
      <div className={`stage-layer stage-layer--engineering ${isEngineering ? 'is-active' : ''}`}>
        {variants.blueprintUrl ? (
          <img
            src={variants.blueprintUrl}
            alt={zoomed ? '' : 'Bhuwan Shrestha — structural engineering wireframe'}
            className="stage-img"
            draggable={false}
          />
        ) : (
          <Image
            src={bhuwanImg}
            alt={zoomed ? '' : 'Bhuwan Shrestha — structural engineering wireframe'}
            className="stage-img stage-img--eng-fallback"
            width={600}
            height={600}
            priority
          />
        )}
        <EngineeringStructureSvg key={`eng-${animTokens.engineering}`} active={isEngineering} />
      </div>

      {/* Stage 3 (Top): Original full-color portrait */}
      <div className={`stage-layer stage-layer--visual ${isVisual ? 'is-active' : ''}`}>
        <Image
          src={bhuwanImg}
          alt={zoomed ? '' : 'Bhuwan Shrestha'}
          className="stage-img"
          width={600}
          height={600}
          priority
        />
      </div>
    </div>
  );
}

function useCounter(target, trigger) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!trigger) return;
    let start = 0;
    const step = target / 32;
    const timer = setInterval(() => {
      start += step;
      if (start >= target) {
        setVal(target);
        clearInterval(timer);
      } else {
        setVal(Math.ceil(start));
      }
    }, 35);
    return () => clearInterval(timer);
  }, [trigger, target]);
  return val;
}

function StatItem({ num, suffix, label }) {
  const ref = useRef(null);
  const [triggered, setTriggered] = useState(false);
  const val = useCounter(num, triggered);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setTriggered(true);
          obs.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return (
    <div className="stat-item" ref={ref}>
      <span className="stat-num">
        {val}
        {suffix && <span className="accent-text">{suffix}</span>}
      </span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

export default function About() {
  const [activeLens, setActiveLens] = useState('design');
  const [blueprintMode, setBlueprintMode] = useState(false);
  const [animTokens, setAnimTokens] = useState({ design: 0, engineering: 0 });
  const frameRef = useRef(null);
  const magCV = useMagnetic(0.32);
  const variants = usePortraitVariants(bhuwanImg);

  // Trigger initial pencil-drawing reveal when About Me scrolls into view
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setAnimTokens((prev) => ({ ...prev, design: prev.design + 1 }));
          obs.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleSelectLens = (lensId) => {
    playClickSound();
    setActiveLens(lensId);
    if (lensId === 'design' || lensId === 'engineering') {
      setAnimTokens((prev) => ({ ...prev, [lensId]: prev[lensId] + 1 }));
    }
  };

  const handlePhotoMove = (e) => {
    const el = frameRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const nx = x / r.width - 0.5;
    const ny = y / r.height - 0.5;

    el.style.setProperty('--rx', `${(-ny * 9).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(nx * 11).toFixed(2)}deg`);
    el.style.setProperty('--px', `${x.toFixed(1)}px`);
    el.style.setProperty('--py', `${y.toFixed(1)}px`);
    el.style.setProperty('--pr', '84px');
  };

  const handlePhotoLeave = () => {
    if (!frameRef.current) return;
    frameRef.current.style.setProperty('--rx', '0deg');
    frameRef.current.style.setProperty('--ry', '0deg');
    frameRef.current.style.setProperty('--pr', '0px');
  };

  const currentLens = lenses.find((l) => l.id === activeLens) || lenses[0];

  return (
    <section id="about" className={`section ${blueprintMode ? 'about-blueprint-active' : ''}`}>
      <div className="container">
        <div className="about-top-bar reveal-fade">
          <span className="section-tag" style={{ marginBottom: 0 }}>About Me</span>

          <button
            type="button"
            className={`blueprint-toggle ${blueprintMode ? 'active' : ''}`}
            onClick={() => {
              playClickSound();
              setBlueprintMode((v) => !v);
            }}
            aria-pressed={blueprintMode}
          >
            <span className="blueprint-dot" aria-hidden="true" />
            <span>{blueprintMode ? 'Exit Blueprint' : 'Inspect Blueprint'}</span>
          </button>
        </div>

        <div className="about-grid">
          {/* ── Left: Lens-Synced Visual + Universal Cursor Magnifying Glass ── */}
          <div className="about-photo-col reveal-left">
            <div
              ref={frameRef}
              className="photo-frame"
              onMouseMove={handlePhotoMove}
              onMouseLeave={handlePhotoLeave}
            >
              {blueprintMode && (
                <div className="bp-frame-overlay" aria-hidden="true">
                  <span className="bp-dim-badge">330 × 392</span>
                  <span className="bp-corner tl" />
                  <span className="bp-corner tr" />
                  <span className="bp-corner bl" />
                  <span className="bp-corner br" />
                </div>
              )}

              <div className="photo-card-inner">
                <div className="photo-front">
                  <PortraitStageView
                    activeLens={activeLens}
                    variants={variants}
                    animTokens={animTokens}
                  />
                  {/* Zoomed-in region inside circular glass lens following cursor across all 3 stages */}
                  <div className="photo-zoom-layer" aria-hidden="true">
                    <PortraitStageView
                      activeLens={activeLens}
                      variants={variants}
                      animTokens={animTokens}
                      zoomed
                    />
                  </div>
                  <div className="photo-portal-ring" aria-hidden="true" />
                </div>
                <div className="photo-deco" />
              </div>
            </div>

            <div className="about-meta-pills">
              <div className="availability-badge">
                <span className="badge-dot" />
                Open to Opportunities
              </div>
              <span className="location-pill">Kathmandu, Nepal</span>
            </div>
          </div>

          {/* ── Right: Lens Switcher + Blueprint Toggle ── */}
          <div className="about-text-col reveal-right">
            <div className="about-heading-wrap">
              {blueprintMode && <span className="bp-node-label" aria-hidden="true">&lt;h2.display /&gt;</span>}
              <h2 className="about-heading">
                Crafting <em>beautiful</em> interfaces,<br />
                engineering <em>reliable</em> backends.
              </h2>
            </div>

            {blueprintMode ? (
              <div className="about-code-block" key="bp-code">
                <div className="code-bar">
                  <span className="code-file">bhuwan.profile.json</span>
                  <span className="code-status">readonly</span>
                </div>
                <pre className="code-pre">
{`{
  "name": "Bhuwan Shrestha",
  "base": "Kathmandu, Nepal",
  "degree": "B.Sc. Computer Science",
  "focus": ["UI/UX Design", "Java / Spring Boot", "Python", "3D & BI"],
  "philosophy": "Clean systems under tactile surfaces"
}`}
                </pre>
              </div>
            ) : (
              <>
                <p className="about-intro">
                  I&apos;m <strong>Bhuwan Shrestha</strong> — a Computer Science student &amp; builder blending design systems, backend engineering, and visual storytelling.
                </p>

                <div className="about-lens-wrap">
                  <div className="about-lens-tabs" role="tablist" aria-label="About me perspectives">
                    {lenses.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        role="tab"
                        aria-selected={activeLens === l.id}
                        className={`about-lens-btn ${activeLens === l.id ? 'active' : ''}`}
                        onClick={() => handleSelectLens(l.id)}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>

                  <div className="about-lens-card" key={currentLens.id}>
                    <p className="about-lens-lead">{currentLens.lead}</p>
                    <p className="about-lens-copy">{currentLens.copy}</p>
                    <div className="about-lens-chips">
                      {currentLens.chips.map((c) => (
                        <span key={c}>{c}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            <div className="about-actions-row">
              <div className="about-stats">
                {stats.map((s) => (
                  <StatItem key={s.label} {...s} />
                ))}
              </div>

              <a
                ref={magCV.ref}
                {...magCV.magneticProps}
                href={cvPdf}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ willChange: 'transform' }}
              >
                View CV ↗
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
