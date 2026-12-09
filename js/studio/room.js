// Das gemütliche Home-Studio, Pixel für Pixel gezeichnet.
// drawRoom() = statischer Hintergrund, drawLife() = kleine Animationen (Lichterkette, Katze, Staub im Licht …)

import { isXmas, drawXmasStatic, drawXmasLife, drawStarLights } from './xmas.js';

export const W = 180;
export const H = 150;
export const K = '#2a1a2e'; // Umrisse

// ---------- Helfer ----------
export function rect(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function box(c, x, y, w, h, fill, edge = K) {
  rect(c, x, y, w, h, edge);
  rect(c, x + 1, y + 1, w - 2, h - 2, fill);
}
// abgerundete Box mit Licht oben und Schatten unten
function rbox(c, x, y, w, h, fill, light, dark, edge = K) {
  rect(c, x + 1, y, w - 2, h, edge);
  rect(c, x, y + 1, w, h - 2, edge);
  rect(c, x + 1, y + 1, w - 2, h - 2, fill);
  if (light) rect(c, x + 2, y + 1, w - 4, 1, light);
  if (dark) rect(c, x + 2, y + h - 2, w - 4, 1, dark);
}
export function matrix(c, x, y, rows, colors) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const col = colors[row[i]];
      if (col) rect(c, x + i, y + j, 1, 1, col);
    }
  });
}

// ---------- Sprites ----------
const CAT = [
  // schlafende Katze, eingerollt (grau getigert)
  '..k.k..........',
  '.kgkgk.........',
  'kggggkkkkkkkk..',
  'kgdgdgggGgGggk.',
  'kgggpgGgGgGgggk',
  '.kkwwgggggggggk',
  '...kkkkkkkkkkk.',
];
const CAT_COL = { k: K, g: '#9aa0b5', G: '#7a8098', d: '#3a3348', p: '#ff9fb4', w: '#e9ecf5' };

const MONSTERA = [
  '......gg.....',
  '....ggGgg....',
  '...gGgggGg...',
  '..gg.gGg.gg..',
  '.gGgg.G.ggGg.',
  '.ggGgggggGgg.',
  'ggg.gG.Gg.ggg',
  '.gggggGggggg.',
  '..ggg.G.ggg..',
  '.....kGk.....',
  '......G......',
];

const HEART = ['.p.p.', 'ppppp', 'ppppp', '.ppp.', '..p..'];

// ---------- Raum ----------
// Lage der PixelLab-Bilder im Raum (linke obere Ecke)
export const SOFA_POS = { x: 93, y: 83 };
export const MAT_POS = { x: 4, y: 116 };
// Zweite Matte für den Trainingspartner (vorne rechts, vor dem Sofa)
export const MAT2_POS = { x: 98, y: 126 };

// Trainingsgeräte (linke Kante, Unterkante). Sie liegen frei im Raum und verschwinden,
// solange Anni sie benutzt (dann trägt ihre Animation das Gerät).
export const PROPS = {
  kb: { x: 20, bottom: 113, usedBy: ['gobletsquat', 'shoulderpress', 'kbswing', 'rdl', 'gorillarow', 'reverselunge'] },
  box: { x: 64, bottom: 113, usedBy: ['boxjump', 'stepup'] },
  blocks: { x: 80, bottom: 121, usedBy: ['blockpushup', 'deadbug'] },
};

// Zweiter Satz Geräte für Michi (nur im 2-Player-Modus; das Sofa gibt es nur einmal)
export const PROPS2 = {
  kb: { x: 34, bottom: 113 },
  box: { x: 48, bottom: 113 },
  blocks: { x: 5, bottom: 113 },
};

/** Zeichnet die Geräte, außer denen, die Anni (bzw. Michi) gerade benutzen.
 *  buddyAnim: null = kein Partner, sonst seine aktuelle Übung ('' wenn er keine macht). */
