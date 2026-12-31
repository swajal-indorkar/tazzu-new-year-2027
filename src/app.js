import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* ============================================================================
   OPTION E — ROYAL ROSE-PEARL TRIAD (60-30-10)
   - Silk Rose-Pearl Blush:   #FBEFF1 (60% luminous daylight)
   - Imperial Velvet Burgundy: #1B0811 (30% midnight velvet & crisp ink)
   - Satin Rose-Gold:          #E0A2A6 (10% metallic jewelry, hairlines & CTAs)
   ============================================================================ */
const PALETTE = {
  silk: "#FBEFF1",
  velvet: "#1B0811",
  rosegold: "#E0A2A6"
};

function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
}

function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function mixRgb(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k)
  ];
}

function rgbCss(rgb) {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

const CONFIG = {
  herName: "Tazzu",
  firstTextDate: "2025-10-01",
  firstTextTime: "00:00:00",
  newYearDate: "2027-01-01",
  newYearTime: "00:00:00",
  timeZone: "Asia/Kolkata"
};

/*
  REELS VAULT — 9 latest videos loaded from Google Drive!
*/
const REELS_BASE = "reels/";
const REELS = [
  { id: "reel-01", title: "Blossom Sunset", caption: "Cherry blossom vibes", duration: "0:41", aspect: "9/16" },
  { id: "reel-02", title: "Cozy Library", caption: "Quiet little date", duration: "0:53", aspect: "9/16" },
  { id: "reel-03", title: "Aise", caption: "Soft evening glow", duration: "0:38", aspect: "9/16" },
  { id: "reel-04", title: "forever.ts", caption: "async want(you)", duration: "0:34", aspect: "9/16" },
  { id: "reel-05", title: "Albeli", caption: "Classic mood", duration: "0:28", aspect: "4/3" },
  { id: "reel-06", title: "Pookie Energy", caption: "Pure happiness", duration: "0:13", aspect: "4/3" },
  { id: "reel-07", title: "Apka Arma", caption: "Velvet night edit", duration: "0:46", aspect: "16/9" },
  { id: "reel-08", title: "Hearts", caption: "Rose & burgundy loop", duration: "0:21", aspect: "16/9" },
  { id: "reel-09", title: "Little Star", caption: "Soft pink sparkle", duration: "0:13", aspect: "16/9" }
].map((r) => ({
  ...r,
  src: `${REELS_BASE}${r.id}.mp4`,
  poster: `${REELS_BASE}${r.id}.jpg`
}));

const DEFAULT_WISHES = [
  { id: "w1", text: "Ab aur nayi reels banani hain aur yahin add karni hain", done: false },
  { id: "w2", text: "Thodi aur lambi baatein, bina jaldi soye", done: false },
  { id: "w3", text: "Gussa aaye toh baat karke suljhana hai, chup hoke nahi", done: false },
  { id: "w4", text: "Tumhari har chhoti khushi ko dil se celebrate karna hai", done: false },
  { id: "w5", text: "2027 ke end tak bhi aise hi haste rehna hai", done: false }
];

const FIRST_TEXT_EPOCH = Date.parse("2025-10-01T00:00:00+05:30");
const NEW_YEAR_EPOCH = Date.parse("2027-01-01T00:00:00+05:30");
const hasTemporal = typeof globalThis.Temporal !== "undefined";
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let motionPaused = prefersReducedMotion;
let previewMidnight = false;
let midnightBurstDone = false;
let chimeEnabled = false;
let audioCtx = null;
let chimeTimer = null;
let chimeStep = 0;

function calcIstDays() {
  const effNow = previewMidnight ? Math.max(Date.now(), NEW_YEAR_EPOCH) : Date.now();
  return String(Math.max(0, Math.floor((effNow - FIRST_TEXT_EPOCH) / 86400000)));
}

/* ============================================================================
   1. OPTIONAL SOFT MUSIC-BOX CHIME (Off by default)
   ============================================================================ */
const CHIME_NOTES = [293.66, 369.99, 440.0, 554.37, 587.33, 440.0, 369.99, 329.63];

function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
}

function playSoftNote(freq, duration = 1.6, volume = 0.032) {
  if (!chimeEnabled) return;
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.06);
}

/* ============================================================================
   2. PHASE-AWARE ROSE-GOLD FOIL & SILK PETAL SHOWER
   ============================================================================ */
const confettiCanvas = document.getElementById("confetti-canvas");
const cCtx = confettiCanvas.getContext("2d");
let particles = [];
let confettiRaf = null;
let cW = 0;
let cH = 0;

