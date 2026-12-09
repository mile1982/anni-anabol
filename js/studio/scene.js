// Das Home-Workout-Studio: Raum zeichnen, Stationen antippen, Avatar animieren.
import { Avatar } from './avatar.js';

export { W, H } from './room.js';
import { W, H, K, drawRoom, drawRoomImages, drawLife, drawProps, matrix } from './room.js';
import { ASSETS, assetsReady, spriteAnim, spriteFrame, hasBuddy } from './assets.js';
import { Buddy, SOFA_EXERCISES } from './buddy.js';
import { skeleton } from './avatar.js';
import { sampleAnim, POSES, ANIMS, ROLLER, HOLD_KB } from './poses.js';
export { drawRoom };

// Kopfposition (Welt) für Schweißtropfen
function skeletonHead(av) {
  const pose = sampleAnim(av.anim, performance.now() - av.animStart);
  const s = skeleton(pose);
  const r = av.lastRender;
  if (!r) return { x: av.x, y: av.gy - 40 };
  return { x: r.ox + av.facing * s.head.x, y: r.oy + s.head.y };
}

export const STATION_BOXES = {
  mat: { x: 6, y: 116, w: 72, h: 26, label: { x: 40, y: 112 } },
  sofa: { x: 96, y: 80, w: 82, h: 40, label: { x: 136, y: 76 } },
  kb: { x: 14, y: 98, w: 30, h: 17, label: { x: 26, y: 98 } },
  box: { x: 56, y: 92, w: 30, h: 23, label: { x: 71, y: 92 } },
};
// Tippflächen, wenn die PixelLab-Bilder aktiv sind
const STATION_BOXES_PL = {
  mat: { x: 4, y: 114, w: 80, h: 28, label: { x: 52, y: 118 } },
  sofa: { x: 96, y: 82, w: 80, h: 38, label: { x: 136, y: 86 } },
  kb: { x: 14, y: 98, w: 30, h: 17, label: { x: 26, y: 98 } },
  box: { x: 56, y: 92, w: 30, h: 23, label: { x: 71, y: 92 } },
};

// Feinjustierung der PixelLab-Animationen: Verschiebung des Fußpunkts (dx in Blickrichtung)
const SPRITE_OFFSETS = {
  crunch: { dx: 14, dy: 0 },
  plank: { dx: 26, dy: 0 },
  glutebridge: { dx: 14, dy: 0 },
  hipthrust: { dx: 0, dy: 0 },
  dips: { dx: 0, dy: 0 },
  splitsquat: { dx: 0, dy: 0 },
  inclinepushup: { dx: 0, dy: 0 },
};
// dasselbe für den Trainingspartner
const BUDDY_OFFSETS = {};

