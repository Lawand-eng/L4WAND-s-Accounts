/* کامێرا: سوڕان، زووم، فۆکەس و پرۆژێکشنی سێ-ڕەهەندی */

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
const introDuration = REDUCED_MOTION ? 0 : 2200;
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
    exitFocusBtn.style.visibility = 'visible';
    exitFocusBtn.style.pointerEvents = 'auto';
  }
}
function hideExitFocusBtn() {
  if (exitFocusBtn) {
    exitFocusBtn.style.opacity = '0';
    exitFocusBtn.style.visibility = 'hidden';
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
  if (REDUCED_MOTION) return;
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
      panX += (targetPanX - panX) * (REDUCED_MOTION ? 1 : 1 - Math.pow(0.92, frameDt));
      panY += (targetPanY - panY) * (REDUCED_MOTION ? 1 : 1 - Math.pow(0.92, frameDt));
      const targetPunch = Math.min(1.55, 0.75 + p.orbit / 380);
      punchFactor = 1 + targetPunch;
      if (!REDUCED_MOTION) camAzimuth += 0.0022 * frameDt;
    }
  }

  // سووڕانەوەی نەرمی بێ‌کارلێک: تەنیا کاتێک هیچ ڕاکێشان و فۆکەس و گەشتێک چالاک نییە
  const idleFor = now - lastInteractionTime;
  const idleTarget = (!REDUCED_MOTION && !isDragging && !zoomPunch.active && !tourActive && idleFor > 3200) ? 1 : 0;
  idleDriftAmount += (idleTarget - idleDriftAmount) * (1 - Math.pow(0.98, frameDt));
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
