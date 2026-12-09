// ============================================================
//  ÜBUNGEN & STATIONEN
//  Hier werden die Übungen gepflegt. Neue Übung = neuer Eintrag.
//  type: 'reps' (Wiederholungen zählen) oder 'hold' (Zeit halten, isometrisch)
//  target: Startziel, das sich mit der Progression erhöht
//  anim:   Name der Avatar-Animation (siehe js/studio/poses.js)
// ============================================================

export const STATIONS = {
  mat: {
    id: 'mat',
    name: 'Fitnessmatte',
    emoji: '🧘',
    walkTo: 'mat',
  },
  sofa: {
    id: 'sofa',
    name: 'Sofa',
    emoji: '🛋️',
    walkTo: 'sofa',
  },
  kb: {
    id: 'kb',
    name: 'Kettlebells (2 × 8 kg)',
    emoji: '🏋️',
    walkTo: 'kb',
  },
  box: {
    id: 'box',
    name: 'Sprungbox',
    emoji: '📦',
    walkTo: 'box',
  },
};

export const EXERCISES = [
  // ---------- Fitnessmatte ----------
  {
    id: 'crunch',
    station: 'mat',
    name: 'Crunches',
    type: 'reps',
    target: { sets: 3, reps: 12 },
    anim: 'crunch',
    muscles: 'Bauch',
    howto: 'Rückenlage, Knie angewinkelt. Oberkörper langsam einrollen, Bauch fest, kurz halten, kontrolliert zurück.',
  },
  {
    id: 'plank',
    station: 'mat',
    name: 'Plank',
    type: 'hold',
    target: { sets: 2, sec: 30 },
    anim: 'plank',
    muscles: 'Bauch, Rumpf, Schultern',
    howto: 'Unterarmstütz. Körper bildet eine gerade Linie von Kopf bis Ferse. Po nicht hochstrecken, ruhig weiteratmen.',
  },
  {
    id: 'glutebridge',
    station: 'mat',
    name: 'Glute Bridge',
    type: 'reps',
    target: { sets: 2, reps: 15 },
    anim: 'glutebridge',
    muscles: 'Po, hintere Oberschenkel',
    howto: 'Rückenlage, Füße hüftbreit aufgestellt, Yoga-Block zwischen die Knie klemmen und fest drücken. Becken hochdrücken bis Knie–Hüfte–Schulter eine Linie bilden, Po oben anspannen.',
  },
  {
    id: 'blockpushup',
    station: 'mat',
    name: 'Liegestütze auf Blöcken',
    type: 'reps',
    target: { sets: 2, reps: 8 },
    anim: 'blockpushup',
    muscles: 'Brust, Arme, Schultern',
    howto: 'Hände auf die beiden Yoga-Blöcke, Körper gerade wie ein Brett (zum Start auf den Knien). Brust tief zwischen die Blöcke senken und kraftvoll hochdrücken. Steigerung: auf den Zehen, später ohne Blöcke.',
  },
  {
    id: 'deadbug',
    station: 'mat',
    name: 'Dead Bug mit Block',
    type: 'reps',
    target: { sets: 2, reps: 8 },
    anim: 'deadbug',
    muscles: 'Bauch, tiefer Rumpf',
    howto: 'Rückenlage, Arme senkrecht nach oben, Knie im 90°-Winkel in der Luft. Yoga-Block zwischen Hand und Knie fest drücken, dann den anderen Arm und das andere Bein langsam lang machen. Unterer Rücken bleibt am Boden. Wiederholungen je Seite.',
  },

  // ---------- Kettlebells ----------
  {
    id: 'gobletsquat',
    station: 'kb',
    name: 'Goblet Squat',
    type: 'reps',
    target: { sets: 2, reps: 12 },
    anim: 'gobletsquat',
    muscles: 'Beine, Po, Rumpf',
    howto: 'Eine Kettlebell an den Griffseiten vor der Brust halten. Tief in die Kniebeuge, Knie zeigen nach außen, Brust bleibt aufrecht. Aus den Fersen hochdrücken. Steigerung: beide Kettlebells vor der Brust.',
  },
  {
    id: 'shoulderpress',
    station: 'kb',
    name: 'Schulterdrücken',
    type: 'reps',
    target: { sets: 2, reps: 10 },
    anim: 'shoulderpress',
    muscles: 'Schultern, Trizeps',
    howto: 'Im Stand beide Kettlebells an den Schultern halten. Bauch und Po fest, dann beide Arme gerade nach oben drücken und langsam zurück an die Schultern führen. Kein Hohlkreuz.',
  },
  {
    id: 'kbswing',
    station: 'kb',
    name: 'Kettlebell Swing',
    type: 'reps',
    target: { sets: 2, reps: 15 },
    anim: 'kbswing',
    muscles: 'Po, hintere Oberschenkel, Rücken',
    howto: 'Eine Kettlebell mit beiden Händen. Hüfte weit nach hinten schieben, Kettlebell zwischen den Beinen durchschwingen, dann die Hüfte explosiv nach vorn: die Kraft kommt aus dem Po, nicht aus den Armen. Kettlebell schwingt bis Brusthöhe. Steigerung: einarmig.',
  },
  {
    id: 'rdl',
    station: 'kb',
    name: 'Rumänisches Kreuzheben',
    type: 'reps',
    target: { sets: 2, reps: 12 },
    anim: 'rdl',
    muscles: 'hintere Oberschenkel, Po, unterer Rücken',
    howto: 'Je eine Kettlebell in jeder Hand. Knie leicht gebeugt, Rücken gerade, Hüfte nach hinten schieben, bis du hinten in den Beinen einen Zug spürst. Kettlebells gleiten an den Beinen entlang. Po anspannen und aufrichten. Steigerung: einbeinig.',
  },
  {
    id: 'reverselunge',
    station: 'kb',
    name: 'Reverse Lunges',
    type: 'reps',
    target: { sets: 2, reps: 8 },
    anim: 'reverselunge',
    muscles: 'Beine, Po',
    howto: 'Aufrecht stehen, in jeder Hand eine Kettlebell, Arme hängen locker. Mit einem Bein einen großen Schritt nach hinten machen und absenken, bis das hintere Knie knapp über dem Boden ist. Das vordere Knie bleibt über dem Fuß. Über die vordere Ferse zurück in den Stand drücken. Wiederholungen pro Bein, Beine abwechseln.',
  },
  {
    id: 'gorillarow',
    station: 'kb',
    name: 'Gorilla Row',
    type: 'reps',
    target: { sets: 2, reps: 8 },
    anim: 'gorillarow',
    muscles: 'Rücken, Arme, Rumpf',
    howto: 'Breiter Stand, Kettlebells zwischen den Füßen. Knie beugen, Oberkörper mit geradem Rücken fast waagerecht. Eine Kettlebell zur Hüfte ziehen, kontrolliert absetzen, dann die andere. Die freie Hand drückt fest auf ihre Kettlebell. Wiederholungen je Seite.',
  },

  // ---------- Sprungbox ----------
  {
    id: 'boxjump',
    station: 'box',
    name: 'Box Jumps',
    type: 'reps',
    target: { sets: 2, reps: 5 },
    anim: 'boxjump',
    muscles: 'Beine, Po, Sprungkraft',
    howto: 'Vor die Box (40 cm) stellen, Arme nach hinten schwingen und beidbeinig hochspringen. Weich und leise in der Hocke landen, oben aufrichten. Immer heruntersteigen, nicht springen. Steigerung: 60 cm.',
  },
  {
    id: 'stepup',
    station: 'box',
    name: 'Step-ups',
    type: 'reps',
    target: { sets: 2, reps: 10 },
    anim: 'stepup',
    muscles: 'Beine, Po',
    howto: 'Einen Fuß ganz auf die Box (40 cm) stellen. Über die Ferse kraftvoll hochdrücken, bis du oben gerade stehst, dann langsam zurück. Nicht mit dem hinteren Bein abstoßen. Wiederholungen je Bein. Steigerung: 60 cm.',
  },

  // ---------- Sofa ----------
  {
    id: 'hipthrust',
    station: 'sofa',
    name: 'Hip Thrusts',
    type: 'reps',
    target: { sets: 2, reps: 12 },
    anim: 'hipthrust',
    muscles: 'Po, hintere Oberschenkel',
    howto: 'Schulterblätter an die Sofakante, Füße fest am Boden. Hüfte hochdrücken bis der Oberkörper waagerecht ist, oben den Po 1 Sekunde fest anspannen.',
  },
  {
    id: 'dips',
    station: 'sofa',
    name: 'Dips am Sofa',
    type: 'reps',
    target: { sets: 2, reps: 10 },
    anim: 'dips',
    muscles: 'Trizeps, Schultern',
    howto: 'Hände hinter dir auf die Sofakante, Finger nach vorn. Ellbogen nach hinten beugen, Po dicht am Sofa absenken, wieder hochdrücken. Geht genauso an der Box.',
  },
  {
    id: 'splitsquat',
    station: 'sofa',
    name: 'Bulgarian Split Squats',
    type: 'reps',
    target: { sets: 2, reps: 8 },
    anim: 'splitsquat',
    muscles: 'Beine, Po',
    howto: 'Hinteren Fuß auf das Sofa oder die Box legen. Vorderes Bein beugen bis der Oberschenkel waagerecht ist, Knie bleibt über dem Fuß. Wiederholungen pro Bein.',
  },
  {
    id: 'inclinepushup',
    station: 'sofa',
    name: 'Schräge Liegestütze',
    type: 'reps',
    target: { sets: 3, reps: 10 },
    anim: 'inclinepushup',
    muscles: 'Brust, Trizeps, Schultern',
    howto: 'Hände schulterbreit auf die Sofakante, Körper gerade wie ein Brett. Brust zur Kante senken und kraftvoll wegdrücken.',
  },
];

