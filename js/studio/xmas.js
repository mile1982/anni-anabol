// Weihnachtsdeko im Studio (1. bis 26. Dezember):
// Sternen-Lichterkette, Herrnhuter Stern vor dem Fenster, Fuchs-Räuchermännchen auf dem Regal
// und ein Weihnachtsbaum an Stelle der Monstera.
import { rect, matrix } from './room.js';

const O = '#3b2233'; // Umriss, passend zu den PixelLab-Bildern

/** Ist gerade Weihnachtszeit? */
export function isXmas(d = new Date()) {
  return d.getMonth() === 11 && d.getDate() <= 26;
}

// ---------- Weihnachtsbaum ----------
const TREE = { cx: 168, top: 58 };
// drei Etagen: [erste Zeile, letzte Zeile, halbe Breite oben, halbe Breite unten]
const TIERS = [[60, 72, 1, 7], [68, 86, 3, 10], [81, 102, 5, 13]];
// Kugeln (fest) und Lichter (funkeln) relativ zur Baummitte
const BAUBLES = [[-3, 70, '#ff5d8f'], [3, 66, '#ffd447'], [-6, 80, '#ffd447'], [5, 78, '#2ec4b6'], [0, 84, '#ff5d8f'],
  [-9, 93, '#2ec4b6'], [8, 91, '#ff5d8f'], [-2, 96, '#ffd447'], [4, 99, '#9466d6'], [-10, 100, '#ff5d8f']];
const TREE_LIGHTS = [[0, 63], [-2, 67], [2, 71], [-4, 74], [1, 76], [-1, 80], [3, 83], [-5, 85], [6, 86], [-7, 88],
  [2, 89], [-4, 91], [5, 94], [-8, 97], [1, 93], [10, 98], [-11, 102], [7, 101], [-5, 101]];
const LIGHT_COLS = ['#fff3a8', '#ffd447', '#ffffff', '#ffb0c8'];

function halfWidth(y) {
  let hw = -1;
  for (const [y0, y1, a, b] of TIERS) {
    if (y < y0 || y > y1) continue;
    const t = (y - y0) / (y1 - y0);
    hw = Math.max(hw, Math.round(a + (b - a) * t));
  }
  return hw;
}

function drawTree(c) {
  const { cx } = TREE;
  // Stamm und Topf (das Sofa verdeckt den unteren Teil)
  rect(c, cx - 2, 102, 4, 5, '#6b3f26');
  rect(c, cx - 1, 102, 1, 5, '#8a5a3b');
  rect(c, cx - 7, 106, 14, 1, O);
  for (let y = 107; y < 113; y++) {
    const inset = y > 110 ? 1 : 0;
    rect(c, cx - 7 + inset, y, 14 - inset * 2, 1, O);
    rect(c, cx - 6 + inset, y, 12 - inset * 2, 1, y === 108 ? '#ff7a9c' : '#d94a6e');
  }
  rect(c, cx - 6, 107, 12, 1, '#ff9ab3');
  // Zweige: Zeile für Zeile, links hell, rechts im Schatten, Etagen-Unterkanten gezackt
  for (let y = TIERS[0][0]; y <= TIERS[2][1]; y++) {
    const hw = halfWidth(y);
    if (hw < 0) continue;
    const edge = TIERS.some(([, y1]) => y === y1);
    for (let x = -hw; x <= hw; x++) {
      let col = x < -hw / 3 ? '#4fa356' : x > hw / 3 ? '#2f7a3a' : '#3f9149';
      if ((x + y) % 5 === 0) col = x < 0 ? '#6cc46c' : '#3f9149';
      if (edge && (x + hw) % 3 === 1) col = O;
      rect(c, cx + x, y, 1, 1, col);
    }
    rect(c, cx - hw - 1, y, 1, 1, O);
    rect(c, cx + hw + 1, y, 1, 1, O);
  }
  rect(c, cx, TIERS[0][0] - 1, 1, 1, O);
  // Lametta-Girlande
  for (const [y0, dir] of [[73, 1], [87, -1]]) {
    for (let x = -9; x <= 9; x++) {
      const y = y0 + Math.round(x * 0.35 * dir);
      if (Math.abs(x) <= halfWidth(y) && x % 2 === 0) rect(c, cx + x, y, 1, 1, '#ffe9a8');
    }
  }
  // Kugeln
  for (const [dx, y, col] of BAUBLES) {
    rect(c, cx + dx, y, 2, 2, col);
    rect(c, cx + dx, y, 1, 1, '#ffffff');
  }
  // Stern an der Spitze
  matrix(c, cx - 2, TREE.top - 5, ['..k..', '.kyk.', 'kyYyk', '.kyk.', 'k.k.k'], { k: O, y: '#ffd447', Y: '#fff6c8' });
}