function resizeConfetti() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cW = window.innerWidth;
  cH = window.innerHeight;
  confettiCanvas.width = Math.floor(cW * dpr);
  confettiCanvas.height = Math.floor(cH * dpr);
  confettiCanvas.style.width = `${cW}px`;
  confettiCanvas.style.height = `${cH}px`;
  cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawPetalOrFoil(ctx, p) {
  ctx.beginPath();
  if (p.shape === "spark") {
    const r = p.size * 1.15;
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.quadraticCurveTo(0, 0, 0, r);
    ctx.quadraticCurveTo(0, 0, -r, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.ellipse(0, 0, p.size * 1.35, p.size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function fireFoil(originX = cW * 0.5, originY = cH * 0.42, count = 42, spreadWide = false) {
  const isDay = document.body.classList.contains("is-day");
  const colors = isDay
    ? [PALETTE.velvet, PALETTE.rosegold, PALETTE.velvet, PALETTE.silk]
    : [PALETTE.rosegold, PALETTE.silk, PALETTE.rosegold, PALETTE.silk];

  for (let i = 0; i < count; i++) {
    const angle = spreadWide
      ? Math.random() * Math.PI * 2
      : -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
    const speed = spreadWide
      ? 4.2 + Math.random() * 10.5
      : 3.4 + Math.random() * 8.6;
    particles.push({
      x: originX + (spreadWide ? (Math.random() - 0.5) * cW * 0.55 : (Math.random() - 0.5) * 48),
      y: originY + (spreadWide ? (Math.random() - 0.5) * cH * 0.25 : 0),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (spreadWide ? 3.5 : 2.6),
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.19,
      size: 5 + Math.random() * 7,
      color: colors[i % colors.length],
      shape: i % 3 === 0 ? "spark" : "foil",
      life: 1,
      decay: 0.0065 + Math.random() * 0.006
    });
  }
  if (!confettiRaf) stepFoil();
}

function stepFoil() {
  cCtx.clearRect(0, 0, cW, cH);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx + Math.sin(p.life * 10 + i) * 0.42;
    p.y += p.vy;
    p.vy += 0.16;
    p.vx *= 0.986;
    p.rot += p.vRot;
    p.life -= p.decay;
    if (p.life <= 0 || p.y > cH + 40) {
      particles.splice(i, 1);
      continue;
    }
    cCtx.save();
    cCtx.translate(p.x, p.y);
    cCtx.rotate(p.rot);
    cCtx.globalAlpha = Math.max(0, Math.min(1, p.life));
    cCtx.fillStyle = p.color;
    drawPetalOrFoil(cCtx, p);
    cCtx.restore();
  }
  if (particles.length > 0) {
    confettiRaf = requestAnimationFrame(stepFoil);
  } else {
    confettiRaf = null;
    cCtx.clearRect(0, 0, cW, cH);
  }
}

function fireButtonFeedback(btn, successText, foilCount = 26, spreadWide = false) {
  if (!btn) return;
  const r = btn.getBoundingClientRect();
  fireFoil(
    spreadWide ? cW * 0.5 : r.left + r.width / 2,
    spreadWide ? cH * 0.32 : r.top + r.height / 2,
    foilCount,
    spreadWide
  );
  playSoftNote(CHIME_NOTES[Math.floor(Math.random() * CHIME_NOTES.length)], 0.9, 0.025);

  if (successText) {
    const lbl = btn.querySelector(".btn-text");
    if (lbl) {
      if (!btn.dataset.origText) btn.dataset.origText = lbl.textContent;
      lbl.textContent = successText;
      btn.classList.add("is-success");
      clearTimeout(btn._successTimer);
      btn._successTimer = setTimeout(() => {
        lbl.textContent = btn.dataset.origText;
        btn.classList.remove("is-success");
      }, 1600);
    }
  }
}

/* ============================================================================
   3. ROYAL THREE.JS r188 3D HERO SCENE
      - High-contrast ribbon softbox PMREM reflections (full disposal!)
      - Smoked velvet-rose crystal slabs + machined hollow rose-gold bezels
      - Pure-alpha etched engraving redrawn after document.fonts.ready + live days
      - 2 wide peripheral armillary rings (zero slashing over hero headline!)
      - Exact heroFade scroll disappearance + loop sleep below hero
      - Frustum-locked responsive bounds + WebGL context loss CSS fallback
   ============================================================================ */
let threeApi = null;

function createStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(PALETTE.velvet);
  const disposables = [];

  const addRibbon = (w, h, pos, hex, mult) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const col = new THREE.Color(hex).multiplyScalar(mult);
    const mat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    disposables.push(geo, mat);
  };

  addRibbon(18, 1.8, [0, 7, 3], PALETTE.silk, 3.2);
  addRibbon(14, 1.4, [-8, 2, -3], PALETTE.rosegold, 4.2);
  addRibbon(10, 2.0, [8, 0.5, 4], PALETTE.silk, 2.4);
  addRibbon(12, 1.2, [0, -6, -2], PALETTE.rosegold, 2.0);

  const envTex = pmrem.fromScene(envScene, 0.015).texture;
  disposables.forEach((d) => d.dispose());
  pmrem.dispose();
  return envTex;
}

function createCrystalRoughMap() {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "rgb(20,20,20)";
  ctx.fillRect(0, 0, 256, 256);
  let seed = 1012025;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 3600; i++) {
    const v = Math.floor(14 + rand() * 26);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rand() * 256, rand() * 256, 2, 1);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function createSoftHaloTexture() {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext("2d");
  const grad = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
  grad.addColorStop(0.0, rgba(PALETTE.rosegold, 0.44));
  grad.addColorStop(0.32, rgba(PALETTE.rosegold, 0.16));
  grad.addColorStop(0.68, rgba(PALETTE.silk, 0.04));
  grad.addColorStop(1.0, rgba(PALETTE.silk, 0.0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSparkleTexture() {
  const cv = document.createElement("canvas");
  cv.width = 64;
  cv.height = 64;
  const ctx = cv.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0.0, rgba(PALETTE.silk, 1.0));
  g.addColorStop(0.24, rgba(PALETTE.rosegold, 0.68));
  g.addColorStop(1.0, rgba(PALETTE.rosegold, 0.0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);

  ctx.fillStyle = rgba(PALETTE.silk, 0.92);
  ctx.beginPath();
  ctx.moveTo(32, 8);
  ctx.quadraticCurveTo(32, 32, 56, 32);
  ctx.quadraticCurveTo(32, 32, 32, 56);
  ctx.quadraticCurveTo(32, 32, 8, 32);
  ctx.quadraticCurveTo(32, 32, 32, 8);
  ctx.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawEtchCanvas(canvas, topNumeral, bottomCaption) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 512, 720);

  // Pure alpha engraving (no milky fill!) so smoked crystal clearcoat shines through
  ctx.strokeStyle = rgba(PALETTE.rosegold, 0.52);
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 464, 672);

  // Delicate 4-point star crest
  ctx.strokeStyle = rgba(PALETTE.silk, 0.78);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(256, 120);
  ctx.lineTo(263, 145);
  ctx.lineTo(288, 152);
  ctx.lineTo(263, 159);
  ctx.lineTo(256, 184);
  ctx.lineTo(249, 159);
  ctx.lineTo(224, 152);
  ctx.lineTo(249, 145);
  ctx.closePath();
  ctx.stroke();

  // Auto-clamped numeral/wordmark
  let fontSize = 92;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = rgba(PALETTE.silk, 0.94);
  const useSansForDigits = /^\d+$/.test(topNumeral.trim());
  while (fontSize > 48) {
    ctx.font = useSansForDigits
      ? `600 ${fontSize}px "Plus Jakarta Sans", -apple-system, sans-serif`
      : `600 ${fontSize}px "Cormorant Garamond", "Iowan Old Style", Georgia, serif`;
    if (ctx.measureText(topNumeral).width <= 408) break;
    fontSize -= 4;
  }
  ctx.fillText(topNumeral, 256, 356);

  // Hairline rule
  ctx.fillStyle = rgba(PALETTE.rosegold, 0.74);
  ctx.fillRect(216, 424, 80, 2);

  // Clear uppercase caption
  if ("letterSpacing" in ctx) ctx.letterSpacing = "2px";
  ctx.fillStyle = rgba(PALETTE.silk, 0.86);
  ctx.font = `600 24px "Plus Jakarta Sans", -apple-system, sans-serif`;
  ctx.fillText(bottomCaption.toUpperCase(), 256, 476);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

function createRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function frustumAtZ(cam, z) {
  const dist = Math.abs(cam.position.z - z);
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov * 0.5)) * dist;
  return { w: h * cam.aspect, h };
}

function initThreeRoyalScene() {
  const canvas = document.getElementById("hero-webgl");
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance"
    });
  } catch (err) {
    canvas.hidden = true;
    document.body.classList.add("no-webgl");
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  const envTex = createStudioEnv(renderer);
  scene.environment = envTex;
  scene.environmentIntensity = 1.35;

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 9.2);

  // High-contrast 3-point royal lighting rig
  const keyLight = new THREE.DirectionalLight(PALETTE.silk, 3.2);
  keyLight.position.set(5, 6, 7);
  scene.add(keyLight);

  const hemi = new THREE.HemisphereLight(PALETTE.silk, PALETTE.velvet, 0.3);
  scene.add(hemi);

  const rimLight = new THREE.DirectionalLight(PALETTE.rosegold, 4.5);
  rimLight.position.set(-6, 3, -4);
  scene.add(rimLight);

  // Soft volumetric horizon glow
  const haloTex = createSoftHaloTexture();
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false
  });
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(12, 12, 1);
  haloSprite.position.set(0, -0.8, -5.8);
  scene.add(haloSprite);

  // 2 wide peripheral Cartier Rose-Gold rings (dropped crossing 3rd ring!)
  const ringMat = new THREE.MeshStandardMaterial({
    color: PALETTE.rosegold,
    metalness: 0.88,
    roughness: 0.18,
    transparent: true,
    opacity: 0.42
  });
  const ringGroup = new THREE.Group();
  const ringGeoA = new THREE.TorusGeometry(3.9, 0.009, 16, 160);
  const ringA = new THREE.Mesh(ringGeoA, ringMat);
  ringA.rotation.set(0.22, -0.32, 0.08);
  ringGroup.add(ringA);

  const ringGeoB = new THREE.TorusGeometry(4.55, 0.0065, 16, 160);
  const ringB = new THREE.Mesh(ringGeoB, ringMat);
  ringB.rotation.set(-0.18, 0.28, -0.1);
  ringGroup.add(ringB);

  ringGroup.position.set(0, 0.1, -3.4);
  scene.add(ringGroup);

  // 3-part smoked crystal plaque + machined chamfered rose-gold bezel
  const roughMap = createCrystalRoughMap();
  const slabShape = createRoundedRectShape(1.65, 2.32, 0.14);
  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSegments: 6,
    steps: 1,
    bevelSize: 0.032,
    bevelThickness: 0.034
  });
  slabGeo.center();

  const outerBezel = createRoundedRectShape(1.72, 2.39, 0.16);
  outerBezel.holes.push(createRoundedRectShape(1.62, 2.29, 0.12));
  const bezelGeo = new THREE.ExtrudeGeometry(outerBezel, {
    depth: 0.092,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.014,
    bevelThickness: 0.014
  });
  bezelGeo.center();

  const planeGeo = new THREE.PlaneGeometry(1.62, 2.28);
  const smokedColor = new THREE.Color(PALETTE.velvet).lerp(new THREE.Color(PALETTE.rosegold), 0.16);

  let currentDaysLabel = calcIstDays();
  const plaqueDefs = [
    { id: "first", num: "I · X", cap: "01 Oct 2025", depth: 1.0, phase: 0.4, rot: [0.05, 0.34, -0.05] },
    { id: "year", num: "MMXXVII", cap: "For Tazzu", depth: 1.15, phase: 1.8, rot: [-0.04, -0.34, 0.05] },
    { id: "days", num: currentDaysLabel, cap: "Days Together", depth: 0.85, phase: 3.1, rot: [-0.06, 0.25, 0.04] },
    { id: "eve", num: "31 · XII", cap: "Our 2027", depth: 0.9, phase: 4.5, rot: [0.05, -0.26, -0.04] }
  ];

  const etchResources = [];
  const plaqueMaterials = [];

  const plaques = plaqueDefs.map((spec) => {
    const g = new THREE.Group();

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: smokedColor,
      metalness: 0.08,
      roughness: 1.0,
      roughnessMap: roughMap,
      ior: 1.52,
      reflectivity: 0.95,
      specularIntensity: 1.0,
      specularColor: new THREE.Color(PALETTE.silk),
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      sheen: 0.0,
      iridescence: 0.0,
      transparent: true,
      opacity: 0.62,
      depthWrite: true
    });
    g.add(new THREE.Mesh(slabGeo, glassMat));

    const bezelMat = new THREE.MeshStandardMaterial({
      color: PALETTE.rosegold,
      metalness: 0.88,
      roughness: 0.18,
      transparent: true,
      opacity: 0.92
    });
    g.add(new THREE.Mesh(bezelGeo, bezelMat));

    const etchCanvas = document.createElement("canvas");
    etchCanvas.width = 512;
    etchCanvas.height = 720;
    drawEtchCanvas(etchCanvas, spec.num, spec.cap);

    const etchTex = new THREE.CanvasTexture(etchCanvas);
    etchTex.colorSpace = THREE.SRGBColorSpace;
    etchTex.anisotropy = 4;

    const etchMat = new THREE.MeshBasicMaterial({
      map: etchTex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false
    });

    const front = new THREE.Mesh(planeGeo, etchMat);
    front.position.z = 0.078;
    g.add(front);

    const back = new THREE.Mesh(planeGeo, etchMat);
    back.position.z = -0.078;
    back.rotation.y = Math.PI;
    g.add(back);

    etchResources.push({ canvas: etchCanvas, tex: etchTex, spec });
    plaqueMaterials.push(glassMat, bezelMat, etchMat);

    g.userData = {
      id: spec.id,
      basePos: new THREE.Vector3(0, 0, -0.8),
      baseRot: new THREE.Euler(...spec.rot),
      depth: spec.depth,
      phase: spec.phase,
      glassMat,
      bezelMat,
      etchMat,
      etchCanvas,
      etchTex,
      spec,
      visibleTier: true
    };
    scene.add(g);
    return g;
  });

  // Fine starlight sparkles strictly behind hero plaques
  const starCount = 96;
  const starPos = new Float32Array(starCount * 3);
  let seed = 1012026;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (rand() - 0.5) * 18;
    starPos[i * 3 + 1] = (rand() - 0.5) * 10;
    starPos[i * 3 + 2] = -9.5 + rand() * 7.2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starTex = createSparkleTexture();
  const starMat = new THREE.PointsMaterial({
    map: starTex,
    size: 0.14,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Redraw etched textures once real embedded fonts finish loading
  const redrawAllPlaques = () => {
    etchResources.forEach((r) => {
      drawEtchCanvas(r.canvas, r.spec.num, r.spec.cap);
      r.tex.needsUpdate = true;
    });
    dirty = true;
  };

  if (document.fonts && document.fonts.ready) {
    Promise.allSettled([
      document.fonts.load('600 92px "Cormorant Garamond"'),
      document.fonts.load('600 24px "Plus Jakarta Sans"')
    ])
      .then(() => document.fonts.ready)
      .then(redrawAllPlaques);
  }

  function updateDaysPlaque(nextDays) {
    if (nextDays === currentDaysLabel) return;
    currentDaysLabel = nextDays;
    const entry = etchResources.find((r) => r.spec.id === "days");
    if (entry) {
      entry.spec.num = nextDays;
      drawEtchCanvas(entry.canvas, nextDays, entry.spec.cap);
      entry.tex.needsUpdate = true;
      dirty = true;
    }
  }

  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  const scrollState = { progress: 0 };
  const viewport = { w: window.innerWidth, h: window.innerHeight, tier: "desktop" };
  let startT = performance.now();
  let lastNow = startT;
  let lastPointerMs = startT;
  let lastHeroFade = 1;
  let dirty = true;
  let renderCalls = 0;
  let disposed = false;

  const onPointerMove = (e) => {
    pointer.tx = (e.clientX / Math.max(1, viewport.w)) * 2 - 1;
    pointer.ty = -(e.clientY / Math.max(1, viewport.h)) * 2 + 1;
    lastPointerMs = performance.now();
    dirty = true;
  };
  const onPointerLeave = () => {
    pointer.tx = 0;
    pointer.ty = 0;
    dirty = true;
  };

  function handleResize() {
    viewport.w = window.innerWidth;
    viewport.h = window.innerHeight;
    viewport.tier = viewport.w >= 1024 ? "desktop" : viewport.w >= 640 ? "tablet" : "phone";

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(viewport.w, viewport.h, false);
    camera.aspect = viewport.w / Math.max(1, viewport.h);
    camera.position.z = viewport.tier === "desktop" ? 9.2 : viewport.tier === "tablet" ? 10.2 : 11.4;
    camera.fov = viewport.tier === "phone" ? 44 : 40;
    camera.updateProjectionMatrix();

    const fBack = frustumAtZ(camera, -0.8);
    if (viewport.tier === "desktop") {
      const s = Math.max(0.76, Math.min(1.0, fBack.w / 13.8));
      const upX = Math.min(4.95, fBack.w * 0.375);
      const loX = Math.min(4.5, fBack.w * 0.335);
      plaques[0].userData.basePos.set(-upX, fBack.h * 0.16, -0.8);
      plaques[1].userData.basePos.set(upX, fBack.h * 0.18, -0.8);
      plaques[2].userData.basePos.set(-loX, -fBack.h * 0.25, -0.5);
      plaques[3].userData.basePos.set(loX, -fBack.h * 0.23, -0.5);
      plaques.forEach((p) => { p.scale.setScalar(s); p.userData.visibleTier = true; });
      ringGroup.scale.setScalar(1.0);
      ringGroup.position.set(0, 0.1, -3.4);
      starMat.size = 0.14;
    } else if (viewport.tier === "tablet") {
      plaques[0].userData.basePos.set(-fBack.w * 0.35, fBack.h * 0.26, -0.8);
      plaques[1].userData.basePos.set(fBack.w * 0.35, fBack.h * 0.26, -0.8);
      plaques[0].scale.setScalar(0.62);
      plaques[1].scale.setScalar(0.62);
      plaques[0].userData.visibleTier = true;
      plaques[1].userData.visibleTier = true;
      plaques[2].userData.visibleTier = false;
      plaques[3].userData.visibleTier = false;
      ringGroup.scale.setScalar(0.78);
      ringGroup.position.set(0, 0.2, -3.4);
      starMat.size = 0.12;
    } else {
      // Phone: clean top & bottom poster plaques inside frustum bounds (zero clipping!)
      plaques[0].userData.basePos.set(-fBack.w * 0.24, fBack.h * 0.32, -0.8);
      plaques[1].userData.basePos.set(fBack.w * 0.24, -fBack.h * 0.33, -0.8);
      plaques[0].userData.baseRot.set(0.04, 0.22, -0.04);
      plaques[1].userData.baseRot.set(-0.04, -0.22, 0.04);
      plaques[0].scale.setScalar(0.42);
      plaques[1].scale.setScalar(0.42);
      plaques[0].userData.visibleTier = true;
      plaques[1].userData.visibleTier = true;
      plaques[2].userData.visibleTier = false;
      plaques[3].userData.visibleTier = false;
      ringGroup.scale.setScalar(0.46);
      ringGroup.position.set(0, 2.55, -3.6);
      starMat.size = 0.1;
    }
    dirty = true;
  }

  const onVisChange = () => { dirty = true; };
  const onContextLost = (e) => {
    e.preventDefault();
    canvas.hidden = true;
    document.body.classList.add("no-webgl");
  };
  const onContextRestored = () => {
    canvas.hidden = false;
    document.body.classList.remove("no-webgl");
    dirty = true;
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave);
  window.addEventListener("resize", handleResize);
  document.addEventListener("visibilitychange", onVisChange);
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  handleResize();

  function renderFrame() {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
    lastNow = now;
    const t = motionPaused ? 0 : (now - startT) * 0.001;
    const p = scrollState.progress;

    // Exact scroll fade-out: completely gone by p=0.30 (zero bleed on Reels/Notes!)
    const heroFade = 1 - smoothstep(0.08, 0.30, p);
    lastHeroFade = heroFade;
    canvas.style.opacity = heroFade.toFixed(3);
    canvas.style.visibility = heroFade <= 0.004 ? "hidden" : "visible";

    if (document.hidden || heroFade <= 0.001) return;

    const idle = now - lastPointerMs > 2400 && !motionPaused;
    const tx = idle ? Math.sin(t * 0.35) * 0.2 : pointer.tx;
    const ty = idle ? Math.cos(t * 0.28) * 0.14 : pointer.ty;
    const damp = motionPaused ? 1 : 1 - Math.exp(-5.5 * dt);
    pointer.x += (tx - pointer.x) * damp;
    pointer.y += (ty - pointer.y) * damp;

    if (motionPaused && !dirty && Math.abs(pointer.x - tx) < 0.002 && Math.abs(pointer.y - ty) < 0.002) {
      return;
    }

    const pMult = viewport.tier === "phone" ? 0.32 : 1.0;
    camera.position.x = pointer.x * 0.32 * pMult;
    camera.position.y = pointer.y * 0.18 * pMult;
    camera.lookAt(0, 0, -1);

    // Subtle peripheral ring drift
    const ringBaseOp = viewport.tier === "phone" ? 0.22 : 0.42;
    ringMat.opacity = ringBaseOp * heroFade;
    ringA.rotation.z = 0.08 + t * 0.035 + p * 0.4;
    ringB.rotation.z = -0.1 - t * 0.028;
    ringGroup.rotation.y = pointer.x * 0.14 * pMult;
    ringGroup.rotation.x = -pointer.y * 0.09 * pMult;

    haloMat.opacity = 0.62 * heroFade;
    haloSprite.position.y = -0.8 + p * 3.0;

    const spread = Math.min(1, p * 2.6);
    plaques.forEach((g) => {
      const { basePos, baseRot, depth, phase, glassMat, bezelMat, etchMat, visibleTier } = g.userData;
      if (!visibleTier) { g.visible = false; return; }
      g.visible = true;

      const driftY = Math.cos(t * 0.42 + phase) * 0.12 * pMult;
      const driftX = Math.sin(t * 0.34 + phase) * 0.08 * pMult;
      g.position.x = basePos.x + Math.sign(basePos.x) * spread * 1.9 + pointer.x * 0.36 * depth * pMult + driftX;
      g.position.y = basePos.y + spread * 0.8 + pointer.y * 0.24 * depth * pMult + driftY;
      g.position.z = basePos.z - spread * 1.6;

      g.rotation.y = baseRot.y + pointer.x * 0.3 * depth * pMult;
      g.rotation.x = baseRot.x - pointer.y * 0.2 * depth * pMult;
      g.rotation.z = baseRot.z + Math.sin(t * 0.3 + phase) * 0.015;

      glassMat.opacity = 0.62 * heroFade;
      bezelMat.opacity = 0.92 * heroFade;
      etchMat.opacity = 0.94 * heroFade;
    });

    stars.rotation.y = t * 0.016 + pointer.x * 0.04 * pMult;
    starMat.opacity = (viewport.tier === "phone" ? 0.34 : 0.54) * heroFade;

    renderer.render(scene, camera);
    renderCalls += 1;
    dirty = false;
  }

  let rafId = null;
  const loop = () => {
    if (disposed) return;
    renderFrame();
    rafId = requestAnimationFrame(loop);
  };
  loop();

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerleave", onPointerLeave);
    window.removeEventListener("resize", handleResize);
    document.removeEventListener("visibilitychange", onVisChange);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);

    envTex.dispose();
    haloTex.dispose();
    starTex.dispose();
    roughMap.dispose();
    etchResources.forEach((r) => r.tex.dispose());
    [slabGeo, bezelGeo, planeGeo, ringGeoA, ringGeoB, starGeo].forEach((geo) => geo.dispose());
    [haloMat, ringMat, starMat, ...plaqueMaterials].forEach((mat) => mat.dispose());
    renderer.dispose();
  }
  window.addEventListener("pagehide", dispose);

  window.__tazzuRoyal = {
    scrollState,
    updateDaysPlaque,
    markDirty: () => { dirty = true; },
    dispose,
    getDebugState: () => ({
      heroFade: Number(lastHeroFade.toFixed(3)),
      canvasVisibility: canvas.style.visibility,
      tier: viewport.tier,
      daysPlaque: currentDaysLabel,
      renderCalls
    })
  };

  return {
    scrollState,
    updateDaysPlaque,
    markDirty: () => { dirty = true; },
    dispose
  };
}

