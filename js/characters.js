/* ئەسترۆنۆت و بشقاوی ئاسمانی (UFO) */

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
  astronautT += 0.0035 * (0.4 + speedMultiplier * 0.15) * (REDUCED_MOTION ? 0 : frameDt);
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
    p.x += p.vx * frameDt;
    p.y += p.vy * frameDt;
    p.vx *= Math.pow(0.96, frameDt);
    p.vy *= Math.pow(0.96, frameDt);
    p.life += frameDt;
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
    ufoT += 0.0016 * (REDUCED_MOTION ? 0 : frameDt);
  }
  const targetX = W * 0.5 + Math.cos(ufoT) * W * 0.42;
  const targetY = H * 0.5 + Math.sin(ufoT * 1.7) * H * 0.36 + Math.sin(ufoT * 0.4) * 18;

  let ux, uy, entryAlpha = 1;
  if (ufoHeld) {
    ux = ufoHeldPos.x;
    uy = ufoHeldPos.y;
    ufoShakeIntensity *= Math.pow(0.94, frameDt); // هێواش کەمبوونەوەی تووندی لەرزە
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
