'use client';

import { useEffect, useRef } from 'react';
import useMagnetic from '../hooks/useMagnetic';
import useTypewriter from '../hooks/useTypewriter';
import useFluidSimulation from '../hooks/useFluidSimulation';
import { playPopSound } from '../utils/sound';
import './Hero.css';

const WATER_FILTER_TIERS = [
  { id: 'water-lg-1', scale: 3.5 },
  { id: 'water-lg-2', scale: 7 },
  { id: 'water-lg-3', scale: 11 },
  { id: 'water-lg-4', scale: 16 },
  { id: 'water-sm-1', scale: 1.5 },
  { id: 'water-sm-2', scale: 3 },
  { id: 'water-sm-3', scale: 4.5 },
  { id: 'water-sm-4', scale: 6.5 },
];

function WaveChars({ text, size = 'lg' }) {
  const parts = text.split(/(\s+)/);
  return parts.map((part, pIdx) => {
    if (!part) return null;
    if (/^\s+$/.test(part)) return part;
    return (
      <span key={pIdx} className="wave-word">
        {Array.from(part).map((ch, cIdx) => (
          <span
            key={cIdx}
            className="wave-char"
            data-wave-size={size}
          >
            {ch}
          </span>
        ))}
      </span>
    );
  });
}

export default function Hero() {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const splashRef = useRef(null);
  const scrollTimerRef = useRef(null);
  const magPrimary = useMagnetic(0.40);
  const magGhost = useMagnetic(0.30);

  useFluidSimulation(canvasRef, mouseRef, splashRef);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, []);

  const handleWaterNav = (e, targetSelector) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = e.clientX || rect.left + rect.width * 0.5;
    const cy = e.clientY || rect.top + rect.height * 0.5;

    splashRef.current?.(cx, cy);
    playPopSound();

    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = setTimeout(() => {
      document.querySelector(targetSelector)?.scrollIntoView({ behavior: 'smooth' });
    }, 380);
  };

  const { mode, cyclePhase, displayed, cursorPos, introText, isTyping } = useTypewriter({
    introText: 'UI/UX Designer & Backend Developer',
    words: ['Designer', 'Developer', 'Creator'],
    introSpeed: 55,
    backtrackSpeed: 22,
    typeSpeed: 85,
    deleteSpeed: 40,
    pauseAfterIntro: 900,
    pauseAfter: 1800,
    pauseBefore: 350,
    startDelay: 1200,
  });

  return (
    <section id="hero" className="hero">
      <svg className="hero-water-svg" aria-hidden="true">
        <defs>
          {WATER_FILTER_TIERS.map((tier, idx) => (
            <filter
              key={tier.id}
              id={tier.id}
              x="-25%"
              y="-25%"
              width="150%"
              height="150%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                className="water-turb"
                type="fractalNoise"
                baseFrequency="0.028 0.052"
                numOctaves="1"
                seed={(idx % 4) + 2}
                result="turbulence"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="turbulence"
                scale={tier.scale}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          ))}
        </defs>
      </svg>
      <canvas ref={canvasRef} className="hero-canvas" />
      <div className="hero-content">
        <p className="hero-eyebrow reveal-fade" style={{ transitionDelay: '0.1s' }}>
          👋 <WaveChars text="Hello, I'm" size="sm" />
        </p>
        <h1 className="hero-name">
          <span className="reveal-left" style={{ display: 'inline-block', transitionDelay: '0.3s' }}>
            <WaveChars text="Bhuwan" size="lg" />
          </span><br />
          <span className="name-stroke reveal-right" style={{ display: 'inline-block', transitionDelay: '0.7s' }}>
            <WaveChars text="Shrestha" size="lg" />
          </span>
        </h1>
        {/* ── hero-role: single element, content changes per phase ── */}
        <p className="hero-role reveal-right" style={{ transitionDelay: '1.1s' }}>
          {mode === 'idle' && <>&nbsp;</>}
          {mode === 'intro' && (
            <>{displayed}<span className="typewriter-cursor blink">|</span></>
          )}
          {mode === 'backtracking' && (
            <>
              {introText.slice(0, cursorPos)}
              <span className="typewriter-cursor">|</span>
              {introText.slice(cursorPos)}
            </>
          )}
          {mode === 'cycling' && (
            <>
              UI/UX&nbsp;<span className={`typewriter-word ${cyclePhase === 'selecting' ? 'selecting-anim' : ''}`}>{displayed}</span>
              <span className={`typewriter-cursor${isTyping ? '' : ' blink'}`}>|</span>
              &nbsp;&amp; Backend Developer
            </>
          )}
        </p>
        <p className="hero-tagline reveal-up" style={{ transitionDelay: '1.4s' }}>
          <WaveChars text="I’m a UI/UX designer and developer who enjoys creating " size="sm" />
          <em><WaveChars text="user-friendly interfaces" size="sm" /></em>
          <WaveChars text=" and building " size="sm" />
          <em><WaveChars text="reliable backend systems" size="sm" /></em>
          <WaveChars text="." size="sm" />
        </p>
        <div className="hero-cta reveal-up" style={{ transitionDelay: '1.7s' }}>
          <span
            ref={magPrimary.ref}
            {...magPrimary.magneticProps}
            style={{ willChange: 'transform', display: 'inline-flex' }}
          >
            <a
              href="#projects"
              className="btn btn-primary wave-char"
              data-wave-size="sm"
              onClick={(e) => handleWaterNav(e, '#projects')}
            >
              View My Work ↓
            </a>
          </span>
          <span
            ref={magGhost.ref}
            {...magGhost.magneticProps}
            style={{ willChange: 'transform', display: 'inline-flex' }}
          >
            <a
              href="#contact"
              className="btn btn-ghost wave-char"
              data-wave-size="sm"
              onClick={(e) => handleWaterNav(e, '#contact')}
            >
              Get In Touch
            </a>
          </span>
        </div>
        <a
          href="#about"
          className="hero-scroll reveal-fade"
          style={{ transitionDelay: '2.2s' }}
          onClick={(e) => handleWaterNav(e, '#about')}
        >
          <div className="scroll-mouse wave-char" data-wave-size="sm">
            <div className="scroll-wheel" />
          </div>
          <span><WaveChars text="Scroll to explore" size="sm" /></span>
        </a>
      </div>
    </section>
  );
}
