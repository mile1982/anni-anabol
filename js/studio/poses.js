// Posen des Avatars als Winkel (Grad) pro Körperteil.
// Winkel-Konvention: 0 = nach unten, 90 = nach vorne (Blickrichtung), 180 = nach oben, -90 = nach hinten.
// t = Rumpf (Hüfte → Schulter), ua/fa = vorderer Ober-/Unterarm, ub/fb = hinterer Arm,
// th/sh = vorderer Ober-/Unterschenkel, tb/sb = hinteres Bein. dx/dy = Verschiebung der Hüfte.
// Der Avatar wird automatisch so gestellt, dass sein tiefster Punkt auf dem Boden liegt.

const P = (o) => ({ t: 180, ua: 6, fa: 12, ub: -6, fb: -2, th: 3, sh: 0, tb: -3, sb: -2, dx: 0, dy: 0, ...o });

export const POSES = {
  stand: P({}),
  breathe: P({ ua: 8, fa: 16, ub: -8, fb: -4 }),
  walk1: P({ th: 24, sh: 6, tb: -20, sb: -32, ua: -20, fa: -6, ub: 20, fb: 36 }),
  walk2: P({ th: -20, sh: -32, tb: 24, sb: 6, ua: 20, fa: 36, ub: -20, fb: -6 }),
  flex: P({ ua: 40, fa: 150, ub: -60, fb: -170 }),
  cheer1: P({ ua: 122, fa: 138, ub: -122, fb: -138 }),
  cheer2: P({ ua: 136, fa: 152, ub: -136, fb: -152, th: 12, sh: -10, tb: 8, sb: -14, dy: -6 }),

  // ---- Matte ----
  crunchDown: P({ t: -92, ua: -150, fa: -60, ub: -146, fb: -58, th: 140, sh: 30, tb: 136, sb: 26 }),
  crunchUp: P({ t: -124, ua: -178, fa: -92, ub: -174, fb: -90, th: 140, sh: 30, tb: 136, sb: 26 }),

  plank1: P({ t: 96, ua: 0, fa: 90, ub: 3, fb: 92, th: -84, sh: -86, tb: -85, sb: -87 }),
  plank2: P({ t: 97, ua: 1, fa: 90, ub: 4, fb: 92, th: -83, sh: -86, tb: -84, sb: -87 }),

  bridgeDown: P({ t: -92, ua: 88, fa: 92, ub: 86, fb: 90, th: 136, sh: 22, tb: 132, sb: 20 }),
  bridgeUp: P({ t: -70, ua: 76, fa: 86, ub: 74, fb: 84, th: 112, sh: 6, tb: 108, sb: 4 }),

  // ---- Sofa ----
  thrustDown: P({ t: -146, ua: -100, fa: -80, ub: -96, fb: -78, th: 130, sh: 0, tb: 126, sb: -2 }),
  thrustUp: P({ t: -110, ua: -100, fa: -80, ub: -96, fb: -78, th: 90, sh: 0, tb: 86, sb: -2 }),

  dipUp: P({ t: 178, ua: -14, fa: -10, ub: -16, fb: -12, th: 72, sh: 38, tb: 70, sb: 36 }),
  dipDown: P({ t: 172, ua: -80, fa: 0, ub: -82, fb: -2, th: 98, sh: 18, tb: 96, sb: 16, dx: 4 }),

  splitUp: P({ t: 176, ua: 10, fa: 60, ub: -4, fb: 50, th: 25, sh: 14, tb: -10, sb: -109 }),
  splitDown: P({ t: 170, ua: 14, fa: 66, ub: 0, fb: 56, th: 85, sh: -20, tb: -35, sb: -150 }),

  // Reverse Lunge mit 2 Kettlebells: Stand, dann hinteres Knie knapp über den Boden
  lungeUp: P({ ua: 2, fa: 2, ub: -2, fb: -2 }),
  lungeDown: P({ t: 178, ua: 2, fa: 2, ub: -2, fb: -2, th: 82, sh: 0, tb: -14, sb: -96 }),

  pushUp: P({ t: 150, ua: 10, fa: 10, ub: 12, fb: 12, th: -30, sh: -30, tb: -31, sb: -31 }),
  pushDown: P({ t: 140, ua: -45, fa: 30, ub: -43, fb: 32, th: -40, sh: -40, tb: -41, sb: -41, dx: 2 }),

  // ---- Cooldown mit Faszienrolle (die Rolle zeichnet die Szene, siehe ROLLER) ----
  // Vierfüßler, Hände schieben die Rolle vor und zurück
  rollA: P({ t: 106, ua: 4, fa: 4, ub: 2, fb: 2, th: 0, sh: -90, tb: 2, sb: -90 }),
  rollB: P({ t: 102, ua: 30, fa: 34, ub: 28, fb: 32, th: 4, sh: -88, tb: 6, sb: -88, dx: 2 }),
  // Unterarmstütz, Oberschenkel auf der Rolle
  quadsA: P({ t: 96, ua: 0, fa: 90, ub: 2, fb: 92, th: -84, sh: -86, tb: -85, sb: -87, dx: -3 }),
  quadsB: P({ t: 99, ua: 6, fa: 92, ub: 8, fb: 94, th: -82, sh: -84, tb: -83, sb: -85, dx: 4 }),
  // Sitz auf der Rolle, Hände hinten, ein Bein überschlagen
  glutesA: P({ t: 206, ua: -12, fa: -8, ub: -16, fb: -10, th: 108, sh: 0, tb: 98, sb: 40, dx: -2 }),
  glutesB: P({ t: 214, ua: -18, fa: -12, ub: -22, fb: -14, th: 104, sh: -4, tb: 94, sb: 36, dx: 3 }),
  // Waden auf der Rolle, Po angehoben
  calvesA: P({ t: 196, ua: -4, fa: -4, ub: -6, fb: -6, th: 102, sh: 104, tb: 100, sb: 102, dx: -3 }),
  calvesB: P({ t: 200, ua: -10, fa: -8, ub: -12, fb: -10, th: 104, sh: 106, tb: 102, sb: 104, dx: 3 }),
  // Rückenlage, Rolle unter dem oberen Rücken, Hände hinter dem Kopf
  backA: P({ t: -96, ua: -150, fa: -60, ub: -146, fb: -58, th: 130, sh: 10, tb: 126, sb: 8, dx: -2 }),
  backB: P({ t: -88, ua: -154, fa: -64, ub: -150, fb: -62, th: 124, sh: 6, tb: 120, sb: 4, dx: 3 }),
};

