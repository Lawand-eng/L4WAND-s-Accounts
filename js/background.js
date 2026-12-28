/* پاشبنەما: ئەستێرە، سەدیم، گەلەئەستێرە، تۆز، کۆمێت، نەیزەک */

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
    d.x += d.vx * speedMultiplier * frameDt;
    d.y += d.vy * speedMultiplier * frameDt;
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
  if (REDUCED_MOTION) return;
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
  if (Math.random() < COMET_SPAWN_CHANCE * frameDt && comets.length === 0) spawnComet();

  for (let i = comets.length - 1; i >= 0; i--) {
    const c = comets[i];
    c.x += c.vx * frameDt;
    c.y += c.vy * frameDt;
    c.trail.push({ x: c.x, y: c.y });
    if (c.trail.length > 34) c.trail.shift();
    c.life += frameDt;

    // بەجێهێشتنی پریشکی درەوشاوەی کلکی کۆمێت
    if (perfLevel < 2 && Math.random() < 0.35 * frameDt && cometSparks.length < 35) {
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
    s.x += s.vx * frameDt;
    s.y += s.vy * frameDt;
    s.life += frameDt;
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
  if (REDUCED_MOTION) return;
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
  if (Math.random() < METEOR_SPAWN_CHANCE * frameDt) spawnMeteor();
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i];
    m.x += m.vx * frameDt;
    m.y += m.vy * frameDt;
    m.life += frameDt;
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
