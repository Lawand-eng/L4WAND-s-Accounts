/* خۆر: کێشان، گڕ، تیشک، و نهێنی سێ کرتەکە */

/* ---------------- ئیستەر ئێگ: ٣ کرتەی دووبارە لەسەر خۆر ---------------- */
let sunClickTimes = [];
const SUN_CLICK_GAP = 600;   // ماوەی چاوەڕوانی کرتەی داهاتوو پێش کردنەوەی ئیمەیڵ
let sunEmailTimer = null;
let supernovaActive = false;
let supernovaStart = 0;
let supernovaParticles = [];
const supernovaFlashEl = document.getElementById('supernovaFlash');
const secretMessageEl = document.getElementById('secretMessage');

function handleSunClick() {
  const now = performance.now();
  sunClickTimes.push(now);
  sunClickTimes = sunClickTimes.filter(t => now - t < SUN_CLICK_GAP * 2);
  clearTimeout(sunEmailTimer);
  if (sunClickTimes.length >= 3) {
    sunClickTimes = [];
    triggerSupernova();
    return;
  }
  sunEmailTimer = setTimeout(() => {
    sunClickTimes = [];
    window.location.href = sun.link;
  }, SUN_CLICK_GAP);
}

function triggerSupernova() {
  if (supernovaActive) return;
  supernovaActive = true;
  supernovaStart = performance.now();
  supernovaParticles = [];
  const p0 = project3D(0, 0, 0);
  const n = REDUCED_MOTION ? 0 : 90;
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
  if (supernovaFlashEl && !REDUCED_MOTION) {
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
    p.x += p.vx * frameDt;
    p.y += p.vy * frameDt;
    p.vx *= Math.pow(0.97, frameDt);
    p.vy *= Math.pow(0.97, frameDt);
    p.life += frameDt;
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

// پرشنگی ئاگر لە دەوری خۆر (embers)
const embers = [];
function spawnEmber(sx, sy, baseR) {
  if (REDUCED_MOTION) return;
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
  if (REDUCED_MOTION) return;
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
  if (solarFlares.length < 3 && Math.random() < flareChance * frameDt) {
    spawnSolarFlare(sx, sy, baseR);
  }
  for (let i = solarFlares.length - 1; i >= 0; i--) {
    const f = solarFlares[i];
    f.life += frameDt;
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
    if (t > 0.35 && t < 0.65 && Math.random() < 0.25 * frameDt && embers.length < 50) {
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
  if (perfLevel < 2 && embers.length < 50 && Math.random() < (IS_MOBILE ? 0.15 : 0.3) * frameDt) spawnEmber(p.sx, p.sy, baseR);
  for (let i = embers.length - 1; i >= 0; i--) {
    const e = embers[i];
    e.x += e.vx * frameDt;
    e.y += e.vy * frameDt;
    e.life += frameDt;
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
