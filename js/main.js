/* دەستپێکردن و خولی ئەنیمەیشن — دەبێت دوایین فایل بێت */

/* ---------------- وێنەکێشان ---------------- */
let time = 0;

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
let lastTickTs = 0;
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
  frameDt = Math.min(4, Math.max(0, (ts - lastTickTs) / (1000 / 60)));
  lastTickTs = ts;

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
    p.angle += p.speed * speedMultiplier * 0.02 * frameDt;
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

  if (!REDUCED_MOTION) time += frameDt;
}

applyLiteMode();
applyLang();

if (!document.hidden) startAnimationLoop();
