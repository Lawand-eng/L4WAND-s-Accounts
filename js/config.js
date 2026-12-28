/* ڕێکخستنە گشتییەکان: canvas، زمان، قەبارەی شاشە، ئاستی خێرایی */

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
// ئەگەر ئامێرەکە "کەمکردنەوەی جووڵە"ی هەڵبژاردبێت: خولانەوە ڕاگیراوە (بە دوگمەی خێرایی دەست پێدەکات) و کاریگەرییە جووڵاوەکان لادەبرێن
const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let frameDt = 1;                         // کاتی فرەیم بە پێوەری ٦٠fps (١ = ٦٠fps، ٢ = ٣٠fps) تا جووڵە بە کات بێت نەک بە فرەیم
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
