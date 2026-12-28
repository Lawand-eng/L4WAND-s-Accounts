/* وەرگێڕان: کوردی / English */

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
    copyBtn: '🔗 کۆپیکردنی لینکی پەڕە', copied: 'بەستەری پەڕە بە سەرکەوتوویی کۆپی کرا! ✨', copyFailed: 'نەتوانرا بەستەرەکە کۆپی بکرێت',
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
    copyBtn: '🔗 Copy page link', copied: 'Link copied successfully! ✨', copyFailed: 'Could not copy the link',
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
  if (soundBtn) soundBtn.setAttribute('aria-pressed', ambientOn);
  if (perfBtn) perfBtn.setAttribute('aria-pressed', liteMode);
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
