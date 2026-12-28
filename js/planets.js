/* کێشانی هەسارەکان، ئۆربیتەکان و پشتێنەی نەیزەکەکان */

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
    a.angle += a.speed * speedMultiplier * 0.02 * frameDt;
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

  p.trail.push(p.angle); // گۆشە هەڵدەگیرێت نەک شوێنی شاشە، تا جووڵەی کامێرا هێڵی هەڵە دروست نەکات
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
    const trailPts = p.trail.map(ang => {
      const tp = orbitPoint(p.orbit, ang);
      return project3D(tp.x, tp.y, tp.z);
    });
    const n = trailPts.length, groups = 4, per = Math.ceil((n - 1) / groups);
    ctx.lineCap = 'round';
    for (let gi = 0; gi < groups; gi++) {
      const a = gi * per, b = Math.min(n - 1, (gi + 1) * per);
      if (a >= b) break;
      const age = (gi + 0.5) / groups;
      ctx.beginPath();
      ctx.moveTo(trailPts[a].sx, trailPts[a].sy);
      for (let i = a + 1; i <= b; i++) ctx.lineTo(trailPts[i].sx, trailPts[i].sy);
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
      p.cloudRot += 0.0025 * speedMultiplier * frameDt;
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
      p.stormRot += 0.004 * speedMultiplier * frameDt;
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
      rock.angle += rock.speed * speedMultiplier * frameDt;
      rock.rot += rock.rotSpeed * speedMultiplier * frameDt;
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
    moon.angle += moon.speed * speedMultiplier * frameDt;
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
    sat.angle += sat.speed * speedMultiplier * frameDt;
    sat.rot += 0.012 * speedMultiplier * frameDt;
    const sx = proj.sx + Math.cos(sat.angle) * sat.orbitR * zoom * proj.depthScale * satMoonScale;
    const sy = proj.sy + Math.sin(sat.angle) * sat.orbitR * zoom * proj.depthScale * 0.6 * satMoonScale;
    drawSatelliteIcon(sx, sy, 2.6 * zoom * proj.depthScale, sat.rot);
  }
}
