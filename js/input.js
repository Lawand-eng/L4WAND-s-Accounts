/* ماوس، تاچ و تەختەکلیل */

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
    cp.life += frameDt;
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
  // ئایا ئەم کرتەیە لەسەر canvas دەستی پێکردووە؟ (نەک لەسەر دوگمە/لیست یان دوای زوومی دوو پەنجە)
  const startedOnCanvas = isDragging;
  isDragging = false;
  if (isDraggingUFO && ufoHeld && ufoAlive) {
    // بەردەرکردنی بشقاوەکە: بە نەرمی دەگەڕێتەوە بۆ ڕێڕەوی خۆی
    ufoHeld = false;
    ufoEntry = { cx: ufoHeldPos.x, cy: ufoHeldPos.y, start: performance.now(), duration: 500 };
  }
  isDraggingUFO = false;
  canvas.style.cursor = 'grab';
  if (!startedOnCanvas) return;
  if (dragMoved < 6) {
    const planet = getPlanetAt(x, y);
    if (planet === sun) {
      handleSunClick();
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

/* ---------------- کورتبڕی تەختەکلیل (دیسکتۆپ) ---------------- */
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (isModalOpen()) closeModal();
    else if (tourActive) stopTour();
    else cancelCameraFocus();
    return;
  }
  if (isModalOpen()) {
    // فۆکەسی Tab لەناو لیستەکە بهێڵەرەوە
    if (e.key === 'Tab') {
      const items = linksModal.querySelectorAll('button, a[href]');
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    }
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return; // کورتبڕەکانی وێبگەڕ (وەک Ctrl +) مەگرە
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
