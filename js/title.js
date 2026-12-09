// Startbildschirm im Arcade-Stil: 1 PLAYER (Anni allein) oder 2 PLAYER (mit Michi Muskel).
import { assetsReady, spriteAnim, spriteFrame } from './studio/assets.js';
import { BUDDY_NAME } from './config.js';
import { esc } from './ui.js';

const CW = 160, CH = 64; // Bühne mit den beiden Figuren (Pixel)

/**
 * Zeigt den Startbildschirm. onSelect(players) mit players = 1 oder 2.
 * hiscore: Text für die HI-SCORE-Zeile.
 */
export function showTitle({ onSelect, hiscore = '' } = {}) {
  const el = document.createElement('div');
  el.className = 'title-screen';
  el.innerHTML = `
    <div class="ts-stars"></div>
    <div class="ts-inner">
      <div class="ts-hi pixel"><span>HI-SCORE</span> ${esc(hiscore)}</div>
      <h1 class="ts-logo"><span class="a">ANNI</span><span class="b">ANABOL</span></h1>
      <p class="ts-sub pixel">HOME WORKOUT ARCADE</p>
      <canvas class="ts-stage" width="${CW}" height="${CH}"></canvas>
      <ul class="ts-menu pixel" role="menu">
        <li role="menuitem" tabindex="0" data-p="1" class="sel"><i>▶</i>1 PLAYER<small>Anni allein</small></li>
        <li role="menuitem" tabindex="0" data-p="2"><i>▶</i>2 PLAYER<small>mit ${esc(BUDDY_NAME)}</small></li>
      </ul>
      <p class="ts-press pixel">PRESS START</p>
      <p class="ts-copy pixel">© 2026 FUCHS-SOFT · 1 CREDIT</p>
    </div>`;
  document.body.appendChild(el);
  document.body.classList.add('title-open');

  const items = [...el.querySelectorAll('.ts-menu li')];
  let sel = 0, done = false, raf = 0;
  const mark = (i) => {
    sel = (i + items.length) % items.length;
    items.forEach((li, k) => li.classList.toggle('sel', k === sel));
  };
  const choose = (i) => {
    if (done) return;
    done = true;
    mark(i);
    el.classList.add('chosen');
    document.removeEventListener('keydown', onKey);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => {
        cancelAnimationFrame(raf);
        el.remove();
        document.body.classList.remove('title-open');
      }, 380);
      onSelect && onSelect(Number(items[i].dataset.p));
    }, 650);
  };
  items.forEach((li, i) => {
    li.addEventListener('pointerenter', () => !done && mark(i));
    li.addEventListener('click', () => choose(i));
  });
  function onKey(e) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') mark(sel - 1);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') mark(sel + 1);
    else if (e.key === 'Enter' || e.key === ' ') choose(sel);
    else if (e.key === '1' || e.key === '2') choose(Number(e.key) - 1);
    else return;
    e.preventDefault();
  }
  document.addEventListener('keydown', onKey);

  // Die beiden Figuren auf der Bühne (nur mit PixelLab-Grafiken)
  const cv = el.querySelector('.ts-stage');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const t0 = performance.now();
  const draw = (sp, ms, x, gy, flip, alpha = 1) => {
    if (!sp) return;
    const f = spriteFrame(sp, ms);
    c.globalAlpha = alpha;
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(x - 9, gy - 1, 18, 2);
    c.save();
    if (flip) {
      c.scale(-1, 1);
      c.drawImage(sp.img, f * sp.w, 0, sp.w, sp.h, -(x + sp.ax), gy - sp.ay, sp.w, sp.h);
    } else {
      c.drawImage(sp.img, f * sp.w, 0, sp.w, sp.h, x - sp.ax, gy - sp.ay, sp.w, sp.h);
    }
    c.restore();
    c.globalAlpha = 1;
  };
  assetsReady.then(() => {
    const loop = (now) => {
      const ms = now - t0;
      c.clearRect(0, 0, CW, CH);
      // Bühnenboden
      c.fillStyle = '#3b2752';
      c.fillRect(0, CH - 8, CW, 8);
      c.fillStyle = '#4a3266';
      for (let x = (Math.floor(ms / 60) % 8) - 8; x < CW; x += 8) c.fillRect(x, CH - 8, 4, 2);
      const two = sel === 1;
      draw(spriteAnim(two ? 'cheer' : 'flex') || spriteAnim('idle'), ms, two ? 56 : 80, CH - 6, false);
      if (two) draw(spriteAnim('cheer', 'buddy') || spriteAnim('idle', 'buddy'), ms + 200, 104, CH - 6, true);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  });
  return el;
}
