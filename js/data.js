/* زانیاری خۆر و هەسارەکان — لینکی ئەکاونتەکان لێرە بگۆڕە (هەروەها لە index.html) */

// خۆر (لە مۆبایل بچووکتر)
const sun = {
  radius: window.innerWidth <= 700 ? 22 : 32,
  color: '#ffdd55',
  link: `mailto:lawandkamaran176@gmail.com?subject=${encodeURIComponent('پەیوەندی لە پەڕەی ئەکاونتەکانی لەوەند')}`,
  name: 'ئیمەیڵم بنێرە',
  en: 'Email Me'
};

/* ---------------- یارمەتیدەری ڕەنگ (بۆ گراديێنتی تۆپاوی) ---------------- */
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16)
  };
}
function shadeColor(hex, percent) {
  const { r, g, b } = hexToRgb(hex);
  const t = percent < 0 ? 0 : 255;
  const p = Math.abs(percent);
  const nr = Math.round((t - r) * p) + r;
  const ng = Math.round((t - g) * p) + g;
  const nb = Math.round((t - b) * p) + b;
  return `rgb(${nr},${ng},${nb})`;
}

const planets = [
  { orbit: 85,  radius: 12, color: '#beb4aa', color2: '#574d46', speed: 0.028, angle: Math.random() * 6.28, name: 'عەتارد', link: 'https://www.facebook.com/lawand.kamaran.37', label: 'Facebook', glowColor: 'rgba(215,205,195,0.3)', craters: true },
  { orbit: 135, radius: 16, color: '#f8dba1', color2: '#9a6023', speed: 0.020, angle: Math.random() * 6.28, name: 'زوهڕە', link: 'https://www.tiktok.com/@l4_1a?is_from_webapp=1&sender_device=pc', label: 'Tiktok', glowColor: 'rgba(255,220,140,0.38)', venusClouds: true },
  { orbit: 195, radius: 18, color: '#38a2f5', color2: '#12306d', speed: 0.016, angle: Math.random() * 6.28, name: 'زەوی', earthLike: true, link: 'https://www.instagram.com/l4wand_kamaran/', label: 'Instagram', glowColor: 'rgba(65,175,255,0.52)' },
  { orbit: 255, radius: 14, color: '#e86a43', color2: '#75250c', speed: 0.013, angle: Math.random() * 6.28, name: 'مریخ', dustStorm: true, marsPoles: true, link: 'https://t.me/l4wand', label: 'Telegram', glowColor: 'rgba(255,110,60,0.42)' },
  { orbit: 330, radius: 32, color: '#e09f60', color2: '#733714', speed: 0.008, angle: Math.random() * 6.28, name: 'موشتەری', bands: true, redSpot: true, link: 'https://pin.it/1U6rTEvG2', label: 'Pinterest', glowColor: 'rgba(255,185,115,0.35)' },
  { orbit: 415, radius: 26, color: '#f2dea7', color2: '#8f6f2e', speed: 0.006, angle: Math.random() * 6.28, name: 'زوحەل', ring: true, link: 'https://www.chess.com/member/lawandkamara', label: 'Chess.com', glowColor: 'rgba(245,225,170,0.35)' },
  { orbit: 490, radius: 20, color: '#88eae0', color2: '#206b78', speed: 0.004, angle: Math.random() * 6.28, name: 'ئۆرانۆس', uranusRings: true, link: 'https://github.com/Lawand-eng', label: 'GitHub', glowColor: 'rgba(125,240,230,0.42)' },
  { orbit: 560, radius: 20, color: '#4d75e3', color2: '#121f5c', speed: 0.003, angle: Math.random() * 6.28, name: 'نپتون', neptuneStorm: true, link: 'https://discord.com/users/es7abxor', label: 'Discord', glowColor: 'rgba(75,120,255,0.48)' },
];

const PLANET_EN = { 'عەتارد': 'Mercury', 'زوهڕە': 'Venus', 'زەوی': 'Earth', 'مریخ': 'Mars', 'موشتەری': 'Jupiter', 'زوحەل': 'Saturn', 'ئۆرانۆس': 'Uranus', 'نپتون': 'Neptune' };
planets.forEach(p => { p.en = PLANET_EN[p.name]; });

/* ---------------- تەکەکانی بەرد لەتەنیشت هەسارەکان ---------------- */
function makeRockShape(baseSize) {
  const verts = [];
  const n = 6 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = baseSize * (0.55 + Math.random() * 0.55);
    verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return verts;
}

const rockColors = ['#8a8578', '#9c9384', '#726d63', '#a89e8c'];

planets.forEach(p => {
  p.trail = [];
  const rockCount = p.name === 'زەوی' ? 0 : 1 + Math.floor(Math.random() * 2);
  p.rocks = [];
  for (let i = 0; i < rockCount; i++) {
    const size = p.radius * (0.22 + Math.random() * 0.16);
    p.rocks.push({
      orbitR: p.radius * (1.7 + Math.random() * 0.9),
      angle: Math.random() * Math.PI * 2,
      speed: (0.0015 + Math.random() * 0.002) * (Math.random() < 0.5 ? 1 : -1),
      size,
      verts: makeRockShape(size),
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.006,
      color: rockColors[Math.floor(Math.random() * rockColors.length)]
    });
  }
});

// دروستکردنی مانگ (Moon) و هەسارەی دەستکرد (satellite) بۆ زەوی
const earthPlanet = planets.find(p => p.name === 'زەوی');
if (earthPlanet) {
  // مانگی سروشتی (Moon)
  earthPlanet.moon = {
    orbitR: earthPlanet.radius * 2.6,
    radius: earthPlanet.radius * 0.32,
    angle: Math.random() * Math.PI * 2,
    speed: 0.02
  };
  // هەسارەی دەستکرد (سەتەلایت)
  earthPlanet.satellite = {
    orbitR: earthPlanet.radius * 3.8,
    angle: Math.random() * Math.PI * 2,
    speed: 0.035,
    rot: 0
  };
}
