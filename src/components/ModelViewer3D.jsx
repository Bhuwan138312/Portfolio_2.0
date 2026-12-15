'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Murmur3 avalanche finalizer so consecutive names ("Cube.667", "Cube.668") don't cluster
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function createGlowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 224, 150, 0.85)');
  grad.addColorStop(0.32, 'rgba(255, 162, 64, 0.35)');
  grad.addColorStop(0.7, 'rgba(255, 120, 32, 0.08)');
  grad.addColorStop(1, 'rgba(255, 120, 32, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSunsetEveningHDREnvironment(renderer) {
  const width = 128;
  const height = 64;
  const data = new Uint16Array(width * height * 4);
  const oneHalf = THREE.DataUtils.toHalfFloat(1.0);

  const sunDir = new THREE.Vector3(0.76, 0.38, -0.52).normalize();
  const skyFillDir = new THREE.Vector3(-0.4, 0.65, 0.64).normalize();
  const sampleDir = new THREE.Vector3();

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    const elev = (v - 0.5) * Math.PI;
    const cosElev = Math.cos(elev);
    const dy = Math.sin(elev);

    for (let x = 0; x < width; x++) {
      const u = x / width;
      const phi = u * Math.PI * 2;
      const dx = Math.cos(phi) * cosElev;
      const dz = Math.sin(phi) * cosElev;
      sampleDir.set(dx, dy, dz);

      let r = 0;
      let g = 0;
      let b = 0;

      if (dy >= 0) {
        const skyT = Math.pow(dy, 0.55);
        r = THREE.MathUtils.lerp(0.38, 0.035, skyT);
        g = THREE.MathUtils.lerp(0.18, 0.075, skyT);
        b = THREE.MathUtils.lerp(0.36, 0.21, skyT);

        const sunDot = Math.max(0, sampleDir.dot(sunDir));
        const horizonBand = Math.exp(-dy * 3.8);
        const sunsetGlow = Math.pow(sunDot, 1.8) * horizonBand;
        r += sunsetGlow * 1.7;
        g += sunsetGlow * 0.9;
        b += sunsetGlow * 0.3;

        const sunSpec = Math.pow(sunDot, 18.0);
        r += sunSpec * 3.2;
        g += sunSpec * 1.9;
        b += sunSpec * 0.95;

        const coolDot = Math.max(0, sampleDir.dot(skyFillDir));
        const coolFill = Math.pow(coolDot, 4.0);
        r += coolFill * 0.18;
        g += coolFill * 0.32;
        b += coolFill * 0.62;
      } else {
        const groundT = Math.min(1, -dy * 2.5);
        r = THREE.MathUtils.lerp(0.22, 0.06, groundT);
        g = THREE.MathUtils.lerp(0.15, 0.05, groundT);
        b = THREE.MathUtils.lerp(0.14, 0.07, groundT);
      }

      const idx = (y * width + x) * 4;
      data[idx] = THREE.DataUtils.toHalfFloat(r);
      data[idx + 1] = THREE.DataUtils.toHalfFloat(g);
      data[idx + 2] = THREE.DataUtils.toHalfFloat(b);
      data[idx + 3] = oneHalf;
    }
  }

  const hdrTex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  hdrTex.mapping = THREE.EquirectangularReflectionMapping;
  hdrTex.magFilter = THREE.LinearFilter;
  hdrTex.minFilter = THREE.LinearFilter;
  hdrTex.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(hdrTex);

  hdrTex.dispose();
  pmrem.dispose();

  return envRT;
}

