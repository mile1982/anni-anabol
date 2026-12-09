// Lädt die PixelLab-Grafiken (assets/studio/). Fehlt etwas, bleibt der Code-Renderer aktiv.
const BASE = new URL('../../assets/studio/', import.meta.url);

export const ASSETS = { manifest: null, images: {}, ready: false };

function loadImage(file) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = new URL(file, BASE).href;
  });
}

export const assetsReady = (async () => {
  try {
    const res = await fetch(new URL('sprites.json', BASE));
    if (!res.ok) return ASSETS;
    const m = await res.json();
    ASSETS.manifest = m;
    const jobs = [];
    for (const key of ['room', 'sofa', 'mat', 'mat2', 'box', 'kb', 'blocks']) {
      if (m[key]) jobs.push(loadImage(m[key].file).then((img) => { if (img) ASSETS.images[key] = img; }));
    }
    for (const [name, a] of Object.entries(m.anims || {})) {
      jobs.push(loadImage(a.file).then((img) => { if (img) ASSETS.images['anim:' + name] = img; }));
    }
    for (const [name, a] of Object.entries(m.buddy?.anims || {})) {
      jobs.push(loadImage(a.file).then((img) => { if (img) ASSETS.images['buddy:' + name] = img; }));
    }
    await Promise.all(jobs);
    ASSETS.ready = true;
  } catch {
    // offline ohne Cache oder kaputtes JSON: Code-Grafik bleibt
  }
  return ASSETS;
})();

/** Liefert Animationsdaten + Bild, falls vorhanden (who: 'anni' oder 'buddy'). */
export function spriteAnim(name, who = 'anni') {
  const src = who === 'buddy' ? ASSETS.manifest?.buddy?.anims : ASSETS.manifest?.anims;
  const a = src?.[name];
  const img = ASSETS.images[(who === 'buddy' ? 'buddy:' : 'anim:') + name];
  return a && img ? { ...a, img } : null;
}

/** Ist der Trainingspartner komplett geladen? */
export const hasBuddy = () => !!(ASSETS.images['buddy:sit'] && ASSETS.images['buddy:walk'] && ASSETS.images.mat2);

/** Aktueller Frame-Index einer Sprite-Animation. */
export function spriteFrame(a, ms) {
  const step = Math.floor((ms * a.fps) / 1000);
  if (a.mode === 'pingpong' && a.frames > 1) {
    const cyc = a.frames * 2 - 2;
    const k = step % cyc;
    return k < a.frames ? k : cyc - k;
  }
  return step % a.frames;
}