export function drawProps(c, images, anim, buddyAnim = null) {
  const sets = [[PROPS, anim]];
  if (buddyAnim !== null) sets.unshift([PROPS2, buddyAnim]);
  for (const [set, using] of sets) {
    for (const [key, p] of Object.entries(set)) {
      const img = images[key];
      if (!img || PROPS[key].usedBy.includes(using)) continue;
      c.fillStyle = 'rgba(42,26,46,0.22)';
      c.fillRect(p.x, p.bottom - 1, img.width, 2);
      c.drawImage(img, p.x, p.bottom - img.height);
    }
  }
}

/** Zeichnet den Raum aus den PixelLab-Bildern. false, wenn sie (noch) fehlen. */
export function drawRoomImages(c, images) {
  if (!images.room) return false;
  c.drawImage(images.room, 0, 0, W, H);
  if (isXmas()) drawXmasStatic(c, images.room);
  if (images.mat) c.drawImage(images.mat, MAT_POS.x, MAT_POS.y);
  if (images.sofa) {
    c.fillStyle = 'rgba(42,26,46,0.22)';
    c.fillRect(SOFA_POS.x + 7, SOFA_POS.y + 34, 72, 3);
    c.drawImage(images.sofa, SOFA_POS.x, SOFA_POS.y);
  }
  if (images.mat2) c.drawImage(images.mat2, MAT2_POS.x, MAT2_POS.y);
  return true;
}

