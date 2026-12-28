/* دوگمەکان، گەشت، دۆخی پاتری، لیستی ئەکاونتەکان و شەیر */

/* ---------------- ئایکۆنە کۆنترۆڵەکان ---------------- */
let speedMultiplier = REDUCED_MOTION ? 0 : 1;
const speedBtn = document.getElementById('speedBtn');
const speeds = REDUCED_MOTION ? [0, 0.5, 1, 2, 4] : [0.5, 1, 2, 4];
let speedIdx = speeds.indexOf(speedMultiplier);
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

let modalReturnFocus = null; // ئەو دوگمەیەی لیستەکەی کردەوە، بۆ گەڕانەوەی فۆکەس
function isModalOpen() {
  return !!linksModal && linksModal.classList.contains('active');
}

function openModal() {
  if (!linksModal) return;
  modalReturnFocus = document.activeElement;
  linksModal.classList.add('active');
  if (closeModalBtn) closeModalBtn.focus();
}
function closeModal() {
  if (!isModalOpen()) return;
  linksModal.classList.remove('active');
  if (modalReturnFocus) modalReturnFocus.focus();
  modalReturnFocus = null;
}

if (listBtn) listBtn.addEventListener('click', openModal);
if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
if (linksModal) {
  linksModal.addEventListener('click', (e) => {
    if (e.target === linksModal) closeModal();
  });
}

// ڕێگای یەدەگ بۆ ئەو وێبگەڕانەی navigator.clipboard یان نییە
function legacyCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) {}
  ta.remove();
  return ok;
}

async function copyPageLink() {
  const url = window.location.href;
  let ok = false;
  try {
    await navigator.clipboard.writeText(url);
    ok = true;
  } catch (e) {
    ok = legacyCopy(url);
  }
  showToast(T(ok ? 'copied' : 'copyFailed'));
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