// Animationen: Liste von Posen, Dauer eines Zyklus (ms), Modus
// pingpong = sanft hin und her, loop = der Reihe nach
export const ANIMS = {
  idle: { frames: ['stand', 'breathe'], period: 2400, mode: 'pingpong' },
  walk: { frames: ['walk1', 'walk2'], period: 520, mode: 'pingpong' },
  flex: { frames: ['stand', 'flex'], period: 1400, mode: 'pingpong' },
  cheer: { frames: ['cheer1', 'cheer2'], period: 500, mode: 'pingpong' },
  crunch: { frames: ['crunchDown', 'crunchUp'], period: 1800, mode: 'pingpong' },
  plank: { frames: ['plank1', 'plank2'], period: 2600, mode: 'pingpong' },
  glutebridge: { frames: ['bridgeDown', 'bridgeUp'], period: 2000, mode: 'pingpong' },
  hipthrust: { frames: ['thrustDown', 'thrustUp'], period: 2000, mode: 'pingpong' },
  dips: { frames: ['dipUp', 'dipDown'], period: 1900, mode: 'pingpong' },
  splitsquat: { frames: ['splitUp', 'splitDown'], period: 2200, mode: 'pingpong' },
  inclinepushup: { frames: ['pushUp', 'pushDown'], period: 1800, mode: 'pingpong' },
  reverselunge: { frames: ['lungeUp', 'lungeDown'], period: 2400, mode: 'pingpong' },
  // Aufwärmen (Ersatz, falls die PixelLab-Sprites fehlen)
  wu_march: { frames: ['walk1', 'walk2'], period: 900, mode: 'pingpong' },
  wu_arms: { frames: ['stand', 'cheer1'], period: 1600, mode: 'pingpong' },
  wu_hips: { frames: ['stand', 'breathe'], period: 1600, mode: 'pingpong' },
  wu_catcow: { frames: ['rollA', 'rollB'], period: 3000, mode: 'pingpong' },
  wu_squat: { frames: ['stand', 'lungeDown'], period: 2400, mode: 'pingpong' },
  cd_roll: { frames: ['rollA', 'rollB'], period: 2600, mode: 'pingpong' },
  cd_quads: { frames: ['quadsA', 'quadsB'], period: 3000, mode: 'pingpong' },
  cd_glutes: { frames: ['glutesA', 'glutesB'], period: 3000, mode: 'pingpong' },
  cd_calves: { frames: ['calvesA', 'calvesB'], period: 3000, mode: 'pingpong' },
  cd_back: { frames: ['backA', 'backB'], period: 3200, mode: 'pingpong' },
};