export function drawRoom(c) {
  // Tapete: warme Streifen + kleine Blümchen
  rect(c, 0, 0, W, 92, '#fadccd');
  for (let x = 0; x < W; x += 12) rect(c, x, 0, 6, 64, '#f6d1c0');
  for (let y = 14; y < 62; y += 16) {
    for (let x = (y / 16) % 2 ? 9 : 3; x < W; x += 12) {
      rect(c, x, y, 1, 1, '#f2a7b5');
      rect(c, x - 1, y + 1, 3, 1, '#f2a7b5');
      rect(c, x, y + 2, 1, 1, '#f2a7b5');
      rect(c, x, y + 1, 1, 1, '#ffe6a0');
    }
  }
  // Holzvertäfelung unten (altrosa) mit Kassetten
  rect(c, 0, 63, W, 2, '#ffffff');
  rect(c, 0, 65, W, 1, '#d9a0aa');
  rect(c, 0, 66, W, 22, '#efb9c1');
  for (let x = 4; x < W; x += 22) {
    rect(c, x, 69, 16, 1, '#d9a0aa');
    rect(c, x, 69, 1, 16, '#d9a0aa');
    rect(c, x + 1, 84, 16, 1, '#f9d3d8');
    rect(c, x + 16, 70, 1, 15, '#f9d3d8');
  }
  // Fußleiste
  rect(c, 0, 88, W, 6, '#ffffff');
  rect(c, 0, 92, W, 1, '#e3d7ea');
  rect(c, 0, 93, W, 1, '#b39fca');

  // Holzboden mit Maserung
  rect(c, 0, 94, W, H - 94, '#c98d5e');
  for (let y = 94, row = 0; y < H; y += 7, row++) {
    rect(c, 0, y, W, 1, '#a66b42');
    rect(c, 0, y + 1, W, 1, '#d9a172');
    for (let x = (row % 3) * 17; x < W; x += 51) rect(c, x, y, 1, 7, '#a66b42');
    for (let x = (row * 23) % 37; x < W; x += 37) rect(c, x + 6, y + 3 + (row % 2), 5, 1, '#bd8153');
  }
  // Licht vom Fenster auf dem Boden
  c.fillStyle = 'rgba(255,240,190,0.22)';
  for (let j = 0; j < 40; j++) c.fillRect(14 + Math.round(j * 0.9), 94 + j, 42, 1);

  drawWindow(c);

  // Bilderrahmen: Fuchs-Porträt + Herz
  rbox(c, 66, 12, 24, 22, '#fff6e6', null, null, '#8a5a3b');
  rect(c, 67, 13, 22, 20, '#bfe6f5');
  rect(c, 67, 27, 22, 6, '#9fd18f');
  matrix(c, 70, 17, [
    '..k.......k..',
    '.kok.....kok.',
    '.koook.kooook',
    'kooooooooooook',
    'kowkoooooowkok',
    'koooowwwoooook',
    '.kooowkwoook.',
    '..kkowwwokk..',
    '....kkkkk....',
  ], { k: K, o: '#f07c1e', w: '#fff6e6' });
  rbox(c, 72, 38, 12, 11, '#ffe2ea', null, null, '#8a5a3b');
  matrix(c, 75, 41, HEART, { p: '#ff5d8f' });
  // Wanduhr
  rect(c, 158, 12, 13, 13, K);
  rect(c, 157, 13, 15, 11, K);
  rect(c, 158, 13, 13, 11, '#fff6e6');
  rect(c, 159, 12, 11, 13, '#fff6e6');
  rect(c, 158, 13, 1, 1, K); rect(c, 170, 13, 1, 1, K); rect(c, 158, 23, 1, 1, K); rect(c, 170, 23, 1, 1, K);
  rect(c, 164, 15, 1, 4, K);
  rect(c, 164, 18, 3, 1, '#ff5d8f');
  rect(c, 164, 13, 1, 1, '#c9b8dc'); rect(c, 164, 23, 1, 1, '#c9b8dc'); rect(c, 159, 18, 1, 1, '#c9b8dc'); rect(c, 169, 18, 1, 1, '#c9b8dc');

  // Regal mit Büchern, Pokal, Kettlebell und Efeu
  rect(c, 110, 44, 48, 3, '#a8714a');
  rect(c, 110, 44, 48, 1, '#c48a5f');
  rect(c, 110, 47, 48, 1, '#5e3c28');
  rect(c, 113, 47, 2, 4, '#5e3c28');
  rect(c, 153, 47, 2, 4, '#5e3c28');
  [['#ff5d8f', 10], ['#2ec4b6', 8], ['#ffd447', 11], ['#9466d6', 9]].forEach(([col, h], i) => {
    box(c, 113 + i * 4, 44 - h, 4, h, col);
    rect(c, 114 + i * 4, 46 - h, 2, 1, '#ffffff');
  });
  // Pokal
  rect(c, 133, 32, 11, 1, K);
  box(c, 133, 32, 11, 7, '#ffd447');
  rect(c, 135, 33, 2, 4, '#fff1a8');
  rect(c, 131, 33, 2, 1, K); rect(c, 131, 34, 1, 3, K); rect(c, 144, 33, 2, 1, K); rect(c, 145, 34, 1, 3, K);
  box(c, 137, 38, 3, 3, '#e0b028');
  box(c, 135, 40, 7, 4, '#a8714a');
  // Kettlebell (Teekanne… nein, Kettlebell!)
  box(c, 147, 37, 8, 7, '#5b5f78');
  rect(c, 148, 34, 6, 1, K); rect(c, 148, 34, 1, 3, K); rect(c, 153, 34, 1, 3, K);
  rect(c, 149, 39, 2, 1, '#8a8faa');
  // Efeu, der vom Regal hängt
  for (const [x, len] of [[118, 10], [126, 16], [131, 7]]) {
    for (let j = 0; j < len; j++) {
      const lx = x + (j % 4 < 2 ? 0 : 1);
      rect(c, lx, 48 + j, 1, 1, '#3e8a45');
      if (j % 3 === 1) { rect(c, lx - 1, 48 + j, 1, 1, '#5cbf63'); rect(c, lx + 1, 49 + j, 1, 1, '#6fd176'); }
    }
  }

  drawLamp(c);
  drawPlant(c);
  drawRug(c);
  drawSofa(c);
  drawMat(c);
}