/* ============================================================================
   4. GSAP SCROLLTRIGGER — 3-STOP ROYAL NIGHT -> ROSE-DUSK -> SILK DAY
      (Eliminates muddy grey mid-transition!)
   ============================================================================ */
function initScrollTrigger(sceneApi) {
  const rgbVelvet = hexToRgb(PALETTE.velvet);
  const rgbRoseGold = hexToRgb(PALETTE.rosegold);
  const rgbSilk = hexToRgb(PALETTE.silk);
  // Warm velvet rose-plum midstop (zero grey mud!)
  const rgbRoseDusk = mixRgb(rgbVelvet, rgbRoseGold, 0.36);
  const phaseLabel = document.getElementById("sky-phase-label");

  const applyProgress = (rawP) => {
    const p = Math.max(0, Math.min(1, rawP));
    if (sceneApi) {
      sceneApi.scrollState.progress = p;
      sceneApi.markDirty();
    }

    let bg;
    let isDay = false;
    if (p <= 0.14) {
      bg = rgbVelvet;
    } else if (p <= 0.32) {
      const k = smoothstep(0.14, 0.32, p);
      bg = mixRgb(rgbVelvet, rgbRoseDusk, k);
    } else if (p <= 0.50) {
      const k = smoothstep(0.32, 0.50, p);
      bg = mixRgb(rgbRoseDusk, rgbSilk, k);
      isDay = k >= 0.42;
    } else {
      bg = rgbSilk;
      isDay = true;
    }

    document.documentElement.style.setProperty("--scene-bg", rgbCss(bg));
    document.body.classList.toggle("is-day", isDay);

    if (phaseLabel) {
      if (p < 0.2) phaseLabel.textContent = "Midnight · 01 Oct 2025";
      else if (p < 0.44) phaseLabel.textContent = "Rose Dusk · 2026";
      else phaseLabel.textContent = "Silk Day · 2027";
    }
  };

  applyProgress(0);

  if (!prefersReducedMotion) {
    ScrollTrigger.create({
      trigger: "#story-root",
      start: "top top",
      end: "bottom bottom",
      scrub: 0.65,
      onUpdate: (self) => applyProgress(self.progress)
    });

    // Subtle reveal with clearProps so grids (Reels Vault!) never sit misaligned
    gsap.utils.toArray(".royal-reveal").forEach((el) => {
      gsap.fromTo(
        el,
        { y: 20, opacity: 0.92 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 90%",
            once: true
          }
        }
      );
    });
  } else {
    window.addEventListener("scroll", () => {
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      applyProgress(window.scrollY / maxS);
    }, { passive: true });
  }
}