export const exerciseById = (id) => EXERCISES.find((e) => e.id === id);
export const exercisesAt = (stationId) => EXERCISES.filter((e) => e.station === stationId);

// Standard-Trainingsplan: Ganzkörper im A/B-Wechsel an den Trainingstagen (1 = Montag … 7 = Sonntag).
// Woche 1: A – B – A, Woche 2: B – A – B usw.
// Reihenfolge im Training: erst Sprungkraft (frisch), dann große Mehrgelenk-Übungen,
// danach Oberkörper, zum Schluss Isolation und Rumpf.
export const EX_ORDER = [
  'boxjump', 'kbswing', 'gobletsquat', 'reverselunge', 'rdl', 'splitsquat', 'stepup', 'hipthrust',
  'blockpushup', 'inclinepushup', 'gorillarow', 'shoulderpress', 'dips',
  'glutebridge', 'crunch', 'deadbug', 'plank',
];
const rank = (id) => { const i = EX_ORDER.indexOf(id); return i < 0 ? EX_ORDER.length : i; };
/** Sortiert Übungen von Compound/große Muskeln zu Isolation/kleine Muskeln. */
export const sortByOrder = (ids) => [...ids].sort((a, b) => rank(a) - rank(b));

export const PLAN_A = ['gobletsquat', 'reverselunge', 'stepup', 'hipthrust', 'blockpushup', 'shoulderpress', 'plank'];
export const PLAN_B = ['kbswing', 'rdl', 'splitsquat', 'gorillarow', 'dips', 'deadbug'];

