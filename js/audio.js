/* دەنگەکان: ambient، تەقینەوە، ئاوازی هەسارەکان */

/* ---------------- دەنگی ambient نەرم (Web Audio) ---------------- */
function ensureAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playWhooshSound() {
  try {
    const ac = ensureAudioCtx();
    const now = ac.currentTime;

    // نویزی فلتەرکراو کە بەرزی frequency-ی دەگۆڕێت بۆ کاریگەری "whoosh"
    const bufferSize = ac.sampleRate * 0.6;
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ac.createBufferSource();
    noise.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(1800, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.65);

    const whooshGain = ac.createGain();
    whooshGain.gain.setValueAtTime(0.0001, now);
    whooshGain.gain.exponentialRampToValueAtTime(0.16, now + 0.18);
    whooshGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    noise.connect(filter);
    filter.connect(whooshGain);
    whooshGain.connect(ac.destination);
    noise.start(now);
    noise.stop(now + 0.66);
  } catch (e) { /* Web Audio نەبوو یان ڕێگری کرا، هیچ مەکە */ }
}

function playExplosionSound() {
  try {
    const ac = ensureAudioCtx();
    const now = ac.currentTime;

    // گڕی تەقینەوە: بۆسی دابەزین بۆ frequency
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.35);
    const oscGain = ac.createGain();
    oscGain.gain.setValueAtTime(0.25, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(oscGain);
    oscGain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.45);

    // شریخە/نویز بۆ کاریگەری تەقینەوە
    const bufferSize = ac.sampleRate * 0.4;
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ac.createBufferSource();
    noise.buffer = buffer;
    const noiseFilter = ac.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(2500, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(300, now + 0.4);
    const noiseGain = ac.createGain();
    noiseGain.gain.setValueAtTime(0.35, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ac.destination);
    noise.start(now);
  } catch (e) { /* Web Audio نەبوو یان ڕێگری کرا، هیچ مەکە */ }
}

/* ---------------- ئاوازی مۆسیقای گەردوونی بۆ هەسارەکان (Planet Chimes) ---------------- */
const PLANET_CHIMES = {
  'عەتارد': { base: 880, harmonics: [1, 1.5, 2], decay: 0.9, type: 'sine' },
  'زوهڕە': { base: 659.25, harmonics: [1, 1.5, 2.2], decay: 1.05, type: 'sine' },
  'زەوی':   { base: 523.25, harmonics: [1, 1.25, 1.5, 2], decay: 1.3, type: 'sine' },
  'مریخ':   { base: 440, harmonics: [1, 1.5, 2.5], decay: 1.15, type: 'sine' },
  'موشتەری': { base: 196, harmonics: [1, 1.5, 2, 3], decay: 1.8, type: 'triangle' },
  'زوحەل':   { base: 246.94, harmonics: [1, 1.498, 2, 2.5], decay: 1.6, type: 'sine' },
  'ئۆرانۆس': { base: 392, harmonics: [1, 1.5, 2.25], decay: 1.35, type: 'sine' },
  'نپتون':   { base: 329.63, harmonics: [1, 1.5, 2, 2.75], decay: 1.5, type: 'sine' }
};

function playPlanetChime(p) {
  try {
    const ac = ensureAudioCtx();
    const now = ac.currentTime;
    const cfg = (p && PLANET_CHIMES[p.name]) || { base: 523.25, harmonics: [1, 1.5, 2], decay: 1.1, type: 'sine' };

    const masterGain = ac.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.22, now + 0.02);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + cfg.decay);
    masterGain.connect(ac.destination);

    cfg.harmonics.forEach((h, idx) => {
      const osc = ac.createOscillator();
      const hGain = ac.createGain();
      osc.type = cfg.type || 'sine';
      osc.frequency.setValueAtTime(cfg.base * h, now);
      osc.detune.setValueAtTime((idx - 1) * 3, now);

      const amp = 0.8 / (idx + 1);
      hGain.gain.value = amp;
      osc.connect(hGain);
      hGain.connect(masterGain);

      osc.start(now);
      osc.stop(now + cfg.decay + 0.1);
    });
  } catch (e) { /* بێدەنگ بە ئەگەر دەنگ ڕێگری لێکرابوو */ }
}

let audioCtx = null;
let ambientNodes = null;
let ambientOn = false;
const soundBtn = document.getElementById('soundBtn');

function startAmbient() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const master = audioCtx.createGain();
  master.gain.value = 0;
  master.connect(audioCtx.destination);
  master.gain.linearRampToValueAtTime(0.05, audioCtx.currentTime + 1.5);

  const osc1 = audioCtx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.value = 82;
  const osc2 = audioCtx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.value = 123.5;
  const osc3 = audioCtx.createOscillator();
  osc3.type = 'triangle';
  osc3.frequency.value = 164;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 700;

  const lfo = audioCtx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.value = 200;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);

  osc1.connect(filter);
  osc2.connect(filter);
  osc3.connect(filter);
  filter.connect(master);

  osc1.start(); osc2.start(); osc3.start(); lfo.start();
  ambientNodes = { master, osc1, osc2, osc3, lfo, filter };
}

function stopAmbient() {
  if (!ambientNodes || !audioCtx) return;
  const now = audioCtx.currentTime;
  ambientNodes.master.gain.linearRampToValueAtTime(0, now + 0.8);
  const nodes = ambientNodes;
  setTimeout(() => {
    [nodes.osc1, nodes.osc2, nodes.osc3, nodes.lfo].forEach(n => { try { n.stop(); } catch (e) {} });
  }, 900);
  ambientNodes = null;
}

soundBtn.addEventListener('click', () => {
  ambientOn = !ambientOn;
  if (ambientOn) {
    startAmbient();
  } else {
    stopAmbient();
  }
  refreshLabels();
});
