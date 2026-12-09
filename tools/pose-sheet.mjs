// Rendert alle Animationen (Start- und Endpose) im Studio als PNG-Übersicht.
// Aufruf:  node tools/pose-sheet.mjs [ausgabe.png]
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

globalThis.ImageData = class {
  constructor(w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(w * h * 4); }
};
const { drawRoom, W, H } = await import('../js/studio/scene.js');
const { Avatar } = await import('../js/studio/avatar.js');
const { POSES, ANIMS, SPOTS } = await import('../js/studio/poses.js');

// Minimaler 2D-Kontext: nur fillRect mit Hex/rgba-Farben
function fakeCtx(buf, w, h) {
  const ctx = { fillStyle: '#000' };
  ctx.fillRect = (x, y, rw, rh) => {
    let r, g, b, a = 1;
    const f = ctx.fillStyle;
    if (f.startsWith('#')) { const n = parseInt(f.slice(1), 16); r = n >> 16 & 255; g = n >> 8 & 255; b = n & 255; }
    else { [r, g, b, a] = f.match(/[\d.]+/g).map(Number); }
    for (let yy = Math.max(0, y); yy < Math.min(h, y + rh); yy++) for (let xx = Math.max(0, x); xx < Math.min(w, x + rw); xx++) {
      const i = (yy * w + xx) * 3;
      buf[i] = buf[i] * (1 - a) + r * a; buf[i + 1] = buf[i + 1] * (1 - a) + g * a; buf[i + 2] = buf[i + 2] * (1 - a) + b * a;
    }
  };
  return ctx;
}

const names = Object.keys(ANIMS).filter((n) => n !== 'walk');
const cols = 2, S = 2, pad = 2;
const TW = cols * (W + pad), TH = names.length * (H + pad);
const sheet = new Uint8Array(TW * TH * 3);
const room = new Uint8Array(W * H * 3);
drawRoom(fakeCtx(room, W, H));
const av = new Avatar(W, H);

names.forEach((name, row) => {
  ANIMS[name].frames.forEach((fr, col) => {
    const img = room.slice();
    const spot = SPOTS[name] || { x: 86, gy: 140, facing: 1 };
    const { image } = av.renderPose(POSES[fr], spot.x, spot.gy, spot.facing);
    const px = new Uint32Array(image.data.buffer);
    for (let i = 0; i < W * H; i++) if (px[i]) { img[i * 3] = px[i] & 255; img[i * 3 + 1] = px[i] >> 8 & 255; img[i * 3 + 2] = px[i] >> 16 & 255; }
    const ox = col * (W + pad), oy = row * (H + pad);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) sheet.set(img.subarray((y * W + x) * 3, (y * W + x) * 3 + 3), ((oy + y) * TW + ox + x) * 3);
  });
});

// PNG (skaliert)
const OW = TW * S, OH = TH * S, stride = OW * 3 + 1, raw = Buffer.alloc(OH * stride);
for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
  const si = ((Math.floor(y / S)) * TW + Math.floor(x / S)) * 3;
  raw[y * stride + 1 + x * 3] = sheet[si]; raw[y * stride + 2 + x * 3] = sheet[si + 1]; raw[y * stride + 3 + x * 3] = sheet[si + 2];
}
const T = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(OW, 0); ih.writeUInt32BE(OH, 4); ih[8] = 8; ih[9] = 2;
const out = process.argv[2] || 'pose-sheet.png';
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(out, names.join(', '));