/* ============================================================================
   5. LIVE IST COUNTDOWN & ELAPSED CLOCK (1 Oct 2025 -> 2027)
   ============================================================================ */
const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, "0");

const clockEls = {
  caption: document.getElementById("countdown-caption"),
  grid: document.getElementById("countdown-grid"),
  days: document.getElementById("cd-days"),
  hours: document.getElementById("cd-hours"),
  mins: document.getElementById("cd-mins"),
  secs: document.getElementById("cd-secs"),
  banner: document.getElementById("midnight-banner"),
  previewBtn: document.getElementById("preview-midnight-btn"),
  totalDays: document.getElementById("total-days-el"),
  breakdown: document.getElementById("elapsed-breakdown"),
  totalHours: document.getElementById("elapsed-hours"),
  totalMins: document.getElementById("elapsed-minutes"),
  totalSecs: document.getElementById("elapsed-seconds")
};

function calcSpanFallback(startMs, nowMs) {
  const IST = 5.5 * 3600 * 1000;
  const s = new Date(startMs + IST);
  const n = new Date(nowMs + IST);
  let years = n.getUTCFullYear() - s.getUTCFullYear();
  let months = n.getUTCMonth() - s.getUTCMonth();
  let days = n.getUTCDate() - s.getUTCDate();
  if (days < 0) {
    months -= 1;
    days += new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), 0)).getUTCDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