function drawWindow(c) {
  // Vorhangstange
  rect(c, 6, 7, 56, 2, '#8a5a3b');
  rect(c, 5, 6, 3, 4, '#ffd447');
  rect(c, 60, 6, 3, 4, '#ffd447');
  // Rahmen + Himmel
  box(c, 14, 11, 40, 40, '#ffffff');
  rect(c, 15, 12, 38, 38, '#a9dcff');
  rect(c, 15, 12, 38, 8, '#8fd0fb');
  rect(c, 15, 20, 38, 6, '#9bd6fd');
  rect(c, 15, 38, 38, 4, '#c6ecff');
  // Hügel + Baum
  rect(c, 15, 42, 38, 8, '#8fd18a');
  rect(c, 15, 41, 14, 2, '#8fd18a');
  rect(c, 40, 40, 13, 3, '#7cc276');
  box(c, 20, 34, 7, 7, '#5cbf63');
  rect(c, 23, 41, 1, 3, '#8a5a3b');
  // Sonne
  rect(c, 41, 15, 6, 6, '#ffd447');
  rect(c, 42, 14, 4, 8, '#ffd447');
  rect(c, 40, 16, 8, 4, '#ffd447');
  rect(c, 42, 16, 2, 2, '#fff1a8');
  // Fensterkreuz
  rect(c, 33, 12, 2, 38, '#ffffff');
  rect(c, 15, 30, 38, 2, '#ffffff');
  // Fensterbank mit Kaktus und Kerze
  rbox(c, 11, 50, 46, 4, '#ffffff', null, '#e3d7ea');
  box(c, 17, 45, 5, 5, '#c0744a');
  box(c, 18, 40, 3, 6, '#5cbf63');
  rect(c, 17, 42, 1, 2, '#5cbf63');
  rect(c, 19, 39, 1, 1, '#ff5d8f');
  box(c, 47, 45, 4, 5, '#fff6e6');
  rect(c, 48, 43, 2, 2, '#ffd447');
  // Vorhänge mit Raffhalter
  for (const [cx, dir] of [[8, 1], [53, -1]]) {
    for (let y = 9; y < 60; y++) {
      const pinch = y > 34 && y < 40 ? 2 : y >= 40 ? 0 : 0;
      const w = 8 - pinch;
      const x = dir > 0 ? cx : cx + pinch;
      rect(c, x, y, w, 1, '#ff8fb1');
      rect(c, x, y, 1, 1, K);
      rect(c, x + w - 1, y, 1, 1, K);
      if ((y + (dir > 0 ? 0 : 2)) % 4 < 2) rect(c, x + 3, y, 1, 1, '#e56a92');
    }
    rect(c, cx - 1, 36, 10, 2, '#ffd447');
    rect(c, cx, 59, 8, 1, K);
  }
}

function drawLamp(c) {
  // Stehlampe links mit warmem Lichtschein
  c.fillStyle = 'rgba(255,214,120,0.16)';
  for (let r = 18; r > 4; r -= 4) {
    c.fillRect(4 - r / 2, 64 - r / 2, r + 4, r);
  }
  rect(c, 3, 72, 1, 26, K);
  rect(c, 4, 72, 1, 26, '#8a5a3b');
  box(c, 0, 96, 9, 3, '#8a5a3b');
  // Lampenschirm
  rect(c, 0, 62, 10, 1, K);
  for (let j = 0; j < 9; j++) rect(c, 0 - Math.floor(j / 3), 63 + j, 10 + Math.floor(j / 3) * 2, 1, j === 8 ? K : '#ffe6a0');
  rect(c, 1, 63, 1, 8, '#fff6d0');
}

function drawPlant(c) {
  // Monstera im gestreiften Topf hinter der Matte
  matrix(c, 84, 76, MONSTERA, { g: '#4fa356', G: '#2f7a3a', k: '#3e8a45' });
  rbox(c, 84, 87, 12, 12, '#e8d6c0', null, '#c9b39a');
  rect(c, 85, 91, 10, 2, '#ff8fb1');
  rect(c, 85, 94, 10, 1, '#2ec4b6');
}

