const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const planetTooltip = document.getElementById('planetTooltip');
let W, H, cx, cy;
let labelFontScale = 1;
let sceneScale = 1;

// زمان: 'ckb' = کوردی، 'en' = English (لە براوزەر هەڵدەگیرێت)
let lang = 'ckb';
try { const sv = localStorage.getItem('lang'); if (sv === 'en' || sv === 'ckb') lang = sv; } catch (e) {}
function L(o) { return (lang === 'en' && o.en) ? o.en : o.name; }

const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
const isMobileDevice = IS_MOBILE;
let dprCap = IS_MOBILE ? 1.5 : 1.75;   // سنووری چڕی پیکسڵ بۆ خێرایی
let perfLevel = 0;                      // ٠ = کوالێتی تەواو، ١ = نزم، ٢ = زۆر نزم (خۆکار)
let nebulaDirty = true;
let nebulaCanvas = null;
let camCosA = 1, camSinA = 0, camCosE = 1, camSinE = 0;

function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, dprCap));
  nebulaDirty = true;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx = W / 2;
  cy = H / 2;
  const mobile = W <= 700;
  // لە مۆبایل ئۆربیتەکان بە فەنکشنی orbitRadius() دابەش دەکرێن (sceneScale = 1)
  sceneScale = mobile ? 1 : Math.min(1, (Math.min(W, H) * 0.46) / 520);
  labelFontScale = mobile ? 0.9 : 1;
}
resize();
window.addEventListener('resize', resize);

// خۆر (لە مۆبایل بچووکتر)
const sun = {
  radius: window.innerWidth <= 700 ? 22 : 32,
  color: '#ffdd55',
  link: `mailto:lawandkamaran176@gmail.com?subject=${encodeURIComponent('پەیوەندی لە پەڕەی ئەکاونتەکانی لەوەند')}`,
  name: 'ئیمەیڵم بنێرە',
  en: 'Email Me'
};

/* ---------------- ئیستەر ئێگ: ٣ کرتەی دووبارە لەسەر خۆر ---------------- */
let sunClickTimes = [];
let lastSunEmailOpen = -Infinity;
let supernovaActive = false;
let supernovaStart = 0;
let supernovaParticles = [];
const supernovaFlashEl = document.getElementById('supernovaFlash');
const secretMessageEl = document.getElementById('secretMessage');

function handleSunClick() {
  const now = performance.now();
  sunClickTimes.push(now);
  sunClickTimes = sunClickTimes.filter(t => now - t < 900);
  if (sunClickTimes.length >= 3) {
    sunClickTimes = [];
    triggerSupernova();
  }
}

function triggerSupernova() {
  if (supernovaActive) return;
  supernovaActive = true;
  supernovaStart = performance.now();
  supernovaParticles = [];
  const p0 = project3D(0, 0, 0);
  const n = 90;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 9;
    supernovaParticles.push({
      x: p0.sx, y: p0.sy,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0, maxLife: 55 + Math.random() * 55,
      r: 1.5 + Math.random() * 3.4,
      color: Math.random() < 0.5 ? '255,220,140' : (Math.random() < 0.5 ? '255,140,60' : '200,220,255')
    });
  }
  playExplosionSound();
  if (supernovaFlashEl) {
    supernovaFlashEl.style.transition = 'none';
    supernovaFlashEl.style.opacity = '0.9';
    requestAnimationFrame(() => {
      supernovaFlashEl.style.transition = 'opacity 1.1s ease-out';
      supernovaFlashEl.style.opacity = '0';
    });
  }
  if (secretMessageEl) {
    secretMessageEl.style.opacity = '1';
    secretMessageEl.style.transform = 'translate(-50%,-50%) scale(1)';
    setTimeout(() => {
      secretMessageEl.style.opacity = '0';
      secretMessageEl.style.transform = 'translate(-50%,-50%) scale(0.8)';
    }, 2800);
  }
}

function updateAndDrawSupernova() {
  if (!supernovaActive) return;
  let stillAlive = false;
  for (let i = supernovaParticles.length - 1; i >= 0; i--) {
    const p = supernovaParticles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.97;
    p.vy *= 0.97;
    p.life++;
    if (p.life > p.maxLife) { supernovaParticles.splice(i, 1); continue; }
    stillAlive = true;
    const fade = 1 - p.life / p.maxLife;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * fade + 0.6, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${p.color},${fade})`;
    ctx.fill();
  }
  if (!stillAlive) supernovaActive = false;
}

/* ---------------- یارمەتیدەری ڕەنگ (بۆ گراديێنتی تۆپاوی) ---------------- */
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16)
  };
}
function shadeColor(hex, percent) {
  const { r, g, b } = hexToRgb(hex);
  const t = percent < 0 ? 0 : 255;
  const p = Math.abs(percent);
  const nr = Math.round((t - r) * p) + r;
  const ng = Math.round((t - g) * p) + g;
  const nb = Math.round((t - b) * p) + b;
  return `rgb(${nr},${ng},${nb})`;
}

const planets = [
  { orbit: 85,  radius: 12, color: '#beb4aa', color2: '#574d46', speed: 0.028, angle: Math.random() * 6.28, name: 'عەتارد', link: 'https://www.facebook.com/lawand.kamaran.37', label: 'Facebook', glowColor: 'rgba(215,205,195,0.3)', craters: true },
  { orbit: 135, radius: 16, color: '#f8dba1', color2: '#9a6023', speed: 0.020, angle: Math.random() * 6.28, name: 'زوهڕە', link: 'https://www.tiktok.com/@l4_1a?is_from_webapp=1&sender_device=pc', label: 'Tiktok', glowColor: 'rgba(255,220,140,0.38)', venusClouds: true },
  { orbit: 195, radius: 18, color: '#38a2f5', color2: '#12306d', speed: 0.016, angle: Math.random() * 6.28, name: 'زەوی', earthLike: true, link: 'https://www.instagram.com/l4wand_kamaran/', label: 'Instagram', glowColor: 'rgba(65,175,255,0.52)' },
  { orbit: 255, radius: 14, color: '#e86a43', color2: '#75250c', speed: 0.013, angle: Math.random() * 6.28, name: 'مریخ', dustStorm: true, marsPoles: true, link: 'https://t.me/l4wand', label: 'Telegram', glowColor: 'rgba(255,110,60,0.42)' },
  { orbit: 330, radius: 32, color: '#e09f60', color2: '#733714', speed: 0.008, angle: Math.random() * 6.28, name: 'موشتەری', bands: true, redSpot: true, link: 'https://pin.it/1U6rTEvG2', label: 'Pinterest', glowColor: 'rgba(255,185,115,0.35)' },
  { orbit: 415, radius: 26, color: '#f2dea7', color2: '#8f6f2e', speed: 0.006, angle: Math.random() * 6.28, name: 'زوحەل', ring: true, link: 'https://www.chess.com/member/lawandkamara', label: 'Chess.com', glowColor: 'rgba(245,225,170,0.35)' },
  { orbit: 490, radius: 20, color: '#88eae0', color2: '#206b78', speed: 0.004, angle: Math.random() * 6.28, name: 'ئۆرانۆس', uranusRings: true, link: 'https://github.com/Lawand-eng', label: 'GitHub', glowColor: 'rgba(125,240,230,0.42)' },
  { orbit: 560, radius: 20, color: '#4d75e3', color2: '#121f5c', speed: 0.003, angle: Math.random() * 6.28, name: 'نپتون', neptuneStorm: true, link: 'https://discord.com/users/es7abxor', label: 'Discord', glowColor: 'rgba(75,120,255,0.48)' },
];

const PLANET_EN = { 'عەتارد': 'Mercury', 'زوهڕە': 'Venus', 'زەوی': 'Earth', 'مریخ': 'Mars', 'موشتەری': 'Jupiter', 'زوحەل': 'Saturn', 'ئۆرانۆس': 'Uranus', 'نپتون': 'Neptune' };
planets.forEach(p => { p.en = PLANET_EN[p.name]; });

/* ---------------- تەکەکانی بەرد لەتەنیشت هەسارەکان ---------------- */
function makeRockShape(baseSize) {
  const verts = [];
  const n = 6 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = baseSize * (0.55 + Math.random() * 0.55);
    verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return verts;
}

const rockColors = ['#8a8578', '#9c9384', '#726d63', '#a89e8c'];

planets.forEach(p => {
  p.trail = [];
  const rockCount = p.name === 'زەوی' ? 0 : 1 + Math.floor(Math.random() * 2);
  p.rocks = [];
  for (let i = 0; i < rockCount; i++) {
    const size = p.radius * (0.22 + Math.random() * 0.16);
    p.rocks.push({
      orbitR: p.radius * (1.7 + Math.random() * 0.9),
      angle: Math.random() * Math.PI * 2,
      speed: (0.0015 + Math.random() * 0.002) * (Math.random() < 0.5 ? 1 : -1),
      size,
      verts: makeRockShape(size),
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.006,
      color: rockColors[Math.floor(Math.random() * rockColors.length)]
    });
  }
});

// دروستکردنی مانگ (Moon) و هەسارەی دەستکرد (satellite) بۆ زەوی
const earthPlanet = planets.find(p => p.name === 'زەوی');
if (earthPlanet) {
  // مانگی سروشتی (Moon)
  earthPlanet.moon = {
    orbitR: earthPlanet.radius * 2.6,
    radius: earthPlanet.radius * 0.32,
    angle: Math.random() * Math.PI * 2,
    speed: 0.02
  };
  // هەسارەی دەستکرد (سەتەلایت)
  earthPlanet.satellite = {
    orbitR: earthPlanet.radius * 3.8,
    angle: Math.random() * Math.PI * 2,
    speed: 0.035,
    rot: 0
  };
}

// ئەستێرەکان بۆ باکگراوند (دوورترین چین، بێ کاریگەری کامێرا)
const stars = [];
for (let i = 0; i < (IS_MOBILE ? 120 : 200); i++) {
  stars.push({
    x: Math.random() * 2000 - 1000,
    y: Math.random() * 2000 - 1000,
    r: Math.random() * 1.5 + 0.3,
    twinkle: Math.random() * Math.PI * 2
  });
}

/* ---------------- سحابییە گەردوونییە فرەڕەنگەکان (Volumetric Deep-Space Nebula) ---------------- */
const nebulaBlobs = [
  // تەمەئەستێرەی مۆری ئۆریۆن (Orion Deep Violet)
  { x: -0.62, y: -0.32, r: 0.65, color: 'rgba(138, 43, 226, 0.16)' },
  // گازی گەردوونی کارینا (Carina Rose / Magenta)
  { x: -0.38, y: 0.44,  r: 0.58, color: 'rgba(235, 45, 140, 0.14)' },
  // تەمەی شینی دەریایی بێ‌کۆتایی (Interstellar Cyan / Aquamarine)
  { x: 0.56,  y: -0.28, r: 0.62, color: 'rgba(0, 195, 245, 0.15)' },
  // تۆزی گەردوونی سەوزباوی دەریایی (Cosmic Emerald Teal)
  { x: 0.48,  y: 0.50,  r: 0.54, color: 'rgba(20, 215, 175, 0.12)' },
  // کڕۆکی زێڕین و گەرمی لەدایکبوونی ئەستێرەکان (Stellar Nursery Amber)
  { x: 0.06,  y: -0.52, r: 0.48, color: 'rgba(255, 150, 45, 0.11)' },
  // هەوای ئیندیگۆی قووڵی پشتەوە (Deep Cosmic Indigo)
  { x: 0.0,   y: 0.08,  r: 0.75, color: 'rgba(40, 30, 110, 0.18)' }
];

function drawNebula() {
  if (nebulaDirty || !nebulaCanvas) {
    nebulaDirty = false;
    if (!nebulaCanvas) nebulaCanvas = document.createElement('canvas');
    const sc = 0.5;
    nebulaCanvas.width = Math.max(2, Math.round(W * sc));
    nebulaCanvas.height = Math.max(2, Math.round(H * sc));
    const n = nebulaCanvas.getContext('2d');
    n.scale(sc, sc);
    nebulaBlobs.forEach(b => {
      const bx = cx + b.x * W;
      const by = cy + b.y * H;
      const br = b.r * Math.max(W, H);
      const g = n.createRadialGradient(bx, by, 0, bx, by, br);
      g.addColorStop(0, b.color);
      g.addColorStop(0.5, b.color.replace(/[\d\.]+\)$/, (m) => (parseFloat(m) * 0.45) + ')'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      n.beginPath();
      n.arc(bx, by, br, 0, Math.PI * 2);
      n.fillStyle = g;
      n.fill();
    });
  }
  ctx.save();
  const breath = 1 + Math.sin(time * 0.005) * 0.05;
  ctx.globalAlpha = Math.min(1, 0.95 * breath);
  ctx.drawImage(nebulaCanvas, 0, 0, W, H);
  ctx.restore();
}

/* ---------------- گەلەئەستێرەی دوورەدەستی سووڕاوە (Distant Spiral Galaxy) ---------------- */
let galaxyCanvas = null;
let galaxyDirty = true;

function renderGalaxyTexture() {
  const size = 260;
  galaxyCanvas = document.createElement('canvas');
  galaxyCanvas.width = size;
  galaxyCanvas.height = size;
  const g = galaxyCanvas.getContext('2d');
  const gcx = size / 2, gcy = size / 2;

  // ناوەکی درەوشاوەی گەلەئەستێرە
  const coreGrad = g.createRadialGradient(gcx, gcy, 0, gcx, gcy, 36);
  coreGrad.addColorStop(0, 'rgba(255, 250, 230, 0.95)');
  coreGrad.addColorStop(0.25, 'rgba(255, 215, 140, 0.7)');
  coreGrad.addColorStop(0.6, 'rgba(180, 140, 240, 0.35)');
  coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.beginPath();
  g.arc(gcx, gcy, 36, 0, Math.PI * 2);
  g.fillStyle = coreGrad;
  g.fill();

  // دوو باڵی پێچاوپێچی گەلەئەستێرە
  const ARM_STARS = 450;
  for (let arm = 0; arm < 2; arm++) {
    const armOffset = arm * Math.PI;
    for (let i = 0; i < ARM_STARS; i++) {
      const u = i / ARM_STARS;
      const angle = armOffset + u * Math.PI * 2.8;
      const dist = 12 + u * 95 + (Math.random() - 0.5) * 14 * u;
      const x = gcx + Math.cos(angle) * dist;
      const y = gcy + Math.sin(angle) * dist * 0.58;

      const starR = 0.5 + Math.random() * 1.4 * (1 - u * 0.4);
      const isH2 = Math.random() < 0.22;
      const alpha = (0.2 + Math.random() * 0.7) * (1 - u * 0.45);

      g.beginPath();
      g.arc(x, y, starR, 0, Math.PI * 2);
      g.fillStyle = isH2
        ? `rgba(255, 100, 180, ${alpha * 0.85})`
        : (Math.random() < 0.6 ? `rgba(140, 210, 255, ${alpha})` : `rgba(255, 235, 190, ${alpha})`);
      g.fill();
    }
  }
}

function drawDistantGalaxy() {
  if (perfLevel >= 2) return;
  if (!galaxyCanvas || galaxyDirty) {
    galaxyDirty = false;
    renderGalaxyTexture();
  }
  ctx.save();
  // پارالاکسی زۆر نەرم لەگەڵ گۆشەی کامێرا
  const gx = cx - W * 0.36 + Math.cos(renderAzimuth * 0.1) * 20;
  const gy = cy - H * 0.30 + Math.sin(renderElevation * 0.1) * 15;

  ctx.translate(gx, gy);
  ctx.rotate(0.45 + time * 0.0003);
  ctx.globalAlpha = 0.75;
  ctx.drawImage(galaxyCanvas, -130, -130, 260, 260);
  ctx.restore();
}

/* ---------------- پشتێنەی نەیزەکەکان لەنێوان مەریخ و موشتەری (Asteroid Belt) ---------------- */
const asteroidBelt = [];
const ASTEROID_COUNT = isMobileDevice ? 80 : 160;
const ROCK_PALETTE = ['#a59c90', '#7a7065', '#beaf9f', '#524b44', '#8c8074', '#6a6157'];

for (let i = 0; i < ASTEROID_COUNT; i++) {
  // مەودای پشتێنەکە لەنێوان ٢٧٤ (دەرەوەی مەریخ) و ٣١٤ (پێش موشتەری)
  const orbit = 274 + Math.random() * 40;
  const angle = Math.random() * Math.PI * 2;
  const speed = 0.0098 + (Math.random() - 0.5) * 0.0024;
  const r = 0.65 + Math.random() * 1.6;
  const yOffset = (Math.random() - 0.5) * 14;
  const color = ROCK_PALETTE[Math.floor(Math.random() * ROCK_PALETTE.length)];
  const glintOffset = Math.random() * Math.PI * 2;
  asteroidBelt.push({ orbit, angle, speed, r, yOffset, color, glintOffset });
}

function updateAndDrawAsteroidBelt() {
  if (perfLevel >= 2) return;
  ctx.save();
  asteroidBelt.forEach(a => {
    a.angle += a.speed * speedMultiplier * 0.02;
    const pt = orbitPoint(a.orbit, a.angle);
    const proj = project3D(pt.x, a.yOffset, pt.z);

    const ar = Math.max(0.6, a.r * zoom * proj.depthScale);
    const glint = Math.sin(time * 0.04 + a.glintOffset);

    ctx.beginPath();
    ctx.arc(proj.sx, proj.sy, ar, 0, Math.PI * 2);
    ctx.fillStyle = a.color;
    ctx.fill();

    // بریقەی نەیزەکەکان کاتێک ڕوویان لە تیشکی خۆرە
    if (glint > 0.8 && ar >= 0.9) {
      ctx.beginPath();
      ctx.arc(proj.sx - ar * 0.25, proj.sy - ar * 0.25, ar * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fill();
    }
  });
  ctx.restore();
}

/* ---------------- تۆزی ئاسمانی (drifting space dust) ---------------- */
const spaceDust = [];
const DUST_COUNT = isMobileDevice ? 10 : 40;
for (let i = 0; i < DUST_COUNT; i++) {
  spaceDust.push({
    x: Math.random() * 2000 - 1000,
    y: Math.random() * 2000 - 1000,
    vx: (Math.random() - 0.5) * 0.06,
    vy: (Math.random() - 0.5) * 0.06,
    r: Math.random() * 0.9 + 0.3,
    phase: Math.random() * Math.PI * 2
  });
}

function drawSpaceDust() {
  if (perfLevel >= 2) return;
  ctx.save();
  ctx.fillStyle = '#c8d2ff';
  spaceDust.forEach(d => {
    d.x += d.vx * speedMultiplier;
    d.y += d.vy * speedMultiplier;
    if (d.x > 1000) d.x = -1000; if (d.x < -1000) d.x = 1000;
    if (d.y > 1000) d.y = -1000; if (d.y < -1000) d.y = 1000;
    const alpha = 0.12 + 0.1 * Math.sin(time * 0.008 + d.phase);
    ctx.globalAlpha = Math.max(alpha, 0.03);
    const sz = d.r * 2;
    ctx.fillRect(cx + d.x - d.r, cy + d.y - d.r, sz, sz);
  });
  ctx.restore();
}

/* ---------------- کۆمێت (comet) و ئەستێرەی کلکدار ---------------- */
const comets = [];
const cometSparks = [];
function spawnComet() {
  const fromLeft = Math.random() < 0.5;
  const startY = H * (0.05 + Math.random() * 0.45);
  const startX = fromLeft ? -80 : W + 80;
  // گۆشەی جووڵە: بە شێوەیەکی خوار بە ناو سیستمەکەدا بە درەوشاوەیی
  const angle = fromLeft
    ? (15 + Math.random() * 25) * Math.PI / 180
    : (165 - Math.random() * 25) * Math.PI / 180;
  const speed = 4.2 + Math.random() * 2.5;
  comets.push({
    x: startX, y: startY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    trail: [],
    life: 0,
    maxLife: 420
  });
}

function updateComets() {
  // فرێکوێنسی دەرکەوتنی ئەستێرەی کلکدار (لە دۆخی ئاسایی ~٨-١٢ چرکە جارێک دێت)
  const COMET_SPAWN_CHANCE = perfLevel >= 2 ? 0.0006 : (isMobileDevice ? 0.0028 : 0.0048);
  if (Math.random() < COMET_SPAWN_CHANCE && comets.length === 0) spawnComet();

  for (let i = comets.length - 1; i >= 0; i--) {
    const c = comets[i];
    c.x += c.vx;
    c.y += c.vy;
    c.trail.push({ x: c.x, y: c.y });
    if (c.trail.length > 34) c.trail.shift();
    c.life++;

    // بەجێهێشتنی پریشکی درەوشاوەی کلکی کۆمێت
    if (perfLevel < 2 && Math.random() < 0.35 && cometSparks.length < 35) {
      cometSparks.push({
        x: c.x + (Math.random() - 0.5) * 4,
        y: c.y + (Math.random() - 0.5) * 4,
        vx: -c.vx * 0.12 + (Math.random() - 0.5) * 0.35,
        vy: -c.vy * 0.12 + (Math.random() - 0.5) * 0.35,
        life: 0,
        maxLife: 24 + Math.random() * 22,
        r: 0.8 + Math.random() * 1.3
      });
    }

    if (c.life > c.maxLife || c.x < -200 || c.x > W + 200 || c.y > H + 150) {
      comets.splice(i, 1);
    }
  }

  // نوێکردنەوەی پریشکە پەرتەوازەکان
  for (let i = cometSparks.length - 1; i >= 0; i--) {
    const s = cometSparks[i];
    s.x += s.vx;
    s.y += s.vy;
    s.life++;
    if (s.life > s.maxLife) cometSparks.splice(i, 1);
  }
}

function drawComets() {
  if (comets.length === 0 && cometSparks.length === 0) return;
  ctx.save();

  // پریشکەکانی کلک
  cometSparks.forEach(s => {
    const a = 1 - s.life / s.maxLife;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(180, 235, 255, ${a * 0.75})`;
    ctx.fill();
  });

  // کلک و سەری درەوشاوەی کۆمێت
  comets.forEach(c => {
    if (c.trail.length < 2) return;
    ctx.lineCap = 'round';
    for (let i = 1; i < c.trail.length; i++) {
      const t0 = c.trail[i - 1], t1 = c.trail[i];
      const age = i / c.trail.length;

      // چینی دەرەوەی کلک: هەیبەی شینی بۆشایی ئاسمان
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.strokeStyle = `rgba(75, 175, 255, ${age * 0.48})`;
      ctx.lineWidth = 5.6 * age;
      ctx.stroke();

      // چینی ناوەوە: ناوەکی سپی درەوشاوە
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.strokeStyle = `rgba(240, 250, 255, ${age * 0.92})`;
      ctx.lineWidth = 2.2 * age;
      ctx.stroke();
    }

    // سەری درەوشاوەی کۆمێت (Nucleus + Coma)
    const coma = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 14);
    coma.addColorStop(0, 'rgba(255, 255, 255, 1)');
    coma.addColorStop(0.35, 'rgba(150, 225, 255, 0.75)');
    coma.addColorStop(1, 'rgba(40, 130, 255, 0)');
    ctx.beginPath();
    ctx.arc(c.x, c.y, 14, 0, Math.PI * 2);
    ctx.fillStyle = coma;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(c.x, c.y, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });
  ctx.restore();
}