function updateClocks() {
  const nowEpoch = Date.now();
  const diffMs = NEW_YEAR_EPOCH - nowEpoch;
  const isMidnight = previewMidnight || diffMs <= 0;

  if (isMidnight) {
    clockEls.grid.hidden = true;
    clockEls.caption.textContent = previewMidnight ? "Midnight preview · 2027" : "Naya saal aa gaya";
    clockEls.banner.classList.add("is-active");
    if (!midnightBurstDone) {
      midnightBurstDone = true;
      fireFoil(window.innerWidth * 0.5, window.innerHeight * 0.34, 68, true);
    }
  } else {
    clockEls.grid.hidden = false;
    clockEls.caption.textContent = "2027 aane me bas itna waqt";
    clockEls.banner.classList.remove("is-active");

    if (hasTemporal) {
      const nowZ = Temporal.Now.zonedDateTimeISO(CONFIG.timeZone);
      const tgtZ = Temporal.PlainDate.from(CONFIG.newYearDate)
        .toPlainDateTime(CONFIG.newYearTime)
        .toZonedDateTime(CONFIG.timeZone);
      const rem = nowZ.until(tgtZ, { largestUnit: "day", smallestUnit: "second" });
      clockEls.days.textContent = pad2(rem.days);
      clockEls.hours.textContent = pad2(rem.hours);
      clockEls.mins.textContent = pad2(rem.minutes);
      clockEls.secs.textContent = pad2(rem.seconds);
    } else {
      const s = Math.floor(diffMs / 1000);
      clockEls.days.textContent = pad2(s / 86400);
      clockEls.hours.textContent = pad2((s % 86400) / 3600);
      clockEls.mins.textContent = pad2((s % 3600) / 60);
      clockEls.secs.textContent = pad2(s % 60);
    }
  }

  const effNow = previewMidnight ? Math.max(nowEpoch, NEW_YEAR_EPOCH) : nowEpoch;
  const elapsed = Math.max(0, effNow - FIRST_TEXT_EPOCH);
  const daysNum = String(Math.floor(elapsed / 86400000));
  clockEls.totalDays.textContent = Number(daysNum).toLocaleString("en-IN");
  clockEls.totalHours.textContent = Math.floor(elapsed / 3600000).toLocaleString("en-IN");
  clockEls.totalMins.textContent = Math.floor(elapsed / 60000).toLocaleString("en-IN");
  clockEls.totalSecs.textContent = Math.floor(elapsed / 1000).toLocaleString("en-IN");

  if (threeApi) threeApi.updateDaysPlaque(daysNum);

  const span = (hasTemporal && !previewMidnight)
    ? (() => {
        const nowZ = Temporal.Now.zonedDateTimeISO(CONFIG.timeZone);
        const startZ = Temporal.PlainDate.from(CONFIG.firstTextDate)
          .toPlainDateTime(CONFIG.firstTextTime)
          .toZonedDateTime(CONFIG.timeZone);
        const d = nowZ.since(startZ, { largestUnit: "year", smallestUnit: "day" });
        return { years: d.years, months: d.months, days: d.days };
      })()
    : calcSpanFallback(FIRST_TEXT_EPOCH, effNow);

  clockEls.breakdown.textContent =
    typeof Intl.DurationFormat === "function"
      ? new Intl.DurationFormat("en", { style: "short" }).format(span)
      : `${span.years}y ${span.months}m ${span.days}d`;
}

/* ============================================================================
   6. REELS VAULT + DEDICATED INSTAGRAM-STYLE FULL-SCREEN REELS FEED
   ============================================================================ */
let reelsFeedApi = null;

