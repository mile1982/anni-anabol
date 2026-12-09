// Fuchs-Stufen: Anni steigt mit der Zahl ihrer Trainingstage auf.
// from = ab wie vielen Trainingstagen die Stufe erreicht ist.
export const RANKS = [
  { lvl: 1, from: 0, title: 'Baby-Fuchs', line: 'Gerade aus dem Bau gekrabbelt.' },
  { lvl: 2, from: 3, title: 'Fuchswelpe', line: 'Die ersten wackeligen Schritte sitzen.' },
  { lvl: 3, from: 8, title: 'Flinkfuchs', line: 'Schnell auf den Pfoten.' },
  { lvl: 4, from: 15, title: 'Powerfüchsin', line: "Jetzt wird's ernst." },
  { lvl: 5, from: 25, title: 'Fitness-Fähe', line: 'Halbzeit – die Füchsin ist erwachsen.' },
  { lvl: 6, from: 38, title: 'Eisenfüchsin', line: 'Die Kettlebells haben Respekt.' },
  { lvl: 7, from: 52, title: 'Turbofüchsin', line: 'Box Jumps wie nix.' },
  { lvl: 8, from: 70, title: 'Superfüchsin', line: 'Umhang optional.' },
  { lvl: 9, from: 90, title: 'Feuerfüchsin', line: 'Brennt für jedes Training. 🔥' },
  { lvl: 10, from: 115, title: 'Anabol-Fähe', line: 'Königin des Baus. Anni Anabol in Vollendung. 👑' },
];

/** Pixel-Bild der Stufe (assets/levels/lvl1.png … lvl10.png). */
export const rankImg = (lvl) => `assets/levels/lvl${lvl}.png`;