function drawRug(c) {
  // runder Flickenteppich (Ruheplatz des Avatars)
  const cx = 92, cy = 141, rx = 26, ry = 6;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry + 0.5)));
    const a = Math.abs(y);
    const col = a >= ry - 1 ? '#f7a8c0' : a >= ry - 2 ? '#c9a3f0' : a >= 2 ? '#fff1e8' : '#ffd1dc';
    rect(c, cx - half, cy + y, half * 2, 1, col);
    rect(c, cx - half - 1, cy + y, 1, 1, K);
    rect(c, cx + half, cy + y, 1, 1, K);
  }
  rect(c, cx - 8, cy - ry - 1, 16, 1, K);
  rect(c, cx - 8, cy + ry + 1, 16, 1, K);
  for (let x = cx - 20; x < cx + 20; x += 4) rect(c, x, cy, 2, 1, '#ff8fb1');
}

function drawSofa(c) {
  const base = '#5b7fd1', dark = '#3e5fae', light = '#86a5ee', deep = '#30498a';
  // Schatten
  c.fillStyle = 'rgba(42,26,46,0.22)';
  c.fillRect(100, 116, 74, 3);
  // Lehne
  rbox(c, 103, 80, 66, 26, dark, base, null);
  // Rückenkissen mit Knöpfen
  for (const x of [107, 128, 149]) {
    rbox(c, x, 84, 19, 19, base, light, dark);
    rect(c, x + 6, 90, 1, 1, deep);
    rect(c, x + 12, 90, 1, 1, deep);
    rect(c, x + 9, 96, 1, 1, deep);
    rect(c, x + 3, 98, 13, 1, dark);
  }
  // Sitzkissen
  rbox(c, 104, 101, 31, 7, light, '#a9c0f5', base);
  rbox(c, 136, 101, 32, 7, light, '#a9c0f5', base);
  // Vorderseite
  rbox(c, 102, 107, 68, 9, base, light, dark);
  for (let x = 106; x < 168; x += 4) rect(c, x, 113, 2, 1, dark); // Naht
  // Armlehnen (rund)
  for (const x of [97, 165]) {
    rbox(c, x, 93, 11, 23, base, light, dark);
    rect(c, x + 1, 93, 9, 1, K);
    rect(c, x + 2, 94, 7, 2, light);
  }
  // Holzfüße
  for (const x of [100, 168]) { box(c, x, 115, 4, 4, '#8a5a3b'); rect(c, x + 1, 116, 1, 2, '#b07a50'); }
  // Strickdecke über der linken Armlehne
  for (let y = 0; y < 20; y++) {
    const w = 10;
    for (let x = 0; x < w; x++) {
      const stripe = Math.floor(y / 4) % 2 ? '#ffd447' : '#f6b93b';
      rect(c, 96 + x, 92 + y, 1, 1, (x + y) % 3 === 0 ? '#e09a1f' : stripe);
    }
    rect(c, 95, 92 + y, 1, 1, K);
    rect(c, 106, 92 + y, 1, 1, K);
  }
  rect(c, 95, 91, 12, 1, K);
  for (let x = 96; x < 106; x += 2) rect(c, x, 112, 1, 2, '#f6b93b'); // Fransen
  // Kissen: Fuchs + Herz
  rbox(c, 140, 94, 13, 10, '#f07c1e', '#ff9a2e', '#c45a10');
  rect(c, 140, 93, 2, 2, '#f07c1e'); rect(c, 151, 93, 2, 2, '#f07c1e');
  rect(c, 143, 97, 2, 1, K); rect(c, 148, 97, 2, 1, K);
  rect(c, 145, 99, 3, 2, '#fff6e6');
  rect(c, 146, 99, 1, 1, K);
  rbox(c, 113, 95, 12, 10, '#ffe2ea', '#ffffff', '#f2a7b5');
  matrix(c, 116, 97, HEART, { p: '#ff5d8f' });
  // schlafende Katze auf der rechten Armlehne
  matrix(c, 161, 86, CAT, CAT_COL);
}

