'use client';

import { useEffect } from 'react';

export default function useFluidSimulation(canvasRef, mouseRef, splashRef) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement || canvas;
    let animId;

    /* ── config ────────────────────────────────── */
    const SPACING = 32;
    const BASE_R = 1.7;
    const SPRING = 0.036;
    const DAMPING = 0.88;
    const PUSH_R = 75;
    const PUSH_FORCE = 9;

    const WAVE_SPEED = 230;
    const WAVE_AMP = 12;
    const WAVE_DECAY = 1.5;
    const WAVE_LEN = 48;
    const WAVE_K = (2 * Math.PI) / WAVE_LEN;
    const EMIT_MS = 40;
    const MAX_RIPPLES = 24;

    const TRAIL_MAX = 28;

    /* ── state ─────────────────────────────────── */
    let dots = [];
    let ripples = [];
    let splashes = [];
    let trail = [];
    let waveChars = [];
    let prevMouse = null;
    let lastEmit = 0;

    // Framerate independence
    let simTime = performance.now();
    let lastTime = performance.now();
    let accumulator = 0;
    const SIMULATION_STEP = 1000 / 144; // Target 144Hz physics

    /* ── build dot grid ────────────────────────── */
    const buildGrid = () => {
      dots = [];
      const cols = Math.ceil(canvas.width / SPACING) + 1;
      const rows = Math.ceil(canvas.height / SPACING) + 1;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const rx = (Math.random() - 0.5) * (SPACING * 0.4);
          const ry = (Math.random() - 0.5) * (SPACING * 0.4);
          const ox = c * SPACING + rx;
          const oy = r * SPACING + ry;
          const phase = Math.random() * Math.PI * 2;
          const phaseSpeed = 0.0005 + Math.random() * 0.001;
          dots.push({ ox, oy, x: ox, y: oy, vx: 0, vy: 0, phase, phaseSpeed });
        }
      }
    };

    const turbEls = host.querySelectorAll('.water-turb');

    /* ── cache hero text letter positions relative to canvas ── */
    const measureWaveChars = () => {
      const canvasRect = canvas.getBoundingClientRect();
      const nodes = host.querySelectorAll('.wave-char');
      const next = [];

      // Clear active inline transforms briefly so measurements reflect true anchor position
      const savedTransforms = [];
      nodes.forEach((n, idx) => {
        savedTransforms[idx] = n.style.transform;
        if (n.dataset.waving) n.style.transform = '';
      });

      nodes.forEach((n) => {
        const r = n.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        next.push({
          node: n,
          cx: r.left - canvasRect.left + r.width * 0.5,
          cy: r.top - canvasRect.top + r.height * 0.5,
          size: n.dataset.waveSize === 'sm' ? 'sm' : 'lg',
          tier: 0,
        });
      });

      nodes.forEach((n, idx) => {
        if (savedTransforms[idx]) n.style.transform = savedTransforms[idx];
      });

      waveChars = next;
    };

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      buildGrid();
      measureWaveChars();
    };
    resize();
    window.addEventListener('resize', resize);

    // Re-measure after Hero reveal-left/reveal-right entrance transitions finish
    const revealMeasureTimer1 = setTimeout(measureWaveChars, 900);
    const revealMeasureTimer2 = setTimeout(measureWaveChars, 1950);
    const revealMeasureTimer3 = setTimeout(measureWaveChars, 3400);

    const contentEl = host.querySelector('.hero-content');
    let contentRo = null;
    if (contentEl && typeof ResizeObserver !== 'undefined') {
      contentRo = new ResizeObserver(measureWaveChars);
      contentRo.observe(contentEl);
    }
    const onRevealTransitionEnd = (e) => {
      if (e.target?.classList?.contains('reveal-up') || e.target?.classList?.contains('reveal-fade')) {
        measureWaveChars();
      }
    };
    if (contentEl) {
      contentEl.addEventListener('transitionend', onRevealTransitionEnd);
    }

    /* ── mouse handlers (attached to hero host so text hovers work too) ── */
    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      const now = performance.now();

      trail.push({ x: nx, y: ny, t: now });
      if (trail.length > TRAIL_MAX) trail.shift();

      if (prevMouse) {
        const dist = Math.hypot(nx - prevMouse.x, ny - prevMouse.y);
        const dt = Math.max(1, now - prevMouse.t);
        const normalizedSpeed = (dist / dt) * (1000 / 144);

        if (normalizedSpeed > 1.8 && now - lastEmit > EMIT_MS) {
          if (ripples.length >= MAX_RIPPLES) ripples.shift();
          ripples.push({
            x: (prevMouse.x + nx) * 0.5,
            y: (prevMouse.y + ny) * 0.5,
            t: now,
            strength: Math.min(normalizedSpeed / 16, 1.15),
          });
          lastEmit = now;
        }
      }
      prevMouse = { x: nx, y: ny, t: now };
      mouseRef.current = { x: nx, y: ny };
    };

    const onLeave = () => {
      mouseRef.current = { x: -9999, y: -9999 };
      prevMouse = null;
    };

    const spawnSplash = (nx, ny) => {
      const now = simTime;
      if (ripples.length >= MAX_RIPPLES) ripples.shift();
      ripples.push({ x: nx, y: ny, t: now, strength: 2.8 });
      if (ripples.length >= MAX_RIPPLES) ripples.shift();
      ripples.push({ x: nx, y: ny, t: now + 90, strength: 1.9 });

      const count = 22;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 90 + Math.random() * 190;
        splashes.push({
          x: nx,
          y: ny,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 65,
          r: 1.8 + Math.random() * 2.8,
          born: now,
          life: 480 + Math.random() * 260,
        });
      }
    };

    if (splashRef) {
      splashRef.current = (clientX, clientY) => {
        const rect = canvas.getBoundingClientRect();
        spawnSplash(clientX - rect.left, clientY - rect.top);
      };
    }

    const onClick = (e) => {
      if (e.target?.closest?.('.hero-cta, .hero-scroll')) return;
      const rect = canvas.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      const now = performance.now();

      if (ripples.length >= MAX_RIPPLES) ripples.shift();
      ripples.push({
        x: nx,
        y: ny,
        t: now,
        strength: 2.2,
      });
    };

    host.addEventListener('mousemove', onMove);
    host.addEventListener('mouseleave', onLeave);
    host.addEventListener('click', onClick);

    /* ── draw loop ─────────────────────────────── */
    const draw = (ts) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const now = ts;

      let frameTime = now - lastTime;
      lastTime = now;
      if (frameTime > 100) {
        simTime += (frameTime - 100);
        frameTime = 100;
      }
      accumulator += frameTime;

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      ripples = ripples.filter(r => simTime - r.t < 3800);

      /* ── fading cursor trail ─────────────────── */
      for (let i = 1; i < trail.length; i++) {
        const age = (now - trail[i].t) / 700;
        if (age >= 1) continue;
        const alpha = (1 - age) * 0.22;
        const w = (1 - age) * 2.8;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.strokeStyle = `hsla(150,45%,52%,${alpha})`;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      /* ── update physics (fixed timestep) ─────── */
      while (accumulator >= SIMULATION_STEP) {
        simTime += SIMULATION_STEP;

        for (const d of dots) {
          let wox = 0, woy = 0;
          for (const rip of ripples) {
            const age = (simTime - rip.t) / 1000;
            if (age < 0) continue;
            const r = Math.hypot(d.ox - rip.x, d.oy - rip.y);
            if (r < 1) continue;
            const wavefront = WAVE_SPEED * age;
            const dr = r - wavefront;
            const envelope = Math.exp(-0.5 * (dr / WAVE_LEN) ** 2);
            if (envelope < 0.008) continue;
            const amp = WAVE_AMP * rip.strength * Math.exp(-WAVE_DECAY * age) * envelope;
            const phase = Math.sin(WAVE_K * dr);
            const disp = amp * phase;
            wox += (d.ox - rip.x) / r * disp;
            woy += (d.oy - rip.y) / r * disp;
          }

          const floatX = Math.sin(simTime * d.phaseSpeed + d.phase) * 3;
          const floatY = Math.cos(simTime * d.phaseSpeed + d.phase) * 3;

          let tx = d.ox + wox + floatX;
          let ty = d.oy + woy + floatY;
          const cdx = d.ox - mx;
          const cdy = d.oy - my;
          const cdist = Math.hypot(cdx, cdy);
          if (cdist < PUSH_R && cdist > 0.5) {
            const t = 1 - cdist / PUSH_R;
            const smooth = t * t * (3 - 2 * t);
            const push = smooth * PUSH_FORCE;
            const ang = Math.atan2(cdy, cdx);
            tx += Math.cos(ang) * push;
            ty += Math.sin(ang) * push;
          }

          d.vx = (d.vx + (tx - d.x) * SPRING) * DAMPING;
          d.vy = (d.vy + (ty - d.y) * SPRING) * DAMPING;
          d.x += d.vx;
          d.y += d.vy;

          d.floatX = floatX;
          d.floatY = floatY;
        }

        accumulator -= SIMULATION_STEP;
      }

      /* ── apply real-time underwater SVG refraction to affected Hero text ── */
      if (waveChars.length > 0) {
        const hasCursor = mx > -999;
        const hasActivity = ripples.length > 0 || hasCursor;

        if (hasActivity && turbEls.length > 0) {
          const fx = (0.028 + Math.sin(simTime * 0.0028) * 0.008).toFixed(4);
          const fy = (0.052 + Math.cos(simTime * 0.0034) * 0.012).toFixed(4);
          const freq = `${fx} ${fy}`;
          for (let k = 0; k < turbEls.length; k++) {
            turbEls[k].setAttribute('baseFrequency', freq);
          }
        }

        for (let i = 0; i < waveChars.length; i++) {
          const wc = waveChars[i];
          const node = wc.node;

          if (!hasActivity) {
            if (node.dataset.waving) {
              node.style.transform = '';
              node.style.filter = '';
              wc.tier = 0;
              delete node.dataset.waving;
            }
            continue;
          }

          let waveHeight = 0;
          let waveSlopeX = 0;
          let waveEnergy = 0;

          for (let j = 0; j < ripples.length; j++) {
            const rip = ripples[j];
            const age = (simTime - rip.t) / 1000;
            if (age < 0) continue;
            const dx = wc.cx - rip.x;
            const dy = wc.cy - rip.y;
            const r = Math.hypot(dx, dy);
            const wavefront = WAVE_SPEED * age;
            const dr = r - wavefront;
            const envelope = Math.exp(-0.5 * (dr / (WAVE_LEN * 1.15)) ** 2);
            if (envelope < 0.015) continue;

            const decay = Math.exp(-WAVE_DECAY * age);
            const amp = rip.strength * decay * envelope;
            const angle = WAVE_K * dr;
            waveHeight += amp * Math.sin(angle);
            waveSlopeX += amp * Math.cos(angle) * (dx / Math.max(r, 1));
            waveEnergy = Math.max(waveEnergy, amp);
          }

          if (hasCursor) {
            const cdx = wc.cx - mx;
            const cdy = wc.cy - my;
            const cdist = Math.hypot(cdx, cdy);
            if (cdist < PUSH_R * 1.2) {
              const t = 1 - cdist / (PUSH_R * 1.2);
              const wake = t * t * (3 - 2 * t);
              const ripplePhase = Math.sin(cdist * 0.15 - simTime * 0.009);
              waveHeight += wake * 0.65 * ripplePhase;
              waveSlopeX += wake * 0.4 * (cdx / Math.max(cdist, 1));
              waveEnergy = Math.max(waveEnergy, wake * 0.68);
            }
          }

          const energy = Math.min(1, waveEnergy);
          if (energy > 0.04) {
            const tier = Math.min(4, Math.max(1, Math.ceil(energy * 4)));
            if (wc.tier !== tier) {
              node.style.filter = `url(#water-${wc.size}-${tier})`;
              wc.tier = tier;
            }
            // Subtle optical lens magnification & refraction shift in place (no color change)
            const shiftY = Math.max(-3.2, Math.min(3.2, waveHeight * 2.6));
            const shiftX = Math.max(-2.4, Math.min(2.4, waveSlopeX * 2.0));
            const lens = 1 + Math.max(-0.03, Math.min(0.045, waveHeight * 0.035));
            node.style.transform = `translate3d(${shiftX.toFixed(2)}px, ${shiftY.toFixed(2)}px, 0) scale(${lens.toFixed(3)})`;
            node.dataset.waving = '1';
          } else if (node.dataset.waving) {
            node.style.transform = '';
            node.style.filter = '';
            wc.tier = 0;
            delete node.dataset.waving;
          }
        }
      }

      /* ── subtle surface ripple rings on water top ── */
      for (let j = 0; j < ripples.length; j++) {
        const rip = ripples[j];
        const age = (simTime - rip.t) / 1000;
        if (age <= 0) continue;
        const radius = WAVE_SPEED * age;
        const alpha = Math.exp(-WAVE_DECAY * 1.2 * age) * Math.min(1, rip.strength) * 0.16;
        if (alpha > 0.008) {
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = `hsla(160, 28%, 62%, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      /* ── splash droplet bursts from CTA / scroll clicks ── */
      if (splashes.length > 0) {
        const dtSec = Math.min(0.05, frameTime / 1000);
        splashes = splashes.filter((s) => simTime - s.born < s.life);
        for (let i = 0; i < splashes.length; i++) {
          const s = splashes[i];
          s.x += s.vx * dtSec;
          s.y += s.vy * dtSec;
          s.vy += 420 * dtSec;
          s.vx *= 0.985;

          const p = (simTime - s.born) / s.life;
          const alpha = (1 - p) * 0.65;
          if (alpha > 0.01) {
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r * (1 - p * 0.35), 0, Math.PI * 2);
            ctx.fillStyle = `hsla(156, 42%, 52%, ${alpha.toFixed(3)})`;
            ctx.fill();
          }
        }
      }

      /* ── draw dots ───────────────────────────── */
      for (const d of dots) {
        const dispX = (d.x - d.ox) - (d.floatX || 0);
        const dispY = (d.y - d.oy) - (d.floatY || 0);
        const disp2 = Math.hypot(dispX, dispY);

        const energy = Math.min(disp2 / (PUSH_FORCE * 0.9), 1);
        const curDist = Math.hypot(d.x - mx, d.y - my);
        const prox = Math.max(0, 1 - curDist / (PUSH_R * 1.6));

        const alpha = energy * 0.50 + prox * 0.095;

        if (alpha > 0.01) {
          const radius = BASE_R + energy * 2.75;
          const hue = 148 + energy * 38;
          const sat = 22 + energy * 33 + prox * 10;
          const light = 40 + energy * 9;

          ctx.beginPath();
          ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${hue},${sat}%,${light}%,${alpha})`;
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      clearTimeout(revealMeasureTimer1);
      clearTimeout(revealMeasureTimer2);
      clearTimeout(revealMeasureTimer3);
      if (splashRef) splashRef.current = null;
      if (contentRo) contentRo.disconnect();
      if (contentEl) contentEl.removeEventListener('transitionend', onRevealTransitionEnd);
      window.removeEventListener('resize', resize);
      host.removeEventListener('mousemove', onMove);
      host.removeEventListener('mouseleave', onLeave);
      host.removeEventListener('click', onClick);
    };
  }, [canvasRef, mouseRef, splashRef]);
}
