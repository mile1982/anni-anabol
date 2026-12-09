// Trainingspartner: sitzt bequem auf dem Sofa und macht auf Wunsch die Übungen mit.
// Nur mit PixelLab-Sprites (kein Code-Renderer); Positionen in Weltkoordinaten wie beim Avatar.
import { SPOTS } from './poses.js';
import { MAT_POS, MAT2_POS } from './room.js';
import { spriteAnim } from './assets.js';

// Sitzplatz auf dem Sofa (Fußpunkt) und Stehplatz davor
export const BUDDY_SEAT = { x: 135, gy: 119, facing: 1 }; // Mitte, frontal (Sprite schaut nach vorne)
const STAND = { x: 135, gy: 125 };
// Ausweichplatz, solange Anni auf dem Sofa trainiert: auf der Box (Mitte, Unterkante)
export const BOX_SEAT = { x: 71, gy: 113, facing: 1 };
const BOX_STAND = { x: 71, gy: 118 };
// Übungen, für die Anni das Sofa braucht
export const SOFA_EXERCISES = ['hipthrust', 'dips', 'splitsquat', 'inclinepushup'];
// Sofa-Übungen: Platz neben Anni (dx) und etwas weiter vorne (dy), damit sich beide nicht verdecken
const SOFA_SPOT = {
  hipthrust: { dx: 42, dy: 3 },
  dips: { dx: 30, dy: 5 },
  splitsquat: { dx: 36, dy: 3 },
  inclinepushup: { dx: -46, dy: 3 },
};

/** Übungsplatz des Partners: Matten-Übungen auf der zweiten Matte, Sofa-Übungen neben Anni. */
// Kettlebell- und Box-Übungen: fester Platz (Michi bringt seine eigenen Geräte mit)
const OWN_SPOT = {
  gobletsquat: { x: 58, gy: 119, facing: 1 },
  shoulderpress: { x: 58, gy: 119, facing: 1 },
  kbswing: { x: 58, gy: 119, facing: 1 },
  rdl: { x: 58, gy: 119, facing: 1 },
  gorillarow: { x: 58, gy: 119, facing: 1 },
  reverselunge: { x: 64, gy: 119, facing: 1 },
  boxjump: { x: 102, gy: 124, facing: 1 },
  stepup: { x: 102, gy: 124, facing: 1 },
};

export function buddySpot(exId) {
  if (OWN_SPOT[exId]) return OWN_SPOT[exId];
  const s = SPOTS[exId];
  if (!s) return null;
  if (s.gy > 125) return { x: s.x + MAT2_POS.x - MAT_POS.x, gy: s.gy + MAT2_POS.y - MAT_POS.y, facing: s.facing };
  const o = SOFA_SPOT[exId] || { dx: 40, dy: 3 };
  return { x: s.x + o.dx, gy: s.gy + o.dy, facing: s.facing };
}

export class Buddy {
  constructor() {
    this.x = BUDDY_SEAT.x;
    this.gy = BUDDY_SEAT.gy;
    this.facing = BUDDY_SEAT.facing;
    this.anim = 'sit';
    this.animStart = 0;
    this.mode = 'sit'; // sit | walk | idle | exercise | cheer
    this.seat = 'sofa'; // sofa | box (wo er gerade sitzt bzw. hinwill)
    this.path = [];
    this.onArrive = null;
    this.speed = 34;
  }

  setAnim(name, now) {
    if (this.anim !== name) {
      this.anim = name;
      this.animStart = now;
    }
  }

  _walk(points, now, onArrive) {
    this.path = points.map((p) => ({ ...p }));
    this.onArrive = onArrive;
    this.mode = 'walk';
    this.setAnim('walk', now);
  }

  /** Steht vom Sofa auf und geht zur Übung. */
  join(exId, now, onArrive) {
    const spot = buddySpot(exId);
    if (!spot) return;
    const pts = [];
    if (this.mode === 'sit') {
      const st = this.seat === 'box' ? BOX_STAND : STAND;
      this.x = st.x;
      this.gy = st.gy;
    }
    this.seat = 'sofa';
    // Matten-Übungen: erst neben die Matte stellen, dann hinlegen
    pts.push({ x: spot.x, gy: spot.gy + (spot.gy > 125 ? 4 : 0) });
    this._walk(pts, now, () => {
      this.x = spot.x;
      this.gy = spot.gy;
      this.facing = spot.facing;
      this.mode = 'exercise';
      this.setAnim(spriteAnim(exId, 'buddy') ? exId : 'idle', now);
      onArrive && onArrive();
    });
  }

  cheer(now, ms = 2200) {
    if (this.mode === 'sit') return;
    this.mode = 'cheer';
    this.cheerSeat = this.seat;
    if (this.gy < 128) this.gy = 128;
    this.setAnim('cheer', now);
    this.cheerUntil = now + ms;
  }

  /** Hinsetzen: aufs Sofa oder (solange Anni das Sofa braucht) auf die Box. */
  goSit(now, where = 'sofa') {
    if (this.mode === 'sit' && this.seat === where) return;
    const seat = where === 'box' ? BOX_SEAT : BUDDY_SEAT;
    const stand = where === 'box' ? BOX_STAND : STAND;
    const pts = [];
    if (this.mode === 'sit') {
      // vom anderen Sitzplatz aufstehen
      const from = this.seat === 'box' ? BOX_STAND : STAND;
      this.x = from.x;
      this.gy = from.gy;
    }
    pts.push({ x: stand.x, gy: stand.gy });
    this.seat = where;
    this._walk(pts, now, () => {
      this.x = seat.x;
      this.gy = seat.gy;
      this.facing = seat.facing;
      this.mode = 'sit';
      this.setAnim('sit', now);
    });
  }

  update(now, dt) {
    if (this.mode === 'walk' && this.path.length) {
      const t = this.path[0];
      const dx = t.x - this.x, dy = t.gy - this.gy;
      const dist = Math.hypot(dx, dy);
      const step = (this.speed * dt) / 1000;
      if (Math.abs(dx) > 0.5) this.facing = dx > 0 ? 1 : -1;
      if (dist <= step) {
        this.x = t.x;
        this.gy = t.gy;
        this.path.shift();
        if (!this.path.length) {
          this.mode = 'idle';
          this.setAnim('idle', now);
          const cb = this.onArrive;
          this.onArrive = null;
          cb && cb();
        }
      } else {
        this.x += (dx / dist) * step;
        this.gy += (dy / dist) * step;
      }
    }
    if (this.mode === 'cheer' && now > this.cheerUntil) this.goSit(now, this.cheerSeat === 'box' ? 'box' : 'sofa');
  }
}
