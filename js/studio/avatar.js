// Skelett-Renderer: setzt die Pixel-Sprites entlang der Knochen zusammen.
import { PALETTE, PALETTE_BACK, OUTLINE, TORSO, UPPER_ARM, FOREARM, THIGH, SHIN, FOOT, HEAD, HEAD_BLINK, HEAD_CENTER } from './sprites.js';
import { sampleAnim, SPOTS } from './poses.js';

const RAD = Math.PI / 180;
const dir = (a) => ({ x: Math.sin(a * RAD), y: Math.cos(a * RAD) });
const add = (p, d, len) => ({ x: p.x + d.x * len, y: p.y + d.y * len });

// Farben in 32-bit (ABGR, little endian) umrechnen
function toU32(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (255 << 24) | (b << 16) | (g << 8) | r;
}
const pal = (p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, toU32(v)]));
const FRONT = pal(PALETTE);
const BACK = pal(PALETTE_BACK);
const OUT = toU32(OUTLINE) >>> 0;

const LEN = { torso: 12, neck: 18, upper: 6, fore: 7, thigh: 9, shin: 8.5 };

/** Berechnet die Gelenkpunkte (lokal, Hüfte = 0,0, Blick nach rechts). */
export function skeleton(p) {
  const hip = { x: 0, y: 0 };
  const dt = dir(p.t);
  const sh = add(hip, dt, LEN.torso);
  const head = add(hip, dt, LEN.neck);
  const arm = (u, f) => {
    const du = dir(u), df = dir(f);
    const el = add(sh, du, LEN.upper);
    return { du, df, el, hand: add(el, df, LEN.fore) };
  };
  const leg = (t, s) => {
    const dth = dir(t), dsh = dir(s);
    const kn = add(hip, dth, LEN.thigh);
    const an = add(kn, dsh, LEN.shin);
    const dft = dir(s + 90);
    return { dth, dsh, kn, an, dft, toe: add(an, dft, 4) };
  };
  return { hip, dt, sh, head, fa: arm(p.ua, p.fa), ba: arm(p.ub, p.fb), fl: leg(p.th, p.sh), bl: leg(p.tb, p.sb) };
}

/** Tiefster Punkt (lokal) inkl. Körperdicke – damit der Avatar auf dem Boden steht/liegt. */
export function lowest(s) {
  const pts = [
    [s.hip, 3], [s.sh, 3.5], [s.head, 6.5],
    [s.fa.el, 2.5], [s.fa.hand, 1.5], [s.ba.el, 2.5], [s.ba.hand, 1.5],
    [s.fl.kn, 3], [s.fl.an, 2], [s.fl.toe, 1.5], [s.bl.kn, 3], [s.bl.an, 2], [s.bl.toe, 1.5],
  ];
  return Math.max(...pts.map(([p, r]) => p.y + r));
}

export class Avatar {
  constructor(W, H) {
    this.W = W;
    this.H = H;
    this.x = 86;
    this.gy = 140;
    this.facing = 1;
    this.anim = 'idle';
    this.animStart = 0;
    this.target = null; // {x, gy, then}
    this.onArrive = null;
    this.speed = 38; // Pixel pro Sekunde
    this.layer = new ImageData(W, H);
    this.tmp = new Uint32Array(W * H);
    this.buf = new Uint32Array(this.layer.data.buffer);
    this.nextFlex = 5000;
    this.mode = 'idle'; // idle | walk | exercise | cheer
    this.exercise = null;
  }

  setAnim(name, now) {
    if (this.anim !== name) {
      this.anim = name;
      this.animStart = now;
    }
  }

  walkTo(x, gy, now, onArrive) {
    this.target = { x, gy };
    this.onArrive = onArrive;
    this.mode = 'walk';
    this.exercise = null;
    this.setAnim('walk', now);
  }