const ATMOSPHERE_PRESETS = {
  sunset: {
    bg: 0x1a283d,
    envIntensity: 0.56,
    exposure: 1.04,
    hemiSky: 0x6f94cf,
    hemiGround: 0x352216,
    hemiIntensity: 0.46,
    sunColor: 0xffb870,
    sunIntensity: 2.05,
    sunOffset: [1.14, 0.76, -0.64], // 5-6 PM golden sunset from front-right
    backRimIntensity: 0.52,
    lanternMult: 1.15,
    spriteMult: 1.05,
  },
  dusk: {
    bg: 0x111b2c,
    envIntensity: 0.34,
    exposure: 0.96,
    hemiSky: 0x486296,
    hemiGround: 0x201510,
    hemiIntensity: 0.34,
    sunColor: 0xc96958,
    sunIntensity: 0.24,
    sunOffset: [1.18, 0.28, -0.78], // Sunset sinking below horizon into twilight dusk
    backRimIntensity: 0.38,
    lanternMult: 1.85,
    spriteMult: 1.4,
  },
  night: {
    bg: 0x0b1320,
    envIntensity: 0.3,
    exposure: 0.96,
    hemiSky: 0x3b598c,
    hemiGround: 0x160e09,
    hemiIntensity: 0.3,
    sunColor: 0x8bb6ff,
    sunIntensity: 0.55,
    sunOffset: [0.68, 0.96, -0.18], // Midnight moonlight arc
    backRimIntensity: 0.42,
    lanternMult: 2.35,
    spriteMult: 1.65,
  },
  dawn: {
    bg: 0x16243a,
    envIntensity: 0.42,
    exposure: 1.0,
    hemiSky: 0x6280b8,
    hemiGround: 0x261d19,
    hemiIntensity: 0.4,
    sunColor: 0xe69f78,
    sunIntensity: 0.48,
    sunOffset: [1.14, 0.3, 0.84], // First pre-dawn warmth on horizon
    backRimIntensity: 0.44,
    lanternMult: 1.45,
    spriteMult: 1.15,
  },
  sunrise: {
    bg: 0x22354f,
    envIntensity: 0.64,
    exposure: 1.08,
    hemiSky: 0x90b6eb,
    hemiGround: 0x3d2b22,
    hemiIntensity: 0.58,
    sunColor: 0xffd9b5,
    sunIntensity: 1.95,
    sunOffset: [1.05, 0.68, 0.78], // Crisp morning sunrise from front-left
    backRimIntensity: 0.58,
    lanternMult: 0.65,
    spriteMult: 0.65,
  },
  day: {
    bg: 0x2b4364,
    envIntensity: 0.72,
    exposure: 1.12,
    hemiSky: 0x9ec4ff,
    hemiGround: 0x453226,
    hemiIntensity: 0.68,
    sunColor: 0xfff1dc,
    sunIntensity: 2.35,
    sunOffset: [0.92, 1.38, 0.0], // High daytime sun arc
    backRimIntensity: 0.62,
    lanternMult: 0.3,
    spriteMult: 0.35,
  },
};

function cloneAtmState(p) {
  return {
    bg: new THREE.Color(p.bg),
    hemiSky: new THREE.Color(p.hemiSky),
    hemiGround: new THREE.Color(p.hemiGround),
    sunColor: new THREE.Color(p.sunColor),
    sunOffset: new THREE.Vector3(...p.sunOffset),
    envIntensity: p.envIntensity,
    exposure: p.exposure,
    hemiIntensity: p.hemiIntensity,
    sunIntensity: p.sunIntensity,
    backRimIntensity: p.backRimIntensity,
    lanternMult: p.lanternMult,
    spriteMult: p.spriteMult,
  };
}

// 90/10 split: 90% darker terracotta, 10% lighter caramel
const TILE_DARK_HEX = '#b57543';
const TILE_LIGHT_HEX = '#cf9560';

function pickRoofTileHex(name) {
  return hashString(name) < 0.9 ? TILE_DARK_HEX : TILE_LIGHT_HEX;
}

const MISSING_COLOR_MATS = new Set([
  'tyle1',
  'Material.027',
  'Material.035',
  'Material.036',
  'Material.007',
]);

const BUSH_MATS = new Set([
  'Material.022',
  'Material.023',
  'Material.072',
  'Material.076',
]);