function initReelsFeed() {
  const feedEl = document.getElementById("reels-feed");
  const scroller = document.getElementById("reels-scroller");
  const closeBtn = document.getElementById("reels-feed-close");
  const counterEl = document.getElementById("reels-feed-counter");
  const navBtn = document.getElementById("nav-reels-btn");
  const mobileBtn = document.getElementById("mobile-reels-btn");
  if (!feedEl || !scroller || REELS.length === 0) return null;

  const LIKE_KEY = "tazzu_reels_likes_v1";
  let likes = {};
  try { likes = JSON.parse(localStorage.getItem(LIKE_KEY) || "{}") || {}; } catch (_) {}
  const saveLikes = () => {
    try { localStorage.setItem(LIKE_KEY, JSON.stringify(likes)); } catch (_) {}
  };

  let isOpen = false;
  let globalMuted = false;
  let activeIdx = 0;
  let observer = null;
  let built = false;

  const slides = [];
  const videos = [];

  const updateMuteIcons = () => {
    scroller.querySelectorAll("[data-role='mute-btn']").forEach((btn) => {
      const wave = btn.querySelector("[data-role='sound-on']");
      const cross = btn.querySelector("[data-role='sound-off']");
      if (wave) wave.style.display = globalMuted ? "none" : "block";
      if (cross) cross.style.display = globalMuted ? "block" : "none";
      btn.setAttribute("aria-label", globalMuted ? "Unmute reels" : "Mute reels");
      const lbl = btn.parentElement.querySelector(".rf-action-lbl");
      if (lbl) lbl.textContent = globalMuted ? "Muted" : "Sound";
    });
    scroller.querySelectorAll(".rf-sound-chip").forEach((chip) => {
      chip.hidden = !globalMuted;
    });
  };

  const syncLikesUI = () => {
    slides.forEach((slide, i) => {
      const liked = Boolean(likes[REELS[i].id]);
      const likeBtn = slide.querySelector("[data-role='like-btn']");
      const likeLbl = slide.querySelector("[data-role='like-lbl']");
      if (likeBtn) {
        likeBtn.classList.toggle("is-liked", liked);
        likeBtn.setAttribute("aria-pressed", String(liked));
      }
      if (likeLbl) likeLbl.textContent = liked ? "Liked" : "Like";
    });
  };

  const toggleLike = (idx, forceLike = false) => {
    const reel = REELS[idx];
    const next = forceLike ? true : !likes[reel.id];
    likes[reel.id] = next;
    saveLikes();
    syncLikesUI();
    if (next) {
      const heartFx = slides[idx].querySelector("[data-role='heart-fx']");
      if (heartFx) {
        heartFx.classList.add("is-show");
        clearTimeout(heartFx._t);
        heartFx._t = setTimeout(() => heartFx.classList.remove("is-show"), 560);
      }
      fireFoil(window.innerWidth * 0.5, window.innerHeight * 0.45, 22);
    }
  };

  const playSlide = (idx) => {
    activeIdx = idx;
    counterEl.textContent = `${idx + 1} / ${REELS.length}`;

    videos.forEach((vid, i) => {
      if (i === idx && isOpen) {
        vid.preload = "auto";
        vid.muted = globalMuted;
        const p = vid.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            // Browser blocked unmuted autoplay -> fall back cleanly to muted + show Tap for sound chip
            globalMuted = true;
            vid.muted = true;
            updateMuteIcons();
            vid.play().catch(() => {});
          });
        }
      } else {
        vid.pause();
        if (Math.abs(i - idx) === 1 && isOpen) vid.preload = "metadata";
      }
    });
  };

  const scrollToSlide = (idx) => {
    const clamped = Math.max(0, Math.min(REELS.length - 1, idx));
    slides[clamped]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const buildFeed = () => {
    if (built) return;
    built = true;
    scroller.innerHTML = "";

    REELS.forEach((reel, idx) => {
      const slide = document.createElement("article");
      slide.className = "rf-slide";
      slide.dataset.idx = String(idx);

      const isVert = reel.aspect === "9/16";
      slide.innerHTML = `
        <div class="rf-stage">
          ${isVert ? "" : `<img class="rf-ambient" src="${reel.poster}" alt="" aria-hidden="true">`}
          <video
            class="rf-video ${isVert ? "is-vertical" : "is-wide"}"
            loop
            playsinline
            preload="${idx === 0 ? "auto" : "none"}"
            poster="${reel.poster}"
            aria-label="${reel.title}"
          >
            <source src="${reel.src}" type="video/mp4">
          </video>
          <div class="rf-scrim" aria-hidden="true"></div>

          <button type="button" class="rf-sound-chip" hidden aria-label="Tap for sound">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M11 5L6 9H2v6h4l5 4V5z"/>
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
            </svg>
            <span>Tap for sound</span>
          </button>

          <div class="rf-center-fx" data-role="play-fx" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor" data-role="fx-icon"><polygon points="8,5 19,12 8,19"/></svg>
          </div>
          <div class="rf-center-fx is-heart" data-role="heart-fx" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 21s-7.5-4.8-9.5-9C.8 8.3 2.8 4.5 6.5 4.5c2 0 3.7 1.1 4.7 2.6h1.6c1-1.5 2.7-2.6 4.7-2.6 3.7 0 5.7 3.8 4 7.5-2 4.2-9.5 9-9.5 9z"/>
            </svg>
          </div>

          <div class="rf-info">
            <span class="rf-handle">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8Z"/>
              </svg>
              <span>@for.tazzu &middot; ${reel.duration}</span>
            </span>
            <h3 class="rf-title">${reel.title}</h3>
            <p class="rf-caption">${reel.caption}</p>
            ${idx === 0 ? `<p class="rf-swipe-hint">Swipe up for next &uarr;</p>` : ""}
          </div>

          <div class="rf-rail">
            <div class="rf-action-wrap">
              <button type="button" class="rf-action" data-role="like-btn" aria-pressed="false" aria-label="Like ${reel.title}">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 21s-7.5-4.8-9.5-9C.8 8.3 2.8 4.5 6.5 4.5c2 0 3.7 1.1 4.7 2.6h1.6c1-1.5 2.7-2.6 4.7-2.6 3.7 0 5.7 3.8 4 7.5-2 4.2-9.5 9-9.5 9z"/>
                </svg>
              </button>
              <span class="rf-action-lbl" data-role="like-lbl">Like</span>
            </div>

            <div class="rf-action-wrap">
              <button type="button" class="rf-action" data-role="mute-btn" aria-label="Mute reels">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M11 5L6 9H2v6h4l5 4V5z"/>
                  <path data-role="sound-on" d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>
                  <path data-role="sound-off" d="M23 9l-6 6M17 9l6 6" style="display:none"/>
                </svg>
              </button>
              <span class="rf-action-lbl">Sound</span>
            </div>

            ${idx > 0 ? `
              <button type="button" class="rf-action" data-role="prev-btn" aria-label="Previous reel">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M18 15l-6-6-6 6"/>
                </svg>
              </button>
            ` : ""}

            ${idx < REELS.length - 1 ? `
              <button type="button" class="rf-action" data-role="next-btn" aria-label="Next reel">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M6 9l6 6 6-6"/>
                </svg>
              </button>
            ` : ""}
          </div>

          <div class="rf-progress" aria-hidden="true">
            <div class="rf-progress-fill" data-role="progress-fill"></div>
          </div>
        </div>
      `;

      const vid = slide.querySelector("video");
      const playFx = slide.querySelector("[data-role='play-fx']");
      const fxIcon = slide.querySelector("[data-role='fx-icon']");
      const progFill = slide.querySelector("[data-role='progress-fill']");
      const soundChip = slide.querySelector(".rf-sound-chip");

      // Progress bar sync
      vid.addEventListener("timeupdate", () => {
        if (vid.duration > 0) {
          progFill.style.width = `${(vid.currentTime / vid.duration) * 100}%`;
        }
      });

      // Single-tap play/pause + double-tap heart like!
      let lastTap = 0;
      let tapTimer = null;
      vid.addEventListener("click", () => {
        const now = Date.now();
        if (now - lastTap < 280) {
          clearTimeout(tapTimer);
          lastTap = 0;
          toggleLike(idx, true);
          return;
        }
        lastTap = now;
        tapTimer = setTimeout(() => {
          if (vid.paused) {
            vid.play().catch(() => {});
            fxIcon.innerHTML = `<polygon points="8,5 19,12 8,19"/>`;
          } else {
            vid.pause();
            fxIcon.innerHTML = `<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>`;
          }
          playFx.classList.add("is-show");
          clearTimeout(playFx._t);
          playFx._t = setTimeout(() => playFx.classList.remove("is-show"), 420);
        }, 240);
      });

      // Rail button wiring
      slide.querySelector("[data-role='like-btn']").addEventListener("click", () => toggleLike(idx, false));

      const flipMute = () => {
        globalMuted = !globalMuted;
        videos.forEach((v) => { v.muted = globalMuted; });
        updateMuteIcons();
      };
      slide.querySelector("[data-role='mute-btn']").addEventListener("click", flipMute);
      soundChip.addEventListener("click", () => {
        globalMuted = false;
        videos.forEach((v) => { v.muted = false; });
        updateMuteIcons();
        vid.play().catch(() => {});
      });

      const prevBtn = slide.querySelector("[data-role='prev-btn']");
      const nextBtn = slide.querySelector("[data-role='next-btn']");
      if (prevBtn) prevBtn.addEventListener("click", () => scrollToSlide(idx - 1));
      if (nextBtn) nextBtn.addEventListener("click", () => scrollToSlide(idx + 1));

      slides.push(slide);
      videos.push(vid);
      scroller.appendChild(slide);
    });

    observer = new IntersectionObserver(
      (entries) => {
        if (!isOpen) return;
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.62) {
            const idx = Number(entry.target.dataset.idx);
            playSlide(idx);
          }
        });
      },
      { root: scroller, threshold: [0.62] }
    );
    slides.forEach((s) => observer.observe(s));
    syncLikesUI();
    updateMuteIcons();
  };

  const onKey = (e) => {
    if (!isOpen) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeFeed();
    } else if (e.key === "ArrowDown" || e.key === "j") {
      e.preventDefault();
      scrollToSlide(activeIdx + 1);
    } else if (e.key === "ArrowUp" || e.key === "k") {
      e.preventDefault();
      scrollToSlide(activeIdx - 1);
    } else if (e.key === " ") {
      e.preventDefault();
      const v = videos[activeIdx];
      if (v) v.paused ? v.play().catch(() => {}) : v.pause();
    } else if (e.key === "m" || e.key === "M") {
      globalMuted = !globalMuted;
      videos.forEach((v) => { v.muted = globalMuted; });
      updateMuteIcons();
    }
  };

  const openFeed = (startIdx = 0, pushHash = true) => {
    buildFeed();
    isOpen = true;
    globalMuted = false; // User click enables unmuted playback!
    updateMuteIcons();

    // Pause background ambient chime if running so audio never clashes
    if (chimeEnabled) {
      clearInterval(chimeTimer);
      chimeTimer = null;
    }

    feedEl.hidden = false;
    document.body.classList.add("in-reels");
    const hdr = document.querySelector(".site-header");
    const mn = document.getElementById("story-root");
    if (hdr) hdr.setAttribute("inert", "");
    if (mn) mn.setAttribute("inert", "");

    requestAnimationFrame(() => {
      feedEl.classList.add("is-open");
      if (slides[startIdx]) {
        slides[startIdx].scrollIntoView({ behavior: "instant", block: "start" });
      }
      playSlide(startIdx);
      closeBtn.focus();
    });

    if (pushHash && location.hash !== "#reels-feed") {
      history.pushState({ reelsFeed: true }, "", "#reels-feed");
    }
    window.addEventListener("keydown", onKey);
  };

  const closeFeed = (fromPop = false) => {
    if (!isOpen) return;
    isOpen = false;
    videos.forEach((v) => v.pause());
    feedEl.classList.remove("is-open");
    document.body.classList.remove("in-reels");
    const hdr = document.querySelector(".site-header");
    const mn = document.getElementById("story-root");
    if (hdr) hdr.removeAttribute("inert");
    if (mn) mn.removeAttribute("inert");
    window.removeEventListener("keydown", onKey);

    setTimeout(() => {
      if (!isOpen) feedEl.hidden = true;
    }, 280);

    if (chimeEnabled && !chimeTimer) {
      chimeTimer = setInterval(() => {
        chimeStep = (chimeStep + 1) % CHIME_NOTES.length;
        playSoftNote(CHIME_NOTES[chimeStep], 2.2, 0.025);
      }, 1700);
    }

    if (!fromPop && location.hash === "#reels-feed") {
      history.back();
    }
  };

  if (navBtn) navBtn.addEventListener("click", () => openFeed(0));
  if (mobileBtn) mobileBtn.addEventListener("click", () => openFeed(0));
  closeBtn.addEventListener("click", () => closeFeed(false));
  window.addEventListener("popstate", () => {
    if (isOpen && location.hash !== "#reels-feed") closeFeed(true);
  });

  return { openFeed, closeFeed };
}