// ---------- Herrnhuter Stern vor dem Fenster ----------
const STAR = { cx: 24, cy: 36 };
const HERRNHUT = [
  '......k......',
  '.....kwk.....',
  '..k..kwk..k..',
  '..kwkkwkkwk..',
  '...kwswswk...',
  '.kkswyyyswkk.',
  'kwwwwyYywwwwk',
  '.kkswyyyswkk.',
  '...kwswswk...',
  '..kwkkwkkwk..',
  '..k..kwk..k..',
  '.....kwk.....',
  '......k......',
];

function drawHerrnhut(c) {
  // Aufhängung an der Vorhangstange
  rect(c, STAR.cx, 17, 1, STAR.cy - 6 - 17, '#8a5a3b');
  matrix(c, STAR.cx - 6, STAR.cy - 6, HERRNHUT, { k: O, w: '#fffaf0', s: '#ecd9c6', y: '#ffe27a', Y: '#fff6c8' });
}

// ---------- Fuchs-Räuchermännchen auf dem Regal ----------
const SMOKER = { x: 165, y: 41 };
const FOX = [
  '.k...k.',
  'kok.kok',
  'koooook',
  'kokooko',
  'kowwwok',
  '.kwkwk.',
  'krrrrrk',
  'krgrrrk',
  'krrrrrk',
  'krgrrrk',
  'kbbbbbk',
  'kkkkkkk',
];

function drawSmoker(c) {
  matrix(c, SMOKER.x, SMOKER.y, FOX, { k: O, o: '#f07c1e', w: '#fff6e6', r: '#d9344f', g: '#ffd447', b: '#a8714a' });
  // Pfeife im Mundwinkel
  rect(c, SMOKER.x - 2, SMOKER.y + 5, 3, 1, '#5e3c28');
  rect(c, SMOKER.x - 3, SMOKER.y + 3, 2, 3, '#5e3c28');
  rect(c, SMOKER.x - 3, SMOKER.y + 3, 2, 1, '#8a5a3b');
}

// ---------- Nussknacker auf dem Regal (statt Bücher und Pokal) ----------
const NUTCRACKER = [
  '..kkk..',
  '.khhhk.',
  '.khhhk.',
  '.kgggk.',
  '.ksesk.',
  '.kwmwk.',
  'kwwwwwk',
  'kjjgjjk',
  'kjjgjjk',
  '.kpkpk.',
  '.kpkpk.',
  'kkk.kkk',
];
const NUTCRACKERS = [
  { x: 139, j: '#d9344f', p: '#2b4a8c' }, // rote Jacke, blaue Hose
  { x: 151, j: '#2b6fd6', p: '#d9344f' }, // blaue Jacke, rote Hose
];

function drawNutcrackers(c) {
  for (const n of NUTCRACKERS) {
    matrix(c, n.x, 41, NUTCRACKER, { k: O, h: '#2a2440', g: '#ffd447', s: '#f5c29a', e: O, w: '#fff6e6', m: '#d9344f', j: n.j, p: n.p });
  }
}