  goExercise(exId, now, onArrive) {
    const spot = SPOTS[exId];
    // Stehplatz neben dem Übungsplatz
    this.walkTo(spot.x, spot.gy + (spot.gy < 125 ? 0 : 6), now, () => {
      this.x = spot.x;
      this.gy = spot.gy;
      this.facing = spot.facing;
      this.mode = 'exercise';
      this.exercise = exId;
      this.setAnim(exId, now);
      onArrive && onArrive();
    });
  }

  cheer(now, ms = 2200) {
    this.mode = 'cheer';
    this.exercise = null;
    if (this.gy < 128) this.gy = 128; // vom Sofa einen Schritt nach vorne
    this.setAnim('cheer', now);
    this.cheerUntil = now + ms;
  }

  goHome(now) {
    this.walkTo(86, 140, now, () => {
      this.mode = 'idle';
      this.facing = 1;
      this.setAnim('idle', now);
    });
  }

  update(now, dt) {
    if (this.mode === 'walk' && this.target) {
      const dx = this.target.x - this.x;
      const dy = this.target.gy - this.gy;
      const dist = Math.hypot(dx, dy);
      const step = (this.speed * dt) / 1000;
      if (Math.abs(dx) > 0.5) this.facing = dx > 0 ? 1 : -1;
      if (dist <= step) {
        this.x = this.target.x;
        this.gy = this.target.gy;
        this.target = null;
        const cb = this.onArrive;
        this.onArrive = null;
        this.mode = 'idle';
        this.setAnim('idle', now);
        cb && cb();
      } else {
        this.x += (dx / dist) * step;
        this.gy += (dy / dist) * step;
      }
    }
    if (this.mode === 'cheer' && now > this.cheerUntil) {
      this.goHome(now);
    }
    if (this.mode === 'idle') {
      if (this.anim === 'idle' && now - this.animStart > this.nextFlex) {
        this.setAnim('flex', now);
        this.nextFlex = 6000 + Math.random() * 6000;
      } else if (this.anim === 'flex' && now - this.animStart > 2800) {
        this.setAnim('idle', now);
      }
    }
  }

  /** Zeichnet den Avatar in eine ImageData-Ebene und gibt sie zurück. */
  render(now) {
    const pose = sampleAnim(this.anim, now - this.animStart);
    // Blinzeln alle paar Sekunden (beim Training Augen öfter zu)
    this.blink = (now % 3700) < 130 || (this.mode === 'exercise' && (now % 1900) < 260);
    return this.renderPose(pose, this.x, this.gy, this.facing);
  }

  renderPose(pose, x, gy, facing) {
    const { W, H, buf, tmp } = this;
    buf.fill(0);
    const s = skeleton(pose);
    const ox = x + facing * pose.dx;
    const oy = gy - lowest(s) + pose.dy;
    this.lastRender = { ox, oy };
    const box = this._box(s, ox, oy, facing);
    const toW = (p) => ({ x: ox + facing * p.x, y: oy + p.y });

    const layer = (draw) => {
      for (let y = box.y0; y <= box.y1; y++) tmp.fill(0, y * W + box.x0, y * W + box.x1 + 1);
      draw();
      this._outlineMerge(box);
    };
    const seg = (spr, palette, pivot, d, flip = false) => this._seg(spr, palette, toW(pivot), d, facing, flip, box);

    // 1) hinteres Bein + hinterer Arm
    layer(() => {
      seg(THIGH, BACK, s.hip, s.bl.dth);
      seg(SHIN, BACK, s.bl.kn, s.bl.dsh);
      seg(FOOT, BACK, s.bl.an, s.bl.dft);
      seg(UPPER_ARM, BACK, s.sh, s.ba.du);
      seg(FOREARM, BACK, s.ba.el, s.ba.df);
    });
    // 2) Rumpf + Kopf
    layer(() => {
      seg(TORSO, FRONT, s.hip, s.dt, true);
      this._head(toW(s.head), s.dt, facing, box);
    });
    // 3) vorderes Bein
    layer(() => {
      seg(THIGH, FRONT, s.hip, s.fl.dth);
      seg(SHIN, FRONT, s.fl.kn, s.fl.dsh);
      seg(FOOT, FRONT, s.fl.an, s.fl.dft);
    });
    // 4) vorderer Arm
    layer(() => {
      seg(UPPER_ARM, FRONT, s.sh, s.fa.du);
      seg(FOREARM, FRONT, s.fa.el, s.fa.df);
    });
    return { image: this.layer, box };
  }