function drawMat(c) {
  const pink = '#ff7aa8', light = '#ffa3c4', ridge = '#f0659a';
  for (let j = 0; j < 12; j++) {
    const y = 124 + j;
    const x0 = 18 - Math.floor(j / 2);
    rect(c, x0, y, 52, 1, j === 0 ? K : j === 1 ? light : j % 3 === 0 ? ridge : pink);
    rect(c, x0 - 1, y, 1, 1, K);
  }
  rect(c, 12, 136, 54, 2, '#d4527f');
  rect(c, 11, 136, 1, 2, K);
  rect(c, 12, 138, 54, 1, K);
  // eingerolltes Ende rechts
  for (let j = 0; j < 14; j++) {
    const y = 123 + j;
    const x0 = 68 - Math.floor(j / 2);
    const r = Math.abs(j - 6.5);
    const w = Math.round(Math.sqrt(Math.max(0, 49 - r * r)) * 0.9) + 1;
    rect(c, x0 - 1, y, w + 2, 1, K);
    rect(c, x0, y, w, 1, j < 4 ? light : j > 10 ? '#d4527f' : pink);
  }
  rect(c, 66, 128, 3, 3, '#d4527f');
  rect(c, 67, 129, 1, 1, '#a83a62');
}

// ---------- Lebendige Details ----------
const BULBS = ['#ffd447', '#ff8fb1', '#7fe0d6', '#ffffff', '#c9a3f0'];
const ZZZ = [[], ['kkk', '..k', '.k.', 'kkk']];

export function drawLife(c, now, pixellab = false) {
  const xmas = isXmas();
  if (xmas) drawStarLights(c, now, W, K);
  // Lichterkette mit Funkeln
  else for (let x = 2; x < W; x += 2) {
    const y = 3 + Math.round(Math.sin((x / W) * Math.PI * 3) ** 2 * 4);
    rect(c, x, y, 2, 1, '#6b5a4a');
  }
  if (!xmas) for (let i = 0, x = 6; x < W; x += 12, i++) {
    const y = 4 + Math.round(Math.sin((x / W) * Math.PI * 3) ** 2 * 4);
    const on = Math.sin(now / 400 + i * 1.7) > -0.3;
    const col = BULBS[i % BULBS.length];
    if (on) {
      c.fillStyle = 'rgba(255,240,180,0.35)';
      c.fillRect(x - 2, y, 5, 5);
    }
    rect(c, x, y + 1, 1, 1, K);
    rect(c, x - 1, y + 2, 3, 2, on ? col : '#a08f86');
  }

  // Staubkörnchen im Sonnenlicht
  for (let i = 0; i < 6; i++) {
    const t = now / 1000 + i * 3.1;
    const x = 26 + i * 7 + Math.sin(t * 0.7) * 4;
    const y = 100 + ((t * 3 + i * 9) % 30);
    if (Math.sin(t * 2) > 0) rect(c, Math.round(x), Math.round(y), 1, 1, 'rgba(255,250,220,0.8)');
  }

  // Die übrigen Details gehören zur Code-Grafik (Katze, Lampe sitzen dort an anderer Stelle)
  if (pixellab) {
    if (xmas) drawXmasLife(c, now);
    const zt = (now % 3000) / 3000;
    if (zt < 0.8) matrix(c, 158 - Math.round(zt * 4), 96 - Math.round(zt * 10), ZZZ[1], { k: `rgba(42,26,46,${0.8 - zt})` });
    return;
  }
  // Katze: Schwanz wedelt, Zzz steigt auf
  const tail = Math.round(Math.sin(now / 600) * 1.5);
  rect(c, 175, 90 + tail, 1, 3, '#7a8098');
  rect(c, 176, 90 + tail, 1, 3, K);
  rect(c, 175, 89 + tail, 2, 1, K);
  const zt = (now % 3000) / 3000;
  if (zt < 0.8) {
    matrix(c, 160 - Math.round(zt * 4), 83 - Math.round(zt * 10), ZZZ[1], { k: `rgba(42,26,46,${0.8 - zt})` });
  }

  // Lampe flackert ganz leicht
  if (Math.sin(now / 900) > 0.95) {
    c.fillStyle = 'rgba(255,214,120,0.08)';
    c.fillRect(0, 56, 14, 18);
  }
}
