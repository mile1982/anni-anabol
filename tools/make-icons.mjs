// Erzeugt die App-Icons (PNG) aus dem Pixel-Avatar.  Aufruf:  node tools/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

globalThis.ImageData = class {
  constructor(w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(w * h * 4); }
};
const { Avatar } = await import('../js/studio/avatar.js');
const { POSES } = await import('../js/studio/poses.js');

const AW = 64, AH = 80; // Avatar-Leinwand
const G = 40; // Icon-Raster 40×40 Pixel
const av = new Avatar(AW, AH);
const { image } = av.renderPose(POSES.flex, 32, 74, 1);
const src = new Uint32Array(image.data.buffer);

let top = AH;
for (let i = 0; i < src.length; i++) if (src[i]) top = Math.min(top, Math.floor(i / AW));
const ox = 32 - G / 2, oy = top - 3;

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const BG = hex('#3b2752'), RING = hex('#f07c1e'), DOT = hex('#4a3266');

function pixel(x, y) {
  const r = Math.hypot(x - G / 2 + 0.5, y - G / 2 + 0.5);
  let c = x % 4 === 0 && y % 4 === 0 ? DOT : BG;
  if (r > 18 && r < 19.6) c = RING;
  const sx = ox + x, sy = oy + y;
  if (sx >= 0 && sx < AW && sy >= 0 && sy < AH) {
    const v = src[sy * AW + sx];
    if (v) c = [v & 255, (v >> 8) & 255, (v >> 16) & 255];
  }
  return c;
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};

function png(size) {
  const scale = size / G;
  const stride = size * 3 + 1;
  const raw = Buffer.alloc(size * stride);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) raw.set(pixel(Math.floor(x / scale), Math.floor(y / scale)), y * stride + 1 + x * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 Bit, RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(new URL(`../icons/${name}`, import.meta.url), png(size));
}
console.log('Icons geschrieben');
