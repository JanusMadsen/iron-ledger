/* Pure logic: exercise library, XP, levels, records, streaks. No DOM, no storage. */
(function (root) {
'use strict';

const MUSCLES = {
  chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps',
  core: 'Core', quads: 'Quads', hamstrings: 'Hamstrings', glutes: 'Glutes', calves: 'Calves',
  cardio: 'Cardio'
};
/* Cardio levels up like a muscle but is trained in minutes, not sets. */
const STRENGTH = Object.keys(MUSCLES).filter(m => m !== 'cardio');
const SHORT = {
  chest: 'Chest', back: 'Back', shoulders: 'Shldr', biceps: 'Bi', triceps: 'Tri',
  core: 'Core', quads: 'Quad', hamstrings: 'Ham', glutes: 'Glute', calves: 'Calf',
  cardio: 'Cardio'
};

/* type: weight = weight x reps, body = reps with optional added weight, time = seconds,
   cardio = minutes with optional distance */
const LIB = [
  ['Bench press', 'weight', 'chest', 'triceps shoulders'],
  ['Incline bench press', 'weight', 'chest', 'shoulders triceps'],
  ['Dumbbell bench press', 'weight', 'chest', 'triceps shoulders'],
  ['Incline dumbbell press', 'weight', 'chest', 'shoulders triceps'],
  ['Machine chest press', 'weight', 'chest', 'triceps shoulders'],
  ['Cable fly', 'weight', 'chest', ''],
  ['Pec deck', 'weight', 'chest', ''],
  ['Push-up', 'body', 'chest', 'triceps core'],
  ['Dip', 'body', 'chest', 'triceps shoulders'],
  ['Deadlift', 'weight', 'back', 'hamstrings glutes'],
  ['Pull-up', 'body', 'back', 'biceps'],
  ['Chin-up', 'body', 'back', 'biceps'],
  ['Lat pulldown', 'weight', 'back', 'biceps'],
  ['Barbell row', 'weight', 'back', 'biceps'],
  ['Dumbbell row', 'weight', 'back', 'biceps'],
  ['Seated cable row', 'weight', 'back', 'biceps'],
  ['Chest-supported row', 'weight', 'back', 'biceps'],
  ['T-bar row', 'weight', 'back', 'biceps'],
  ['Straight-arm pulldown', 'weight', 'back', ''],
  ['Back extension', 'body', 'back', 'glutes hamstrings'],
  ['Shrug', 'weight', 'back', ''],
  ['Overhead press', 'weight', 'shoulders', 'triceps'],
  ['Dumbbell shoulder press', 'weight', 'shoulders', 'triceps'],
  ['Machine shoulder press', 'weight', 'shoulders', 'triceps'],
  ['Lateral raise', 'weight', 'shoulders', ''],
  ['Cable lateral raise', 'weight', 'shoulders', ''],
  ['Rear delt fly', 'weight', 'shoulders', 'back'],
  ['Face pull', 'weight', 'shoulders', 'back'],
  ['Upright row', 'weight', 'shoulders', 'biceps'],
  ['Barbell curl', 'weight', 'biceps', ''],
  ['Dumbbell curl', 'weight', 'biceps', ''],
  ['Hammer curl', 'weight', 'biceps', ''],
  ['Incline dumbbell curl', 'weight', 'biceps', ''],
  ['Cable curl', 'weight', 'biceps', ''],
  ['Preacher curl', 'weight', 'biceps', ''],
  ['Triceps pushdown', 'weight', 'triceps', ''],
  ['Overhead triceps extension', 'weight', 'triceps', ''],
  ['Skull crusher', 'weight', 'triceps', ''],
  ['Close-grip bench press', 'weight', 'triceps', 'chest'],
  ['Bench dip', 'body', 'triceps', 'chest'],
  ['Plank', 'time', 'core', ''],
  ['Side plank', 'time', 'core', ''],
  ['Hanging leg raise', 'body', 'core', ''],
  ['Crunch', 'body', 'core', ''],
  ['Cable crunch', 'weight', 'core', ''],
  ['Russian twist', 'body', 'core', ''],
  ['Ab wheel rollout', 'body', 'core', ''],
  ['Squat', 'weight', 'quads', 'glutes core'],
  ['Front squat', 'weight', 'quads', 'glutes core'],
  ['Goblet squat', 'weight', 'quads', 'glutes'],
  ['Hack squat', 'weight', 'quads', 'glutes'],
  ['Leg press', 'weight', 'quads', 'glutes'],
  ['Leg extension', 'weight', 'quads', ''],
  ['Lunge', 'weight', 'quads', 'glutes hamstrings'],
  ['Bulgarian split squat', 'weight', 'quads', 'glutes'],
  ['Step-up', 'weight', 'quads', 'glutes'],
  ['Romanian deadlift', 'weight', 'hamstrings', 'glutes back'],
  ['Lying leg curl', 'weight', 'hamstrings', ''],
  ['Seated leg curl', 'weight', 'hamstrings', ''],
  ['Good morning', 'weight', 'hamstrings', 'back glutes'],
  ['Hip thrust', 'weight', 'glutes', 'hamstrings'],
  ['Glute bridge', 'body', 'glutes', 'hamstrings'],
  ['Cable kickback', 'weight', 'glutes', ''],
  ['Hip abduction', 'weight', 'glutes', ''],
  ['Standing calf raise', 'weight', 'calves', ''],
  ['Seated calf raise', 'weight', 'calves', ''],
  ['Leg press calf raise', 'weight', 'calves', ''],
  ['Decline bench press', 'weight', 'chest', 'triceps shoulders'],
  ['Smith machine bench press', 'weight', 'chest', 'triceps shoulders'],
  ['Incline machine press', 'weight', 'chest', 'shoulders triceps'],
  ['Dumbbell fly', 'weight', 'chest', ''],
  ['Incline dumbbell fly', 'weight', 'chest', ''],
  ['Low-to-high cable fly', 'weight', 'chest', 'shoulders'],
  ['Dumbbell pullover', 'weight', 'chest', 'back'],
  ['Incline push-up', 'body', 'chest', 'triceps core'],
  ['Decline push-up', 'body', 'chest', 'shoulders triceps'],
  ['Sumo deadlift', 'weight', 'back', 'glutes quads'],
  ['Rack pull', 'weight', 'back', 'glutes hamstrings'],
  ['Trap bar deadlift', 'weight', 'back', 'quads glutes'],
  ['Pendlay row', 'weight', 'back', 'biceps'],
  ['Single-arm cable row', 'weight', 'back', 'biceps'],
  ['Machine row', 'weight', 'back', 'biceps'],
  ['Close-grip lat pulldown', 'weight', 'back', 'biceps'],
  ['Single-arm lat pulldown', 'weight', 'back', 'biceps'],
  ['Neutral-grip pull-up', 'body', 'back', 'biceps'],
  ['Inverted row', 'body', 'back', 'biceps core'],
  ['Dumbbell shrug', 'weight', 'back', ''],
  ['Superman', 'body', 'back', 'glutes'],
  ['Arnold press', 'weight', 'shoulders', 'triceps'],
  ['Push press', 'weight', 'shoulders', 'triceps quads'],
  ['Landmine press', 'weight', 'shoulders', 'chest triceps'],
  ['Smith machine shoulder press', 'weight', 'shoulders', 'triceps'],
  ['Machine lateral raise', 'weight', 'shoulders', ''],
  ['Front raise', 'weight', 'shoulders', ''],
  ['Reverse pec deck', 'weight', 'shoulders', 'back'],
  ['Cable rear delt fly', 'weight', 'shoulders', 'back'],
  ['Pike push-up', 'body', 'shoulders', 'triceps'],
  ['Handstand push-up', 'body', 'shoulders', 'triceps core'],
  ['EZ-bar curl', 'weight', 'biceps', ''],
  ['Concentration curl', 'weight', 'biceps', ''],
  ['Spider curl', 'weight', 'biceps', ''],
  ['Machine curl', 'weight', 'biceps', ''],
  ['Bayesian cable curl', 'weight', 'biceps', ''],
  ['Rope hammer curl', 'weight', 'biceps', ''],
  ['Reverse curl', 'weight', 'biceps', ''],
  ['Rope pushdown', 'weight', 'triceps', ''],
  ['Single-arm pushdown', 'weight', 'triceps', ''],
  ['Cable overhead extension', 'weight', 'triceps', ''],
  ['Dumbbell kickback', 'weight', 'triceps', ''],
  ['Machine dip', 'weight', 'triceps', 'chest shoulders'],
  ['JM press', 'weight', 'triceps', 'chest'],
  ['Diamond push-up', 'body', 'triceps', 'chest core'],
  ['Sit-up', 'body', 'core', ''],
  ['Decline sit-up', 'body', 'core', ''],
  ['Bicycle crunch', 'body', 'core', ''],
  ['Reverse crunch', 'body', 'core', ''],
  ['Lying leg raise', 'body', 'core', ''],
  ["Captain's chair knee raise", 'body', 'core', ''],
  ['Toes-to-bar', 'body', 'core', 'back'],
  ['V-up', 'body', 'core', ''],
  ['Dead bug', 'body', 'core', ''],
  ['Bird dog', 'body', 'core', 'glutes'],
  ['Machine crunch', 'weight', 'core', ''],
  ['Pallof press', 'weight', 'core', ''],
  ['Cable woodchop', 'weight', 'core', ''],
  ['Hollow hold', 'time', 'core', ''],
  ['L-sit', 'time', 'core', ''],
  ["Farmer's carry", 'time', 'core', 'back'],
  ['Smith machine squat', 'weight', 'quads', 'glutes'],
  ['Box squat', 'weight', 'quads', 'glutes hamstrings'],
  ['Pendulum squat', 'weight', 'quads', 'glutes'],
  ['Belt squat', 'weight', 'quads', 'glutes'],
  ['Single-leg press', 'weight', 'quads', 'glutes'],
  ['Walking lunge', 'weight', 'quads', 'glutes hamstrings'],
  ['Reverse lunge', 'weight', 'quads', 'glutes hamstrings'],
  ['Sissy squat', 'body', 'quads', ''],
  ['Bodyweight squat', 'body', 'quads', 'glutes'],
  ['Pistol squat', 'body', 'quads', 'glutes core'],
  ['Wall sit', 'time', 'quads', 'glutes'],
  ['Dumbbell Romanian deadlift', 'weight', 'hamstrings', 'glutes back'],
  ['Single-leg Romanian deadlift', 'weight', 'hamstrings', 'glutes'],
  ['Stiff-leg deadlift', 'weight', 'hamstrings', 'glutes back'],
  ['Standing leg curl', 'weight', 'hamstrings', ''],
  ['Nordic curl', 'body', 'hamstrings', 'glutes'],
  ['Glute-ham raise', 'body', 'hamstrings', 'glutes'],
  ['Barbell glute bridge', 'weight', 'glutes', 'hamstrings'],
  ['Single-leg hip thrust', 'body', 'glutes', 'hamstrings'],
  ['Machine hip thrust', 'weight', 'glutes', 'hamstrings'],
  ['Cable pull-through', 'weight', 'glutes', 'hamstrings'],
  ['Kettlebell swing', 'weight', 'glutes', 'hamstrings core'],
  ['Hip adduction', 'weight', 'glutes', ''],
  ['Smith machine calf raise', 'weight', 'calves', ''],
  ['Donkey calf raise', 'weight', 'calves', ''],
  ['Single-leg calf raise', 'body', 'calves', ''],
  ['Tibialis raise', 'body', 'calves', ''],
  ['Treadmill run', 'cardio', 'cardio', 'quads calves'],
  ['Outdoor run', 'cardio', 'cardio', 'quads calves'],
  ['Incline treadmill walk', 'cardio', 'cardio', 'glutes calves'],
  ['Walk', 'cardio', 'cardio', ''],
  ['Hike', 'cardio', 'cardio', 'quads glutes'],
  ['Sprint intervals', 'cardio', 'cardio', 'hamstrings quads'],
  ['Exercise bike', 'cardio', 'cardio', 'quads'],
  ['Spin class', 'cardio', 'cardio', 'quads glutes'],
  ['Outdoor cycling', 'cardio', 'cardio', 'quads'],
  ['Air bike', 'cardio', 'cardio', 'quads shoulders'],
  ['Rowing machine', 'cardio', 'cardio', 'back quads'],
  ['Ski machine', 'cardio', 'cardio', 'back core'],
  ['Elliptical', 'cardio', 'cardio', 'quads glutes'],
  ['Stair climber', 'cardio', 'cardio', 'glutes quads'],
  ['Swimming', 'cardio', 'cardio', 'back shoulders'],
  ['Jump rope', 'cardio', 'cardio', 'calves'],
  ['Boxing', 'cardio', 'cardio', 'shoulders core'],
  ['Circuit training', 'cardio', 'cardio', 'core'],
  ['Dance class', 'cardio', 'cardio', ''],
  ['Cross-country skiing', 'cardio', 'cardio', 'back quads']
].map(([name, type, primary, sec]) => ({
  id: slug(name), name, type, primary, secondary: sec ? sec.split(' ') : []
}));

function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

/* [exercise, sets, then reps, seconds or minutes, rest seconds] */
const TEMPLATES = [
  { name: 'Full body', note: '2 programs to alternate, for 2 to 3 visits a week', days: [
    ['Full body A', [['Squat',3,8,150],['Bench press',3,8,150],['Seated cable row',3,10,120],['Lateral raise',3,12,75],['Plank',3,40,60]]],
    ['Full body B', [['Romanian deadlift',3,8,150],['Overhead press',3,8,150],['Lat pulldown',3,10,120],['Leg press',3,10,120],['Dumbbell curl',3,12,75]]]
  ]},
  { name: 'Upper / lower', note: '4 programs, one for each of 4 visits a week', days: [
    ['Upper A', [['Bench press',4,6,150],['Barbell row',4,8,150],['Dumbbell shoulder press',3,10,120],['Lat pulldown',3,10,120],['Triceps pushdown',3,12,75],['Dumbbell curl',3,12,75]]],
    ['Lower A', [['Squat',4,6,180],['Romanian deadlift',3,8,150],['Leg extension',3,12,90],['Standing calf raise',4,12,75],['Hanging leg raise',3,10,75]]],
    ['Upper B', [['Overhead press',4,6,150],['Pull-up',4,6,150],['Incline dumbbell press',3,10,120],['Seated cable row',3,10,120],['Lateral raise',3,15,60],['Hammer curl',3,12,75]]],
    ['Lower B', [['Deadlift',3,5,180],['Leg press',3,10,150],['Lying leg curl',3,12,90],['Hip thrust',3,10,120],['Seated calf raise',4,15,60]]]
  ]},
  { name: 'Push / pull / legs', note: '3 programs, for 3 or 6 visits a week', days: [
    ['Push', [['Bench press',4,8,150],['Overhead press',3,8,150],['Incline dumbbell press',3,10,120],['Lateral raise',3,15,60],['Triceps pushdown',3,12,75]]],
    ['Pull', [['Barbell row',4,8,150],['Lat pulldown',3,10,120],['Seated cable row',3,10,120],['Face pull',3,15,60],['Barbell curl',3,10,75]]],
    ['Legs', [['Squat',4,8,180],['Romanian deadlift',3,8,150],['Leg press',3,10,120],['Lying leg curl',3,12,90],['Standing calf raise',4,12,60]]]
  ]},
  { name: 'Cardio day', note: '1 program to add alongside your others', days: [
    ['Cardio', [['Treadmill run',1,20,0],['Rowing machine',1,10,0]]]
  ]}
];

/* ---------- levels ---------- */
const XP_PRIMARY = 10, XP_SECONDARY = 5, XP_RECORD = 20, HERO_SCALE = 4;
const XP_MINUTE = 2, XP_MINUTE_HELPER = 0.5;

/* Total XP needed to stand at a level. Each level costs 20 more than the last. */
function xpForLevel(level, scale) { const n = level - 1; return (scale || 1) * (60 * n + 10 * n * (n - 1)); }

function levelInfo(xp, scale) {
  let level = 1;
  while (xpForLevel(level + 1, scale) <= xp) level++;
  const from = xpForLevel(level, scale), to = xpForLevel(level + 1, scale);
  return { level, into: xp - from, need: to - from, left: to - xp, pct: (xp - from) / (to - from) };
}

const TIERS = [
  { min: 1, id: 'white', name: 'White plate' }, { min: 5, id: 'green', name: 'Green plate' },
  { min: 10, id: 'yellow', name: 'Yellow plate' }, { min: 18, id: 'blue', name: 'Blue plate' },
  { min: 28, id: 'red', name: 'Red plate' }
];
function tier(level) { return TIERS.filter(t => level >= t.min).pop(); }

/* ---------- sets and records ---------- */
function counts(set) { return !!set.done && !set.warmup && (set.reps > 0 || set.minutes > 0); }

/* XP for one counted set: what the main muscle gets, and what each helper gets. */
function setXp(type, set) {
  return type === 'cardio'
    ? { main: Math.round(set.minutes * XP_MINUTE), helper: Math.round(set.minutes * XP_MINUTE_HELPER) }
    : { main: XP_PRIMARY, helper: XP_SECONDARY };
}

/* One comparable number per set. Weight: estimated one-rep max (Epley).
   Body: same formula on a fixed 75 kg reference plus added weight, for comparison only. */
function score(type, set) {
  if (type === 'cardio') return set.minutes || 0;
  const w = set.weight || 0, r = set.reps || 0;
  if (r <= 0) return 0;
  if (type === 'time') return r * (1 + w / 75);
  const load = type === 'body' ? 75 + w : w;
  return r === 1 ? load : load * (1 + r / 30);
}

/* What can be beaten. Cardio has two bests, time and distance; null means not recorded. */
function marks(type, set) {
  return type === 'cardio' ? [set.minutes, set.km > 0 ? set.km : null] : [score(type, set)];
}
/* True when a set beats an earlier best. A first-ever value is a starting point, not a record. */
function beats(type, set, best) {
  return !!best && marks(type, set).some((v, i) => v != null && best[i] != null && v > best[i] + 1e-6);
}
function raise(type, set, best) {
  return marks(type, set).map((v, i) => {
    const b = best ? best[i] : null;
    return b == null ? v : v == null ? b : Math.max(b, v);
  });
}

function bestSet(type, sets) {
  let best = null, top = -1;
  for (const s of sets) if (counts(s)) { const v = score(type, s); if (v > top) { top = v; best = s; } }
  return best;
}

function volume(w) {
  let v = 0;
  for (const e of w.exercises) if (e.type === 'weight' || e.type === 'body') for (const s of e.sets) if (counts(s)) v += (s.weight || 0) * s.reps;
  return v;
}
function setCount(w) { return w.exercises.reduce((n, e) => n + (e.type === 'cardio' ? 0 : e.sets.filter(counts).length), 0); }
function cardioTotals(w) {
  const t = { minutes: 0, km: 0 };
  for (const e of w.exercises) if (e.type === 'cardio') for (const s of e.sets) if (counts(s)) { t.minutes += s.minutes; t.km += s.km || 0; }
  return t;
}

function blank() { const o = {}; for (const m in MUSCLES) o[m] = 0; return o; }

/* Replays every workout in date order, so edits and deletions always stay consistent.
   Workouts carry their own muscle data, so later exercise changes never rewrite history. */
function replay(history) {
  const xp = blank(), sets = blank(), best = {}, perWorkout = {};
  let minutes = 0;
  for (const w of history.slice().sort((a, b) => a.start - b.start)) {
    const gained = blank(), records = [];
    /* An exercise can appear twice in one workout: judge it once. */
    const groups = {};
    for (const e of w.exercises) {
      const good = e.sets.filter(counts);
      if (!good.length) continue;
      sets[e.primary] += good.length;
      for (const s of good) {
        const x = setXp(e.type, s);
        gained[e.primary] += x.main;
        for (const m of e.secondary) gained[m] += x.helper;
        if (e.type === 'cardio') minutes += s.minutes;
      }
      (groups[e.exId] = groups[e.exId] || { e, sets: [] }).sets.push(...good);
    }
    for (const id in groups) {
      const { e, sets: good } = groups[id];
      const winners = good.filter(s => beats(e.type, s, best[id]));
      if (winners.length) {
        gained[e.primary] += XP_RECORD;
        records.push({ exId: id, name: e.name, type: e.type, set: bestSet(e.type, winners) });
      }
      for (const s of good) best[id] = raise(e.type, s, best[id]);
    }
    let total = 0;
    for (const m in gained) { xp[m] += gained[m]; total += gained[m]; }
    perWorkout[w.id] = { gained, total, records };
  }
  const total = Object.values(xp).reduce((a, b) => a + b, 0);
  return { xp, sets, minutes, best, perWorkout, total };
}

/* XP per muscle, most trained first. `since` limits the window (ms timestamp). */
function ranking(history, stats, since) {
  const xp = blank();
  for (const w of history) if (!since || w.start >= since) {
    const g = stats.perWorkout[w.id].gained;
    for (const m in g) xp[m] += g[m];
  }
  const total = Object.values(xp).reduce((a, b) => a + b, 0);
  return Object.keys(MUSCLES).map(m => ({ id: m, xp: xp[m], share: total ? xp[m] / total : 0 }))
    .sort((a, b) => b.xp - a.xp);
}

const CLASSES = {
  chest: 'Vanguard', back: 'Warden', shoulders: 'Pillar', biceps: 'Brawler', triceps: 'Lancer',
  core: 'Sentinel', quads: 'Juggernaut', hamstrings: 'Strider', glutes: 'Breaker', calves: 'Skirmisher',
  cardio: 'Pathfinder'
};
const TITLES = [[1, 'Novice'], [5, 'Apprentice'], [10, 'Seasoned'], [18, 'Veteran'], [28, 'Master']];

function heroClass(history, stats) {
  const r = ranking(history, stats), level = levelInfo(stats.total, HERO_SCALE).level;
  const title = TITLES.filter(t => level >= t[0]).pop()[1];
  if (!stats.total) return { name: 'Unproven', why: 'Finish a workout to earn your class.' };
  if (r.every(m => m.xp > 0 || m.id === 'cardio') && r[0].share <= 0.16)
    return { name: title + ' All-Rounder', why: 'Your training is spread evenly across every muscle group.' };
  return { name: title + ' ' + CLASSES[r[0].id], why: 'You train ' + MUSCLES[r[0].id].toLowerCase() + ' most.' };
}

/* ---------- weeks (Monday start, calendar arithmetic so clock changes are safe) ---------- */
function weekStart(t) {
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return d.getTime();
}
function shiftWeek(ws, n) { const d = new Date(ws); d.setDate(d.getDate() + 7 * n); return d.getTime(); }

function streak(history, goal, now) {
  const n = {};
  for (const w of history) { const k = weekStart(w.start); n[k] = (n[k] || 0) + 1; }
  const cur = weekStart(now), thisWeek = n[cur] || 0;
  let weeks = thisWeek >= goal ? 1 : 0;
  for (let k = shiftWeek(cur, -1); (n[k] || 0) >= goal; k = shiftWeek(k, -1)) weeks++;
  return { weeks, thisWeek };
}

/* ---------- building a workout ---------- */
function lastEntry(history, exId, beforeId) {
  const sorted = history.filter(w => w.id !== beforeId).sort((a, b) => b.start - a.start);
  for (const w of sorted) for (const e of w.exercises)
    if (e.exId === exId && e.sets.some(counts)) return e;
  return null;
}

function buildEntry(ex, plan, history) {
  const last = lastEntry(history, ex.id), prev = last ? last.sets.filter(counts) : [];
  const n = plan.sets, sets = [];
  for (let i = 0; i < n; i++) {
    const p = prev[i] || prev[prev.length - 1];
    sets.push(ex.type === 'cardio'
      ? { weight: null, reps: null, minutes: plan.reps, km: null, done: false, warmup: false }
      : { weight: p && p.weight != null ? p.weight : null, reps: plan.reps, done: false, warmup: false });
  }
  return { exId: ex.id, name: ex.name, type: ex.type, primary: ex.primary, secondary: ex.secondary.slice(),
    targetReps: plan.reps, targetSets: plan.sets, rest: plan.rest, sets };
}

/* How a workout's exercises differ from the plan it started with (a list of exercise ids).
   Skipping an exercise is not a change; removing it is. Added ones count only if done. */
function planChanges(planned, exercises) {
  const removed = planned.slice(), added = [];
  exercises.forEach((e, at) => {
    const i = removed.indexOf(e.exId);
    if (i >= 0) removed.splice(i, 1);
    else if (e.sets.some(x => x.done)) added.push({ at, plan: planFrom(e) });
  });
  return { added, removed };
}
/* Turns a logged exercise into targets: the sets done, at the reps (or minutes) done most often. */
function planFrom(e) {
  const good = e.sets.filter(counts), seen = {};
  let reps = e.targetReps || 10, top = 0;
  for (const x of good) {
    const v = Math.max(1, Math.round(e.type === 'cardio' ? x.minutes : x.reps));
    seen[v] = (seen[v] || 0) + 1;
    if (seen[v] > top) { top = seen[v]; reps = v; }
  }
  return { exId: e.exId, sets: Math.min(20, Math.max(1, good.length)), reps, rest: e.rest || 0 };
}
/* Applies only those differences, so edits made to the plan during the workout are kept. */
function applyChanges(plan, changes) {
  const out = plan.slice();
  for (const id of changes.removed) {
    const i = out.findIndex(p => p.exId === id);
    if (i >= 0) out.splice(i, 1);
  }
  for (const a of changes.added) if (!out.some(p => p.exId === a.plan.exId)) out.splice(Math.min(a.at, out.length), 0, a.plan);
  return out;
}

/* Suggest more weight when every planned set hit its reps at one weight last time. */
function nextWeight(entry, history, step, beforeId) {
  if (entry.type !== 'weight' || !entry.targetReps) return null;
  const last = lastEntry(history, entry.exId, beforeId);
  if (!last) return null;
  const s = last.sets.filter(counts);
  if (s.length < (entry.targetSets || 1) || !(s[0].weight > 0)) return null;
  if (!s.every(x => x.weight === s[0].weight && x.reps >= entry.targetReps)) return null;
  return s[0].weight + step;
}

/* The program day a workout belongs to. If its day was deleted and made again,
   a single day with the same name counts as that day. */
function dayOf(w, program) {
  if (!w.dayId) return null;
  if (program.some(d => d.id === w.dayId)) return w.dayId;
  const key = n => n.trim().toLowerCase(), same = program.filter(d => key(d.name) === key(w.name));
  return same.length === 1 ? same[0].id : null;
}
function lastForDay(dayId, program, history) {
  return history.filter(w => dayOf(w, program) === dayId && w.exercises.some(e => e.sets.some(x => x.done)))
    .sort((a, b) => b.start - a.start)[0] || null;
}
/* Days without a plan take the exercises last logged for them. A plan the user
   emptied on purpose (cleared) is left alone. Returns a new program and the filled ids. */
function fillEmptyDays(program, history) {
  const filled = [];
  const next = program.map(d => {
    if (d.exercises.length || d.cleared) return d;
    const w = lastForDay(d.id, program, history);
    if (!w) return d;
    filled.push(d.id);
    return { ...d, exercises: w.exercises.filter(e => e.sets.some(x => x.done)).map(planFrom) };
  });
  return { program: next, filled };
}

function nextDay(program, history) {
  if (!program.length) return null;
  const last = history.slice().sort((a, b) => b.start - a.start).find(w => dayOf(w, program));
  if (!last) return program[0].id;
  const id = dayOf(last, program);
  return program[(program.findIndex(d => d.id === id) + 1) % program.length].id;
}

/* Accepts 62.5 and 62,5. Returns null for empty, NaN for nonsense. */
function parseNum(str) {
  const s = String(str).trim().replace(',', '.');
  if (s === '') return null;
  return /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) : NaN;
}

/* ---------- backup validation ---------- */
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
const str = (v, max) => String(v == null ? '' : v).slice(0, max || 80);
const num = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

function cleanExercise(e) {
  if (!isObj(e) || !MUSCLES[e.primary] || !['weight', 'body', 'time', 'cardio'].includes(e.type)) return null;
  if ((e.type === 'cardio') !== (e.primary === 'cardio')) return null;
  return { id: str(e.id), name: str(e.name) || 'Exercise', type: e.type, primary: e.primary,
    secondary: Array.isArray(e.secondary) ? [...new Set(e.secondary)].filter(m => STRENGTH.includes(m) && m !== e.primary) : [] };
}
function cleanWorkout(w) {
  if (!isObj(w) || !w.id || !isFinite(w.start) || typeof w.start !== 'number' || !Array.isArray(w.exercises)) return null;
  const exercises = w.exercises.map(e => {
    const c = cleanExercise(isObj(e) ? { ...e, id: e.exId } : e);
    if (!c || !c.id || !Array.isArray(e.sets)) return null;
    return { exId: c.id, name: c.name, type: c.type, primary: c.primary, secondary: c.secondary,
      targetReps: num(e.targetReps, 1, 9999, 10), targetSets: num(e.targetSets, 1, 20, 3), rest: num(e.rest, 0, 3600, 90),
      sets: e.sets.filter(isObj).map(s => ({ weight: num(s.weight, 0, 5000, null), reps: num(s.reps, 0, 9999, null),
        ...(c.type === 'cardio' ? { minutes: num(s.minutes, 0, 1440, null), km: num(s.km, 0, 2000, null) } : {}),
        done: !!s.done, warmup: !!s.warmup })) };
  }).filter(Boolean);
  return { id: str(w.id), name: str(w.name) || 'Workout', dayId: w.dayId ? str(w.dayId) : null,
    start: w.start, end: num(w.end, 0, 1e14, w.start), exercises };
}
function cleanDay(d) {
  if (!isObj(d) || !d.id || !Array.isArray(d.exercises)) return null;
  return { id: str(d.id), name: str(d.name) || 'Day', ...(d.cleared ? { cleared: true } : {}), exercises: d.exercises.filter(x => isObj(x) && x.exId).map(x => ({
    exId: str(x.exId), sets: Math.round(num(x.sets, 1, 20, 3)), reps: Math.round(num(x.reps, 1, 9999, 10)), rest: Math.round(num(x.rest, 0, 3600, 90)) })) };
}
function cleanBackup(b) {
  if (!isObj(b) || b.app !== 'iron-ledger' || !Array.isArray(b.history)) return null;
  const s = isObj(b.settings) ? b.settings : {}, seen = new Set();
  const arr = v => (Array.isArray(v) ? v : []);
  const history = b.history.map(cleanWorkout);
  if (history.includes(null)) return null; /* refuse a damaged file rather than silently drop workouts */
  return {
    history: history.filter(w => !seen.has(w.id) && seen.add(w.id)),
    program: arr(b.program).map(cleanDay).filter(Boolean),
    custom: arr(b.custom).map(cleanExercise).filter(e => e && e.id),
    settings: { unit: s.unit === 'lb' ? 'lb' : 'kg', dist: s.dist === 'mi' ? 'mi' : 'km', goal: Math.round(num(s.goal, 1, 7, 3)), lastBackup: num(s.lastBackup, 0, 1e14, 0) }
  };
}

root.Core = { MUSCLES, STRENGTH, SHORT, LIB, TEMPLATES, TIERS, CLASSES, XP_PRIMARY, XP_SECONDARY, XP_RECORD, XP_MINUTE, HERO_SCALE,
  dayOf, lastForDay, fillEmptyDays, planChanges, planFrom, applyChanges, setXp, marks, beats, raise, cardioTotals,
  xpForLevel, levelInfo, tier, counts, score, bestSet, volume, setCount, replay, ranking, heroClass,
  weekStart, shiftWeek, streak, lastEntry, buildEntry, nextWeight, nextDay, parseNum, cleanBackup, slug };
})(typeof window !== 'undefined' ? window : globalThis);