export class Studio {
  constructor(canvas, { onStation } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = W;
    canvas.height = H;
    this.ctx.imageSmoothingEnabled = false;
    this.bg = document.createElement('canvas');
    this.bg.width = W;
    this.bg.height = H;
    drawRoom(this.bg.getContext('2d'));
    this.pixellab = false;
    assetsReady.then(() => {
      if (drawRoomImages(this.bg.getContext('2d'), ASSETS.images)) {
        this.pixellab = true;
        Object.assign(STATION_BOXES, STATION_BOXES_PL);
        this.buddyOn = hasBuddy();
      }
    });
    this.av = new Avatar(W, H);
    this.buddy = new Buddy();
    this.buddyOn = false;
    this.avCanvas = document.createElement('canvas');
    this.avCanvas.width = W;
    this.avCanvas.height = H;
    this.avCtx = this.avCanvas.getContext('2d');
    this.highlight = new Set();
    this.particles = [];
    this.onStation = onStation;
    this.last = performance.now();
    canvas.addEventListener('pointerdown', (e) => this._tap(e));
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _tap(e) {
    const r = this.canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    for (const [id, b] of Object.entries(STATION_BOXES)) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        this.flash = { id, until: performance.now() + 300 };
        this.onStation && this.onStation(id);
        return;
      }
    }
  }

  /** Avatar läuft zur Übung und beginnt sie. */
  doExercise(exId, onArrive, { withBuddy = false } = {}) {
    const now = performance.now();
    this.av.goExercise(exId, now, () => {
      this.puff(this.av.x, this.av.gy - 8);
      onArrive && onArrive();
    });
    if (!this.buddyOn) return;
    if (withBuddy) this.buddy.join(exId, now, () => this.puff(this.buddy.x, this.buddy.gy - 8));
    // Anni braucht das Sofa: Michi macht Platz und setzt sich auf die Box
    else this.buddy.goSit(now, SOFA_EXERCISES.includes(exId) ? 'box' : 'sofa');
  }
  cheer() {
    const now = performance.now();
    this.av.cheer(now);
    if (this.buddyOn) this.buddy.cheer(now);
    for (let i = 0; i < 3; i++) setTimeout(() => this.confetti(), i * 250);
  }
  /** Michi feuert Anni im Sitzen an (an/aus). */
  fan(on) {
    this.fanning = !!on;
  }
  home() {
    this.fanning = false;
    const now = performance.now();
    this.av.goHome(now);
    if (this.buddyOn) this.buddy.goSit(now);
  }

  puff(x, y) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.particles.push({ x, y, vx: Math.cos(a) * 20, vy: Math.sin(a) * 14, life: 450, col: '#ffffff' });
    }
  }
  confetti() {
    const cols = ['#ff5d8f', '#ffd447', '#2ec4b6', '#f07c1e', '#9466d6'];
    for (let i = 0; i < 18; i++) {
      this.particles.push({
        x: this.av.x + (Math.random() - 0.5) * 20, y: this.av.gy - 44,
        vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 40, g: 90,
        life: 1200, col: cols[i % cols.length],
      });
    }
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: this.av.x - 12 + i * 8, y: this.av.gy - 40, vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 10,
        life: 1600, heart: true,
      });
    }
  }
  sweat(head) {
    const s = head || this.spriteHead || skeletonHead(this.av);
    this.particles.push({ x: s.x + (Math.random() - 0.5) * 6, y: s.y - 4, vx: (Math.random() - 0.5) * 10, vy: -12, g: 70, life: 700, drop: true });
  }

  _loop(now) {
    const dt = Math.min(50, now - this.last);
    this.last = now;
    const c = this.ctx;
    c.drawImage(this.bg, 0, 0);
    drawLife(c, now, this.pixellab);
    if (this.pixellab) {
      const b = this.buddyOn ? (this.buddy.mode === 'exercise' ? this.buddy.anim : '') : null;
      drawProps(c, ASSETS.images, this.av.anim, b);
    }
    if (this.av.mode === 'exercise' && now > (this.nextSweat || 0)) {
      this.sweat();
      this.nextSweat = now + 900 + Math.random() * 900;
    }
    if (this.buddyOn && this.buddy.mode === 'exercise' && this.buddyHead && now > (this.nextSweatB || 0)) {
      this.sweat(this.buddyHead);
      this.nextSweatB = now + 700 + Math.random() * 700;
    }

    // Markierung der heutigen Stationen
    for (const id of this.highlight) {
      const b = STATION_BOXES[id];
      const bob = Math.round(Math.sin(now / 220) * 2);
      const x = b.label.x, y = b.label.y + bob - 16;
      c.fillStyle = K;
      c.fillRect(x - 4, y - 1, 9, 6);
      c.fillRect(x - 3, y + 5, 7, 1);
      c.fillRect(x - 2, y + 6, 5, 1);
      c.fillRect(x - 1, y + 7, 3, 1);
      c.fillRect(x, y + 8, 1, 1);
      c.fillStyle = '#ffd447';
      c.fillRect(x - 3, y, 7, 4);
      c.fillRect(x - 2, y + 4, 5, 1);
      c.fillRect(x - 1, y + 5, 3, 1);
      c.fillRect(x, y + 6, 1, 1);
    }
    if (this.flash && now < this.flash.until) {
      const b = STATION_BOXES[this.flash.id];
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1;
      c.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    }

    this.av.update(now, dt);
    // Figuren nach Tiefe zeichnen (weiter unten = weiter vorne)
    const drawAnni = () => {
      const sp = this.pixellab && spriteAnim(this.av.anim);
      if (sp) {
        this.spriteHead = this._drawSprite(c, sp, now, this.av, SPRITE_OFFSETS);
      } else {
        this.spriteHead = null;
        this._drawCodeAvatar(c, now);
      }
    };
    if (this.buddyOn) {
      const b = this.buddy;
      b.update(now, dt);
      const fanNow = this.fanning && b.mode === 'sit';
      const drawBuddy = () => {
        // Anfeuern: Jubel-Animation im Sitzen (Ersatz: kleine Hüpfer im Sitz-Bild).
        // Auf der Box gibt es keine Lehne für die ausgebreiteten Arme: dort feuert er
        // immer an, im Wechsel Arme hochreißen und Klatschen/Fäuste nach vorn.
        const onBox = b.mode === 'sit' && b.seat === 'box';
        let cheerName = fanNow ? 'sitcheer' : null;
        if (onBox) cheerName = Math.floor(now / 3600) % 2 && spriteAnim('boxclap', 'buddy') ? 'boxclap' : 'sitcheer';
        const cheerSp = cheerName ? spriteAnim(cheerName, 'buddy') : null;
        const sp = cheerSp || spriteAnim(b.anim, 'buddy');
        const hop = fanNow && !cheerSp ? Math.round(Math.max(0, Math.sin(now / 130)) * 2) : 0;
        const pos = cheerSp ? { ...b, anim: cheerName } : hop ? { ...b, gy: b.gy - hop } : b;
        this.buddyHead = sp ? this._drawSprite(c, sp, now, pos, BUDDY_OFFSETS, b.mode !== 'sit') : null;
      };
      if (fanNow && this.buddyHead && now > (this.nextFan || 0)) {
        const h = this.buddyHead;
        this.particles.push({ x: h.x + (Math.random() - 0.5) * 14, y: h.y - 6, vx: (Math.random() - 0.5) * 8, vy: -16 - Math.random() * 8, life: 1300, heart: true });
        this.nextFan = now + 600 + Math.random() * 500;
      }
      if (b.gy > this.av.gy) { drawAnni(); drawBuddy(); } else { drawBuddy(); drawAnni(); }
    } else {
      drawAnni();
    }
    // Faszienrolle: seitlich gesehen ragt sie vor dem Körper heraus, also davor zeichnen
    if (this.av.mode === 'exercise' && ROLLER[this.av.anim] && !this.spriteHead) this._drawRoller(c);
    if (this.av.mode === 'exercise' && HOLD_KB.includes(this.av.anim) && !this.spriteHead) this._drawKettlebells(c);
    this._particles(c, dt);
    requestAnimationFrame(this._loop);
  }

  /** Faszienrolle unter dem Körperteil, das gerade gerollt wird (liegt fest, der Körper bewegt sich). */
  _drawRoller(c) {
    const av = this.av;
    const follow = ROLLER[av.anim].follow;
    if (follow || !this.roller || this.roller.anim !== av.anim || this.roller.x0 !== av.x) {
      const pose = follow ? sampleAnim(av.anim, performance.now() - av.animStart) : POSES[ANIMS[av.anim].frames[0]];
      const s = skeleton(pose);
      const mid = (a, b, k = 0.5) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
      const p = { hand: s.fa.hand, thigh: mid(s.hip, s.fl.kn), hip: s.hip, shin: mid(s.fl.kn, s.fl.an, 0.6), back: mid(s.hip, s.sh, 0.8) }[ROLLER[av.anim].at];
      this.roller = { anim: av.anim, x0: av.x, x: Math.round(av.x + av.facing * (pose.dx + p.x)) };
    }
    matrix(c, this.roller.x - 3, Math.round(av.gy) - 6,
      ['..kkk..', '.kttwk.', 'ktdttwk', 'ktttttk', '.kdddk.', '..kkk..'],
      { k: K, t: '#2ec4b6', w: '#a8f2ea', d: '#17877d' });
  }

  /** Kettlebells an beiden Händen der Code-Figur (hängen senkrecht nach unten). */
  _drawKettlebells(c) {
    const av = this.av;
    const r = av.lastRender;
    if (!r) return;
    const s = skeleton(sampleAnim(av.anim, performance.now() - av.animStart));
    for (const arm of [s.ba, s.fa]) {
      const x = Math.round(r.ox + av.facing * arm.hand.x);
      const y = Math.round(r.oy + arm.hand.y);
      matrix(c, x - 3, y, ['..kkk..', '.k...k.', 'kkkkkkk', 'kgwgggk', 'kwggggk', 'kgggggk', '.kkkkk.'],
        { k: K, g: '#2ec4b6', w: '#a8f2ea' });
    }
  }

  _drawSprite(c, sp, now, av, offsets, shadow = true) {
    const off = offsets[av.anim] || { dx: 0, dy: 0 };
    const f = spriteFrame(sp, now - av.animStart);
    const ax = Math.round(av.x + off.dx * av.facing);
    const gy = Math.round(av.gy + off.dy);
    const top = gy - sp.ay;
    const sw = Math.max(12, Math.round(sp.w * 0.55));
    if (shadow) {
      c.fillStyle = 'rgba(42,26,46,0.22)';
      c.fillRect(ax - Math.round(sw / 2), gy - 1, sw, 2);
    }
    if (av.facing >= 0) {
      c.drawImage(sp.img, f * sp.w, 0, sp.w, sp.h, ax - sp.ax, top, sp.w, sp.h);
    } else {
      c.save();
      c.scale(-1, 1);
      c.drawImage(sp.img, f * sp.w, 0, sp.w, sp.h, -(ax + sp.ax), top, sp.w, sp.h);
      c.restore();
    }
    return { x: ax + av.facing * (sp.hx - sp.ax), y: top + sp.hy };
  }

  _drawCodeAvatar(c, now) {
    const { image, box } = this.av.render(now);
    // Schatten
    const sw = Math.max(10, box.x1 - box.x0 - 18);
    c.fillStyle = 'rgba(42,26,46,0.22)';
    c.fillRect(Math.round((box.x0 + box.x1) / 2 - sw / 2), Math.round(this.av.gy), Math.round(sw), 2);
    this.avCtx.putImageData(image, 0, 0, box.x0, box.y0, box.x1 - box.x0 + 1, box.y1 - box.y0 + 1);
    c.drawImage(this.avCanvas, box.x0, box.y0, box.x1 - box.x0 + 1, box.y1 - box.y0 + 1, box.x0, box.y0, box.x1 - box.x0 + 1, box.y1 - box.y0 + 1);

  }

  _particles(c, dt) {
    this.particles = this.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of this.particles) {
      p.x += (p.vx * dt) / 1000;
      p.y += (p.vy * dt) / 1000;
      if (p.g) p.vy += (p.g * dt) / 1000;
      const x = Math.round(p.x), y = Math.round(p.y);
      if (p.heart) {
        matrix(c, x, y, ['.k.k.', 'kpkpk', 'kpppk', '.kpk.', '..k..'], { k: K, p: '#ff5d8f' });
      } else if (p.drop) {
        matrix(c, x, y, ['.b.', 'bwb', 'bbb'], { b: '#7fd3ff', w: '#ffffff' });
      } else {
        c.fillStyle = p.col;
        c.fillRect(x, y, 2, 2);
      }
    }
  }
}