export default function ModelViewer3D({
  modelUrl,
  title,
  resetSignal = 0,
  atmosphere = 'sunset',
  cameraPreset = null,
  autoRotate = false,
  eager = false,
}) {
  const mountRef = useRef(null);
  const resetFnRef = useRef(null);
  const applyAtmosphereRef = useRef(null);
  const applyPresetRef = useRef(null);
  const setAutoRotateRef = useRef(null);
  const atmosphereRef = useRef(atmosphere);
  const autoRotateRef = useRef(autoRotate);
  atmosphereRef.current = atmosphere;
  autoRotateRef.current = autoRotate;

  const [shouldLoad, setShouldLoad] = useState(eager);
  const [status, setStatus] = useState(eager ? 'loading' : 'idle');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (eager || shouldLoad) return;
    const el = mountRef.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          setStatus('loading');
          obs.disconnect();
        }
      },
      { rootMargin: '250px' }
    );

    obs.observe(el);
    return () => obs.disconnect();
  }, [eager, shouldLoad]);

  useEffect(() => {
    if (resetSignal > 0 && resetFnRef.current) {
      resetFnRef.current();
    }
  }, [resetSignal]);

  useEffect(() => {
    if (applyAtmosphereRef.current) {
      applyAtmosphereRef.current(atmosphere);
    }
  }, [atmosphere]);

  useEffect(() => {
    if (setAutoRotateRef.current) {
      setAutoRotateRef.current(autoRotate);
    }
  }, [autoRotate]);

  useEffect(() => {
    if (cameraPreset && applyPresetRef.current) {
      applyPresetRef.current(cameraPreset.id);
    }
  }, [cameraPreset]);

  useEffect(() => {
    if (!shouldLoad) return;
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = null;
    let isLooping = false;
    let settleFrames = 0;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const initAtm = ATMOSPHERE_PRESETS[atmosphereRef.current] || ATMOSPHERE_PRESETS.sunset;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initAtm.bg);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 400);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = initAtm.exposure;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const envRT = createSunsetEveningHDREnvironment(renderer);
    scene.environment = envRT.texture;
    scene.environmentIntensity = initAtm.envIntensity;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.75;
    controls.zoomSpeed = 0.85;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.4;

    const hemiLight = new THREE.HemisphereLight(
      initAtm.hemiSky,
      initAtm.hemiGround,
      initAtm.hemiIntensity
    );
    scene.add(hemiLight);

    const sunsetSun = new THREE.DirectionalLight(initAtm.sunColor, initAtm.sunIntensity);
    sunsetSun.castShadow = true;
    sunsetSun.shadow.mapSize.set(2048, 2048);
    sunsetSun.shadow.bias = -0.0012;
    sunsetSun.shadow.normalBias = 0.06;
    scene.add(sunsetSun);

    const backRimLight = new THREE.DirectionalLight(0x9ec0ff, initAtm.backRimIntensity);
    backRimLight.castShadow = false;
    scene.add(backRimLight);

    const lastCamPos = new THREE.Vector3();
    const lastTarget = new THREE.Vector3();
    let flyAnim = null;
    let atmAnim = null;
    const currentAtm = cloneAtmState(initAtm);
    let currentMode = atmosphereRef.current;

    const applyAtmState = (st) => {
      scene.background.copy(st.bg);
      scene.environmentIntensity = st.envIntensity;
      renderer.toneMappingExposure = st.exposure;
      hemiLight.color.copy(st.hemiSky);
      hemiLight.groundColor.copy(st.hemiGround);
      hemiLight.intensity = st.hemiIntensity;
      sunsetSun.color.copy(st.sunColor);
      sunsetSun.intensity = st.sunIntensity;
      sunsetSun.position.set(
        sceneCenter.x + sceneMaxDim * st.sunOffset.x,
        sceneCenter.y + sceneMaxDim * st.sunOffset.y,
        sceneCenter.z + sceneMaxDim * st.sunOffset.z
      );
      backRimLight.intensity = st.backRimIntensity;

      lanterns.forEach(({ light, baseIntensity }) => {
        light.intensity = baseIntensity * st.lanternMult;
      });
      glowSprites.forEach(({ sprite, baseOpacity }) => {
        sprite.material.opacity = Math.min(0.85, baseOpacity * st.spriteMult);
      });
    };

    const tick = () => {
      if (disposed) return;
      lastCamPos.copy(camera.position);
      lastTarget.copy(controls.target);

      if (atmAnim) {
        const elapsed = performance.now() - atmAnim.startTime;
        const rawT = Math.min(1, elapsed / atmAnim.duration);
        const u = rawT < 0.5
          ? 2 * rawT * rawT
          : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

        if (atmAnim.mid) {
          const a = u < 0.5 ? atmAnim.from : atmAnim.mid;
          const b = u < 0.5 ? atmAnim.mid : atmAnim.to;
          const seg = u < 0.5 ? u * 2 : (u - 0.5) * 2;
          const segEase = seg * seg * (3 - 2 * seg);

          currentAtm.bg.lerpColors(a.bg, b.bg, segEase);
          currentAtm.hemiSky.lerpColors(a.hemiSky, b.hemiSky, segEase);
          currentAtm.hemiGround.lerpColors(a.hemiGround, b.hemiGround, segEase);
          currentAtm.sunColor.lerpColors(a.sunColor, b.sunColor, segEase);

          // Smooth continuous Bezier arc across the sky via midnight/midday
          const inv = 1 - u;
          currentAtm.sunOffset.set(
            inv * inv * atmAnim.from.sunOffset.x + 2 * inv * u * atmAnim.mid.sunOffset.x + u * u * atmAnim.to.sunOffset.x,
            inv * inv * atmAnim.from.sunOffset.y + 2 * inv * u * atmAnim.mid.sunOffset.y + u * u * atmAnim.to.sunOffset.y,
            inv * inv * atmAnim.from.sunOffset.z + 2 * inv * u * atmAnim.mid.sunOffset.z + u * u * atmAnim.to.sunOffset.z
          );

          currentAtm.envIntensity = THREE.MathUtils.lerp(a.envIntensity, b.envIntensity, segEase);
          currentAtm.exposure = THREE.MathUtils.lerp(a.exposure, b.exposure, segEase);
          currentAtm.hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, segEase);
          currentAtm.sunIntensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, segEase);
          currentAtm.backRimIntensity = THREE.MathUtils.lerp(a.backRimIntensity, b.backRimIntensity, segEase);
          currentAtm.lanternMult = THREE.MathUtils.lerp(a.lanternMult, b.lanternMult, segEase);
          currentAtm.spriteMult = THREE.MathUtils.lerp(a.spriteMult, b.spriteMult, segEase);
        } else {
          // Direct smooth transition into or out of Night
          currentAtm.bg.lerpColors(atmAnim.from.bg, atmAnim.to.bg, u);
          currentAtm.hemiSky.lerpColors(atmAnim.from.hemiSky, atmAnim.to.hemiSky, u);
          currentAtm.hemiGround.lerpColors(atmAnim.from.hemiGround, atmAnim.to.hemiGround, u);
          currentAtm.sunColor.lerpColors(atmAnim.from.sunColor, atmAnim.to.sunColor, u);
          currentAtm.sunOffset.lerpVectors(atmAnim.from.sunOffset, atmAnim.to.sunOffset, u);

          currentAtm.envIntensity = THREE.MathUtils.lerp(atmAnim.from.envIntensity, atmAnim.to.envIntensity, u);
          currentAtm.exposure = THREE.MathUtils.lerp(atmAnim.from.exposure, atmAnim.to.exposure, u);
          currentAtm.hemiIntensity = THREE.MathUtils.lerp(atmAnim.from.hemiIntensity, atmAnim.to.hemiIntensity, u);
          currentAtm.sunIntensity = THREE.MathUtils.lerp(atmAnim.from.sunIntensity, atmAnim.to.sunIntensity, u);
          currentAtm.backRimIntensity = THREE.MathUtils.lerp(atmAnim.from.backRimIntensity, atmAnim.to.backRimIntensity, u);
          currentAtm.lanternMult = THREE.MathUtils.lerp(atmAnim.from.lanternMult, atmAnim.to.lanternMult, u);
          currentAtm.spriteMult = THREE.MathUtils.lerp(atmAnim.from.spriteMult, atmAnim.to.spriteMult, u);
        }

        applyAtmState(currentAtm);
        atmAnim.frameCount += 1;
        if (atmAnim.frameCount % 2 === 0 || rawT >= 1) {
          renderer.shadowMap.needsUpdate = true;
        }
        if (rawT >= 1) atmAnim = null;
      }

      if (flyAnim) {
        flyAnim.step += 1;
        const t = Math.min(1, flyAnim.step / flyAnim.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(flyAnim.fromPos, flyAnim.toPos, ease);
        controls.target.lerpVectors(flyAnim.fromTarget, flyAnim.toTarget, ease);
        if (t >= 1) flyAnim = null;
      }

      controls.update();
      renderer.render(scene, camera);

      const moved =
        lastCamPos.distanceToSquared(camera.position) > 1e-6 ||
        lastTarget.distanceToSquared(controls.target) > 1e-6;

      if (controls.autoRotate || flyAnim || atmAnim || moved || settleFrames > 0) {
        if (!moved && !flyAnim && !atmAnim && !controls.autoRotate) settleFrames -= 1;
        rafId = requestAnimationFrame(tick);
      } else {
        isLooping = false;
        rafId = null;
      }
    };

    const requestRender = (extraFrames = 20) => {
      if (disposed) return;
      settleFrames = Math.max(settleFrames, extraFrames);
      if (!isLooping) {
        isLooping = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onControlStart = () => {
      flyAnim = null;
      requestRender(40);
    };
    const onControlChange = () => requestRender(25);
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    let glowTexture = null;
    const lanterns = [];
    const glowSprites = [];
    let sceneCenter = new THREE.Vector3();
    let sceneMaxDim = 10;
    const initialCamPos = new THREE.Vector3();
    const initialTarget = new THREE.Vector3();

    const flyTo = (toPos, toTarget) => {
      flyAnim = {
        fromPos: camera.position.clone(),
        toPos: toPos.clone(),
        fromTarget: controls.target.clone(),
        toTarget: toTarget.clone(),
        step: 0,
        duration: 28,
      };
      requestRender(32);
    };

    resetFnRef.current = () => {
      flyTo(initialCamPos, initialTarget);
    };

    setAutoRotateRef.current = (enabled) => {
      controls.autoRotate = enabled;
      if (enabled) requestRender(5);
    };

    applyAtmosphereRef.current = (mode) => {
      if (mode === currentMode && !atmAnim) return;
      const prevMode = currentMode;
      currentMode = mode;
      const targetPreset = ATMOSPHERE_PRESETS[mode] || ATMOSPHERE_PRESETS.sunset;

      // Physical time-of-day arcs:
      // - Sunset <-> Night passes naturally through horizon Dusk (no daylight flash)
      // - Night <-> Sunrise passes through pre-dawn twilight
      // - Sunset -> Sunrise cycles through Night
      // - Sunrise -> Sunset arcs through Day
      let midPreset = null;
      let duration = 950;
      if (prevMode === 'sunset' && mode === 'sunrise') {
        midPreset = ATMOSPHERE_PRESETS.night;
        duration = 1550;
      } else if (prevMode === 'sunrise' && mode === 'sunset') {
        midPreset = ATMOSPHERE_PRESETS.day;
        duration = 1550;
      } else if (
        (prevMode === 'sunset' && mode === 'night') ||
        (prevMode === 'night' && mode === 'sunset')
      ) {
        midPreset = ATMOSPHERE_PRESETS.dusk;
      } else if (
        (prevMode === 'night' && mode === 'sunrise') ||
        (prevMode === 'sunrise' && mode === 'night')
      ) {
        midPreset = ATMOSPHERE_PRESETS.dawn;
      }

      atmAnim = {
        from: cloneAtmState({
          bg: currentAtm.bg.getHex(),
          hemiSky: currentAtm.hemiSky.getHex(),
          hemiGround: currentAtm.hemiGround.getHex(),
          sunColor: currentAtm.sunColor.getHex(),
          sunOffset: [currentAtm.sunOffset.x, currentAtm.sunOffset.y, currentAtm.sunOffset.z],
          envIntensity: currentAtm.envIntensity,
          exposure: currentAtm.exposure,
          hemiIntensity: currentAtm.hemiIntensity,
          sunIntensity: currentAtm.sunIntensity,
          backRimIntensity: currentAtm.backRimIntensity,
          lanternMult: currentAtm.lanternMult,
          spriteMult: currentAtm.spriteMult,
        }),
        mid: midPreset ? cloneAtmState(midPreset) : null,
        to: cloneAtmState(targetPreset),
        startTime: performance.now(),
        duration,
        frameCount: 0,
      };
      requestRender(8);
    };

    applyPresetRef.current = (presetId) => {
      const c = sceneCenter;
      const d = sceneMaxDim;
      if (presetId === 'roof') {
        flyTo(
          new THREE.Vector3(c.x + d * 0.85, c.y + d * 0.88, c.z + d * 0.48),
          new THREE.Vector3(c.x, c.y + d * 0.14, c.z + d * 0.06)
        );
      } else if (presetId === 'porch') {
        flyTo(
          new THREE.Vector3(c.x + d * 0.82, c.y + d * 0.02, c.z - d * 0.72),
          new THREE.Vector3(c.x, c.y - d * 0.08, c.z - d * 0.25)
        );
      } else if (presetId === 'iso') {
        flyTo(
          new THREE.Vector3(c.x + d * 1.05, c.y + d * 0.58, c.z + d * 0.98),
          c
        );
      } else {
        flyTo(initialCamPos, initialTarget);
      }
    };

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        const emissiveMeshes = [];

        root.updateMatrixWorld(true);

        root.traverse((obj) => {
          if (!obj.isMesh) return;

          let localW = 1;
          let localH = 1;
          let localD = 1;
          if (obj.geometry) {
            obj.geometry.computeBoundingBox();
            const gb = obj.geometry.boundingBox;
            if (gb) {
              localW = (gb.max.x - gb.min.x) * Math.abs(obj.scale.x);
              localH = (gb.max.y - gb.min.y) * Math.abs(obj.scale.y);
              localD = (gb.max.z - gb.min.z) * Math.abs(obj.scale.z);
            }
          }

          let isEmissive = false;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          const updatedMats = mats.map((mat) => {
            if (!mat) return mat;

            if ('transmission' in mat && mat.transmission > 0) {
              mat.transmission = 0;
              mat.color.set('#5a6b82');
              mat.transparent = true;
              mat.opacity = 0.56;
              mat.roughness = 0.25;
              mat.needsUpdate = true;
            }

            if (mat.emissive && mat.emissive.getHex() !== 0) {
              mat.emissive.set('#ffb85c');
              mat.emissiveIntensity = 3.2;
              isEmissive = true;
            }

            if (BUSH_MATS.has(mat.name)) {
              const cloned = mat.clone();
              cloned.color.set(mat.name === 'Material.022' ? '#4b6138' : '#3e542e');
              cloned.roughness = 0.88;
              return cloned;
            }

            if (MISSING_COLOR_MATS.has(mat.name)) {
              const cloned = mat.clone();
              if (mat.name === 'Material.007') {
                const isThinWood = (localW < 0.14 || localD < 0.14) && localH >= 0.22;
                const isFlatTile = localH < 0.22 && (localW > 0.18 || localD > 0.18);

                if (isFlatTile) {
                  cloned.color.set(pickRoofTileHex(obj.name));
                  cloned.roughness = 0.9;
                } else if (isThinWood) {
                  cloned.color.set('#754829');
                  cloned.roughness = 0.85;
                } else {
                  cloned.color.set('#d8be98');
                  cloned.roughness = 0.85;
                }
              } else {
                cloned.color.set(pickRoofTileHex(obj.name));
                cloned.roughness = 0.9;
              }
              return cloned;
            }

            return mat;
          });

          obj.material = Array.isArray(obj.material) ? updatedMats : updatedMats[0];
          obj.castShadow = !isEmissive;
          obj.receiveShadow = !isEmissive;
          if (isEmissive) {
            emissiveMeshes.push(obj);
          }
        });

        scene.add(root);
        root.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        sceneCenter.copy(center);
        sceneMaxDim = Math.max(size.x, size.y, size.z) || 10;

        const activeAtm = ATMOSPHERE_PRESETS[atmosphereRef.current] || ATMOSPHERE_PRESETS.sunset;
        const maxDim = sceneMaxDim;
        const shadowExtent = maxDim * 0.9;
        sunsetSun.target.position.copy(center);
        scene.add(sunsetSun.target);
        sunsetSun.position.set(
          center.x + maxDim * activeAtm.sunOffset[0],
          center.y + maxDim * activeAtm.sunOffset[1],
          center.z + maxDim * activeAtm.sunOffset[2]
        );
        backRimLight.target.position.copy(center);
        scene.add(backRimLight.target);
        backRimLight.position.set(
          center.x - maxDim * 1.1,
          center.y + maxDim * 0.6,
          center.z + maxDim * 0.7
        );
        sunsetSun.shadow.camera.left = -shadowExtent;
        sunsetSun.shadow.camera.right = shadowExtent;
        sunsetSun.shadow.camera.top = shadowExtent;
        sunsetSun.shadow.camera.bottom = -shadowExtent;
        sunsetSun.shadow.camera.near = 1;
        sunsetSun.shadow.camera.far = maxDim * 4;
        sunsetSun.shadow.camera.updateProjectionMatrix();

        if (emissiveMeshes.length > 0) {
          glowTexture = createGlowTexture();
          emissiveMeshes.forEach((mesh) => {
            const mBox = new THREE.Box3().setFromObject(mesh);
            const mCenter = new THREE.Vector3();
            const mSize = new THREE.Vector3();
            mBox.getCenter(mCenter);
            mBox.getSize(mSize);

            const isStreetLamp = mCenter.z < -12;
            const isPorchLamp = !isStreetLamp && mCenter.z < -3;
            const lightPos = mCenter.clone();
            if (isStreetLamp) {
              lightPos.y -= 0.45;
            } else {
              lightPos.x += 0.35;
            }

            const baseIntensity = isStreetLamp ? 16 : isPorchLamp ? 15 : 8;
            const pointLight = new THREE.PointLight(
              0xffa244,
              baseIntensity * initAtm.lanternMult,
              isStreetLamp ? 10.5 : isPorchLamp ? 8.5 : 6.0,
              2
            );
            pointLight.position.copy(lightPos);
            if (isPorchLamp) {
              pointLight.castShadow = true;
              pointLight.shadow.mapSize.set(512, 512);
              pointLight.shadow.bias = -0.002;
              pointLight.shadow.normalBias = 0.04;
            }
            scene.add(pointLight);
            lanterns.push({ light: pointLight, baseIntensity });

            if (glowTexture) {
              const baseOpacity = isStreetLamp ? 0.36 : 0.24;
              const spriteMat = new THREE.SpriteMaterial({
                map: glowTexture,
                color: 0xffcc7a,
                transparent: true,
                opacity: Math.min(0.85, baseOpacity * initAtm.spriteMult),
                blending: THREE.AdditiveBlending,
                depthWrite: false,
              });
              const sprite = new THREE.Sprite(spriteMat);
              const haloScale = Math.max(mSize.length() * 1.8, 1.15);
              sprite.position.copy(mCenter);
              sprite.scale.set(haloScale, haloScale, 1);
              scene.add(sprite);
              glowSprites.push({ sprite, baseOpacity });
            }
          });
        }

        initialTarget.set(center.x, center.y, center.z);
        initialCamPos.set(
          center.x + maxDim * 1.44,
          center.y + maxDim * 0.24,
          center.z + maxDim * 0.24
        );

        camera.position.copy(initialCamPos);
        controls.target.copy(initialTarget);
        controls.minDistance = maxDim * 0.45;
        controls.maxDistance = maxDim * 3.0;
        controls.update();

        renderer.shadowMap.needsUpdate = true;
        setStatus('ready');
        requestRender(8);
      },
      (xhr) => {
        if (disposed || !xhr.total) return;
        setProgress(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
      },
      () => {
        if (!disposed) setStatus('error');
      }
    );

    const onResize = () => {
      if (disposed || !container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender(2);
    };

    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      disposed = true;
      resetFnRef.current = null;
      applyAtmosphereRef.current = null;
      applyPresetRef.current = null;
      setAutoRotateRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m && m.map && m.map !== glowTexture) m.map.dispose();
            if (m) m.dispose();
          });
        }
      });
      if (glowTexture) glowTexture.dispose();
      envRT.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [shouldLoad, modelUrl]);

  return (
    <div className="three-viewport" ref={mountRef} aria-label={title}>
      {status !== 'ready' && (
        <div className="three-overlay-state">
          {status === 'error' ? (
            <span>Could not load 3D model.</span>
          ) : (
            <>
              <div className="dv-spinner" />
              <span>
                {progress > 0 ? `Loading 3D scene (${progress}%)…` : 'Loading 3D scene…'}
              </span>
            </>
          )}
        </div>
      )}
      {status === 'ready' && (
        <div className="three-hint" aria-hidden="true">
          Drag 360° · Scroll to zoom
        </div>
      )}
    </div>
  );
}