  _box(s, ox, oy, facing) {
    const pts = [s.hip, s.sh, s.head, s.fa.hand, s.ba.hand, s.fa.el, s.ba.el, s.fl.toe, s.bl.toe, s.fl.kn, s.bl.kn];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) {
      const wx = ox + facing * p.x, wy = oy + p.y;
      x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); y0 = Math.min(y0, wy); y1 = Math.max(y1, wy);
    }
    const m = 10;
    return {
      x0: Math.max(1, Math.floor(x0 - m)), x1: Math.min(this.W - 2, Math.ceil(x1 + m)),
      y0: Math.max(1, Math.floor(y0 - m)), y1: Math.min(this.H - 2, Math.ceil(y1 + m)),
    };
  }

  // Zeichnet eine Sprite-Matrix gedreht entlang Richtung d (lokal) ab Gelenk pivot (Welt)
  _seg(spr, palette, pivot, d, facing, flipAcross, box, centerCol = null) {
    const rows = spr.length, cols = spr[0].length;
    const nx = d.y, ny = -d.x; // Querachse
    const R = rows + cols;
    const x0 = Math.max(box.x0, Math.floor(pivot.x - R)), x1 = Math.min(box.x1, Math.ceil(pivot.x + R));
    const y0 = Math.max(box.y0, Math.floor(pivot.y - R)), y1 = Math.min(box.y1, Math.ceil(pivot.y + R));
    const half = centerCol ?? cols / 2;
    const { W, tmp } = this;
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const vx = (px + 0.5 - pivot.x) * facing, vy = py + 0.5 - pivot.y;
        const along = vx * d.x + vy * d.y;
        let across = vx * nx + vy * ny;
        if (flipAcross) across = -across;
        const r = Math.floor(along + 0.15), c = Math.floor(across + half);
        if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
        const ch = spr[r][c];
        if (ch === '.' || ch === undefined) continue;
        tmp[py * W + px] = palette[ch];
      }
    }
  }

  _head(center, dt, facing, box) {
    // Kopf-"unten" zeigt entgegen der Rumpfrichtung
    const d = { x: -dt.x, y: -dt.y };
    const nx = d.y, ny = -d.x;
    const SPR = this.blink ? HEAD_BLINK : HEAD;
    const rows = SPR.length, cols = SPR[0].length;
    const { W, tmp } = this;
    const R = 10;
    for (let py = Math.max(box.y0, Math.floor(center.y - R)); py <= Math.min(box.y1, center.y + R); py++) {
      for (let px = Math.max(box.x0, Math.floor(center.x - R)); px <= Math.min(box.x1, center.x + R); px++) {
        const vx = (px + 0.5 - center.x) * facing, vy = py + 0.5 - center.y;
        const r = Math.floor(vx * d.x + vy * d.y + HEAD_CENTER.y);
        const c = Math.floor(vx * nx + vy * ny + HEAD_CENTER.x);
        if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
        const ch = SPR[r][c];
        if (ch === '.') continue;
        tmp[py * W + px] = FRONT[ch];
      }
    }
  }

  // Umriss um die aktuelle Teilebene ziehen und auf die Avatar-Ebene legen
  _outlineMerge(box) {
    const { W, tmp, buf } = this;
    for (let y = box.y0; y <= box.y1; y++) {
      for (let x = box.x0; x <= box.x1; x++) {
        const i = y * W + x;
        const v = tmp[i];
        if (v) {
          buf[i] = v;
        } else if (tmp[i - 1] || tmp[i + 1] || tmp[i - W] || tmp[i + W]) {
          buf[i] = OUT;
        }
      }
    }
  }
}