/* ---------------- گۆزەی ئاسمانی (meteors) ---------------- */
const meteors = [];
function spawnMeteor() {
  const x = Math.random() * W * 1.3 - W * 0.15;
  const y = -30;
  const angle = (50 + Math.random() * 25) * Math.PI / 180;
  const speed = 9 + Math.random() * 8;
  meteors.push({
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    len: 55 + Math.random() * 70,
    life: 0,
    maxLife: 55 + Math.random() * 35
  });
}

const METEOR_SPAWN_CHANCE = isMobileDevice ? 0.0025 : 0.012;
function updateMeteors() {
  if (Math.random() < METEOR_SPAWN_CHANCE) spawnMeteor();
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i];
    m.x += m.vx;
    m.y += m.vy;
    m.life++;
    if (m.life > m.maxLife || m.y > H + 100 || m.x > W + 100) meteors.splice(i, 1);
  }
}

function drawMeteors() {
  meteors.forEach(m => {
    const spd = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
    const tx = m.x - (m.vx / spd) * m.len;
    const ty = m.y - (m.vy / spd) * m.len;
    let fade = 1;
    const progress = m.life / m.maxLife;
    if (progress < 0.15) fade = progress / 0.15;
    else if (progress > 0.7) fade = 1 - (progress - 0.7) / 0.3;

    const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
    grad.addColorStop(0, `rgba(255,255,255,${0.95 * fade})`);
    grad.addColorStop(0.4, `rgba(255,220,170,${0.5 * fade})`);
    grad.addColorStop(1, 'rgba(255,200,150,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${fade})`;
    ctx.fill();
  });
}

/* ---------------- ئەسترۆنۆت گەڕۆک ---------------- */
let astronautT = Math.random() * 10;

/* ---------------- گیانلەبەری بشقاوی (UFO) و ئەلیەنی گۆشەکان ---------------- */
let ufoT = Math.random() * 10;
let ufoAlive = true;
let ufoExploding = false;
let ufoExplosionParticles = [];
let ufoExplosionStart = 0;
let ufoExplosionOrigin = { x: 0, y: 0 };
let ufoEntry = null;
let ufoScreenPos = { x: 0, y: 0, r: 0 };
let isDraggingUFO = false;
let ufoShakeSamples = [];
let ufoHeld = false;
let ufoHeldPos = { x: 0, y: 0 };
let ufoShakeIntensity = 0;


function roundRectPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawAstronaut() {
  astronautT += 0.0035 * (0.4 + speedMultiplier * 0.15);
  const ax = W * 0.5 + Math.sin(astronautT * 0.7) * W * 0.36;
  const ay = H * 0.32 + Math.sin(astronautT * 1.3) * H * 0.2 + Math.sin(astronautT * 0.31) * 25;
  const rot = Math.sin(astronautT * 0.9) * 0.18;
  const bob = Math.sin(astronautT * 2.2) * 4;
  const s = 44; // پێوانەی سەرەکی ئەسترۆنۆت

  ctx.save();
  ctx.translate(ax, ay + bob);
  ctx.rotate(rot);

  // تەلی بەندکراو لە پشتەوە (بۆ ئەو هەستەی ئەوە لە بۆشاییدا شناوەرە)
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, s * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.quadraticCurveTo(
      -s * 0.5 - i * 9, s * 0.55 + Math.sin(astronautT * 3 + i) * 7,
      -s * 0.95 - i * 12, s * 0.55 + 5 + Math.cos(astronautT * 2 + i) * 9
    );
  }
  ctx.stroke();


  // ------- باکپاک (PLSS) لە پشتەوە -------
  const packGrad = ctx.createLinearGradient(-s * 0.34, 0, -s * 0.08, 0);
  packGrad.addColorStop(0, '#8f97a3');
  packGrad.addColorStop(1, '#cdd3db');
  ctx.fillStyle = packGrad;
  roundRectPath(-s * 0.34, -s * 0.05, s * 0.30, s * 0.56, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(-s * 0.29, s * 0.05);
  ctx.lineTo(-s * 0.10, s * 0.05);
  ctx.moveTo(-s * 0.29, s * 0.16);
  ctx.lineTo(-s * 0.10, s * 0.16);
  ctx.stroke();

  // ------- قاچەکان (پشتی وردترین چین) -------
  const legGrad = ctx.createLinearGradient(-s * 0.24, 0, s * 0.24, 0);
  legGrad.addColorStop(0, '#c7ccd3');
  legGrad.addColorStop(0.5, '#f4f6f9');
  legGrad.addColorStop(1, '#aab0b9');
  ctx.fillStyle = legGrad;
  roundRectPath(-s * 0.23, s * 0.40, s * 0.17, s * 0.30, 5);
  ctx.fill();
  roundRectPath(s * 0.06, s * 0.40, s * 0.17, s * 0.30, 5);
  ctx.fill();
  // پۆتین (boots)
  ctx.fillStyle = '#4a4e57';
  roundRectPath(-s * 0.25, s * 0.64, s * 0.20, s * 0.10, 3);
  ctx.fill();
  roundRectPath(s * 0.05, s * 0.64, s * 0.20, s * 0.10, 3);
  ctx.fill();

  // ------- باڵەکان (چەپ - نۆرمال) -------
  const armGrad = ctx.createLinearGradient(-s * 0.5, 0, -s * 0.32, 0);
  armGrad.addColorStop(0, '#aab0b9');
  armGrad.addColorStop(1, '#f4f6f9');
  ctx.fillStyle = armGrad;
  ctx.save();
  ctx.translate(-s * 0.4, s * 0.02);
  ctx.rotate(-0.25 + Math.sin(astronautT * 1.6) * 0.12);
  roundRectPath(-s * 0.08, -s * 0.02, s * 0.16, s * 0.4, 6);
  ctx.fill();
  ctx.restore();

  // ------- باڵی ڕاست (سڵاوکردن) -------
  const waveCycleLen = 260;
  const waveDur = 110;
  const wavePhase = time % waveCycleLen;
  const isWaving = wavePhase < waveDur;
  let rightArmAngle = 0.25 - Math.sin(astronautT * 1.6) * 0.12;
  if (isWaving) {
    const waveT = wavePhase / waveDur;
    const raise = Math.sin(Math.min(waveT, 1) * Math.PI);
    const wag = Math.sin(waveT * Math.PI * 7) * 0.4 * raise;
    rightArmAngle = 0.25 - raise * 1.75 + wag;
  }

  const armGrad2 = ctx.createLinearGradient(s * 0.32, 0, s * 0.5, 0);
  armGrad2.addColorStop(0, '#f4f6f9');
  armGrad2.addColorStop(1, '#aab0b9');
  ctx.fillStyle = armGrad2;
  ctx.save();
  ctx.translate(s * 0.4, s * 0.02);
  ctx.rotate(rightArmAngle);
  roundRectPath(-s * 0.08, -s * 0.02, s * 0.16, s * 0.4, 6);
  ctx.fill();
  ctx.restore();

  // دەستکێش (gloves)
  ctx.fillStyle = '#e4e6ea';
  ctx.beginPath();
  ctx.ellipse(-s * 0.44, s * 0.36, s * 0.08, s * 0.09, 0.2, 0, Math.PI * 2);
  ctx.fill();

  const rightHandLocalX = 0, rightHandLocalY = s * 0.38;
  const rightGloveX = s * 0.4 + rightHandLocalX * Math.cos(rightArmAngle) - rightHandLocalY * Math.sin(rightArmAngle);
  const rightGloveY = s * 0.02 + rightHandLocalX * Math.sin(rightArmAngle) + rightHandLocalY * Math.cos(rightArmAngle);
  ctx.beginPath();
  ctx.ellipse(rightGloveX, rightGloveY, s * 0.08, s * 0.09, rightArmAngle - 0.2, 0, Math.PI * 2);
  ctx.fill();

  // ------- ئاڵای کوردستان لە دەستی چەپدا -------
  ctx.save();
  ctx.translate(-s * 0.44, s * 0.36);
  ctx.rotate(-0.55);

  // ڕاکێش (پۆڵ)
  const poleLen = s * 0.95;
  ctx.strokeStyle = '#c9cdd3';
  ctx.lineWidth = s * 0.035;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -poleLen);
  ctx.stroke();

  // شۆڕینی ئاڵاکە بە شێوەی شەپۆلاوی (فڕین لە بۆشاییدا)
  const flagW = s * 0.62, flagH = s * 0.40;
  const waveAmp = s * 0.045;
  const SEG = 8;
  ctx.save();
  ctx.translate(0, -poleLen);
  ctx.beginPath();
  ctx.moveTo(0, -flagH / 2);
  for (let i = 0; i <= SEG; i++) {
    const fx = (i / SEG) * flagW;
    const wob = Math.sin(astronautT * 5 + i * 0.9) * waveAmp * (i / SEG);
    ctx.lineTo(fx, -flagH / 2 + wob);
  }
  for (let i = SEG; i >= 0; i--) {
    const fx = (i / SEG) * flagW;
    const wob = Math.sin(astronautT * 5 + i * 0.9) * waveAmp * (i / SEG);
    ctx.lineTo(fx, flagH / 2 + wob);
  }
  ctx.closePath();
  ctx.clip();

  // سێ نوار: سوور، سپی، سەوز
  ctx.fillStyle = '#e2312d';
  ctx.fillRect(0, -flagH / 2 - waveAmp, flagW, flagH / 3 + waveAmp * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, -flagH / 6 - waveAmp, flagW, flagH / 3 + waveAmp * 2);
  ctx.fillStyle = '#149b45';
  ctx.fillRect(0, flagH / 6 - waveAmp, flagW, flagH / 3 + waveAmp * 2);

  // خۆری زێڕینی ناوەڕاست بە تیشکەکان
  const sunCx = flagW * 0.5, sunCy = 0;
  const sunR = flagH * 0.22;
  ctx.fillStyle = '#f2c500';
  const rayCount = 21;
  ctx.beginPath();
  for (let i = 0; i < rayCount * 2; i++) {
    const a = (i / (rayCount * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? sunR * 1.6 : sunR * 1.05;
    const rx = sunCx + Math.cos(a) * rr;
    const ry = sunCy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sunCx, sunCy, sunR, 0, Math.PI * 2);
  ctx.fillStyle = '#f9d949';
  ctx.fill();

  ctx.restore();
  ctx.restore();

  // ------- جلوبەرگی سەرەکی (لەش/torso) لەگەڵ ڕووناکی لایەنی -------
  const bodyGrad = ctx.createLinearGradient(-s * 0.3, 0, s * 0.3, 0);
  bodyGrad.addColorStop(0, '#c3c9d1');
  bodyGrad.addColorStop(0.45, '#fbfcfe');
  bodyGrad.addColorStop(1, '#9aa1ab');
  ctx.fillStyle = bodyGrad;
  roundRectPath(-s * 0.30, -s * 0.14, s * 0.60, s * 0.58, 11);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // چینی ناوەڕاست (فایبەرگلاس/کۆرسێت)
  ctx.strokeStyle = 'rgba(120,128,140,0.35)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-s * 0.28, s * 0.08);
  ctx.lineTo(s * 0.28, s * 0.08);
  ctx.stroke();

  // پانێلی کۆنترۆڵی سنگ (chest control module)
  const panelGrad = ctx.createLinearGradient(0, s * 0.02, 0, s * 0.2);
  panelGrad.addColorStop(0, '#7c8a9c');
  panelGrad.addColorStop(1, '#54606f');
  ctx.fillStyle = panelGrad;
  roundRectPath(-s * 0.16, s * 0.00, s * 0.32, s * 0.17, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(-s * 0.12 + i * s * 0.11, s * 0.035, s * 0.05, s * 0.02);
  }
  ctx.fillStyle = 'rgba(230,60,50,0.85)';
  ctx.beginPath();
  ctx.arc(-s * 0.10, s * 0.115, s * 0.014, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(90,220,120,0.85)';
  ctx.beginPath();
  ctx.arc(-s * 0.03, s * 0.115, s * 0.014, 0, Math.PI * 2);
  ctx.fill();

  // ------- کڵاوی سەری (هێلمێت) -------
  ctx.shadowBlur = 0;
  const helmetR = s * 0.335;
  const helmetGrad = ctx.createRadialGradient(-helmetR * 0.35, -s * 0.42, helmetR * 0.1, 0, -s * 0.3, helmetR * 1.15);
  helmetGrad.addColorStop(0, '#ffffff');
  helmetGrad.addColorStop(0.6, '#e8ebef');
  helmetGrad.addColorStop(1, '#b7bec8');
  ctx.beginPath();
  ctx.arc(0, -s * 0.30, helmetR, 0, Math.PI * 2);
  ctx.fillStyle = helmetGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // شووشەی ڕووی زێڕین (gold-mirrored visor) - وەک ڕاستەقینەی EVA
  ctx.beginPath();
  ctx.ellipse(s * 0.01, -s * 0.32, helmetR * 0.66, helmetR * 0.52, 0, 0, Math.PI * 2);
  const visorGrad = ctx.createLinearGradient(-helmetR * 0.5, -s * 0.5, helmetR * 0.5, -s * 0.16);
  visorGrad.addColorStop(0, '#3a2a06');
  visorGrad.addColorStop(0.28, '#a3730f');
  visorGrad.addColorStop(0.5, '#f4c65a');
  visorGrad.addColorStop(0.72, '#8a5f10');
  visorGrad.addColorStop(1, '#2a1c04');
  ctx.fillStyle = visorGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // تروسکایی و ڕەنگاوڕەنگی شووشەکە (وەک ڕاستەقینەی ئاوێنەیی)
  ctx.beginPath();
  ctx.ellipse(-helmetR * 0.18, -s * 0.42, helmetR * 0.18, helmetR * 0.1, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(helmetR * 0.2, -s * 0.24, helmetR * 0.1, helmetR * 0.055, 0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fill();

  // چوارچێوەی سپی هێلمێت لە سەرووی شووشە
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -s * 0.30, helmetR * 0.98, -2.5, -0.6);
  ctx.stroke();

  ctx.restore();
}

// بشقاوی ئاسمانی کە بە هێواشی بە دەوری سیستەمی خۆردا دەگەڕێت
function updateAndDrawExplosion(now) {
  const explElapsed = now - ufoExplosionStart;
  if (explElapsed < 320) {
    const ringP = explElapsed / 320;
    ctx.beginPath();
    ctx.arc(ufoExplosionOrigin.x, ufoExplosionOrigin.y, 6 + ringP * 55, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,220,150,${1 - ringP})`;
    ctx.lineWidth = 3 * (1 - ringP) + 1;
    ctx.stroke();
  }
  for (let i = ufoExplosionParticles.length - 1; i >= 0; i--) {
    const p = ufoExplosionParticles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life++;
    if (p.life > p.maxLife) { ufoExplosionParticles.splice(i, 1); continue; }
    const fade = 1 - p.life / p.maxLife;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * fade + 0.5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${p.color},${fade})`;
    ctx.fill();
  }
}

function scheduleUFOEntry() {
  const margin = 40;
  const corners = [
    { x: margin, y: margin },
    { x: W - margin, y: margin },
    { x: W - margin, y: H - margin },
    { x: margin, y: H - margin }
  ];
  const c = corners[Math.floor(Math.random() * 4)];
  ufoEntry = { cx: c.x, cy: c.y, start: performance.now(), duration: 900 };
}

function triggerUFOExplosion() {
  if (ufoExploding || !ufoAlive) return;
  ufoExploding = true;
  ufoAlive = false;
  playExplosionSound();
  isDraggingUFO = false;
  isDragging = false;
  ufoHeld = false;
  ufoShakeIntensity = 0;
  ufoShakeSamples = [];
  ufoExplosionStart = performance.now();
  ufoExplosionOrigin = { x: ufoScreenPos.x, y: ufoScreenPos.y };
  ufoExplosionParticles = [];
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 1.5 + Math.random() * 4.2;
    ufoExplosionParticles.push({
      x: ufoExplosionOrigin.x, y: ufoExplosionOrigin.y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: 0, maxLife: 30 + Math.random() * 30,
      r: 1.5 + Math.random() * 3,
      color: Math.random() < 0.5 ? '255,180,80' : '255,90,40'
    });
  }
}

function drawUFO() {
  const now = performance.now();

  if (ufoExploding) {
    updateAndDrawExplosion(now);
    if (ufoExplosionParticles.length === 0) {
      ufoExploding = false;
      scheduleUFOEntry();
    }
    return;
  }

  // کاتێک بەردەگیراوە (held)، ئاسۆیی نۆرمال ڕادەگیرێت تاوەکو بگیرێتەوە
  if (!ufoHeld) {
    ufoT += 0.0016;
  }
  const targetX = W * 0.5 + Math.cos(ufoT) * W * 0.42;
  const targetY = H * 0.5 + Math.sin(ufoT * 1.7) * H * 0.36 + Math.sin(ufoT * 0.4) * 18;

  let ux, uy, entryAlpha = 1;
  if (ufoHeld) {
    ux = ufoHeldPos.x;
    uy = ufoHeldPos.y;
    ufoShakeIntensity *= 0.94; // هێواش کەمبوونەوەی تووندی لەرزە
  } else if (ufoEntry) {
    const p = Math.min(1, (now - ufoEntry.start) / ufoEntry.duration);
    const eased = p * p * (3 - 2 * p);
    ux = ufoEntry.cx + (targetX - ufoEntry.cx) * eased;
    uy = ufoEntry.cy + (targetY - ufoEntry.cy) * eased;
    entryAlpha = Math.min(1, p * 1.4);
    if (p >= 1) { ufoEntry = null; ufoAlive = true; }
  } else if (!ufoAlive) {
    return;
  } else {
    ux = targetX;
    uy = targetY;
  }

  const tilt = Math.sin(ufoT * 2.3) * 0.12 + (ufoHeld ? (Math.random() - 0.5) * ufoShakeIntensity * 0.5 : 0);
  const bob = Math.sin(ufoT * 3.1) * 3;
  const s = 30;

  ufoScreenPos = { x: ux, y: uy + bob, r: s * 1.3 };

  ctx.save();
  ctx.globalAlpha = entryAlpha;
  ctx.translate(ux, uy + bob);
  ctx.rotate(tilt);

  {
    // هەڵقۆزی نەرم لە جیاتی shadowBlur (زۆر خێراتر)؛ کاتێک بگیردرێت بەرەو سوور دەچێت
    const hr = ufoHeld ? Math.floor(150 + 105 * ufoShakeIntensity) : 150;
    const hg = ufoHeld ? Math.floor(255 - 175 * ufoShakeIntensity) : 255;
    const ha = ufoHeld ? 0.16 + ufoShakeIntensity * 0.22 : 0.09;
    ctx.beginPath();
    ctx.arc(0, s * 0.1, s * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${hr},${hg},150,${ha})`;
    ctx.fill();
  }

  // تیشکی ژێری بشقاوەکە
  const beamGrad = ctx.createLinearGradient(0, s * 0.15, 0, s * 2.2);
  beamGrad.addColorStop(0, 'rgba(170,255,200,0.25)');
  beamGrad.addColorStop(1, 'rgba(170,255,200,0)');
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, s * 0.18);
  ctx.lineTo(s * 0.5, s * 0.18);
  ctx.lineTo(s * 1.05, s * 2.1);
  ctx.lineTo(-s * 1.05, s * 2.1);
  ctx.closePath();
  ctx.fillStyle = beamGrad;
  ctx.fill();

  // بەشی خوارەوەی بشقاوەکە (دیسک)
  const bodyGrad = ctx.createLinearGradient(-s, 0, s, 0);
  bodyGrad.addColorStop(0, '#6b7686');
  bodyGrad.addColorStop(0.5, '#dde3ea');
  bodyGrad.addColorStop(1, '#6b7686');
  ctx.beginPath();
  ctx.ellipse(0, s * 0.18, s * 1.15, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // گومبەزی شووشەیی سەرەوە
  const domeGrad = ctx.createRadialGradient(-s * 0.2, -s * 0.15, s * 0.05, 0, -s * 0.05, s * 0.7);
  domeGrad.addColorStop(0, 'rgba(225,255,235,0.95)');
  domeGrad.addColorStop(0.5, 'rgba(150,220,190,0.55)');
  domeGrad.addColorStop(1, 'rgba(90,150,140,0.25)');
  ctx.beginPath();
  ctx.ellipse(0, s * 0.06, s * 0.6, s * 0.42, 0, Math.PI, 0, false);
  ctx.fillStyle = domeGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // چرکەلێدانی ڕووناکییەکانی دەوری بشقاوەکە
  const lightCount = 6;
  for (let i = 0; i < lightCount; i++) {
    const a = (i / lightCount) * Math.PI * 2 + ufoT * 1.5;
    const lx = Math.cos(a) * s * 1.0;
    const ly = s * 0.18 + Math.sin(a) * s * 0.30;
    const blink = 0.4 + 0.6 * Math.max(0, Math.sin(time * 0.15 + i * 1.4));
    ctx.beginPath();
    ctx.arc(lx, ly, s * 0.06, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(150,255,190,${blink})`;
    ctx.fill();
  }

  ctx.beginPath();
  ctx.ellipse(0, s * 0.30, s * 0.85, s * 0.14, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.restore();
}

/* ---------------- کامێرای سێ-ڕەهەندی ---------------- */
const IS_NARROW = window.innerWidth <= 700;
const DEFAULT_ELEVATION = IS_NARROW ? 0.95 : 0.45; // لە مۆبایل لە سەرەوەوە دەبینرێت
let camAzimuth = -0.5;   // سوڕانەوە بە دەوری تەوەری Y (چەپ/ڕاست)
let camElevation = DEFAULT_ELEVATION; // سوڕانەوە بە دەوری تەوەری X (سەرەوە/خوارەوە)
let baseZoom = 1;  // ئەو زووم-ەی بەکارهێنەر بە سکڕۆڵ/پینچ کۆنترۆڵی دەکات
let zoom = 1;       // زووم-ی کۆتایی کە لە پرۆژێکشندا بەکاردێت (باسزووم × کاریگەری کامێرا)
const ZOOM_MIN = 0.35, ZOOM_MAX = 3.2;

// پان-ی کامێرا: خۆر هەمیشە لە ناوەڕاستی سوڕانەوەیە (x2=0,y2=0)، بۆیە بۆ فۆکەسکردنی
// هەسارەیەک بەبێ ئەوەی بچێتە ناو خۆرەوە، شوێنی هەسارە بۆ ناوەڕاستی شاشە ڕادەکێشین
// بە "پان" نەک بە سوڕاندنی کامێرا (سوڕاندن هەردووکیان بۆ هەمان خاڵ دەبات، خۆر هەروا لەوێیە)
let panX = 0, panY = 0;
let renderAzimuth = camAzimuth, renderElevation = camElevation;

// کامێرای سینەمایی: لە سەرەتادا لە دوورەوە دەگاتە ناو سیستەمەکە
let introStart = performance.now();
const introDuration = 2200;
const introFadeEl = document.getElementById('introFade');
if (introFadeEl) {
  requestAnimationFrame(() => {
    introFadeEl.style.transition = `opacity ${introDuration}ms ease-out`;
    introFadeEl.style.opacity = '0';
    setTimeout(() => { introFadeEl.style.display = 'none'; }, introDuration + 100);
  });
}

// خستنەوەی دیمەنی چاوەڕوانی (loading) کاتێک سیستەمەکە ئامادەیە بۆ دەستپێکردن
const loadingScreenEl = document.getElementById('loadingScreen');
function dismissLoadingScreen() {
  if (loadingScreenEl && loadingScreenEl.style.display !== 'none') {
    loadingScreenEl.style.opacity = '0';
    setTimeout(() => { loadingScreenEl.style.display = 'none'; }, 550);
  }
}
dismissLoadingScreen();
window.addEventListener('load', dismissLoadingScreen);
setTimeout(dismissLoadingScreen, 1000);

// پفڕی زووم بۆ سەر هەسارە کاتێک کرتەی لێدەکرێت
let zoomPunch = { active: false, cancelling: false, start: 0, duration: 900, cancelStart: 0, cancelFromBump: 0, targetPanX: 0, targetPanY: 0, punchAmt: 0, focusedPlanet: null, bumpValue: 0 };
const exitFocusBtn = document.getElementById('exitFocusBtn');

function showExitFocusBtn() {
  if (exitFocusBtn) {
    exitFocusBtn.style.opacity = '1';
    exitFocusBtn.style.pointerEvents = 'auto';
  }
}
function hideExitFocusBtn() {
  if (exitFocusBtn) {
    exitFocusBtn.style.opacity = '0';
    exitFocusBtn.style.pointerEvents = 'none';
  }
}
if (exitFocusBtn) {
  exitFocusBtn.addEventListener('click', () => {
    lastInteractionTime = performance.now();
    cancelCameraFocus();
  });
}

function cancelCameraFocus() {
  if (!zoomPunch.active || zoomPunch.cancelling) return;
  zoomPunch.cancelling = true;
  zoomPunch.cancelStart = performance.now();
  zoomPunch.cancelFromBump = zoomPunch.bumpValue;
}

// بەرزبوونەوەی نەرم لەگەڵ وەستانێکی کورت لە لووتکەدا: بەرزبوونەوە → وەستان → دابەزین
function trapezoidEase(t) {
  const rise = 0.32, hold = 0.26, fall = 0.42;
  if (t < rise) {
    const u = t / rise;
    return 1 - Math.pow(1 - u, 3);
  } else if (t < rise + hold) {
    return 1;
  } else {
    const u = (t - rise - hold) / fall;
    return 1 - Math.pow(Math.min(u, 1), 3);
  }
}

// سوڕاندنی خاوی خاڵێک بەبێ زووم/پان (بۆ دیاریکردنی شوێنی هەسارە پێش زووم)
function rotateOnly(x, y, z) {
  const x1 = x * camCosA - z * camSinA;
  const z1 = x * camSinA + z * camCosA;
  const y2 = y * camCosE - z1 * camSinE;
  const z2 = y * camSinE + z1 * camCosE;
  return { x2: x1, y2, z2 };
}

function updateCamTrig() {
  camCosA = Math.cos(renderAzimuth); camSinA = Math.sin(renderAzimuth);
  camCosE = Math.cos(renderElevation); camSinE = Math.sin(renderElevation);
}

function cameraZoomPunch(planet) {
  const pt = orbitPoint(planet.orbit, planet.angle);
  const local = rotateOnly(pt.x, pt.y, pt.z);
  // هەسارە دوورەکان (ئۆربیتی گەورەتر) زووم زیاترتر وەردەگرن تاکو هەموو جار هەست بە "چوونەژوورەوە"ی وردبین بکرێت
  const punchAmt = Math.min(1.55, 0.5 + planet.orbit / 420);
  zoomPunch = {
    active: true,
    cancelling: false,
    start: performance.now(),
    duration: 1700,
    cancelStart: 0,
    cancelFromBump: 0,
    // پان بەرەو نەرێتیی شوێنی هەسارە، تاکو هەسارە بگاتە ناوەڕاست و خۆر بەلای خۆیدا بچێتەوە
    targetPanX: -local.x2,
    targetPanY: -local.y2,
    punchAmt,
    focusedPlanet: planet,
    bumpValue: 0
  };
  showExitFocusBtn();
  playWhooshSound();
}

/* ---------------- سووڕانەوەی نەرمی بێ‌کارلێک (idle parallax drift) ---------------- */
let lastInteractionTime = performance.now();
let idleDriftAmount = 0;

function updateCameraEffects() {
  const now = performance.now();
  let introFactor = 1;
  let inIntro = false;
  if (now - introStart < introDuration) {
    inIntro = true;
    const t = (now - introStart) / introDuration;
    const eased = 1 - Math.pow(1 - t, 3);
    introFactor = 0.12 + eased * 0.88;
  }
  let punchFactor = 1;
  if (zoomPunch.active) {
    if (zoomPunch.cancelling) {
      const ct = (now - zoomPunch.cancelStart) / 450;
      if (ct >= 1) {
        zoomPunch.active = false;
        zoomPunch.cancelling = false;
        panX = 0;
        panY = 0;
        zoomPunch.bumpValue = 0;
        zoomPunch.focusedPlanet = null;
        hideExitFocusBtn();
      } else {
        const bump = zoomPunch.cancelFromBump * (1 - (1 - Math.pow(1 - ct, 3)));
        zoomPunch.bumpValue = bump;
        punchFactor = 1 + bump * zoomPunch.punchAmt;
        panX = zoomPunch.targetPanX * bump;
        panY = zoomPunch.targetPanY * bump;
      }
    } else {
      const t = (now - zoomPunch.start) / zoomPunch.duration;
      if (t >= 1) {
        zoomPunch.active = false;
        panX = 0;
        panY = 0;
        zoomPunch.bumpValue = 0;
        zoomPunch.focusedPlanet = null;
        hideExitFocusBtn();
      } else {
        const bump = trapezoidEase(t);
        zoomPunch.bumpValue = bump;
        punchFactor = 1 + bump * zoomPunch.punchAmt;
        panX = zoomPunch.targetPanX * bump;
        panY = zoomPunch.targetPanY * bump;
      }
    }
  }

  // چاودێری گەشتی سینەمایی (Cinematic Tour Camera Follow)
  if (tourActive) {
    const p = planets[tourIndex];
    if (p) {
      const pt = orbitPoint(p.orbit, p.angle);
      const local = rotateOnly(pt.x, pt.y, pt.z);
      const targetPanX = -local.x2;
      const targetPanY = -local.y2;
      panX += (targetPanX - panX) * 0.08;
      panY += (targetPanY - panY) * 0.08;
      const targetPunch = Math.min(1.55, 0.75 + p.orbit / 380);
      punchFactor = 1 + targetPunch;
      camAzimuth += 0.0022;
    }
  }

  // سووڕانەوەی نەرمی بێ‌کارلێک: تەنیا کاتێک هیچ ڕاکێشان و فۆکەس و گەشتێک چالاک نییە
  const idleFor = now - lastInteractionTime;
  const idleTarget = (!isDragging && !zoomPunch.active && !tourActive && idleFor > 3200) ? 1 : 0;
  idleDriftAmount += (idleTarget - idleDriftAmount) * 0.02;
  if (idleDriftAmount > 0.001) {
    const driftAz = Math.sin(now * 0.00035) * 0.05 * idleDriftAmount;
    const driftEl = Math.sin(now * 0.00022 + 1.4) * 0.025 * idleDriftAmount;
    renderAzimuth = camAzimuth + driftAz;
    renderElevation = camElevation + driftEl;
  } else {
    renderAzimuth = camAzimuth;
    renderElevation = camElevation;
  }

  const raw = baseZoom * introFactor * punchFactor;
  const lowerBound = inIntro ? 0.05 : ZOOM_MIN;
  zoom = Math.max(lowerBound, Math.min(ZOOM_MAX * 1.6, raw));
  updateCamTrig();
}

function project3D(x, y, z) {
  const x1 = x * camCosA - z * camSinA;
  const z1 = x * camSinA + z * camCosA;
  const y2 = y * camCosE - z1 * camSinE;
  const z2 = y * camSinE + z1 * camCosE;
  const maxOrbitY = orbitRadius(560) * Math.abs(camSinE);
  const safePortraitHeight = Math.max(1, H - 250);
  const portraitScale = W <= 700 && H > W && maxOrbitY > 0
    ? Math.min(1.9, Math.max(1, safePortraitHeight / (2 * maxOrbitY)))
    : 1;
  const depthScale = Math.max(0.6, Math.min(1.4, 1 + z2 / 900));
  return {
    sx: cx + (x1 + panX) * zoom,
    sy: cy + (y2 * portraitScale + panY) * zoom,
    z: z2,
    depthScale
  };
}
updateCamTrig();

// نیوەتیرەی ئۆربیت: لە دیسکتۆپ وەک جاران، لە مۆبایل دابەشکراو لە نێوان خۆر و لێوارەکانی شاشە
function orbitRadius(orbit) {
  if (W > 700) return orbit * sceneScale;
  const minR = sun.radius + 26;                 // یەکەم ئۆربیت لە دەرەوەی خۆر
  const maxR = Math.max(minR + 60, W / 2 - 24); // دوایین ئۆربیت لە ناو پانی شاشە
  return minR + (orbit - 85) / (560 - 85) * (maxR - minR);
}

function orbitPoint(orbit, angle) {
  const r = orbitRadius(orbit);
  return { x: Math.cos(angle) * r, y: 0, z: Math.sin(angle) * r };
}

/* ---------------- کرتەکردن و ڕاکێشان ---------------- */
let planetScreenPositions = [];

function getPlanetAt(mx, my) {
  const p0 = project3D(0, 0, 0);
  const dxSun = mx - p0.sx;
  const dySun = my - p0.sy;
  if (Math.sqrt(dxSun * dxSun + dySun * dySun) <= sun.radius * zoom + 8) {
    return sun;
  }
  for (let i = planetScreenPositions.length - 1; i >= 0; i--) {
    const p = planetScreenPositions[i];
    const dx = mx - p.x;
    const dy = my - p.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= p.radius + 8) return p.planet;
  }
  return null;
}

function isOverUFO(mx, my) {
  if (!ufoAlive || ufoExploding) return false;
  const dx = mx - ufoScreenPos.x;
  const dy = my - ufoScreenPos.y;
  return Math.sqrt(dx * dx + dy * dy) <= ufoScreenPos.r + 10;
}

function trackUFOShake(dx, dy) {
  const now = performance.now();
  ufoShakeSamples.push({ dx, dy, t: now });
  while (ufoShakeSamples.length && now - ufoShakeSamples[0].t > 700) ufoShakeSamples.shift();

  let reversals = 0;
  let totalMove = 0;
  for (let i = 0; i < ufoShakeSamples.length; i++) {
    totalMove += Math.abs(ufoShakeSamples[i].dx) + Math.abs(ufoShakeSamples[i].dy);
    if (i > 0) {
      const prev = ufoShakeSamples[i - 1].dx;
      const cur = ufoShakeSamples[i].dx;
      if (prev !== 0 && cur !== 0 && Math.sign(prev) !== Math.sign(cur)) reversals++;
    }
  }
  ufoShakeIntensity = Math.min(1, totalMove / 130);
  if (reversals >= 3 && totalMove > 90) {
    triggerUFOExplosion();
  }
}

let isDragging = false;
let dragStart = { x: 0, y: 0 };
let dragMoved = 0;
let lastPos = { x: 0, y: 0 };
let hoveredPlanet = null;
const supportsHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
const clickPulses = [];

function drawClickPulses() {
  for (let i = clickPulses.length - 1; i >= 0; i--) {
    const cp = clickPulses[i];
    cp.life++;
    const t = cp.life / cp.maxLife;
    if (t >= 1) { clickPulses.splice(i, 1); continue; }
    ctx.beginPath();
    ctx.arc(cp.x, cp.y, cp.r0 + t * cp.r0 * 1.4, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,255,255,${(1 - t) * 0.85})`;
    ctx.lineWidth = 2.4 * (1 - t) + 0.5;
    ctx.stroke();
  }
}

function pointerDown(x, y) {
  lastInteractionTime = performance.now();
  if (tourActive) stopTour();
  isDragging = true;
  dragMoved = 0;
  dragStart = { x, y };
  lastPos = { x, y };
  isDraggingUFO = isOverUFO(x, y);
  if (isDraggingUFO) {
    ufoShakeSamples = [];
    ufoShakeIntensity = 0;
    ufoHeld = true;
    ufoHeldPos = { x: ufoScreenPos.x, y: ufoScreenPos.y - Math.sin(ufoT * 3.1) * 3 };
  }
}

function pointerMove(x, y) {
  if (!isDragging) {
    const planet = getPlanetAt(x, y);
    const overUFO = isOverUFO(x, y);
    canvas.style.cursor = (planet || overUFO) ? 'pointer' : 'grab';
    hoveredPlanet = (planet && planet !== sun) ? planet : null;
    if (hoveredPlanet && hoveredPlanet.label) {
      planetTooltip.textContent = hoveredPlanet.label;
      planetTooltip.style.left = x + 'px';
      planetTooltip.style.top = y + 'px';
      planetTooltip.style.opacity = '1';
    } else {
      planetTooltip.style.opacity = '0';
    }
    return;
  }
  hoveredPlanet = null;
  planetTooltip.style.opacity = '0';
  lastInteractionTime = performance.now();
  const dx = x - lastPos.x;
  const dy = y - lastPos.y;
  dragMoved += Math.abs(dx) + Math.abs(dy);
  if (isDraggingUFO) {
    ufoHeldPos.x += dx;
    ufoHeldPos.y += dy;
    trackUFOShake(dx, dy);
  } else {
    camAzimuth += dx * 0.006;
    camElevation += dy * 0.006; // بێ سنوور، بۆ سوڕانەوەی تەواوی ٣٦٠ پلە
  }
  lastPos = { x, y };
  canvas.style.cursor = 'grabbing';
}

function pointerUp(x, y) {
  isDragging = false;
  if (isDraggingUFO && ufoHeld && ufoAlive) {
    // بەردەرکردنی بشقاوەکە: بە نەرمی دەگەڕێتەوە بۆ ڕێڕەوی خۆی
    ufoHeld = false;
    ufoEntry = { cx: ufoHeldPos.x, cy: ufoHeldPos.y, start: performance.now(), duration: 500 };
  }
  isDraggingUFO = false;
  if (dragMoved < 6) {
    const planet = getPlanetAt(x, y);
    if (planet === sun) {
      handleSunClick();
      const now = performance.now();
      if (now - lastSunEmailOpen >= 900) {
        lastSunEmailOpen = now;
        window.location.href = sun.link;
      }
    } else if (planet && planet.link) {
      const pos = planetScreenPositions.find(pp => pp.planet === planet);
      const px = pos ? pos.x : x, py = pos ? pos.y : y;
      const pr = pos ? pos.radius : 14;
      clickPulses.push({ x: px, y: py, r0: pr, life: 0, maxLife: 16 });
      cameraZoomPunch(planet);
      playPlanetChime(planet);
      const link = planet.link;
      if (link && (link.startsWith('https://') || link.startsWith('http://'))) {
        setTimeout(() => {
          const w = window.open(link, '_blank', 'noopener,noreferrer');
          if (w) w.opener = null;
        }, 560);
      }
    }
  }
  canvas.style.cursor = 'grab';
}

canvas.addEventListener('mousedown', e => {
  const rect = canvas.getBoundingClientRect();
  pointerDown(e.clientX - rect.left, e.clientY - rect.top);
});
window.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  pointerMove(e.clientX - rect.left, e.clientY - rect.top);
});
window.addEventListener('mouseup', e => {
  const rect = canvas.getBoundingClientRect();
  pointerUp(e.clientX - rect.left, e.clientY - rect.top);
});

// زوومکردن بە سکڕۆڵ
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  lastInteractionTime = performance.now();
  const factor = Math.exp(-e.deltaY * 0.0012);
  baseZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, baseZoom * factor));
}, { passive: false });

// پشتگیری تاچ (مۆبایل): یەک پەنجە = سوڕانەوە، دوو پەنجە = زووم
let lastTouchDist = null;
canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  lastInteractionTime = performance.now();
  const rect = canvas.getBoundingClientRect();
  if (e.touches.length === 1) {
    pointerDown(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
  } else if (e.touches.length === 2) {
    isDragging = false;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    lastTouchDist = Math.sqrt(dx * dx + dy * dy);
  }
}, { passive: true });

canvas.addEventListener('touchmove', e => {
  lastInteractionTime = performance.now();
  const rect = canvas.getBoundingClientRect();
  if (e.touches.length === 1) {
    e.preventDefault();
    pointerMove(e.touches[0].clientX - rect.left, e.touches[0].clientY - rect.top);
  } else if (e.touches.length === 2) {
    e.preventDefault();
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (lastTouchDist) {
      const factor = dist / lastTouchDist;
      baseZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, baseZoom * factor));
    }
    lastTouchDist = dist;
  }
}, { passive: false });

canvas.addEventListener('touchend', e => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  if (e.changedTouches.length) {
    pointerUp(e.changedTouches[0].clientX - rect.left, e.changedTouches[0].clientY - rect.top);
  }
  lastTouchDist = null;
});

canvas.style.cursor = 'grab';

/* ---------------- ئایکۆنە کۆنترۆڵەکان ---------------- */
let speedMultiplier = 1;
const speedBtn = document.getElementById('speedBtn');
const speeds = [0.5, 1, 2, 4];
let speedIdx = 1;
speedBtn.addEventListener('click', () => {
  speedIdx = (speedIdx + 1) % speeds.length;
  speedMultiplier = speeds[speedIdx];
  refreshLabels();
});

document.getElementById('resetBtn').addEventListener('click', () => {
  if (tourActive) stopTour();
  camAzimuth = -0.5;
  camElevation = DEFAULT_ELEVATION;
  baseZoom = 1;
  panX = 0;
  panY = 0;
});

/* ---------------- گەشتی سینەمایی بەناو هەسارەکان (Cinematic Tour) ---------------- */
let tourActive = false;
let tourIndex = 0;
let tourStepStart = 0;
const TOUR_STEP_DURATION = 4200; // 4.2 چرکە بۆ هەر هەسارەیەک
const tourBanner = document.getElementById('tourBanner');
const tourBannerText = document.getElementById('tourBannerText');
const tourProgressFill = document.getElementById('tourProgressFill');
const tourBtn = document.getElementById('tourBtn');
const stopTourBtn = document.getElementById('stopTourBtn');

function startTour() {
  if (tourActive) {
    stopTour();
    return;
  }
  tourActive = true;
  tourIndex = 0;
  tourStepStart = performance.now();
  if (zoomPunch.active) {
    zoomPunch.active = false;
    zoomPunch.cancelling = false;
    hideExitFocusBtn();
  }
  if (tourBtn) tourBtn.classList.add('active-tour');
  if (tourBanner) tourBanner.style.display = 'inline-flex';
  updateTourUI();
  playPlanetChime(planets[0]);
}

function stopTour() {
  if (!tourActive) return;
  tourActive = false;
  if (tourBtn) tourBtn.classList.remove('active-tour');
  if (tourBanner) tourBanner.style.display = 'none';
  if (tourProgressFill) tourProgressFill.style.width = '0%';
  refreshLabels();

  // بە نەرمی بگەڕێوە بۆ دیمەنی گشتی
  const startPanX = panX, startPanY = panY, startZoom = zoom;
  const returnStart = performance.now();
  function easeBack() {
    if (tourActive || zoomPunch.active) return;
    const t = Math.min(1, (performance.now() - returnStart) / 700);
    const ease = 1 - Math.pow(1 - t, 3);
    panX = startPanX * (1 - ease);
    panY = startPanY * (1 - ease);
    zoom = startZoom + (baseZoom - startZoom) * ease;
    if (t < 1) requestAnimationFrame(easeBack);
  }
  requestAnimationFrame(easeBack);
}

function nextTourPlanet() {
  tourIndex++;
  if (tourIndex >= planets.length) {
    stopTour();
    return;
  }
  tourStepStart = performance.now();
  updateTourUI();
  playPlanetChime(planets[tourIndex]);
}

function updateTourUI() {
  if (!tourActive) return;
  const p = planets[tourIndex];
  if (!p) return;
  const planetName = L(p);
  const platform = p.label || '';
  const stepText = `${tourIndex + 1}/${planets.length}`;
  if (tourBannerText) {
    tourBannerText.textContent = lang === 'en'
      ? `Tour: ${planetName} (${platform}) • ${stepText}`
      : `گەشت: ${planetName} (${platform}) • ${stepText}`;
  }
  refreshLabels();
}

if (tourBtn) tourBtn.addEventListener('click', () => {
  if (tourActive) stopTour();
  else startTour();
});
if (stopTourBtn) stopTourBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  stopTour();
});

/* ---------------- دۆخی پاتری و خێرایی (Battery Saver / Lite Mode) ---------------- */
let liteMode = false;
try {
  liteMode = localStorage.getItem('liteMode') === '1';
} catch (e) {}

const perfBtn = document.getElementById('perfBtn');

function toggleLiteMode() {
  liteMode = !liteMode;
  try { localStorage.setItem('liteMode', liteMode ? '1' : '0'); } catch (e) {}
  applyLiteMode();
}

function applyLiteMode() {
  if (liteMode) {
    perfLevel = 2;
    dprCap = 1.0;
    if (perfBtn) perfBtn.classList.add('active-lite');
  } else {
    perfLevel = 0;
    dprCap = IS_MOBILE ? 1.5 : 1.75;
    if (perfBtn) perfBtn.classList.remove('active-lite');
  }
  resize();
  refreshLabels();
}

if (perfBtn) perfBtn.addEventListener('click', toggleLiteMode);

/* ---------------- کۆنترۆڵەکانی مۆداڵی لیستی ئەکاونتەکان و شەیر ---------------- */
const linksModal = document.getElementById('linksModal');
const listBtn = document.getElementById('listBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
const shareBtn = document.getElementById('shareBtn');
const copyLinkBtn = document.getElementById('copyLinkBtn');
const toastMsg = document.getElementById('toastMsg');

function showToast(text) {
  if (toastMsg) {
    toastMsg.textContent = text;
    toastMsg.classList.add('show');
    setTimeout(() => toastMsg.classList.remove('show'), 2600);
  }
}

function openModal() {
  if (linksModal) linksModal.classList.add('active');
}
function closeModal() {
  if (linksModal) linksModal.classList.remove('active');
}

if (listBtn) listBtn.addEventListener('click', openModal);
if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
if (linksModal) {
  linksModal.addEventListener('click', (e) => {
    if (e.target === linksModal) closeModal();
  });
}

function copyPageLink() {
  const url = window.location.href;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => showToast(T('copied')));
  } else {
    showToast(T('copied'));
  }
}

if (copyLinkBtn) copyLinkBtn.addEventListener('click', copyPageLink);
if (shareBtn) {
  shareBtn.addEventListener('click', () => {
    if (navigator.share) {
      navigator.share({
        title: "LAWAND'S ACCOUNTS ♟️",
        text: T('shareText'),
        url: window.location.href
      }).catch(() => {});
    } else {
      copyPageLink();
    }
  });
}

// پڕکردنەوەی لیستی ئەکاونتەکان لە ناو مۆداڵ
const modalLinksContainer = document.getElementById('modalLinksContainer');
function renderModalLinks() {
  if (!modalLinksContainer) return;
  modalLinksContainer.innerHTML = '';
  planets.forEach(p => {
    const a = document.createElement('a');
    a.className = 'modal-link-item';
    a.href = p.link;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.innerHTML = `
      <div class="link-info-left">
        <span class="link-dot" style="background:${p.color};color:${p.color}"></span>
        <div class="link-texts">
          <span class="link-label-title">${p.label}</span>
          <span class="link-sub-desc">${lang === 'en' ? 'Planet ' + p.en : 'هەسارەی ' + p.name}</span>
        </div>
      </div>
      <span class="link-arrow">↗</span>
    `;
    modalLinksContainer.appendChild(a);
  });
}

/* ---------------- کورتبڕی تەختەکلیل (دیسکتۆپ) ---------------- */
window.addEventListener('keydown', e => {
  const KEY_ROT = 0.045;
  const KEY_ZOOM = 1.08;
  switch (e.key) {
    case 'ArrowLeft':
      lastInteractionTime = performance.now();
      camAzimuth -= KEY_ROT;
      e.preventDefault();
      break;
    case 'ArrowRight':
      lastInteractionTime = performance.now();
      camAzimuth += KEY_ROT;
      e.preventDefault();
      break;
    case 'ArrowUp':
      lastInteractionTime = performance.now();
      camElevation -= KEY_ROT;
      e.preventDefault();
      break;
    case 'ArrowDown':
      lastInteractionTime = performance.now();
      camElevation += KEY_ROT;
      e.preventDefault();
      break;
    case '+':
    case '=':
      lastInteractionTime = performance.now();
      baseZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, baseZoom * KEY_ZOOM));
      e.preventDefault();
      break;
    case '-':
    case '_':
      lastInteractionTime = performance.now();
      baseZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, baseZoom / KEY_ZOOM));
      e.preventDefault();
      break;
  }
});

/* ---------------- دەنگی ambient نەرم (Web Audio) ---------------- */
function ensureAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playWhooshSound() {
  try {
    const ac = ensureAudioCtx();
    const now = ac.currentTime;

    // نویزی فلتەرکراو کە بەرزی frequency-ی دەگۆڕێت بۆ کاریگەری "whoosh"
    const bufferSize = ac.sampleRate * 0.6;
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ac.createBufferSource();
    noise.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(1800, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.65);

    const whooshGain = ac.createGain();
    whooshGain.gain.setValueAtTime(0.0001, now);
    whooshGain.gain.exponentialRampToValueAtTime(0.16, now + 0.18);
    whooshGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    noise.connect(filter);
    filter.connect(whooshGain);
    whooshGain.connect(ac.destination);
    noise.start(now);
    noise.stop(now + 0.66);
  } catch (e) { /* Web Audio نەبوو یان ڕێگری کرا، هیچ مەکە */ }
}

function playExplosionSound() {
  try {
    const ac = ensureAudioCtx();
    const now = ac.currentTime;

    // گڕی تەقینەوە: بۆسی دابەزین بۆ frequency
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.35);
    const oscGain = ac.createGain();
    oscGain.gain.setValueAtTime(0.25, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(oscGain);
    oscGain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.45);

    // شریخە/نویز بۆ کاریگەری تەقینەوە
    const bufferSize = ac.sampleRate * 0.4;
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ac.createBufferSource();
    noise.buffer = buffer;
    const noiseFilter = ac.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(2500, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(300, now + 0.4);
    const noiseGain = ac.createGain();
    noiseGain.gain.setValueAtTime(0.35, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ac.destination);
    noise.start(now);
  } catch (e) { /* Web Audio نەبوو یان ڕێگری کرا، هیچ مەکە */ }
}

/* ---------------- ئاوازی مۆسیقای گەردوونی بۆ هەسارەکان (Planet Chimes) ---------------- */
const PLANET_CHIMES = {
  'عەتارد': { base: 880, harmonics: [1, 1.5, 2], decay: 0.9, type: 'sine' },
  'زووهرە': { base: 659.25, harmonics: [1, 1.5, 2.2], decay: 1.05, type: 'sine' },
  'زەوی':   { base: 523.25, harmonics: [1, 1.25, 1.5, 2], decay: 1.3, type: 'sine' },
  'مەریخ':   { base: 440, harmonics: [1, 1.5, 2.5], decay: 1.15, type: 'sine' },
  'موشتەری': { base: 196, harmonics: [1, 1.5, 2, 3], decay: 1.8, type: 'triangle' },
  'زوحەل':   { base: 246.94, harmonics: [1, 1.498, 2, 2.5], decay: 1.6, type: 'sine' },
  'ئۆرانۆس': { base: 392, harmonics: [1, 1.5, 2.25], decay: 1.35, type: 'sine' },
  'نپتۆن':   { base: 329.63, harmonics: [1, 1.5, 2, 2.75], decay: 1.5, type: 'sine' }
};

function playPlanetChime(p) {
  try {
    const ac = ensureAudioCtx();
    const now = ac.currentTime;
    const cfg = (p && PLANET_CHIMES[p.name]) || { base: 523.25, harmonics: [1, 1.5, 2], decay: 1.1, type: 'sine' };

    const masterGain = ac.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.22, now + 0.02);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + cfg.decay);
    masterGain.connect(ac.destination);

    cfg.harmonics.forEach((h, idx) => {
      const osc = ac.createOscillator();
      const hGain = ac.createGain();
      osc.type = cfg.type || 'sine';
      osc.frequency.setValueAtTime(cfg.base * h, now);
      osc.detune.setValueAtTime((idx - 1) * 3, now);

      const amp = 0.8 / (idx + 1);
      hGain.gain.value = amp;
      osc.connect(hGain);
      hGain.connect(masterGain);

      osc.start(now);
      osc.stop(now + cfg.decay + 0.1);
    });
  } catch (e) { /* بێدەنگ بە ئەگەر دەنگ ڕێگری لێکرابوو */ }
}

let audioCtx = null;
let ambientNodes = null;
let ambientOn = false;
const soundBtn = document.getElementById('soundBtn');

function startAmbient() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const master = audioCtx.createGain();
  master.gain.value = 0;
  master.connect(audioCtx.destination);
  master.gain.linearRampToValueAtTime(0.05, audioCtx.currentTime + 1.5);

  const osc1 = audioCtx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.value = 82;
  const osc2 = audioCtx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.value = 123.5;
  const osc3 = audioCtx.createOscillator();
  osc3.type = 'triangle';
  osc3.frequency.value = 164;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 700;

  const lfo = audioCtx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.value = 200;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);

  osc1.connect(filter);
  osc2.connect(filter);
  osc3.connect(filter);
  filter.connect(master);

  osc1.start(); osc2.start(); osc3.start(); lfo.start();
  ambientNodes = { master, osc1, osc2, osc3, lfo, filter };
}

function stopAmbient() {
  if (!ambientNodes || !audioCtx) return;
  const now = audioCtx.currentTime;
  ambientNodes.master.gain.linearRampToValueAtTime(0, now + 0.8);
  const nodes = ambientNodes;
  setTimeout(() => {
    [nodes.osc1, nodes.osc2, nodes.osc3, nodes.lfo].forEach(n => { try { n.stop(); } catch (e) {} });
  }, 900);
  ambientNodes = null;
}

soundBtn.addEventListener('click', () => {
  ambientOn = !ambientOn;
  if (ambientOn) {
    startAmbient();
  } else {
    stopAmbient();
  }
  refreshLabels();
});

/* ---------------- وێنەکێشان ---------------- */
let time = 0;

function drawStars() {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  const t = time * 0.02;
  for (let i = 0; i < stars.length; i++) {
    const st = stars[i];
    const alpha = 0.4 + 0.4 * Math.sin(t + st.twinkle);
    ctx.globalAlpha = alpha < 0.1 ? 0.1 : alpha;
    const d = st.r * 2;
    ctx.fillRect(cx + st.x - st.r, cy + st.y - st.r, d, d);
  }
  ctx.restore();
}

// پرشنگی ئاگر لە دەوری خۆر (embers)
const embers = [];
function spawnEmber(sx, sy, baseR) {
  const a = Math.random() * Math.PI * 2;
  const dist = baseR * (0.4 + Math.random() * 0.5);
  embers.push({
    x: sx + Math.cos(a) * dist,
    y: sy + Math.sin(a) * dist,
    vx: (Math.random() - 0.5) * 0.4,
    vy: -0.4 - Math.random() * 0.6,
    life: 0,
    maxLife: 40 + Math.random() * 40,
    r: 0.8 + Math.random() * 1.6
  });
}

/* ---------------- گڕ و زمانەی خۆر (solar prominences / flares) ---------------- */
const solarFlares = [];
function spawnSolarFlare(sx, sy, baseR) {
  const startAngle = Math.random() * Math.PI * 2;
  const arcSpan = 0.45 + Math.random() * 0.85;
  solarFlares.push({
    sx, sy, baseR,
    startAngle,
    arcSpan: arcSpan * (Math.random() < 0.5 ? 1 : -1),
    life: 0,
    maxLife: 95 + Math.random() * 75,
    seed: Math.random() * 10
  });
}

function updateAndDrawSolarFlares(sx, sy, baseR) {
  if (perfLevel >= 2) return;
  // دڵنیابە هەمیشە گڕی چالاکی خۆر لەسەر خۆر هەیە
  const flareChance = isMobileDevice ? 0.016 : 0.035;
  if (solarFlares.length < 3 && Math.random() < flareChance) {
    spawnSolarFlare(sx, sy, baseR);
  }
  for (let i = solarFlares.length - 1; i >= 0; i--) {
    const f = solarFlares[i];
    f.life++;
    const t = f.life / f.maxLife;
    if (t >= 1) { solarFlares.splice(i, 1); continue; }
    // بەرزی لووپەکە بە شێوەی سینوسی: لە خۆرەوە دەردەچێت و دووبارە دەگەڕێتەوە ناوی
    const reach = Math.sin(t * Math.PI) * baseR * (1.1 + Math.sin(f.seed) * 0.7);
    const segs = 26;
    const pts = [];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const a = f.startAngle + u * f.arcSpan;
      const bow = Math.sin(u * Math.PI) * reach;
      pts.push({
        x: sx + Math.cos(a) * (baseR + bow),
        y: sy + Math.sin(a) * (baseR + bow) * 0.98
      });
    }
    const alpha = Math.sin(t * Math.PI);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // چینی دەرەوە: هەیبەی ئاگرینی پلازما
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s].x, pts[s].y);
    ctx.strokeStyle = `rgba(255, 65, 15, ${alpha * 0.42})`;
    ctx.lineWidth = Math.max(3, baseR * 0.14 * (1 - t * 0.25));
    ctx.stroke();

    // چینی ناوەڕاست: تیشکی گەرمی زێڕین
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s].x, pts[s].y);
    ctx.strokeStyle = `rgba(255, 180, 45, ${alpha * 0.85})`;
    ctx.lineWidth = Math.max(1.8, baseR * 0.07 * (1 - t * 0.25));
    ctx.stroke();

    // ناوەکی سپی-گەرم
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s].x, pts[s].y);
    ctx.strokeStyle = `rgba(255, 250, 210, ${alpha * 0.95})`;
    ctx.lineWidth = Math.max(1, baseR * 0.025);
    ctx.stroke();

    // پرشنگی دەرپەڕیو لە لووتکەی لووپەکە
    if (t > 0.35 && t < 0.65 && Math.random() < 0.25 && embers.length < 50) {
      const midPt = pts[Math.floor(segs / 2)];
      embers.push({
        x: midPt.x,
        y: midPt.y,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -0.8 - Math.random() * 1.2,
        life: 0,
        maxLife: 35 + Math.random() * 35,
        r: 1 + Math.random() * 1.8
      });
    }
    ctx.restore();
  }
}

// تینتی سکرین کاتێک کامێرا لە نزیکی خۆرەوەیە (وەرم-تینت نەرم)
function drawSunProximityTint() {
  const p = project3D(0, 0, 0);
  const baseR = sun.radius * zoom;
  // ڕێژەی قەبارەی خۆر بەبەراورد لەگەڵ ئەندازەی شاشە
  const screenFrac = baseR / Math.min(W, H);
  const intensity = Math.max(0, Math.min(0.35, (screenFrac - 0.06) * 1.4));
  if (intensity <= 0.005) return;
  ctx.save();
  const g = ctx.createRadialGradient(p.sx, p.sy, baseR * 0.5, p.sx, p.sy, Math.max(W, H) * 0.75);
  g.addColorStop(0, `rgba(255,140,60,${intensity})`);
  g.addColorStop(1, 'rgba(255,100,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/* ---------------- تیشکی سینەمایی شکاوەی خۆر (Cinematic Sun Lens Flare) ---------------- */
function drawSunLensFlare() {
  if (perfLevel >= 2) return;
  const p0 = project3D(0, 0, 0);
  const sx = p0.sx, sy = p0.sy;

  // پشکنینی ئەوەی کە ئایا خۆر لە چوارچێوەی شاشەدایە
  if (sx < -140 || sx > W + 140 || sy < -140 || sy > H + 140) return;

  const baseR = sun.radius * zoom;
  const dx = cx - sx;
  const dy = cy - sy;

  ctx.save();

  // ١. تیشکی درێژی ئاسۆیی سینەمایی (Anamorphic Horizontal Flare Streak)
  const streakLen = Math.max(W, H) * 0.95;
  const streakGrad = ctx.createLinearGradient(sx - streakLen, sy, sx + streakLen, sy);
  streakGrad.addColorStop(0, 'rgba(80, 180, 255, 0)');
  streakGrad.addColorStop(0.38, 'rgba(100, 205, 255, 0.12)');
  streakGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.65)');
  streakGrad.addColorStop(0.62, 'rgba(255, 210, 120, 0.15)');
  streakGrad.addColorStop(1, 'rgba(255, 140, 50, 0)');

  ctx.fillStyle = streakGrad;
  ctx.fillRect(sx - streakLen, sy - 2.5, streakLen * 2, 5);

  // ٢. ئەڵقە و هالۆکانی سەر هێڵی ئۆپتیکاڵی کامێرا (Optical Ghosts)
  const ghosts = [
    { t: 0.28, r: baseR * 0.45, color: 'rgba(90, 220, 255, 0.20)' },
    { t: 0.55, r: baseR * 0.70, color: 'rgba(200, 90, 255, 0.13)' },
    { t: 0.82, r: baseR * 0.35, color: 'rgba(255, 220, 110, 0.16)' },
    { t: 1.25, r: baseR * 0.90, color: 'rgba(60, 255, 200, 0.10)' },
    { t: 1.55, r: baseR * 1.40, color: 'rgba(255, 140, 60, 0.07)' }
  ];

  ghosts.forEach(g => {
    const gx = sx + dx * g.t;
    const gy = sy + dy * g.t;
    if (gx > -60 && gx < W + 60 && gy > -60 && gy < H + 60) {
      ctx.beginPath();
      ctx.arc(gx, gy, g.r, 0, Math.PI * 2);
      ctx.fillStyle = g.color;
      ctx.fill();
    }
  });

  ctx.restore();
}

function drawSun() {
  const p = project3D(0, 0, 0);
  const pulse = 1 + Math.sin(time * 0.02) * 0.045 + Math.sin(time * 0.007) * 0.02;
  const baseR = sun.radius * zoom * pulse;

  // هەیبەی ڕووناکی دەرەوە
  const glow = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, baseR * 2.2);
  glow.addColorStop(0, 'rgba(255,170,60,0.45)');
  glow.addColorStop(0.4, 'rgba(255,110,25,0.18)');
  glow.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.beginPath();
  ctx.arc(p.sx, p.sy, baseR * 2.2, 0, Math.PI * 2);
  ctx.fillStyle = glow;
  ctx.fill();

  // تیشکەکان (ڕەنگی ڕاستەوخۆ، بێ گرادیێنتی جیاواز بۆ هەر تیشکێک)
  ctx.save();
  ctx.lineCap = 'round';
  const rayCount = perfLevel >= 2 ? 8 : 12;
  for (let i = 0; i < rayCount; i++) {
    const a = (i / rayCount) * Math.PI * 2 + time * 0.0015;
    const flick = 0.6 + 0.4 * Math.sin(time * 0.03 + i * 1.7);
    const rLen = baseR * (1.4 + 0.8 * flick);
    ctx.strokeStyle = `rgba(255,175,70,${0.32 * flick})`;
    ctx.lineWidth = baseR * 0.09 * flick;
    ctx.beginPath();
    ctx.moveTo(p.sx + Math.cos(a) * baseR * 0.95, p.sy + Math.sin(a) * baseR * 0.95);
    ctx.lineTo(p.sx + Math.cos(a) * rLen, p.sy + Math.sin(a) * rLen);
    ctx.stroke();
  }
  ctx.restore();

  // تۆپی خۆر
  const lightX = p.sx - baseR * 0.4;
  const lightY = p.sy - baseR * 0.4;
  const sphereGrad = ctx.createRadialGradient(lightX, lightY, baseR * 0.05, p.sx, p.sy, baseR * 1.15);
  sphereGrad.addColorStop(0, '#fff2b0');
  sphereGrad.addColorStop(0.5, '#ffb347');
  sphereGrad.addColorStop(1, '#c8410a');
  ctx.beginPath();
  ctx.arc(p.sx, p.sy, baseR, 0, Math.PI * 2);
  ctx.fillStyle = sphereGrad;
  ctx.fill();

  const shadeGrad = ctx.createRadialGradient(lightX, lightY, baseR * 0.2, p.sx, p.sy, baseR * 1.1);
  shadeGrad.addColorStop(0, 'rgba(255,255,255,0)');
  shadeGrad.addColorStop(0.7, 'rgba(0,0,0,0)');
  shadeGrad.addColorStop(1, 'rgba(90,10,0,0.4)');
  ctx.fillStyle = shadeGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(p.sx, p.sy, baseR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,220,150,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();

  updateAndDrawSolarFlares(p.sx, p.sy, baseR);

  // پرشنگی ئاگر (embers)
  if (perfLevel < 2 && embers.length < 50 && Math.random() < (IS_MOBILE ? 0.15 : 0.3)) spawnEmber(p.sx, p.sy, baseR);
  for (let i = embers.length - 1; i >= 0; i--) {
    const e = embers[i];
    e.x += e.vx;
    e.y += e.vy;
    e.life++;
    if (e.life > e.maxLife) { embers.splice(i, 1); continue; }
    const fadeP = e.life / e.maxLife;
    const alpha = fadeP < 0.2 ? fadeP / 0.2 : 1 - (fadeP - 0.2) / 0.8;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * zoom, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,200,80,${Math.max(alpha, 0) * 0.9})`;
    ctx.fill();
  }

  const sunZoomLabelFactor = Math.max(0.4, Math.min(1.6, zoom));
  const sunLabelScale = labelFontScale * sunZoomLabelFactor;
  if (W > 700) {
    ctx.font = `bold ${Math.round(15 * sunLabelScale)}px Vazirmatn, Segoe UI, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(40,10,0,0.75)';
    ctx.strokeText(L(sun), p.sx, p.sy + baseR + 26 * sunLabelScale);
    ctx.fillStyle = 'rgba(255,235,190,0.95)';
    ctx.fillText(L(sun), p.sx, p.sy + baseR + 26 * sunLabelScale);
  }
}

function traceOrbit(orbit) {
  const SEGMENTS = 56;
  for (let i = 0; i <= SEGMENTS; i++) {
    const a = (i / SEGMENTS) * Math.PI * 2;
    const r = orbitRadius(orbit);
    const proj = project3D(Math.cos(a) * r, 0, Math.sin(a) * r);
    if (i === 0) ctx.moveTo(proj.sx, proj.sy);
    else ctx.lineTo(proj.sx, proj.sy);
  }
}

// هێڵی خولگەی نیۆنی درەوشاوەی هەسارەکان (Pulsing Neon Orbit Rings)
function drawOrbits() {
  const focused = zoomPunch.active ? zoomPunch.focusedPlanet : null;

  // ١. هێڵی بنەڕەتی ئۆربیتەکان
  ctx.beginPath();
  for (let i = 0; i < planets.length; i++) {
    if (planets[i] !== focused) traceOrbit(planets[i].orbit);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // ٢. ڕێڕەوی نیۆنی درەوشاوەی دوای هەسارەکان (Pulsing Neon Streams)
  if (perfLevel < 2) {
    ctx.save();
    ctx.lineCap = 'round';
    planets.forEach(p => {
      const trailSpan = 0.55;
      const segs = 14;
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const a = p.angle - trailSpan * (1 - u);
        const r = orbitRadius(p.orbit);
        const proj = project3D(Math.cos(a) * r, 0, Math.sin(a) * r);
        if (s === 0) ctx.moveTo(proj.sx, proj.sy);
        else ctx.lineTo(proj.sx, proj.sy);
      }
      ctx.strokeStyle = p.glowColor || 'rgba(100, 200, 255, 0.35)';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // خاڵی فۆتۆنی خێرای نیۆنی کە بە ئۆربیتەکەدا دەسوڕێتەوە
      const pulseA = (time * 0.012 + p.orbit * 0.02) % (Math.PI * 2);
      const pr = orbitRadius(p.orbit);
      const pulseProj = project3D(Math.cos(pulseA) * pr, 0, Math.sin(pulseA) * pr);
      ctx.beginPath();
      ctx.arc(pulseProj.sx, pulseProj.sy, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    });
    ctx.restore();
  }

  // ٣. ئۆربیتی هەسارەی فۆکەسکراو
  if (focused) {
    const b = zoomPunch.bumpValue;
    ctx.beginPath();
    traceOrbit(focused.orbit);
    ctx.strokeStyle = focused.glowColor || `rgba(255,255,255,${0.1 + b * 0.6})`;
    ctx.lineWidth = 1.4 + b * 2.2;
    ctx.stroke();
  }
}

// وێنەی هەسارەی دەستکردی بچووک (satellite)
function drawSatelliteIcon(x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // پانێلە خۆرەکان (چەپ و ڕاست)
  ctx.fillStyle = '#3a6fd8';
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = Math.max(0.3, s * 0.06);
  ctx.fillRect(-s * 1.7, -s * 0.28, s * 1.1, s * 0.56);
  ctx.strokeRect(-s * 1.7, -s * 0.28, s * 1.1, s * 0.56);
  ctx.fillRect(s * 0.6, -s * 0.28, s * 1.1, s * 0.56);
  ctx.strokeRect(s * 0.6, -s * 0.28, s * 1.1, s * 0.56);

  // بازووی بەستەرکەرەوە
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.moveTo(-s * 0.6, 0);
  ctx.lineTo(-s * 0.42, 0);
  ctx.moveTo(s * 0.42, 0);
  ctx.lineTo(s * 0.6, 0);
  ctx.stroke();

  // لەشی سەرەکی
  ctx.fillStyle = '#d9dde3';
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = Math.max(0.3, s * 0.08);
  ctx.fillRect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.84);
  ctx.strokeRect(-s * 0.42, -s * 0.42, s * 0.84, s * 0.84);

  // ئانتێن
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.42);
  ctx.lineTo(0, -s * 1.0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -s * 1.0, s * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fill();

  ctx.restore();
}

/* ---------------- وێنەی ئامادەکراوی هەسارەکان (sprite) بۆ خێرایی ----------------
   لە جیاتی کێشانی گرادیێنت و چاڵ و بەند هەموو فرەیمێک، یەکجار دەکێشرێت و دواتر drawImage دەکرێت */
const SPRITE_SIZE = 192;
let planetOverlay = null;

function paintPlanetBase(g, p, x0, y0, r) {
  g.save();
  g.beginPath();
  g.arc(x0, y0, r, 0, Math.PI * 2);
  g.clip();

  const lx = x0 - r * 0.42, ly = y0 - r * 0.42;
  const sg = g.createRadialGradient(lx, ly, r * 0.04, x0, y0, r * 1.15);
  sg.addColorStop(0, shadeColor(p.color, 0.4));
  sg.addColorStop(0.45, p.color);
  sg.addColorStop(0.85, p.color2 || shadeColor(p.color, -0.4));
  sg.addColorStop(1, shadeColor(p.color, -0.65));
  g.fillStyle = sg;
  g.fillRect(x0 - r, y0 - r, r * 2, r * 2);

  if (p.craters) {
    [[-0.3,-0.2,0.22],[0.25,0.25,0.18],[-0.15,0.3,0.15],[0.3,-0.15,0.14],[-0.05,-0.38,0.12]].forEach(([ox, oy, cr]) => {
      g.fillStyle = 'rgba(55,48,42,0.35)';
      g.beginPath();
      g.arc(x0 + ox * r, y0 + oy * r, cr * r, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.beginPath();
      g.arc(x0 + (ox + 0.04) * r, y0 + (oy + 0.04) * r, cr * r * 0.82, 0, Math.PI * 2);
      g.fill();
    });
  }

  if (p.venusClouds) {
    g.globalAlpha = 0.3;
    g.fillStyle = '#fff2bf';
    for (let b = -2; b <= 2; b++) {
      g.beginPath();
      g.ellipse(x0, y0 + b * r * 0.3, r * 0.98, r * 0.12, 0.18, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  if (p.earthLike) {
    g.globalAlpha = 0.58;
    g.fillStyle = '#2ea44e';
    [[-0.38, -0.22, 0.38], [0.28, 0.12, 0.34], [-0.12, 0.36, 0.28], [0.18, -0.32, 0.22], [-0.35, 0.18, 0.22]].forEach(([ox, oy, rr]) => {
      g.beginPath();
      g.arc(x0 + ox * r, y0 + oy * r, rr * r, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = '#ffffff';
    g.globalAlpha = 0.85;
    g.beginPath();
    g.ellipse(x0, y0 - r * 0.88, r * 0.45, r * 0.18, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(x0, y0 + r * 0.88, r * 0.4, r * 0.16, 0, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }

  if (p.marsPoles) {
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath();
    g.ellipse(x0, y0 - r * 0.86, r * 0.36, r * 0.16, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(70,25,12,0.35)';
    g.beginPath();
    g.ellipse(x0 - r * 0.15, y0 + r * 0.12, r * 0.55, r * 0.24, 0.2, 0, Math.PI * 2);
    g.fill();
  }

  if (p.bands) {
    const bandCount = 6;
    for (let i = 0; i < bandCount; i++) {
      const by = y0 - r + (i + 0.6) * (r * 2 / bandCount);
      g.fillStyle = i % 2 === 0 ? 'rgba(95, 40, 12, 0.32)' : 'rgba(255, 235, 195, 0.25)';
      g.fillRect(x0 - r, by - r * 0.1, r * 2, r * 0.18);
    }
    if (p.redSpot) {
      const spotX = x0 + r * 0.32, spotY = y0 + r * 0.28;
      g.beginPath();
      g.ellipse(spotX, spotY, r * 0.26, r * 0.16, -0.1, 0, Math.PI * 2);
      g.fillStyle = '#b83b1d';
      g.fill();
      g.beginPath();
      g.ellipse(spotX, spotY, r * 0.15, r * 0.09, -0.1, 0, Math.PI * 2);
      g.fillStyle = '#e86a43';
      g.fill();
    }
  }

  if (p.neptuneStorm) {
    g.globalAlpha = 0.4;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(x0 - r * 0.2, y0 - r * 0.25, r * 0.3, r * 0.08, 0.2, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(x0 + r * 0.25, y0 + r * 0.2, r * 0.22, r * 0.06, -0.1, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }
  g.restore();
}

function getPlanetSprite(p) {
  if (p.sprite) return p.sprite;
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_SIZE;
  paintPlanetBase(c.getContext('2d'), p, SPRITE_SIZE / 2, SPRITE_SIZE / 2, SPRITE_SIZE / 2 - 1);
  p.sprite = c;
  return c;
}

// ڕووناکی و سێبەری هاوبەش بۆ هەموو هەسارەکان (یەک وێنە)
function getPlanetOverlay() {
  if (planetOverlay) return planetOverlay;
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_SIZE;
  const g = c.getContext('2d');
  const x0 = SPRITE_SIZE / 2, y0 = SPRITE_SIZE / 2, r = SPRITE_SIZE / 2 - 1;
  const lx = x0 - r * 0.42, ly = y0 - r * 0.42;
  g.beginPath();
  g.arc(x0, y0, r, 0, Math.PI * 2);
  g.clip();
  const spec = g.createRadialGradient(lx, ly, r * 0.02, lx, ly, r * 0.55);
  spec.addColorStop(0, 'rgba(255,255,255,0.45)');
  spec.addColorStop(0.5, 'rgba(255,255,255,0.08)');
  spec.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = spec;
  g.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  const shade = g.createRadialGradient(lx, ly, r * 0.2, x0, y0, r * 1.15);
  shade.addColorStop(0, 'rgba(255,255,255,0)');
  shade.addColorStop(0.65, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.52)');
  g.fillStyle = shade;
  g.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  planetOverlay = c;
  return c;
}

function drawPlanet(p) {
  const pt = orbitPoint(p.orbit, p.angle);
  const proj = project3D(pt.x, pt.y, pt.z);
  const NARROW = W <= 700;
  const visualScale = NARROW ? 0.55 : (sceneScale < 1 ? Math.max(1.05, sceneScale + 0.35) : 1.15);
  const satMoonScale = NARROW ? 0.55 : 1;
  const r = p.radius * visualScale * zoom * proj.depthScale;

  planetScreenPositions.push({ x: proj.sx, y: proj.sy, radius: Math.max(r, 7), planet: p });

  p.trail.push({ x: proj.sx, y: proj.sy });
  if (p.trail.length > 26) p.trail.shift();

  // LOD: کاتێک زووم زۆر دوورە
  if (r < 2.2) {
    ctx.beginPath();
    ctx.arc(proj.sx, proj.sy, Math.max(1.4, r * 1.8), 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    if (zoom < 0.7) {
      ctx.font = `${Math.round(11 * labelFontScale)}px Vazirmatn, Segoe UI, sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.textAlign = 'center';
      ctx.fillText(L(p), proj.sx, proj.sy - 8 * labelFontScale);
    }
    return;
  }

  // تراکی ئۆربیت: ٤ بەش بە یەک stroke هەر بەشێک (نەک ٢٥ stroke)
  if (perfLevel < 2 && p.trail.length > 6) {
    if (!p.trailRGB) p.trailRGB = shadeColor(p.color, 0.1).slice(4, -1);
    const n = p.trail.length, groups = 4, per = Math.ceil((n - 1) / groups);
    ctx.lineCap = 'round';
    for (let gi = 0; gi < groups; gi++) {
      const a = gi * per, b = Math.min(n - 1, (gi + 1) * per);
      if (a >= b) break;
      const age = (gi + 0.5) / groups;
      ctx.beginPath();
      ctx.moveTo(p.trail[a].x, p.trail[a].y);
      for (let i = a + 1; i <= b; i++) ctx.lineTo(p.trail[i].x, p.trail[i].y);
      ctx.strokeStyle = `rgba(${p.trailRGB},${age * 0.35})`;
      ctx.lineWidth = Math.max(0.6, r * 0.35 * age);
      ctx.stroke();
    }
  }

  // بەرگەهەوای درەوشاوە
  if (p.glowColor && r > 3) {
    const atmosGrad = ctx.createRadialGradient(proj.sx, proj.sy, r * 0.85, proj.sx, proj.sy, r * 1.45);
    atmosGrad.addColorStop(0, p.glowColor);
    atmosGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(proj.sx, proj.sy, r * 1.45, 0, Math.PI * 2);
    ctx.fillStyle = atmosGrad;
    ctx.fill();
  }

  // ئاڵقەی ئۆرانۆس
  if (p.uranusRings && r > 5) {
    ctx.save();
    ctx.translate(proj.sx, proj.sy);
    ctx.rotate(1.25);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.75, r * 1.75 * 0.18, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(140, 245, 235, 0.4)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  // کوسوف/تێپەڕین لەگەڵ خۆر
  const sunProj = project3D(0, 0, 0);
  const dxSun = proj.sx - sunProj.sx, dySun = proj.sy - sunProj.sy;
  const distToSun = Math.sqrt(dxSun * dxSun + dySun * dySun);
  const eclipseR = sun.radius * zoom * 1.15;
  let eclipseFactor = 0;
  if (proj.z > 0 && distToSun < eclipseR + r) {
    eclipseFactor = Math.max(0, 1 - distToSun / (eclipseR + r));
  }
  let transitFactor = 0;
  if (proj.z < 0 && distToSun < eclipseR + r * 1.6) {
    transitFactor = Math.max(0, 1 - distToSun / (eclipseR + r * 1.6));
  }

  // ئاڵقەی زوحەل
  if (p.ring && r > 5) {
    ctx.save();
    ctx.translate(proj.sx, proj.sy);
    ctx.rotate(camAzimuth * 0.4 - 0.3);
    const ringGrad = ctx.createLinearGradient(-r * 2.3, 0, r * 2.3, 0);
    ringGrad.addColorStop(0, 'rgba(160,135,95,0.1)');
    ringGrad.addColorStop(0.2, 'rgba(235,215,165,0.9)');
    ringGrad.addColorStop(0.48, 'rgba(255,245,210,0.3)');
    ringGrad.addColorStop(0.52, 'rgba(40,30,20,0.85)');
    ringGrad.addColorStop(0.56, 'rgba(255,245,210,0.4)');
    ringGrad.addColorStop(0.8, 'rgba(235,215,165,0.9)');
    ringGrad.addColorStop(1, 'rgba(160,135,95,0.1)');
    ctx.strokeStyle = ringGrad;
    [1.45, 1.68, 1.95, 2.22].forEach((mult, idx) => {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * mult, r * mult * 0.285, 0, 0, Math.PI * 2);
      ctx.lineWidth = idx === 3 ? 2.2 : 3.8;
      ctx.stroke();
    });
    ctx.restore();
  }

  // تۆپی هەسارە (وێنەی ئامادەکراو)
  ctx.drawImage(getPlanetSprite(p), proj.sx - r, proj.sy - r, r * 2, r * 2);

  // بەشە جووڵاوەکان: هەوری زەوی و زریانی مریخ
  if ((p.earthLike && r > 5) || (p.dustStorm && r > 3)) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
    ctx.clip();
    if (p.earthLike) {
      if (!p.cloudRot) p.cloudRot = Math.random() * Math.PI * 2;
      p.cloudRot += 0.0025 * speedMultiplier;
      ctx.globalAlpha = 0.48;
      ctx.fillStyle = '#ffffff';
      const cloudBlobs = [
        [0.0, -0.3, 0.32], [0.42, -0.05, 0.26], [-0.42, 0.08, 0.28],
        [0.18, 0.36, 0.24], [-0.22, -0.48, 0.2], [0.48, 0.38, 0.18]
      ];
      cloudBlobs.forEach(([ox, oy, rr], i) => {
        const a = p.cloudRot + i * 0.95;
        const cox = ox * Math.cos(a) - oy * Math.sin(a) * 0.3;
        const coy = oy * Math.cos(a) * 0.3 + ox * Math.sin(a);
        ctx.beginPath();
        ctx.ellipse(proj.sx + cox * r, proj.sy + coy * r * 0.9, rr * r * 1.35, rr * r * 0.58, a, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    if (p.dustStorm) {
      if (!p.stormRot) p.stormRot = Math.random() * Math.PI * 2;
      p.stormRot += 0.004 * speedMultiplier;
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = '#e27546';
      [[0.1, -0.2, 0.5], [-0.3, 0.25, 0.38], [0.35, 0.3, 0.3]].forEach(([ox, oy, rr], i) => {
        const a = p.stormRot + i * 1.6;
        const sox = ox * Math.cos(a) - oy * Math.sin(a) * 0.4;
        const soy = oy * Math.cos(a) * 0.4 + ox * Math.sin(a);
        ctx.beginPath();
        ctx.ellipse(proj.sx + sox * r, proj.sy + soy * r * 0.9, rr * r, rr * r * 0.6, a, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }

  // ڕووناکی و سێبەر
  ctx.drawImage(getPlanetOverlay(), proj.sx - r, proj.sy - r, r * 2, r * 2);

  if (eclipseFactor > 0) {
    ctx.beginPath();
    ctx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0,0,0,${eclipseFactor * 0.6})`;
    ctx.fill();
  }

  if (transitFactor > 0) {
    ctx.beginPath();
    ctx.arc(proj.sx, proj.sy, r * 1.12, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,200,120,${transitFactor * 0.8})`;
    ctx.lineWidth = Math.max(1, r * 0.18);
    ctx.stroke();
  }

  // هەڵقۆزی فۆکەس
  if (zoomPunch.active && zoomPunch.focusedPlanet === p) {
    const b = zoomPunch.bumpValue;
    ctx.save();
    ctx.globalAlpha = b;
    for (let ring = 0; ring < 2; ring++) {
      const ringR = r * (1.35 + ring * 0.28 + b * 0.15);
      ctx.beginPath();
      ctx.arc(proj.sx, proj.sy, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.6 - ring * 0.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  // ناوەکان (بێ shadowBlur؛ بە دەورەیەکی تاریک خوێندنەوەیان ڕوونە)
  const isHovered = supportsHover && hoveredPlanet === p;
  const zoomLabelFactor = Math.max(0.4, Math.min(1.6, zoom));
  const labelScale = (isHovered ? labelFontScale * 1.35 : labelFontScale) * zoomLabelFactor;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  const showPlanetName = !NARROW || isHovered || (zoomPunch.active && zoomPunch.focusedPlanet === p);
  if (showPlanetName) {
    ctx.font = `bold ${Math.round(15 * labelScale)}px Vazirmatn, Segoe UI, sans-serif`;
    ctx.strokeText(L(p), proj.sx, proj.sy - r - 10 * labelScale);
    ctx.fillStyle = isHovered ? '#ffffff' : 'rgba(255,255,255,0.92)';
    ctx.fillText(L(p), proj.sx, proj.sy - r - 10 * labelScale);
  }

  const showAccountLabel = !NARROW || zoom > 1.15 || (zoomPunch.active && zoomPunch.focusedPlanet === p);
  if (p.label && showAccountLabel) {
    const accountLabelScale = NARROW ? Math.max(labelScale, 1) : labelScale;
    ctx.font = `600 ${Math.round((NARROW ? 12 : 11) * accountLabelScale)}px Vazirmatn, Segoe UI, sans-serif`;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(p.label, proj.sx, proj.sy + r + 16 * labelScale);
    ctx.fillStyle = isHovered ? '#ffdd55' : 'rgba(255,220,130,0.88)';
    ctx.fillText(p.label, proj.sx, proj.sy + r + 16 * labelScale);
  }

  // تەکە بەردەکان (لە مۆبایل نیشان نادرێن)
  if (perfLevel < 2 && W > 700) {
    p.rocks.forEach(rock => {
      rock.angle += rock.speed * speedMultiplier;
      rock.rot += rock.rotSpeed * speedMultiplier;
      const rx = proj.sx + Math.cos(rock.angle) * rock.orbitR * zoom * proj.depthScale;
      const ry = proj.sy + Math.sin(rock.angle) * rock.orbitR * zoom * proj.depthScale * 0.6;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(rock.rot);
      ctx.beginPath();
      rock.verts.forEach((v, i) => {
        const vx = v.x * zoom * proj.depthScale;
        const vy = v.y * zoom * proj.depthScale;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      });
      ctx.closePath();
      ctx.fillStyle = rock.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 0.6;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  // مانگ (تەنیا زەوی)
  if (p.moon) {
    const moon = p.moon;
    moon.angle += moon.speed * speedMultiplier;
    const mOrbit = moon.orbitR * zoom * proj.depthScale * satMoonScale;
    const mx = proj.sx + Math.cos(moon.angle) * mOrbit;
    const my = proj.sy + Math.sin(moon.angle) * mOrbit * 0.6;
    const mr = Math.max(2, moon.radius * zoom * proj.depthScale * satMoonScale);

    ctx.beginPath();
    ctx.ellipse(proj.sx, proj.sy, mOrbit, mOrbit * 0.6, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    const moonLightX = mx - mr * 0.35;
    const moonLightY = my - mr * 0.35;
    const moonGrad = ctx.createRadialGradient(moonLightX, moonLightY, mr * 0.1, mx, my, mr * 1.15);
    moonGrad.addColorStop(0, '#fdfcf7');
    moonGrad.addColorStop(0.45, '#d0cec4');
    moonGrad.addColorStop(1, '#56534b');
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fillStyle = moonGrad;
    ctx.fill();

    ctx.fillStyle = 'rgba(70,68,62,0.32)';
    ctx.beginPath();
    ctx.arc(mx - mr * 0.22, my - mr * 0.18, mr * 0.28, 0, Math.PI * 2);
    ctx.arc(mx + mr * 0.30, my + mr * 0.18, mr * 0.20, 0, Math.PI * 2);
    ctx.fill();

    if (isHovered || (zoomPunch.active && zoomPunch.focusedPlanet === p)) {
      ctx.font = `${Math.round(9 * labelScale)}px Vazirmatn, Segoe UI, sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.textAlign = 'center';
      ctx.fillText(lang === 'en' ? 'Moon' : 'مانگ', mx, my - mr - 4 * labelScale);
    }
  }

  // هەسارەی دەستکرد (تەنیا زەوی)
  if (p.satellite) {
    const sat = p.satellite;
    sat.angle += sat.speed * speedMultiplier;
    sat.rot += 0.012 * speedMultiplier;
    const sx = proj.sx + Math.cos(sat.angle) * sat.orbitR * zoom * proj.depthScale * satMoonScale;
    const sy = proj.sy + Math.sin(sat.angle) * sat.orbitR * zoom * proj.depthScale * 0.6 * satMoonScale;
    drawSatelliteIcon(sx, sy, 2.6 * zoom * proj.depthScale, sat.rot);
  }
}

/* ---------------- ڕاگرتنی ئەنیمەیشن کاتێک تابەکە پەنهانە (Page Visibility) ---------------- */
let animationRunning = false;
let rafId = null;

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopAnimationLoop();
  } else {
    // کاتێک بەکارهێنەر دەگەڕێتەوە بۆ تاب، کاتەکان ڕیسێت بکە تاکو کاریگەرییەکان هەڵنەبفڕن
    const now = performance.now();
    lastInteractionTime = now;
    introStart += (now - lastVisibleTimestamp);
    if (zoomPunch.active) {
      zoomPunch.start += (now - lastVisibleTimestamp);
      if (zoomPunch.cancelling) zoomPunch.cancelStart += (now - lastVisibleTimestamp);
    }
    if (ufoEntry) ufoEntry.start += (now - lastVisibleTimestamp);
    startAnimationLoop();
  }
});

let lastVisibleTimestamp = performance.now();
function stopAnimationLoop() {
  lastVisibleTimestamp = performance.now();
  animationRunning = false;
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}
function startAnimationLoop() {
  if (animationRunning) return;
  animationRunning = true;
  rafId = requestAnimationFrame(animate);
}

let lastFrameTs = 0;
let perfFrames = 0, perfAccum = 0, lastPerfStep = 0;

function animate(ts) {
  rafId = requestAnimationFrame(animate);
  ts = ts || performance.now();

  // سنووردارکردن بە ٦٠ فرەیم لە چرکەیەکدا (یان ٣٠ لە دۆخی پاتریدا بۆ کەمکردنەوەی بەکارهێنانی وزە)
  const targetFps = liteMode ? 30 : 60;
  const interval = 1000 / targetFps;
  const elapsed = ts - lastFrameTs;
  if (elapsed < interval - 1) return;
  lastFrameTs = ts - (elapsed % interval);

  // چاودێری خێرایی: ئەگەر ئامێرەکە لاواز بوو، کوالێتی خۆکار کەم دەکاتەوە
  if (elapsed < 250) { perfAccum += elapsed; perfFrames++; }
  if (perfFrames >= 90) {
    const avg = perfAccum / perfFrames;
    perfAccum = 0; perfFrames = 0;
    if (avg > 24 && perfLevel < 2 && ts - lastPerfStep > 2500) {
      perfLevel++;
      lastPerfStep = ts;
      if (perfLevel === 1) { dprCap = 1; resize(); }
    }
  }

  updateCameraEffects();

  // ئەپدەیتی پرۆگرێسی گەشتی سینەمایی
  if (tourActive) {
    const tourElapsed = ts - tourStepStart;
    const pct = Math.min(100, Math.max(0, (tourElapsed / TOUR_STEP_DURATION) * 100));
    if (tourProgressFill) tourProgressFill.style.width = pct + '%';
    if (tourElapsed >= TOUR_STEP_DURATION) {
      nextTourPlanet();
    }
  }

  ctx.clearRect(0, 0, W, H);
  planetScreenPositions = [];
  drawNebula();
  drawDistantGalaxy();
  drawSpaceDust();
  drawStars();

  updateMeteors();
  drawMeteors();

  if (perfLevel < 2) {
    updateComets();
    drawComets();
  }

  planets.forEach(p => {
    p.angle += p.speed * speedMultiplier * 0.02;
  });

  // ڕیزکردنی هەسارەکان بەپێی قووڵی (z) — تەنیا یەکجار بۆ هەر هەسارەیەک
  const drawList = planets.map(p => {
    const pt = orbitPoint(p.orbit, p.angle);
    return { p, z: project3D(pt.x, pt.y, pt.z).z };
  }).sort((a, b) => a.z - b.z);

  drawOrbits();
  updateAndDrawAsteroidBelt();
  drawSun();
  drawList.forEach(o => drawPlanet(o.p));
  drawClickPulses();
  updateAndDrawSupernova();
  const focusDim = zoomPunch.active ? zoomPunch.bumpValue * 0.75 : 0;
  ctx.save();
  ctx.globalAlpha = 1 - focusDim;
  drawAstronaut();
  drawUFO();
  ctx.restore();
  drawSunProximityTint();
  drawSunLensFlare();

  time++;
}

/* ---------------- وەرگێڕان (کوردی / English) ---------------- */
const STR = {
  ckb: {
    loading: 'چاوەڕێ بکە، سیستەمی خۆرین بار دەبێت...',
    hint: 'هەسارەیەک بکرتە بۆ کردنەوەی ئەکاونتەکە • ڕابکێشە بۆ سووڕاندنی دیمەن • پینچ/سکڕۆڵ بۆ زووم • لیستی ئەکاونتەکان بکەرەوە بۆ هەموو لینکەکان',
    list: 'ئەکاونتەکان', share: 'شەیر', reset: 'ڕیسێت', speed: 'خێرایی',
    tour: 'گەشت', tourActive: 'ڕاگرتن', tourTitle: 'گەشتی سینەمایی بەناو هەسارەکان',
    perfHigh: 'پاتری: ئاسایی ⚡', perfLite: 'پاتری: پاشەکەوت 🔋', perfTitle: 'دۆخی پاتری و خێرایی',
    soundOn: 'دەنگ: چالاک 🔊', soundOff: 'دەنگ: ناچالاک 🔇',
    exit: '↺ گەڕانەوە بۆ دیمەنی گشتی',
    secret: '🌟 نهێنیت دۆزییەوە! سوپاس بۆ گەڕانت بەدوای ئەستێرەکاندا 🌟',
    profileName: 'لەوەند کامەران', profileSub: 'پەرەپێدەر • شەتڕەنج • گەردوونناسی',
    copyBtn: '🔗 کۆپیکردنی لینکی پەڕە', copied: 'بەستەری پەڕە بە سەرکەوتوویی کۆپی کرا! ✨',
    shareText: 'سیستەمی خۆرینی سێ-ڕەهەندی — ئەکاونتەکانی لەوەند',
    listTitle: 'لیستی ئەکاونتەکان', shareTitle: 'شەیرکردن', soundTitle: 'دەنگ', speedTitle: 'خێرایی', resetTitle: 'ڕیسێت کامێرا', closeTitle: 'داخستن',
    langLong: 'English', langShort: 'EN', langTitle: 'Switch to English'
  },
  en: {
    loading: 'Please wait, loading the solar system...',
    hint: 'Tap a planet for its account • Drag to rotate • Pinch or scroll to zoom • Open the accounts list for every link',
    list: 'Accounts', share: 'Share', reset: 'Reset', speed: 'Speed',
    tour: 'Tour', tourActive: 'Stop', tourTitle: 'Cinematic Solar Tour',
    perfHigh: 'Battery: High ⚡', perfLite: 'Battery: Saver 🔋', perfTitle: 'Battery & Performance mode',
    soundOn: 'Sound: On 🔊', soundOff: 'Sound: Off 🔇',
    exit: '↺ Back to overview',
    secret: '🌟 You found the secret! Thanks for exploring the stars 🌟',
    profileName: 'Lawand Kamaran', profileSub: 'Developer • Chess • Astronomy',
    copyBtn: '🔗 Copy page link', copied: 'Link copied successfully! ✨',
    shareText: "Interactive 3D solar system — Lawand's accounts",
    listTitle: 'Accounts list', shareTitle: 'Share', soundTitle: 'Sound', speedTitle: 'Speed', resetTitle: 'Reset camera', closeTitle: 'Close',
    langLong: 'کوردی', langShort: 'KU', langTitle: 'گۆڕین بۆ کوردی'
  }
};
function T(k) { return STR[lang][k]; }

function refreshLabels() {
  const speedEl = document.getElementById('speedBtnLabel');
  if (speedEl) speedEl.textContent = `${T('speed')}: ${speedMultiplier}x`;
  const soundEl = document.getElementById('soundBtnLabel');
  if (soundEl) soundEl.textContent = ambientOn ? T('soundOn') : T('soundOff');
  const tourEl = document.getElementById('tourLabel');
  if (tourEl) tourEl.textContent = tourActive ? T('tourActive') : T('tour');
  const perfEl = document.getElementById('perfLabel');
  if (perfEl) perfEl.textContent = liteMode ? T('perfLite') : T('perfHigh');
}

function applyLang() {
  const root = document.documentElement;
  root.lang = lang === 'en' ? 'en' : 'ckb';
  root.dir = lang === 'en' ? 'ltr' : 'rtl';
  const setText = (id, k) => { const el = document.getElementById(id); if (el) el.textContent = T(k); };
  setText('loadingText', 'loading');
  setText('hintText', 'hint');
  setText('listLabel', 'list');
  setText('shareLabel', 'share');
  setText('resetLabel', 'reset');
  setText('tourLabel', tourActive ? 'tourActive' : 'tour');
  setText('perfLabel', liteMode ? 'perfLite' : 'perfHigh');
  setText('exitFocusBtn', 'exit');
  setText('secretMessage', 'secret');
  setText('profileName', 'profileName');
  setText('profileSub', 'profileSub');
  setText('copyLinkBtn', 'copyBtn');
  setText('langLong', 'langLong');
  setText('langShort', 'langShort');
  const setTitle = (id, k) => { const el = document.getElementById(id); if (el) el.title = T(k); };
  setTitle('listBtn', 'listTitle');
  setTitle('shareBtn', 'shareTitle');
  setTitle('soundBtn', 'soundTitle');
  setTitle('speedBtn', 'speedTitle');
  setTitle('resetBtn', 'resetTitle');
  setTitle('tourBtn', 'tourTitle');
  setTitle('perfBtn', 'perfTitle');
  setTitle('closeModalBtn', 'closeTitle');
  setTitle('langBtn', 'langTitle');
  const stopBtn = document.getElementById('stopTourBtn');
  if (stopBtn) stopBtn.textContent = T('tourActive');
  renderModalLinks();
  refreshLabels();
  try { localStorage.setItem('lang', lang); } catch (e) {}
}

document.getElementById('langBtn').addEventListener('click', () => {
  lang = (lang === 'en') ? 'ckb' : 'en';
  applyLang();
});
applyLiteMode();
applyLang();

if (!document.hidden) startAnimationLoop();