// Wo die Faszienrolle liegt: unter welchem Körperpunkt (beim ersten Frame) und wie groß
// Kettlebells in beiden Händen (Code-Figur ohne PixelLab-Sprite)
export const HOLD_KB = ['reverselunge'];

export const ROLLER = {
  cd_roll: { at: 'hand', follow: true }, // die Hände schieben die Rolle mit
  cd_quads: { at: 'thigh' },
  cd_glutes: { at: 'hip' },
  cd_calves: { at: 'shin' },
  cd_back: { at: 'back' },
};

// Wo im Raum die Übung stattfindet (Hüft-x, Boden-y, Blickrichtung 1 = rechts, -1 = links)
export const SPOTS = {
  crunch: { x: 46, gy: 131, facing: 1 },
  plank: { x: 34, gy: 131, facing: 1 },
  glutebridge: { x: 46, gy: 131, facing: 1 },
  hipthrust: { x: 112, gy: 121, facing: -1 },
  dips: { x: 124, gy: 121, facing: -1 },
  splitsquat: { x: 120, gy: 121, facing: -1 },
  inclinepushup: { x: 112, gy: 121, facing: 1 },
  blockpushup: { x: 40, gy: 131, facing: 1 },
  deadbug: { x: 46, gy: 131, facing: 1 },
  gobletsquat: { x: 34, gy: 114, facing: 1 },
  shoulderpress: { x: 34, gy: 114, facing: 1 },
  kbswing: { x: 34, gy: 114, facing: 1 },
  rdl: { x: 34, gy: 114, facing: 1 },
  gorillarow: { x: 34, gy: 114, facing: 1 },
  reverselunge: { x: 40, gy: 114, facing: 1 },
  boxjump: { x: 60, gy: 113, facing: 1 },
  stepup: { x: 66, gy: 113, facing: 1 },
  wu_march: { x: 40, gy: 114, facing: 1 },
  wu_arms: { x: 40, gy: 114, facing: 1 },
  wu_hips: { x: 40, gy: 114, facing: 1 },
  wu_squat: { x: 40, gy: 114, facing: 1 },
  wu_catcow: { x: 42, gy: 131, facing: 1 },
  cd_roll: { x: 42, gy: 131, facing: 1 },
  cd_quads: { x: 42, gy: 131, facing: 1 },
  cd_glutes: { x: 42, gy: 131, facing: 1 },
  cd_calves: { x: 38, gy: 131, facing: 1 },
  cd_back: { x: 46, gy: 131, facing: 1 },
};

const lerp = (a, b, k) => a + (b - a) * k;

export function blend(a, b, k) {
  const out = {};
  for (const key in a) out[key] = lerp(a[key], b[key] ?? a[key], k);
  return out;
}

export function sampleAnim(name, ms) {
  const a = ANIMS[name] || ANIMS.idle;
  const f = a.frames.map((n) => POSES[n]);
  if (f.length === 1) return f[0];
  if (a.mode === 'pingpong') {
    const k = (1 - Math.cos((2 * Math.PI * ms) / a.period)) / 2;
    return blend(f[0], f[1], k);
  }
  const pos = ((ms % a.period) / a.period) * f.length;
  const i = Math.floor(pos);
  return blend(f[i], f[(i + 1) % f.length], pos - i);
}