function renderReels() {
  const verticalGrid = document.getElementById("reels-grid");
  const wideGrid = document.getElementById("reels-wide-grid");
  const wideHead = document.getElementById("reels-wide-head");
  verticalGrid.innerHTML = "";
  if (wideGrid) wideGrid.innerHTML = "";

  reelsFeedApi = initReelsFeed();

  const makeFilledCard = (reel, globalIdx) => {
    const num = String(globalIdx + 1).padStart(2, "0");
    const card = document.createElement("article");
    card.className = "reel-card reel-card-filled" + (reel.aspect === "9/16" ? "" : " reel-card-wide");
    if (reel.aspect === "4/3") card.classList.add("reel-card-4x3");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "reel-btn reel-btn-media";
    btn.setAttribute("aria-label", `Open ${reel.title} in Reels feed`);
    btn.innerHTML = `
      <img class="reel-poster" src="${reel.poster}" alt="${reel.title}" loading="lazy">
      <span class="reel-scrim" aria-hidden="true"></span>
      <span class="reel-media-top">
        <span class="reel-pill">Reel ${num}</span>
        ${reel.duration ? `<span class="reel-pill">${reel.duration}</span>` : ""}
      </span>
      <span class="reel-media-play" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="9,6 19,12 9,18"/></svg>
      </span>
      <span class="reel-media-info">
        <span class="reel-media-title">${reel.title}</span>
        <span class="reel-media-cap">${reel.caption || ""}</span>
      </span>
    `;
    btn.addEventListener("click", () => {
      if (reelsFeedApi) reelsFeedApi.openFeed(globalIdx);
    });
    card.appendChild(btn);
    return card;
  };

  if (REELS.length === 0) {
    if (wideHead) wideHead.hidden = true;
    for (let i = 0; i < 3; i++) {
      const num = String(i + 1).padStart(2, "0");
      const card = document.createElement("article");
      card.className = "reel-card";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "reel-btn";
      btn.setAttribute("aria-label", `Reel ${num} reserved for later`);
      btn.innerHTML = `
        <span class="reel-aperture">
          <span class="reel-corner-top"><span>Reel ${num}</span><span>9:16</span></span>
          <span class="reel-center">
            <span class="reel-play" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="9,6 19,12 9,18"/></svg>
            </span>
            <span class="reel-title">Reserved</span>
            <span class="reel-sub btn-text">Hamari reels ke liye</span>
          </span>
          <span class="reel-corner-bot"><span>Vault</span><span>2027</span></span>
        </span>
      `;
      btn.addEventListener("click", () => fireButtonFeedback(btn, "Saved for us", 28));
      card.appendChild(btn);
      verticalGrid.appendChild(card);
    }
  } else {
    REELS.forEach((r, globalIdx) => {
      if (r.aspect === "9/16") verticalGrid.appendChild(makeFilledCard(r, globalIdx));
      else if (wideGrid) wideGrid.appendChild(makeFilledCard(r, globalIdx));
    });
    if (wideHead) wideHead.hidden = !REELS.some((r) => r.aspect !== "9/16");
  }
}

/* ============================================================================
   7. FIRST-TEXT CHAT REPLAY
   ============================================================================ */
let chatTimers = [];
function initChat() {
  const btn = document.getElementById("replay-chat-btn");
  const msgs = Array.from(document.querySelectorAll("#chat-body .msg"));

  btn.addEventListener("click", () => {
    fireButtonFeedback(btn, "Replaying", 22);
    chatTimers.forEach((id) => clearTimeout(id));
    chatTimers = [];

    if (prefersReducedMotion) {
      msgs.forEach((m) => m.classList.remove("is-hidden"));
      return;
    }

    msgs.forEach((m) => m.classList.add("is-hidden"));
    msgs.forEach((m, i) => {
      chatTimers.push(setTimeout(() => m.classList.remove("is-hidden"), 220 + i * 640));
    });
  });
}

/* ============================================================================
   8. 2027 WISHES CHECKLIST (localStorage + foil burst)
   ============================================================================ */
const WISH_KEY = "tazzu_royal_2027_wishes_v4";
function initWishes() {
  const list = document.getElementById("wish-list");
  const form = document.getElementById("wish-form");
  const input = document.getElementById("wish-input");
  const submitBtn = document.getElementById("wish-submit-btn");
  const status = document.getElementById("wish-status");

  let wishes = DEFAULT_WISHES.map((w) => ({ ...w }));
  try {
    const saved = JSON.parse(localStorage.getItem(WISH_KEY) || "null");
    if (Array.isArray(saved) && saved.length > 0) wishes = saved;
  } catch (_) {}

  const save = () => {
    try { localStorage.setItem(WISH_KEY, JSON.stringify(wishes)); } catch (_) {}
  };

  const render = () => {
    list.innerHTML = "";
    wishes.forEach((w) => {
      const li = document.createElement("li");
      li.className = "wish-item" + (w.done ? " is-done" : "");

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "wish-check";
      cb.id = `wish-${w.id}`;
      cb.checked = Boolean(w.done);
      cb.addEventListener("change", () => {
        w.done = cb.checked;
        save();
        li.classList.toggle("is-done", w.done);
        if (w.done) {
          const r = cb.getBoundingClientRect();
          fireFoil(r.left + r.width / 2, r.top + r.height / 2, 20);
          playSoftNote(587.33, 0.45, 0.025);
        }
      });

      const lbl = document.createElement("label");
      lbl.htmlFor = cb.id;
      lbl.className = "wish-text";
      lbl.textContent = w.text;

      li.appendChild(cb);
      li.appendChild(lbl);

      if (w.custom) {
        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "wish-rm";
        rm.textContent = "Remove";
        rm.setAttribute("aria-label", `Remove ${w.text}`);
        rm.addEventListener("click", () => {
          wishes = wishes.filter((item) => item.id !== w.id);
          save();
          render();
        });
        li.appendChild(rm);
      }

      list.appendChild(li);
    });
  };

  render();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!val) {
      status.textContent = "Pehle kuch likh toh do.";
      input.focus();
      return;
    }
    wishes.push({ id: "u" + Date.now(), text: val, done: false, custom: true });
    save();
    render();
    input.value = "";
    status.textContent = "Save ho gaya 2027 ke liye.";
    fireButtonFeedback(submitBtn, "Saved", 28);
    setTimeout(() => {
      if (status.textContent === "Save ho gaya 2027 ke liye.") status.textContent = "";
    }, 2600);
  });
}

/* ============================================================================
   9. DIALOGS & CONTROLS
   ============================================================================ */
function initControls() {
  const letterDialog = document.getElementById("letter-dialog");
  const heroLetter = document.getElementById("hero-open-letter");
  const sealLetter = document.getElementById("open-letter-btn");
  const sparkBtn = document.getElementById("fireworks-btn");
  const dialogSpark = document.getElementById("dialog-spark-btn");
  const soundBtn = document.getElementById("sound-toggle");
  const motionBtn = document.getElementById("motion-toggle");
  const pauseIcon = document.getElementById("motion-icon-pause");
  const playIcon = document.getElementById("motion-icon-play");
  const motionLbl = document.getElementById("motion-label");

  [heroLetter, sealLetter].forEach((btn) => {
    btn.addEventListener("click", () => {
      fireButtonFeedback(btn, "Opening", 26);
      letterDialog.showModal();
    });
  });

  sparkBtn.addEventListener("click", () => {
    fireButtonFeedback(sparkBtn, "Happy 2027", 72, true);
  });

  dialogSpark.addEventListener("click", () => {
    letterDialog.close();
    fireFoil(window.innerWidth * 0.5, window.innerHeight * 0.36, 72, true);
  });

  clockEls.previewBtn.addEventListener("click", () => {
    previewMidnight = !previewMidnight;
    midnightBurstDone = false;
    fireButtonFeedback(clockEls.previewBtn, null, previewMidnight ? 56 : 16, previewMidnight);
    const lbl = clockEls.previewBtn.querySelector(".btn-text");
    if (lbl) lbl.textContent = previewMidnight ? "Wapas live clock pe" : "12 baje wala view";
    updateClocks();
  });

  // Safari fallback for closedby="any"
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const d of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOut = false;
      d.addEventListener("pointerdown", (e) => { pressedOut = outside(e, d); });
      d.addEventListener("pointerup", (e) => { if (pressedOut && outside(e, d)) d.close(); });
    }
  }

  soundBtn.addEventListener("click", () => {
    chimeEnabled = !chimeEnabled;
    soundBtn.setAttribute("aria-pressed", String(chimeEnabled));
    soundBtn.querySelector(".btn-text").textContent = chimeEnabled ? "Playing" : "Chime";
    soundBtn.setAttribute("aria-label", chimeEnabled ? "Mute chime" : "Play chime");
    if (chimeEnabled) {
      ensureAudio();
      chimeStep = 0;
      playSoftNote(CHIME_NOTES[0], 2.2, 0.03);
      chimeTimer = setInterval(() => {
        chimeStep = (chimeStep + 1) % CHIME_NOTES.length;
        playSoftNote(CHIME_NOTES[chimeStep], 2.2, 0.025);
      }, 1700);
    } else {
      clearInterval(chimeTimer);
      chimeTimer = null;
    }
  });

  const syncMotion = () => {
    document.body.classList.toggle("motion-paused", motionPaused);
    pauseIcon.style.display = motionPaused ? "none" : "block";
    playIcon.style.display = motionPaused ? "block" : "none";
    motionLbl.textContent = motionPaused ? "Play" : "Pause";
    motionBtn.setAttribute("aria-label", motionPaused ? "Play 3D motion" : "Pause 3D motion");
    if (threeApi) threeApi.markDirty();
  };
  syncMotion();
  motionBtn.addEventListener("click", () => {
    motionPaused = !motionPaused;
    syncMotion();
  });

  document.querySelectorAll(".letter-disclosure").forEach((det) => {
    det.addEventListener("toggle", () => {
      if (det.open) {
        const r = det.getBoundingClientRect();
        fireFoil(r.left + r.width * 0.8, r.top + 28, 18);
        playSoftNote(440.0, 0.45, 0.022);
      }
    });
  });
}

