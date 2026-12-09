// Pixel-Grafik des Avatars, komplett selbst gezeichnet.
// Jeder Körperteil ist eine kleine Pixel-Matrix. Zeilen laufen entlang des Knochens
// (Zeile 0 = Gelenk), Spalten quer dazu (rechte Spalte = Vorderseite).
// Kein DOM-Zugriff, damit tools/make-icons.mjs die Daten auch in Node nutzen kann.

export const PALETTE = {
  s: '#f4c39c', // Haut
  d: '#d8916b', // Haut Schatten
  l: '#ffe1c6', // Haut Licht (Muskel-Highlight)
  h: '#c2452d', // Haar rötlich
  H: '#8a2b1f', // Haar dunkel
  r: '#e26a48', // Haar Glanz
  o: '#ff9a2e', // Fuchsmaske orange
  O: '#d9711a', // Fuchsmaske dunkel
  w: '#fff6e6', // Fuchsmaske weiß
  k: '#2a1a2e', // Augen
  m: '#c2525a', // Mund
  b: '#2ec4b6', // Sport-BH türkis
  B: '#1c8f86', // Sport-BH dunkel
  p: '#6c3fa3', // Leggings
  P: '#9466d6', // Leggings Streifen
  q: '#53307f', // Leggings Schatten
  f: '#ffffff', // Schuh
  F: '#c9c3d8', // Sohle
  g: '#ff5d8f', // Schuh-Akzent
  c: '#ff8fa3', // Wangenröte
  y: '#2ec4b6', // Haargummi
  Y: '#7fe0d6', // Haargummi Glanz
  e: '#ffd1dc', // Innenohr
};

export const OUTLINE = '#2a1a2e';

// Hintere Körperhälfte etwas dunkler
export const PALETTE_BACK = Object.fromEntries(
  Object.entries(PALETTE).map(([k, v]) => [k, shade(v, 0.82)]),
);

export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => Math.round(x * f));
  return '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
}

// Rumpf: Zeile 0 = Hüfte, letzte Zeile = Schultern. Rechte Spalte = Bauchseite (Sixpack).
export const TORSO = [
  'qqpppppPp',
  'qpppppppp',
  'qPPPPPPPP',
  '.dsssssld',
  '.dsssssll',
  '.dsssssld',
  '.dsssssll',
  '.dsssssld',
  'ddsssssll',
  'BBbbbbbbb',
  'BBbbbbbbb',
  'BBbbbbbbB',
  'dssssssss',
  '.dssssss.',
];

// Oberarm: Zeile 0 = Schulter (dicker Deltamuskel), Bizeps vorne, Trizeps hinten
export const UPPER_ARM = [
  '.ssss.',
  'dsssss',
  'dssssl',
  'dsssll',
  'dsssll',
  '.sssl.',
  '.sss..',
];

export const FOREARM = [
  'ssss',
  'dssl',
  'dssl',
  'dss.',
  'dss.',
  'sss.',
  'sss.',
  '.ss.',
];

// Oberschenkel in Leggings, Po hinten oben, Quadrizeps vorne
export const THIGH = [
  'qqppppp',
  'qpppppP',
  'qppppPp',
  'qpppppP',
  'qpppppp',
  '.qppppp',
  '.qpppp.',
  '.qpppp.',
  '..ppp..',
  '..ppp..',
];

// Unterschenkel: Wade hinten
export const SHIN = [
  '.qpp.',
  'qpppp',
  'qpppp',
  'qppp.',
  '.ppp.',
  '.ppp.',
  '.pPp.',
  '.ppp.',
  '.sss.',
];

// Schuh: Zeile 0 = Ferse, läuft nach vorne. Linke Spalte = Sohle
export const FOOT = [
  'Ffff',
  'Ffgf',
  'Ffgf',
  'Fff.',
  'Ff..',
];

// Kopf aufrecht, Blick nach rechts. Zopf hängt hinten (links).
// Kleine Fuchsmaske über den Augen mit spitzen Fuchsohren.
// Zopf mit türkisem Haargummi, Wangenröte, kleines Lächeln.
export const HEAD = [
  '....O....O..',
  '...OeO..OeO.',
  '...ohhrrhho.',
  '..Hhrrhhhhh.',
  '.YHhhhhhhhhs',
  '.yHhkkkkkkkk',
  'HHHhoooookoo',
  'HHhhooooowko',
  'HHHhwwwwwwww',
  'HH.hssssscss',
  '.HH.dssssssm',
  '.HH..dsssss.',
  '..H...sss...',
  '.HH...sss...',
  '.H..........',
];
// gleicher Kopf mit geschlossenem Auge
export const HEAD_BLINK = HEAD.map((row, i) => (i === 6 ? 'HHHhoooooooo' : i === 7 ? 'HHhhoooookko' : row));
export const HEAD_CENTER = { x: 6, y: 7 }; // Drehpunkt (in Pixeln des Kopfes)