export const DEFAULT_PLAN = {
  version: 4,
  days: {
    1: { time: '18:00' },
    3: { time: '18:00' },
    5: { time: '18:00' },
  },
  A: PLAN_A,
  B: PLAN_B,
  start: null, // Datum der ersten A-Einheit (wird beim Start gesetzt)
};

// Aufwärmen und Abwärmen (Hinweis im Studio)
// Lockeres Aufwärmen: 5 × 1 Minute, nichts davon soll anstrengen.
export const WARMUP_STEPS = [
  { anim: 'wu_march', name: 'Locker auf der Stelle gehen', tip: 'Arme mitschwingen, ruhig atmen.' },
  { anim: 'wu_arms', name: 'Schultern & Arme kreisen', tip: 'Je 10× vorwärts und rückwärts, ganz entspannt.' },
  { anim: 'wu_hips', name: 'Hüfte kreisen', tip: 'Hände in die Hüfte, große Kreise in beide Richtungen.' },
  { anim: 'wu_catcow', name: 'Katze-Kuh auf der Matte', tip: 'Im Vierfüßlerstand Rücken rund und hohl, langsam.' },
  { anim: 'wu_squat', name: 'Halbe Kniebeugen ohne Gewicht', tip: '10 langsame, nur so tief wie es angenehm ist.' },
];
export const WARMUP = 'Lockeres Aufwärmen 5 Min.: ' + WARMUP_STEPS.map((s) => s.name).join(', ') + '.';
export const COOLDOWN = 'Danach 5 Min. Faszienrolle: Oberschenkel vorne/hinten, Po, Waden, oberer Rücken.';
// Cooldown mit der Faszienrolle: Die Figur wechselt alle 10 Sekunden die Position (anim = Animation).
export const COOLDOWN_MIN = 5;
export const COOLDOWN_STEPS = [
  { anim: 'cd_roll', name: 'Faszienrolle', tip: 'Rolle holen, auf die Matte, ruhig atmen.' },
  { anim: 'cd_quads', name: 'Oberschenkel vorne/hinten', tip: 'Langsam rollen, an festen Stellen kurz bleiben.' },
  { anim: 'cd_glutes', name: 'Po', tip: 'Auf die Rolle setzen, Gewicht auf eine Seite.' },
  { anim: 'cd_calves', name: 'Waden', tip: 'Hände hinten abstützen, Po leicht anheben.' },
  { anim: 'cd_back', name: 'Oberer Rücken', tip: 'Hände hinter den Kopf, nicht bis in den unteren Rücken.' },
];