/** Feste Deko in den Hintergrund (über dem Raumbild, unter Sofa und Matten). */
export function drawXmasStatic(c, roomImg) {
  if (roomImg) {
    // Monstera wegräumen: Wand, Vertäfelung und Boden von weiter links übernehmen
    c.drawImage(roomImg, 104, 56, 26, 60, 154, 56, 26, 60);
    // Bücher und Pokal vom Regal räumen: Tapete von weiter oben (Streifen laufen senkrecht)
    c.drawImage(roomImg, 133, 28, 30, 13, 133, 40, 30, 13);
  }
  drawTree(c);
  drawHerrnhut(c);
  drawNutcrackers(c);
  drawSmoker(c);
}

// ---------- Animationen ----------
const STAR_SHAPE = ['..y..', '.yYy.', 'yyYyy', '.yyy.', '.y.y.'];
const STAR_COLS = ['#ffd447', '#fff3a8', '#ffb0c8', '#ffffff', '#ffe27a'];

/** Lichterkette aus kleinen Sternen (ersetzt die Glühbirnen). */
export function drawStarLights(c, now, W, K) {
  for (let x = 2; x < W; x += 2) {
    const y = 3 + Math.round(Math.sin((x / W) * Math.PI * 3) ** 2 * 4);
    rect(c, x, y, 2, 1, '#6b5a4a');
  }
  for (let i = 0, x = 6; x < W; x += 12, i++) {
    const y = 4 + Math.round(Math.sin((x / W) * Math.PI * 3) ** 2 * 4);
    const on = Math.sin(now / 400 + i * 1.7) > -0.3;
    const col = STAR_COLS[i % STAR_COLS.length];
    if (on) {
      c.fillStyle = 'rgba(255,240,180,0.35)';
      c.fillRect(x - 3, y, 7, 7);
    }
    rect(c, x, y, 1, 1, K);
    matrix(c, x - 2, y + 1, STAR_SHAPE, on ? { y: col, Y: '#ffffff' } : { y: '#b8a690', Y: '#c9b8a6' });
  }
}

export function drawXmasLife(c, now) {
  // Herrnhuter Stern leuchtet sanft
  const glow = 0.18 + Math.sin(now / 1100) * 0.06;
  c.fillStyle = `rgba(255,230,150,${glow})`;
  c.fillRect(STAR.cx - 9, STAR.cy - 9, 19, 19);
  c.fillStyle = `rgba(255,240,190,${glow})`;
  c.fillRect(STAR.cx - 5, STAR.cy - 5, 11, 11);

  // Lichter am Baum funkeln
  TREE_LIGHTS.forEach(([dx, y], i) => {
    const t = Math.sin(now / 350 + i * 2.3);
    if (t < -0.2) return;
    const x = TREE.cx + dx;
    if (t > 0.6) {
      c.fillStyle = 'rgba(255,240,170,0.45)';
      c.fillRect(x - 1, y - 1, 3, 3);
    }
    rect(c, x, y, 1, 1, LIGHT_COLS[i % LIGHT_COLS.length]);
  });
  // Stern auf der Spitze glitzert
  if (Math.sin(now / 500) > 0.4) {
    c.fillStyle = 'rgba(255,240,170,0.5)';
    c.fillRect(TREE.cx - 3, TREE.top - 6, 7, 7);
  }

  // Räuchermännchen qualmt: Wölkchen steigen aus der Pfeife und verwehen
  for (let i = 0; i < 4; i++) {
    const t = ((now / 2600) + i / 4) % 1;
    const x = SMOKER.x - 3 + Math.sin(t * 6 + i) * 1.5 - t * 2;
    const y = SMOKER.y + 2 - t * 14;
    const s = t < 0.4 ? 1 : 2;
    c.fillStyle = `rgba(240,236,245,${0.75 * (1 - t)})`;
    c.fillRect(Math.round(x), Math.round(y), s, s);
  }
}