/* ============================================================================
   10. ROYAL TIME-GATED PIN LOCK (IST Midnight Switch)
   ============================================================================ */
function hashPinCode(code) {
  let h = 2166136261;
  const s = `tazzu27:${code}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function initPinLock() {
  const PRE_MIDNIGHT_HASH = 1839802073;
  const POST_MIDNIGHT_HASH = 1612843998;
  const UNLOCK_KEY = "tazzu_unlocked_ny2027_v2";
  const lockEl = document.getElementById("pin-lock");
  const panelEl = document.getElementById("pin-panel");
  const titleEl = document.getElementById("pin-title");
  const countdownEl = document.getElementById("pin-countdown");
  const hintEl = document.getElementById("pin-hint");
  const footEl = document.getElementById("pin-foot");
  const dotsWrap = document.getElementById("pin-dots");
  const dots = Array.from(dotsWrap.querySelectorAll(".pin-dot"));
  const statusEl = document.getElementById("pin-status");
  const padEl = document.getElementById("pin-pad");
  const headerEl = document.querySelector(".site-header");
  const mainEl = document.getElementById("story-root");

  if (!lockEl) return;

  let pinTimer = null;
  let lastMidnightState = null;

  const stopTimer = () => {
    if (pinTimer !== null) {
      clearInterval(pinTimer);
      pinTimer = null;
    }
  };

  const unlockInstant = () => {
    stopTimer();
    document.body.classList.remove("is-locked");
    lockEl.hidden = true;
    if (headerEl) headerEl.removeAttribute("inert");
    if (mainEl) mainEl.removeAttribute("inert");
    window.removeEventListener("keydown", onKeyDown);
  };

  let alreadyUnlocked = false;
  try {
    alreadyUnlocked = sessionStorage.getItem(UNLOCK_KEY) === "1";
  } catch (_) {}

  if (alreadyUnlocked) {
    unlockInstant();
    return;
  }

  // Keep background inert while locked so keyboard/screen-reader focus stays inside
  if (headerEl) headerEl.setAttribute("inert", "");
  if (mainEl) mainEl.setAttribute("inert", "");

  const isAfterMidnight = () => Date.now() >= NEW_YEAR_EPOCH;

  const formatRemaining = (ms) => {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const hrs = String(Math.floor(totalSec / 3600)).padStart(2, "0");
    const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${hrs}:${mins}:${secs} baaki hai`;
  };

  const syncLockMode = () => {
    const diffMs = NEW_YEAR_EPOCH - Date.now();
    const afterMidnight = diffMs <= 0;
    if (countdownEl) {
      countdownEl.textContent = afterMidnight
        ? "Happy New Year 2027"
        : formatRemaining(diffMs);
      countdownEl.classList.toggle("is-live", afterMidnight);
    }
    if (lastMidnightState !== afterMidnight) {
      lastMidnightState = afterMidnight;
      if (afterMidnight) {
        if (titleEl) titleEl.innerHTML = "Ek chhota sa <em>passcode</em>";
        if (hintEl) hintEl.textContent = "Jis din tumne pehla text kiya tha (DDMM)";
        if (footEl) footEl.textContent = "Sirf hamari khaas tareekh";
      } else {
        if (titleEl) titleEl.innerHTML = "Abhi thoda <em>intezaar</em>";
        if (hintEl) hintEl.textContent = "Raat 12 baje khulega ye surprise";
        if (footEl) footEl.textContent = "Tab tak bas thoda sa wait";
      }
    }
  };

  syncLockMode();
  pinTimer = setInterval(syncLockMode, 1000);

  let entered = "";
  let busy = false;

  const syncDots = () => {
    dots.forEach((d, i) => d.classList.toggle("is-filled", i < entered.length));
    dotsWrap.setAttribute("aria-label", `Entered digits: ${entered.length} of 4`);
  };

  const triggerError = (msg) => {
    dotsWrap.classList.add("is-error");
    statusEl.textContent = msg;
    panelEl.classList.remove("is-shake");
    void panelEl.offsetWidth;
    panelEl.classList.add("is-shake");
    setTimeout(() => {
      entered = "";
      dotsWrap.classList.remove("is-error");
      syncDots();
      busy = false;
    }, 680);
  };

  const handleDigit = (digit) => {
    if (busy || entered.length >= 4) return;
    entered += digit;
    statusEl.textContent = "";
    dotsWrap.classList.remove("is-error");
    syncDots();

    if (entered.length === 4) {
      busy = true;
      const afterMidnight = isAfterMidnight();
      const enteredHash = hashPinCode(entered);
      const expectedHash = afterMidnight ? POST_MIDNIGHT_HASH : PRE_MIDNIGHT_HASH;

      if (enteredHash === expectedHash) {
        stopTimer();
        statusEl.textContent = afterMidnight ? "Happy New Year, Tazzu." : "Welcome, Tazzu.";
        try { sessionStorage.setItem(UNLOCK_KEY, "1"); } catch (_) {}
        fireFoil(window.innerWidth * 0.5, window.innerHeight * 0.42, 72, true);
        playSoftNote(587.33, 1.2, 0.03);
        setTimeout(() => {
          lockEl.classList.add("is-unlocked");
          document.body.classList.remove("is-locked");
          if (headerEl) headerEl.removeAttribute("inert");
          if (mainEl) mainEl.removeAttribute("inert");
          window.removeEventListener("keydown", onKeyDown);
          if (threeApi) threeApi.markDirty();
          setTimeout(() => {
            lockEl.hidden = true;
          }, 520);
        }, 320);
      } else if (!afterMidnight && enteredHash === POST_MIDNIGHT_HASH) {
        triggerError("Abhi 12 nahi baje — raat 12 baje try karna");
      } else if (!afterMidnight) {
        triggerError("Abhi locked hai — 12 baje tak intezaar karo");
      } else {
        triggerError("Nahi yaar, woh October date yaad karo (DDMM)");
      }
    }
  };

  const handleBack = () => {
    if (busy || !entered.length) return;
    entered = entered.slice(0, -1);
    statusEl.textContent = "";
    syncDots();
  };

  const handleClear = () => {
    if (busy) return;
    entered = "";
    statusEl.textContent = "";
    dotsWrap.classList.remove("is-error");
    syncDots();
  };

  padEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.digit !== undefined) handleDigit(btn.dataset.digit);
    else if (btn.dataset.action === "back") handleBack();
    else if (btn.dataset.action === "clear") handleClear();
  });

  function onKeyDown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      handleDigit(e.key);
    } else if (e.key === "Backspace") {
      e.preventDefault();
      handleBack();
    } else if (e.key === "Escape" || e.key === "Delete") {
      e.preventDefault();
      handleClear();
    }
  }

  window.addEventListener("keydown", onKeyDown);
}

/* ============================================================================
   BOOT
   ============================================================================ */
resizeConfetti();
window.addEventListener("resize", resizeConfetti);

threeApi = initThreeRoyalScene();
initScrollTrigger(threeApi);
renderReels();
initChat();
initWishes();
initControls();
initPinLock();
updateClocks();
setInterval(updateClocks, 1000);
