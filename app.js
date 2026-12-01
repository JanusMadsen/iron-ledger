(function () {
'use strict';
const APP_VERSION = 5; /* shown on the Hero tab; keep equal to VERSION in sw.js */
const C = window.Core, $ = s => document.querySelector(s);
const LB = 0.45359237, MILE = 1.609344, DAY = 864e5;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clone = o => JSON.parse(JSON.stringify(o));
const sheet = $('#sheet'), toastEl = $('#toast');

/* ---------- storage ---------- */
const DEFAULTS = { history: [], program: [], custom: [], settings: { unit: 'kg', dist: 'km', goal: 3, lastBackup: 0 }, active: null };
const db = {};
let loadTrouble = false;
for (const k in DEFAULTS) {
  let raw = null;
  try {
    raw = localStorage.getItem('iron-ledger.' + k);
    db[k] = raw ? JSON.parse(raw) : clone(DEFAULTS[k]);
  } catch (e) {
    loadTrouble = true;
    db[k] = clone(DEFAULTS[k]);
    /* Keep unreadable data aside instead of letting the next save overwrite it. */
    try { if (raw) localStorage.setItem('iron-ledger.' + k + '.damaged-' + Date.now(), raw); } catch (e2) { /* nothing more to do */ }
  }
}
db.settings = { ...DEFAULTS.settings, ...db.settings }; /* settings saved by older versions lack newer choices */
function save(k) {
  try { localStorage.setItem('iron-ledger.' + k, JSON.stringify(db[k])); return true; }
  catch (e) { toast('Could not save. Your phone may be out of storage.', 6000); return false; }
}
/* If the app closed between saving a workout and clearing it, do not offer it twice. */
if (db.active && db.history.some(w => w.id === db.active.id)) { db.active = null; save('active'); }

let cached = null;
const stats = () => cached || (cached = C.replay(db.history));
function saveHistory(next) {
  const old = db.history;
  db.history = next;
  if (!save('history')) { db.history = old; return false; }
  cached = null;
  return true;
}

/* ---------- formatting ---------- */
const unit = () => db.settings.unit;
const round = n => Math.round(n * 100) / 100;
const fromKg = kg => (unit() === 'lb' ? kg / LB : kg);
const toKg = v => (v == null ? null : unit() === 'lb' ? v * LB : v);
const show = kg => (kg == null ? '' : String(round(fromKg(kg))));
const distUnit = () => db.settings.dist;
const fromKm = km => (distUnit() === 'mi' ? km / MILE : km);
const toKm = v => (v == null ? null : distUnit() === 'mi' ? v * MILE : v);
const showKm = km => (km == null ? '' : String(round(fromKm(km))));
const speed = (minutes, km) => Math.round(fromKm(km) / minutes * 600) / 10;
const speedUnit = () => (distUnit() === 'mi' ? 'mph' : 'km/h');
const big = kg => Math.round(fromKg(kg)).toLocaleString() + ' ' + unit();
const when = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const mins = w => Math.max(1, Math.round((w.end - w.start) / 6e4)) + ' min';
function setText(type, s) {
  if (!s) return '';
  if (type === 'cardio') return round(s.minutes) + ' min' + (s.km ? ', ' + showKm(s.km) + ' ' + distUnit() : '');
  if (type === 'time') return s.reps + ' s' + (s.weight ? ' + ' + show(s.weight) : '');
  if (type === 'body') return s.weight ? '+' + show(s.weight) + ' × ' + s.reps : plural(s.reps, 'rep');
  return show(s.weight) + ' × ' + s.reps;
}
const planText = (p, ex) => `${p.sets} × ${p.reps}` + (!ex ? '' : ex.type === 'time' ? ' seconds' : ex.type === 'cardio' ? ' minutes' : '');
/* One line about a finished workout, leaving out whatever it has none of. */
function sumLine(w) {
  const sets = C.setCount(w), vol = C.volume(w), c = C.cardioTotals(w);
  return [sets && plural(sets, 'set'), vol && big(vol), c.minutes && round(c.minutes) + ' min cardio', c.km && showKm(c.km) + ' ' + distUnit()].filter(Boolean).join(', ');
}
/* Local date and time in the form the phone's date picker uses. */
function localTime(t) {
  const d = new Date(t);
  return stamp(t) + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
function findEx(id) {
  const ex = C.LIB.concat(db.custom).find(e => e.id === id);
  if (ex) return ex;
  for (const w of db.history) for (const e of w.exercises) if (e.exId === id) return { id, name: e.name, type: e.type, primary: e.primary, secondary: e.secondary };
  return null;
}
/* Your own exercise wins when a later version adds one with the same name. */
const allEx = () => C.LIB.filter(e => !db.custom.some(c => c.name.toLowerCase() === e.name.toLowerCase())).concat(db.custom).sort((a, b) => a.name.localeCompare(b.name));
const muscleText = e => [e.primary].concat(e.secondary).map(m => C.MUSCLES[m]).join(', ');

const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const ICON = {
  train: svg('<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>'),
  program: svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
  history: svg('<path d="M3 20h18M4 15l5-5 4 3 7-8"/>'),
  hero: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  more: svg('<path d="M5 12h.01M12 12h.01M19 12h.01"/>'),
  up: svg('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  gear: svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')
};
const CHEV = '<span class="chev" aria-hidden="true">›</span>';

/* ---------- navigation ---------- */
const TABS = { train: 'Train', program: 'Program', history: 'History', hero: 'Hero' };
const ui = { tab: db.program.length || db.active || db.history.length ? 'train' : 'program', sub: null,
  draft: null, dirty: false, range: 'all', chart: 'all', historyView: 'workouts', cardioChart: null, points: [] };
function go(tab, sub) {
  ui.tab = tab; ui.sub = sub || null;
  if (!sub || sub.type !== 'edit') { ui.draft = null; ui.dirty = false; }
  render(); $('#view').scrollTop = 0;
}
/* The workout being edited: a draft of a saved one, or the one in progress. */
const cur = () => ui.draft || db.active;
function touch() { if (ui.draft) ui.dirty = true; else save('active'); }

function render() {
  const s = ui.sub && SUBS[ui.sub.type];
  $('#view').innerHTML = (s && s(ui.sub)) || SCREENS[ui.tab]();
  $('#tabs').innerHTML = Object.keys(TABS).map(t =>
    `<button data-act="tab" data-id="${t}" ${t === ui.tab ? 'aria-current="page"' : ''}>${ICON[t]}${TABS[t]}</button>`).join('');
  tick(); wake();
}

/* ---------- screens ---------- */
const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
function notices() {
  let h = '';
  if (loadTrouble) h += '<p class="note">Some saved data could not be read. A copy was set aside on this phone. If anything is missing, restore your latest backup in Settings, on the Hero tab.</p>';
  if (isIOS && !standalone) h += '<div class="note stack tight"><h3>Install before you log anything</h3><p class="small dim">Tap Share, then Add to Home Screen, and open Iron Ledger from its icon. Workouts logged here in Safari will not appear in the installed app.</p></div>';
  return h;
}
/* Shown on the Program tab while a workout is running. */
function runningNote() {
  return db.active ? `<div class="note stack"><p><strong>${esc(db.active.name)} is in progress.</strong> Log your sets in Train. Changes to your plan apply the next time you start that day.</p>
    <button class="btn" data-act="tab" data-id="train">Go to workout</button></div>` : '';
}
/* The day as it really stands: each planned exercise with what was last logged for it. */
function planList(d) {
  return d.exercises.map(p => {
    const ex = findEx(p.exId), last = C.lastEntry(db.history, p.exId);
    return `<div><p><strong>${esc(ex ? ex.name : 'Missing exercise')}</strong> <span class="dim">${planText(p, ex)}</span></p>
      <p class="small dim num">${last ? 'Last: ' + last.sets.filter(C.counts).map(x => esc(setText(last.type, x))).join(last.type === 'cardio' ? '; ' : ', ') : 'Not logged yet'}</p></div>`;
  }).join('') || '<p class="small dim">No exercises yet. Start this day and add them as you train. They become its plan when you finish.</p>';
}
const lastDone = d => C.lastForDay(d.id, db.program, db.history);
function doneLine(d) {
  const w = lastDone(d);
  return w ? 'Last done ' + [when(w.start), sumLine(w)].filter(Boolean).join(', ') : 'Not done yet';
}
/* Exercises in this day's last workout that its plan lacks. */
function extras(d) {
  const w = lastDone(d);
  return w ? w.exercises.filter(e => !d.exercises.some(p => p.exId === e.exId)) : [];
}
function repeatOffer(d) {
  const x = extras(d);
  return x.length ? `<p class="small">Your last workout also had ${esc([...new Set(x.map(e => e.name))].join(', '))}.</p>
    <button class="btn wide" data-act="repeat" data-id="${esc(d.id)}">Repeat last workout</button>` : '';
}
function dayLine(d) { return d.exercises.map(p => (findEx(p.exId) || { name: 'Missing exercise' }).name).join(', ') || 'No exercises yet'; }

const SCREENS = {
  train() {
    if (db.active) return workoutEditor(db.active, false);
    const nextId = C.nextDay(db.program, db.history), st = C.streak(db.history, db.settings.goal, Date.now());
    const first = db.program.find(d => d.id === nextId), others = db.program.filter(d => d.id !== nextId);
    return `<header class="stack tight"><h1>Train</h1><p class="dim">${st.thisWeek} of ${plural(db.settings.goal, 'workout')} this week${st.weeks ? `. ${plural(st.weeks, 'week')} in a row on goal` : ''}</p></header>` + notices() +
      (first ? `<section class="next stack"><div class="stack tight"><p class="small dim">Next in your program. Start it to log your weights and reps.</p><h2>${esc(first.name)}</h2><p class="small hint num">${esc(doneLine(first))}</p></div>
        <div class="stack">${planList(first)}</div>
        <button class="btn main wide" data-act="start" data-id="${esc(first.id)}">Start ${esc(first.name)}</button>${repeatOffer(first)}
        <button class="btn wide" data-act="openDay" data-id="${esc(first.id)}">Edit plan</button></section>`
        : `<section class="next stack"><h2>No program yet</h2><p class="dim">Set up your training days once, then start them with one tap.</p><button class="btn main wide" data-act="tab" data-id="program">Set up a program</button></section>`) +
      (others.length ? `<section class="stack"><h2>Other days</h2><div class="list">${others.map(d =>
        `<button class="item" data-act="preview" data-id="${esc(d.id)}"><span class="grow"><strong>${esc(d.name)}</strong><span class="small dim">${esc(dayLine(d))}</span><span class="small hint num">${esc(doneLine(d))}</span></span>${CHEV}</button>`).join('')}</div></section>` : '') +
      '<button class="btn wide" data-act="start" data-id="">Start an empty workout</button>';
  },

  program() {
    return `<header class="stack tight"><h1>Program</h1><p class="dim">${db.program.length ? 'Plan your training days here. Log your weights and reps in Train, which suggests these days in order.' : 'Plan your training days here, then log your weights and reps in Train. Start from a template or build your own.'}</p></header>` + notices() + runningNote() +
      (db.program.length ? `<div class="list">${db.program.map((d, i) => `<div class="item"><button class="grow" data-act="openDay" data-id="${esc(d.id)}"><strong>${esc(d.name)}</strong><span class="small dim">${esc(dayLine(d))}</span></button>
        ${i ? `<button class="icon" data-act="dayUp" data-i="${i}" aria-label="Move ${esc(d.name)} up">${ICON.up}</button>` : ''}${CHEV}</div>`).join('')}</div>` : '') +
      `<button class="btn ${db.program.length ? '' : 'main '}wide" data-act="addDay">${db.program.length ? 'Add a day' : 'Build my own'}</button>
      <section class="stack"><h2>Templates</h2><div class="list">${C.TEMPLATES.map((t, i) =>
        `<button class="item" data-act="template" data-i="${i}"><span class="grow"><strong>${t.name}</strong><span class="small dim">${t.note}</span></span>${CHEV}</button>`).join('')}</div></section>`;
  },

  history() {
    const list = db.history.slice().sort((a, b) => b.start - a.start), st = stats();
    if (!list.length) return '<header class="stack"><h1>History</h1><p class="dim">Every workout you finish is kept here, with no time limit. Your first one shows up as soon as you finish it.</p></header>';
    const exs = {};
    for (const w of list) for (const e of w.exercises) if (e.sets.some(C.counts)) (exs[e.exId] = exs[e.exId] || { name: e.name, n: new Set() }).n.add(w.id);
    let body = '', month = '';
    if (ui.historyView === 'workouts') {
      for (const w of list) {
        const m = new Date(w.start).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }), p = st.perWorkout[w.id];
        if (m !== month) { body += (month ? '</div></section>' : '') + `<section class="stack"><h2>${esc(m)}</h2><div class="list">`; month = m; }
        body += `<button class="item" data-act="openWorkout" data-id="${esc(w.id)}"><span class="grow"><strong>${esc(w.name)}</strong><span class="small dim num">${[when(w.start), sumLine(w)].filter(Boolean).join(', ')}</span>
          ${p.records.length ? `<span class="small hint">${plural(p.records.length, 'personal best')}</span>` : ''}</span><span class="num">+${p.total} XP</span></button>`;
      }
      body += '</div></section>';
    } else {
      body = `<div class="list">${Object.keys(exs).sort((a, b) => exs[b].n.size - exs[a].n.size).map(id =>
        `<button class="item" data-act="openEx" data-id="${esc(id)}"><span class="grow"><strong>${esc(exs[id].name)}</strong><span class="small dim">${plural(exs[id].n.size, 'workout')}</span></span>${CHEV}</button>`).join('')}</div>`;
    }
    return '<h1>History</h1>' + seg('historyView', ui.historyView, { workouts: 'Workouts', exercises: 'Exercises' }) + body;
  },

  hero() {
    const st = stats(), lv = C.levelInfo(st.total, C.HERO_SCALE), cls = C.heroClass(db.history, st);
    const rank = C.ranking(db.history, st, ui.range === '30' ? Date.now() - 30 * DAY : 0);
    const streak = C.streak(db.history, db.settings.goal, Date.now()), low = rank.filter(m => m.id !== 'cardio').pop();
    const overdue = db.history.length >= 5 && Date.now() - db.settings.lastBackup > 30 * DAY;
    return `<header class="row"><div class="grow stack tight"><h1>Hero</h1><p class="small dim num">Version ${APP_VERSION}</p></div><button class="icon" data-act="settings" aria-label="Settings">${ICON.gear}</button></header>` +
      (overdue ? `<div class="note stack"><p>${db.settings.lastBackup ? 'Your last backup is over a month old.' : 'You have not backed up yet.'} Your workouts exist only on this phone.</p><button class="btn" data-act="backup">Back up now</button></div>` : '') +
      `<section class="row">${plate(lv, true)}<div class="grow stack tight"><h2>${esc(cls.name)}</h2><p class="small dim">${esc(cls.why)}</p>
        <p class="small num">${st.total.toLocaleString()} XP, ${lv.left.toLocaleString()} more to level ${lv.level + 1}</p>${streak.weeks ? `<p class="small hint">${plural(streak.weeks, 'week')} in a row on goal</p>` : ''}</div></section>
      <section class="stack"><h2>Your bar</h2><p class="small dim">The muscles you train most sit closest to the collar. A taller plate means a larger share of your XP.</p>
        ${seg('range', ui.range, { all: 'All time', 30: 'Last 30 days' })}${barbell(rank, st)}
        <div class="key">${C.TIERS.map(t => `<span class="t-${t.id}">Level ${t.min}+</span>`).join('')}</div></section>
      <section class="stack"><h2>Levels</h2>${rank[0].xp ? `<p class="small dim">Least trained muscle ${ui.range === '30' ? 'in the last 30 days' : 'so far'}: ${C.MUSCLES[low.id].toLowerCase()}. Percentages show each one's share of your XP.</p>` : ''}
        <div class="list">${rank.map(m => muscleRow(m, st)).join('')}</div></section>
      <section class="stack tight"><h2>How XP works</h2><p class="small dim">Each ticked working set gives ${C.XP_PRIMARY} XP to its main muscle and ${C.XP_SECONDARY} XP to each helper. Beating a personal best, including your longest time or distance in a cardio exercise, gives ${C.XP_RECORD} more. Cardio gives ${C.XP_MINUTE} XP a minute, and each helper muscle gets 1 XP for every 2 minutes. Warm-up sets give none. Strength XP counts sets instead of total weight, so heavy leg work doesn't automatically outrank smaller muscles.</p></section>`;
  }
};

const SUBS = {
  day(s) {
    const d = db.program.find(x => x.id === s.id);
    if (!d) return '';
    return `<button class="back" data-act="tab" data-id="program">‹ Program</button>${runningNote()}
      ${!db.active && d.exercises.length ? '<button class="btn main wide" data-act="start" data-id="' + esc(d.id) + '">Start this workout</button>' : ''}
      <label>Day name<input id="dayName" data-in="dayName" value="${esc(d.name)}" maxlength="40" autocomplete="off"></label>
      <header class="stack tight"><h2>Plan</h2><p class="small dim">These are your targets for each workout. Tap one to change it. You enter the weights in Train.</p></header>
      <div class="list">${d.exercises.map((p, i) => {
        const ex = findEx(p.exId);
        return `<div class="item"><button class="grow" data-act="editPlan" data-i="${i}"><strong>${esc(ex ? ex.name : 'Missing exercise')}</strong>
          <span class="small dim">${planText(p, ex)}${p.rest ? ', rest ' + clock(p.rest) : ''}</span></button>
          ${i ? `<button class="icon" data-act="planUp" data-i="${i}" aria-label="Move up">${ICON.up}</button>` : ''}</div>`;
      }).join('') || '<p class="dim">No exercises yet.</p>'}</div>
      <button class="btn ${d.exercises.length ? '' : 'main '}wide" data-act="addPlan">Add exercise to plan</button>
      <button class="btn bad wide" data-act="delDay">Delete this day</button>`;
  },

  workout(s) {
    const w = db.history.find(x => x.id === s.id);
    if (!w) return '';
    const p = stats().perWorkout[w.id];
    return `<button class="back" data-act="tab" data-id="history">‹ History</button>
      <header class="stack tight"><h1>${esc(w.name)}</h1><p class="dim num">${[when(w.start), mins(w), sumLine(w)].filter(Boolean).join(', ')}, +${p.total} XP</p></header>
      ${w.exercises.map(e => {
        let n = 0;
        return `<section class="ex stack tight"><button class="row" data-act="openEx" data-id="${esc(e.exId)}"><span class="grow"><strong>${esc(e.name)}</strong></span>${CHEV}</button>
          ${p.records.some(r => r.exId === e.exId) ? '<p class="hint">Personal best</p>' : ''}
          ${e.sets.filter(x => x.done).map(x => `<p class="num"><span class="dim">${x.warmup ? 'Warm-up' : 'Set ' + ++n}</span> ${esc(setText(e.type, x))}${x.km ? `<span class="dim">, ${speed(x.minutes, x.km)} ${speedUnit()}</span>` : ''}</p>`).join('')}</section>`;
      }).join('')}
      <button class="btn wide" data-act="editWorkout" data-id="${esc(w.id)}">Edit date, day or sets</button>
      <button class="btn bad wide" data-act="delWorkout" data-id="${esc(w.id)}">Delete workout</button>`;
  },

  edit() { return ui.draft ? workoutEditor(ui.draft, true) : ''; },

  exercise(s) {
    const ex = findEx(s.id);
    if (!ex) return '';
    const rows = [];
    for (const w of db.history.slice().sort((a, b) => a.start - b.start)) {
      const sets = w.exercises.filter(e => e.exId === s.id).flatMap(e => e.sets).filter(C.counts);
      if (sets.length) rows.push({ t: w.start, sets, best: C.bestSet(ex.type, sets) });
    }
    const span = { all: 0, year: 365, quarter: 90 }[ui.chart], cardio = ex.type === 'cardio';
    const topReps = r => r.sets.reduce((x, y) => (y.reps > x.reps ? y : x));
    const sum = (list, f) => list.reduce((n, x) => n + (x[f] || 0), 0);
    const timed = r => r.sets.filter(x => x.km > 0);
    /* Each view: its label, its value for a session (null if not recorded), and what the value came from. */
    const total = r => setText('cardio', { minutes: sum(r.sets, 'minutes'), km: sum(r.sets, 'km') });
    const VIEWS = cardio ? {
      distance: ['Distance, ' + distUnit(), r => (timed(r).length ? round(fromKm(sum(r.sets, 'km'))) : null), total],
      time: ['Time, minutes', r => round(sum(r.sets, 'minutes')), total],
      speed: ['Average speed, ' + speedUnit(), r => (timed(r).length ? speed(sum(timed(r), 'minutes'), sum(timed(r), 'km')) : null),
        r => setText('cardio', { minutes: sum(timed(r), 'minutes'), km: sum(timed(r), 'km') })]
    } : {
      main: [{ weight: 'Estimated one-rep max, ' + unit(), body: 'Most reps in a set', time: 'Longest set, seconds' }[ex.type],
        r => (ex.type === 'weight' ? Math.round(fromKg(C.score('weight', r.best)) * 10) / 10 : topReps(r).reps),
        r => setText(ex.type, ex.type === 'weight' ? r.best : topReps(r))]
    };
    const top = v => Math.max(...rows.map(v[1]).filter(x => x != null));
    const all = rows.flatMap(r => r.sets), hasKm = all.some(x => x.km > 0), maxW = Math.max(0, ...all.map(x => x.weight || 0));
    const pick = cardio ? (hasKm ? ui.cardioChart || 'distance' : 'time') : 'main', view = VIEWS[pick], name = view[0];
    ui.points = rows.filter(r => (!span || r.t >= Date.now() - span * DAY) && view[1](r) != null).map(r => ({ t: r.t, v: view[1](r), set: view[2](r) }));
    const fact = (v, label) => `<div><strong>${v}</strong>${label}</div>`;
    return `<button class="back" data-act="tab" data-id="${ui.tab}">‹ ${TABS[ui.tab]}</button>
      <header class="stack tight"><h1>${esc(ex.name)}</h1><p class="dim">${muscleText(ex)}</p></header>` +
      (!rows.length ? '<p class="dim">No finished sets yet. Progress appears after your first workout with this exercise.</p>' :
      `<div class="facts num small dim">${cardio
        ? fact(top(VIEWS.time), 'Longest session, minutes') + (hasKm ? fact(top(VIEWS.distance), 'Farthest session, ' + distUnit()) + fact(top(VIEWS.speed), 'Fastest average, ' + speedUnit()) : '') + fact(rows.length, 'Sessions')
        : fact(top(view), name) + (maxW ? fact(show(maxW), 'Heaviest, ' + unit()) : '') + fact(all.length, 'Working sets')}</div>
      <section class="stack"><h2>Progress</h2>${cardio && hasKm ? seg('cardioChart', pick, { distance: 'Distance', time: 'Time', speed: 'Speed' }) : ''}${seg('chart', ui.chart, { all: 'All', year: 'Year', quarter: '90 days' })}
        ${ui.points.length ? `<div class="chart stack tight"><p class="small dim">${name}. Touch the graph to see a session.</p><p id="readout" class="num">${readout(ui.points.length - 1)}</p>${lineChart(ui.points, cardio ? 0.2 : 1)}</div>` : '<p class="dim">Nothing recorded in this period.</p>'}</section>
      <section class="stack"><h2>Every session</h2><div class="list">${rows.slice().reverse().map(r =>
        `<div class="item"><span class="grow"><strong class="num">${r.sets.map(x => esc(setText(ex.type, x))).join(cardio ? '; ' : ', ')}</strong><span class="small dim">${when(r.t)}${cardio && timed(r).length ? ', ' + VIEWS.speed[1](r) + ' ' + speedUnit() : ''}</span></span></div>`).join('')}</div></section>`);
  },

  settings() {
    const s = db.settings;
    return `<button class="back" data-act="tab" data-id="hero">‹ Hero</button><h1>Settings</h1>
      <section class="stack"><h2>Units</h2>${seg('unit', s.unit, { kg: 'Kilograms', lb: 'Pounds' })}${seg('dist', s.dist, { km: 'Kilometres', mi: 'Miles' })}<p class="small dim">Past workouts convert automatically.</p></section>
      <label>Workouts per week<select id="goal" data-in="goal">${[1, 2, 3, 4, 5, 6, 7].map(n => `<option ${n === s.goal ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <section class="stack"><h2>Your data</h2><p class="small dim">${plural(db.history.length, 'workout')}, stored only on this phone. ${s.lastBackup ? 'Last backup ' + when(s.lastBackup) + '.' : 'No backup yet.'} Deleting the app deletes its data, so save a backup to Files or iCloud now and then.</p>
        <button class="btn main" data-act="backup">Back up</button><button class="btn" data-act="restore">Restore a backup</button><button class="btn" data-act="csv">Export as spreadsheet (CSV)</button></section>`;
  },

  summary(s) {
    const now = stats(), p = now.perWorkout[s.id];
    if (!p) return '';
    const got = Object.keys(p.gained).filter(m => p.gained[m]).sort((a, b) => p.gained[b] - p.gained[a]);
    const top = Math.max(1, ...got.map(m => p.gained[m]));
    return `<header class="stack tight"><h1>+${p.total} XP</h1><p class="dim">Workout saved.</p></header>
      ${s.offer ? planOffer(s) : ''}
      ${s.ups.length ? `<section class="stack levelup"><h2>Level up</h2>${s.ups.map((u, i) => `<div class="row" style="--i:${i}">${plate(u.info)}<div class="grow"><strong>${u.name} level ${u.info.level}</strong>${u.tier ? `<p class="small hint">${u.tier} earned</p>` : ''}</div></div>`).join('')}</section>` : ''}
      ${p.records.length ? `<section class="stack tight"><h2>${plural(p.records.length, 'personal best')}</h2>${p.records.map(r => `<p>${esc(r.name)} <span class="dim num">${esc(setText(r.type, r.set))}</span></p>`).join('')}</section>` : ''}
      ${got.length ? `<section class="stack"><h2>Muscles trained</h2>${got.map(m => `<div class="stack tight t-${C.tier(C.levelInfo(now.xp[m]).level).id}"><div class="row"><span class="grow">${C.MUSCLES[m]}</span><span class="num">+${p.gained[m]} XP</span></div><div class="bar"><i style="width:${p.gained[m] / top * 100}%"></i></div></div>`).join('')}</section>` : ''}
      <button class="btn main wide" data-act="tab" data-id="hero">See my levels</button>`;
  }
};

/* After a workout: offer to carry its exercise changes over to the program. */
function planOffer(s) {
  if (s.offer.saved) return `<section class="note"><p>${esc(s.offer.saved)}</p></section>`;
  if (s.offer.day) return `<section class="note stack"><h2>Save as a program day?</h2><p class="small dim">Keep these exercises as a day you can start again.</p><button class="btn" data-act="saveAsDay">Save to my program</button></section>`;
  const names = ids => ids.map(id => (findEx(id) || { name: 'Missing exercise' }).name).join(', ');
  const c = s.offer.changes, d = db.program.find(x => x.id === s.offer.dayId);
  if (!d) return '';
  return `<section class="note stack"><h2>Update your ${esc(d.name)} plan?</h2>
    ${c.added.length ? `<p class="small">Add: ${esc(names(c.added.map(a => a.plan.exId)))}</p>` : ''}${c.removed.length ? `<p class="small">Remove: ${esc(names(c.removed))}</p>` : ''}
    <p class="small dim">If you don't, the plan stays as it is.</p><button class="btn" data-act="updatePlan">Update ${esc(d.name)} plan</button></section>`;
}

/* ---------- pieces ---------- */
function seg(id, value, opts) {
  /* "all" first: numeric keys would otherwise jump ahead of it. */
  const keys = Object.keys(opts).sort((a, b) => (b === 'all') - (a === 'all'));
  return `<div class="seg">${keys.map(k =>
    `<button data-act="seg" data-id="${id}" data-v="${k}" aria-pressed="${k === String(value)}">${opts[k]}</button>`).join('')}</div>`;
}
function plate(info, large) {
  const r = 44, len = 2 * Math.PI * r;
  return `<div class="plate ${large ? 'big ' : ''}t-${C.tier(info.level).id}" role="img" aria-label="Level ${info.level}, ${Math.round(info.pct * 100)}% of the way to the next"><svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--well)" stroke-width="9"/>
    ${info.pct > 0 ? `<circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--c)" stroke-width="9" stroke-dasharray="${info.pct * len} ${len}" transform="rotate(-90 50 50)"/>` : ''}
    <circle cx="50" cy="50" r="36" fill="var(--c)"/><circle cx="50" cy="50" r="28" fill="var(--well)"/></svg><b aria-hidden="true">${info.level}</b></div>`;
}
function muscleRow(m, st) {
  const i = C.levelInfo(st.xp[m.id]);
  return `<div class="item">${plate(i)}<div class="grow stack tight"><div class="row"><strong class="grow">${C.MUSCLES[m.id]}</strong><strong class="num">${Math.round(m.share * 100)}%</strong></div>
    <div class="small dim num">${m.id === 'cardio' ? plural(round(st.minutes), 'minute') : plural(st.sets[m.id], 'set') + ' as main muscle'}, ${i.left} XP to level ${i.level + 1}</div></div></div>`;
}
function barbell(rank, st) {
  const max = rank[0].xp, mid = 82;
  let h = `<rect x="0" y="${mid - 4}" width="26" height="8" fill="var(--dust)"/><rect x="20" y="${mid - 16}" width="9" height="32" rx="2" fill="var(--dust)"/><rect x="29" y="${mid - 7}" width="329" height="14" rx="3" fill="var(--line)"/>`;
  rank.forEach((m, i) => {
    if (!m.xp) return;
    const x = 31 + i * 29.8, ph = m.xp / max * 150, pct = Math.round(m.share * 100);
    h += `<g class="t-${C.tier(C.levelInfo(st.xp[m.id]).level).id}" data-act="plate" data-id="${m.id}" data-share="${pct}"><title>${C.MUSCLES[m.id]}, ${pct}%</title>
      <rect x="${x - 1}" y="0" width="29.8" height="182" fill="transparent"/><rect x="${x}" y="${mid - ph / 2}" width="27.8" height="${ph}" rx="${Math.min(4, ph / 2)}" fill="var(--c)"/>
      <text x="${x + 13.9}" y="176" text-anchor="middle" style="font-size:9.5px">${C.SHORT[m.id]}</text></g>`;
  });
  return `<div class="chart"><svg viewBox="0 0 360 182" role="img" aria-label="${max ? 'Share of XP per muscle. Every value is listed under Levels.' : 'Empty bar'}">${h}</svg>${max ? '' : `<p class="dim">${st.total ? 'No workouts in the last 30 days.' : 'Finish a workout to load your first plates.'}</p>`}</div>`;
}

function readout(i) {
  const p = ui.points[i];
  return p ? `<strong>${p.v}</strong> <span class="dim">on ${when(p.t)}, from ${esc(p.set)}</span>` : '';
}
const CH = { w: 360, h: 180, l: 42, r: 12, t: 12, b: 28 };
function chartX(points) {
  const a = points[0].t, b = points[points.length - 1].t;
  return t => (a === b ? (CH.l + CH.w - CH.r) / 2 : CH.l + (t - a) / (b - a) * (CH.w - CH.l - CH.r));
}
function lineChart(points, minStep) {
  const vs = points.map(p => p.v), low = Math.min(...vs), high = Math.max(...vs), raw = Math.max((high - low) / 3, minStep);
  const pow = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 5, 10].map(n => n * pow).find(n => n >= raw - 1e-9);
  let lo = Math.floor(low / step) * step, hi = Math.ceil(high / step) * step;
  if (lo === hi) { lo = Math.max(0, lo - step); hi += step; }
  const x = chartX(points), y = v => CH.t + (hi - v) / (hi - lo) * (CH.h - CH.t - CH.b), last = points[points.length - 1];
  ui.chartY = y;
  let g = '';
  for (let v = lo; v <= hi + step / 1000; v += step)
    g += `<line x1="${CH.l}" x2="${CH.w - CH.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${CH.l - 8}" y="${y(v) + 4}" text-anchor="end">${round(v)}</text>`;
  return `<svg id="line" viewBox="0 0 ${CH.w} ${CH.h}" role="img" aria-label="Progress over time. Every session is listed below.">${g}
    <polyline points="${points.map(p => x(p.t).toFixed(1) + ',' + y(p.v).toFixed(1)).join(' ')}" fill="none" stroke="var(--yellow)" stroke-width="2" stroke-linejoin="round"/>
    <line id="cross" x1="${x(last.t)}" x2="${x(last.t)}" y1="${CH.t}" y2="${CH.h - CH.b}" stroke="var(--dust)" visibility="hidden"/>
    <circle id="dot" cx="${x(last.t)}" cy="${y(last.v)}" r="5" fill="var(--yellow)" stroke="var(--floor)" stroke-width="2"/>
    ${when(points[0].t) !== when(last.t) ? `<text x="${CH.l}" y="${CH.h - 8}">${when(points[0].t)}</text>` : ''}<text x="${CH.w - CH.r}" y="${CH.h - 8}" text-anchor="end">${when(last.t)}</text></svg>`;
}
function scrub(ev) {
  const el = ev.target.closest && ev.target.closest('#line');
  if (!el || !ui.points.length) return;
  const b = el.getBoundingClientRect(), px = (ev.clientX - b.left) / b.width * CH.w, x = chartX(ui.points);
  let near = 0;
  ui.points.forEach((p, i) => { if (Math.abs(x(p.t) - px) < Math.abs(x(ui.points[near].t) - px)) near = i; });
  const cx = x(ui.points[near].t), cross = $('#cross');
  cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('visibility', 'visible');
  $('#dot').setAttribute('cx', cx); $('#dot').setAttribute('cy', ui.chartY(ui.points[near].v));
  $('#readout').innerHTML = readout(near);
}

/* What each kind of set records, in the order it appears on screen. */
const FIELDS = { weight: ['weight', 'reps'], body: ['weight', 'reps'], time: ['weight', 'reps'], cardio: ['minutes', 'km'] };
const fieldName = (type, f) => (f === 'weight' ? (type === 'weight' ? unit() : '+ ' + unit()) : f === 'km' ? distUnit() : f === 'minutes' ? 'Min' : type === 'time' ? 'Sec' : 'Reps');
const spokenName = (type, f) => (f === 'weight' ? 'weight in ' + unit() : f === 'km' ? 'distance in ' + distUnit() : f === 'minutes' ? 'minutes' : type === 'time' ? 'seconds' : 'reps');
const fieldShow = (set, f) => (f === 'weight' ? show(set.weight) : f === 'km' ? showKm(set.km) : set[f] == null ? '' : String(round(set[f])));
function fieldRead(f, text) {
  const raw = C.parseNum(text), v = f === 'weight' ? toKg(raw) : f === 'km' ? toKm(raw) : raw;
  if (v == null) return { ok: true, v: null };
  const max = { weight: 5000, reps: 9999, minutes: 1440, km: 2000 }[f];
  return v <= max && (f !== 'reps' || v % 1 === 0) ? { ok: true, v } : { ok: false, v: null };
}
/* The first thing that stops a set from being ticked, or null. */
function problem(type, row) {
  for (const f of FIELDS[type]) {
    const input = row.querySelector(`[data-in="${f}"]`), { ok, v } = fieldRead(f, input.value);
    if (f === 'weight' && (!ok || (type === 'weight' && v == null))) return { input, text: 'Enter the weight first' };
    if (f === 'km' && !ok) return { input, text: 'Check the distance, or leave it empty' };
    if (f === 'minutes' && !(v > 0)) return { input, text: 'Enter the minutes first (up to 1440)' };
    if (f === 'reps' && !(v > 0)) return { input, text: type === 'time' ? 'Enter whole seconds first' : 'Enter the reps first' };
  }
  return null;
}

function workoutEditor(w, editing) {
  const past = editing ? db.history.filter(h => h.start < w.start) : db.history;
  return (editing ? '<button class="back" data-act="cancelEdit">‹ Cancel</button>' : '') +
    `<header class="stack tight"><h1>${esc(w.name)}</h1><p class="dim num">${editing ? 'Editing a saved workout' : '<span id="elapsed"></span>'}</p>${editing ? '' : '<p class="small dim">Enter your weights and reps, then tick off each set.</p>'}</header>` + (editing ? dateField(w.start, 'The workout keeps its length.') + dayField(w) : notices()) +
    w.exercises.map((e, ei) => {
      const last = C.lastEntry(past, e.exId, w.id), prev = last ? last.sets.filter(C.counts) : [];
      const up = editing ? null : C.nextWeight(e, db.history, unit() === 'lb' ? 5 * LB : 2.5, w.id);
      let n = 0;
      return `<section class="ex stack"><div class="row"><div class="grow"><h3>${esc(e.name)}</h3><p class="small dim">${muscleText(e)}${e.type === 'cardio' ? '. Distance is optional.' : ''}</p>${!editing && w.planned && w.planned.includes(e.exId) ? `<p class="small dim num">Plan: ${planText({ sets: e.targetSets, reps: e.targetReps }, e)}</p>` : ''}</div>
        <button class="icon" data-act="exMenu" data-e="${ei}" aria-label="Options for ${esc(e.name)}">${ICON.more}</button></div>
        ${up ? `<p class="hint">You hit every rep last time. Try ${show(up)} ${unit()}.</p>` : ''}
        <div class="set head"><span>Set</span><span>Last</span>${FIELDS[e.type].map(f => `<span>${fieldName(e.type, f)}</span>`).join('')}<span></span></div>
        ${e.sets.map((s, si) => {
          const label = s.warmup ? 'W' : ++n, spoken = s.warmup ? 'Warm-up set' : 'Set ' + label;
          return `<div class="set ${s.done ? 'done' : ''}" data-e="${ei}" data-s="${si}">
          <button class="n ${s.warmup ? 'warm' : ''}" data-act="warm" aria-label="${spoken}. Tap to switch between warm-up and working set">${label}</button>
          <span class="prev">${s.warmup ? '' : esc(setText(e.type, prev[label - 1]))}</span>
          ${FIELDS[e.type].map(f => `<input id="${f}-${ei}-${si}" data-in="${f}" inputmode="${f === 'reps' ? 'numeric' : 'decimal'}" autocomplete="off" maxlength="${f === 'reps' ? 4 : 7}" value="${fieldShow(s, f)}" placeholder="${f === 'weight' && e.type !== 'weight' ? '0' : '–'}" aria-label="${esc(e.name)}, ${spoken}, ${spokenName(e.type, f)}">`).join('')}
          <button class="tick" data-act="tick" aria-pressed="${s.done}" aria-label="${esc(e.name)}, ${spoken} done">${ICON.check}</button></div>`;
        }).join('')}
        <div class="row"><button class="btn grow" data-act="addSet" data-e="${ei}">Add set</button>${e.sets.length > 1 ? `<button class="btn grow" data-act="dropSet" data-e="${ei}">Remove set</button>` : ''}</div></section>`;
    }).join('') + (w.exercises.length ? '<p class="small dim">Tap a set number to mark it as a warm-up.</p>' : '<p class="dim">Add your first exercise to begin.</p>') +
    '<div class="stack tight"><button class="btn wide" data-act="addEx">Add exercise to this workout</button>' +
    (!editing && w.planned && db.program.some(d => d.id === w.dayId) ? '<p class="small dim">Adding or removing an exercise here changes only this workout. After you finish, you can update your plan too.</p>' : '') + '</div>' +
    (editing ? '<button class="btn main wide" data-act="saveEdit">Save changes</button>'
      : dateField(w.logFor || w.start, 'Change this only to log an earlier workout.') + '<button class="btn main wide" data-act="finish">Finish workout</button><button class="btn bad wide" data-act="discard">Discard workout</button>');
}

function dayField(w) {
  const now = C.dayOf(w, db.program);
  return `<label>Program day<select id="dayPick"><option value="">Not part of my program</option>${db.program.map(d =>
    `<option value="${esc(d.id)}" ${d.id === now ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select><span>Train shows this workout under the day you choose.</span></label>`;
}
function dateField(t, note) {
  return `<label>Date and start time<input id="when" type="datetime-local" value="${localTime(t)}" max="${localTime(Date.now())}"><span>${note}</span></label>`;
}

/* ---------- sheets ---------- */
let onYes = null, onPick = null;
function openSheet(html) {
  document.body.append(toastEl); /* it may be inside the sheet, whose contents are replaced next */
  sheet.innerHTML = '<div class="stack">' + html + '</div>';
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
function closeSheet() { document.body.append(toastEl); if (sheet.open) sheet.close(); }
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
function ask(title, text, yes, fn, bad) {
  onYes = fn;
  openSheet(`<h2>${esc(title)}</h2><p class="dim">${esc(text)}</p><button class="btn ${bad ? 'bad' : 'main'}" data-act="yes">${esc(yes)}</button><button class="btn" data-act="close">Cancel</button>`);
}
function pickExercise(fn) {
  onPick = fn;
  openSheet(`<h2>Choose an exercise</h2><label>Search by name or muscle<input id="exSearch" data-in="search" autocomplete="off"></label>
    <label>Show<select id="exGroup" data-in="search"><option value="">All exercises</option>${Object.keys(C.MUSCLES).map(m => `<option value="${m}">${C.MUSCLES[m]}</option>`).join('')}</select></label>
    <button class="btn" data-act="newEx">Create my own exercise</button><div id="exList" class="list">${exList('', '')}</div><button class="btn" data-act="close">Cancel</button>`);
}
function exList(text, group) {
  const q = text.trim().toLowerCase();
  return allEx().filter(e => (!group || e.primary === group) && (!q || (e.name + ' ' + muscleText(e)).toLowerCase().includes(q))).map(e =>
    `<button class="item" data-act="pick" data-id="${esc(e.id)}"><span class="grow"><strong>${esc(e.name)}</strong><span class="small dim">${muscleText(e)}</span></span></button>`).join('')
    || '<p class="dim">No match. Try another word or choose All exercises. You can also create your own.</p>';
}

/* ---------- actions ---------- */
function spot(el) {
  const row = el.closest('.set'), e = +row.dataset.e, s = +row.dataset.s, entry = cur().exercises[e];
  return { row, entry, set: entry.sets[s], e, s };
}
const day = () => db.program.find(d => d.id === ui.sub.id);
const changed = k => { save(k); render(); };
const redraw = () => { touch(); render(); };
const swapUp = (arr, i) => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; };
const defaults = ex => (ex.type === 'cardio' ? { sets: 1, reps: 20, rest: 0 } : { sets: 3, reps: ex.type === 'time' ? 40 : 8, rest: 90 });

/* Targets for one planned exercise. i is null for a new one, which is added only when saved. */
function planSheet(p, i) {
  const ex = findEx(p.exId), isNew = i === null, data = `data-act="savePlan" data-i="${isNew ? '' : i}" data-ex="${esc(p.exId)}"`;
  const live = isNew && db.active && db.active.dayId === day().id;
  openSheet(`<h2>${esc(ex ? ex.name : 'Missing exercise')}</h2><p class="small dim">Targets for your plan. You enter the ${ex && ex.type === 'cardio' ? 'actual time and distance' : 'weight and what you actually do'} in Train.</p>
    <label>Planned sets<input id="pSets" inputmode="numeric" maxlength="2" value="${p.sets}"></label>
    <label>${ex && ex.type === 'time' ? 'Target seconds per set' : ex && ex.type === 'cardio' ? 'Target minutes per set' : 'Target reps per set'}<input id="pReps" inputmode="numeric" maxlength="4" value="${p.reps}"></label>
    <label>Rest between sets, seconds (0 for no timer)<input id="pRest" inputmode="numeric" maxlength="4" value="${p.rest}"></label>
    ${live ? `<button class="btn main" ${data} data-today="1">Add to plan and current workout</button><button class="btn" ${data}>Add to plan only</button>`
      : `<button class="btn main" ${data}>${isNew ? 'Add to plan' : 'Save targets'}</button>`}
    ${isNew ? '' : `<button class="btn bad" data-act="delPlan" data-i="${i}">Remove from plan</button>`}<button class="btn" data-act="close">Cancel</button>`);
}

/* Gives days without a plan the exercises last logged for them. Returns the ids it filled. */
function fillDays() {
  const { program, filled } = C.fillEmptyDays(db.program, db.history), old = db.program;
  if (!filled.length) return filled;
  db.program = program;
  if (save('program')) return filled;
  db.program = old;
  return [];
}

/* list: the targets to start from. Normally the day's plan, or its last workout when repeating. */
function begin(dayId, repeat) {
  const d = db.program.find(x => x.id === dayId), w = d && repeat ? lastDone(d) : null;
  const list = w ? w.exercises.map(C.planFrom) : d ? d.exercises : [];
  db.active = { id: uid(), name: d ? d.name : 'Workout', dayId: d ? d.id : null, start: Date.now(), end: 0, exercises: [] };
  for (const p of list) { const ex = findEx(p.exId); if (ex) db.active.exercises.push(C.buildEntry(ex, p, db.history)); }
  /* The planned exercises this workout started with, so only real changes are offered at the end. */
  db.active.planned = d ? db.active.exercises.map(e => e.exId).filter(id => d.exercises.some(p => p.exId === id)) : null;
  save('active'); go('train');
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
function keepDone(w) {
  w.exercises.forEach(e => { e.sets = e.sets.filter(s => s.done); });
  w.exercises = w.exercises.filter(e => e.sets.length);
}
function finishNow() {
  const before = stats(), w = clone(db.active);
  w.end = w.lastAt || Date.now(); /* the last ticked set, in case the app was left open */
  if (w.logFor) { w.end = w.logFor + (w.end - w.start); w.start = w.logFor; }
  const d = db.program.find(x => x.id === w.dayId), planned = w.planned;
  let offer = null;
  if (!w.dayId) offer = { day: true };
  else if (d && planned) {
    const changes = C.planChanges(planned, w.exercises);
    /* List only what would really change: the plan may have been edited during the workout. */
    changes.removed = changes.removed.filter(id => d.exercises.some(p => p.exId === id));
    changes.added = changes.added.filter(a => !d.exercises.some(p => p.exId === a.plan.exId));
    if (changes.added.length || changes.removed.length) offer = { dayId: d.id, changes };
  }
  delete w.lastAt; delete w.restEnd; delete w.gain; delete w.logFor; delete w.planned;
  keepDone(w);
  if (!saveHistory(db.history.concat(w))) return;
  db.active = null; save('active');
  if (d && fillDays().includes(d.id)) offer = { saved: 'These exercises are now your ' + d.name + ' plan. You can change them in Program.' };
  const now = stats(), ups = [];
  const compare = (name, a, b, scale) => {
    const x = C.levelInfo(a, scale), y = C.levelInfo(b, scale), t = C.tier(y.level);
    if (y.level > x.level) ups.push({ name, info: y, tier: C.tier(x.level) === t ? '' : t.name });
  };
  compare('Hero', before.total, now.total, C.HERO_SCALE);
  for (const m in C.MUSCLES) compare(C.MUSCLES[m], before.xp[m], now.xp[m]);
  go('train', { type: 'summary', id: w.id, ups, offer });
}

const ACT = {
  tab(d) {
    if (ui.draft && ui.dirty) ask('Leave without saving?', 'Your changes to this workout will be lost.', 'Leave without saving', () => go(d.id), true);
    else go(d.id);
  },
  seg(d) {
    if (d.id === 'unit' || d.id === 'dist') { db.settings[d.id] = d.v; save('settings'); } else ui[d.id] = d.v;
    render();
  },
  close: closeSheet,
  yes() { const f = onYes; onYes = null; closeSheet(); if (f) f(); },
  plate(d) { toast(`${C.MUSCLES[d.id]}: level ${C.levelInfo(stats().xp[d.id]).level}, ${d.share}% of your XP`); },

  /* training */
  start(d) { if (!db.active) { closeSheet(); begin(d.id); } },
  repeat(d) { if (!db.active) { closeSheet(); begin(d.id, true); } },
  preview(d) {
    const x = db.program.find(y => y.id === d.id);
    openSheet(`<h2>${esc(x.name)}</h2><p class="small hint num">${esc(doneLine(x))}</p><div class="stack">${planList(x)}</div>
      <button class="btn main" data-act="start" data-id="${esc(x.id)}">Start ${esc(x.name)}</button>${repeatOffer(x)}<button class="btn" data-act="openDay" data-id="${esc(x.id)}">Edit plan</button><button class="btn" data-act="close">Cancel</button>`);
  },
  updatePlan() {
    const o = ui.sub.offer, x = db.program.find(y => y.id === o.dayId);
    if (!x) return;
    const old = x.exercises;
    x.exercises = C.applyChanges(old, o.changes);
    if (x.exercises.length) delete x.cleared; else x.cleared = true;
    if (!save('program')) { x.exercises = old; return; }
    o.saved = x.name + ' plan updated.';
    render();
  },
  saveAsDay() {
    const w = db.history.find(x => x.id === ui.sub.id), n = { id: uid(), name: 'Day ' + (db.program.length + 1), exercises: w.exercises.map(C.planFrom) };
    db.program.push(n);
    if (!save('program')) { db.program.pop(); return; }
    /* Link the workout, so Train shows it as this day's last one. */
    saveHistory(db.history.map(x => (x.id === w.id ? { ...x, dayId: n.id, name: n.name } : x)));
    ui.sub.offer.saved = 'Saved as ' + n.name + '. You can rename it in Program.';
    render();
  },
  warm(d, el) { const { set } = spot(el); set.warmup = !set.warmup; redraw(); },
  tick(d, el) {
    const { row, entry, set } = spot(el);
    if (!set.done) {
      const bad = problem(entry.type, row);
      if (bad) { toast(bad.text); bad.input.focus(); return; }
    }
    set.done = !set.done;
    if (!ui.draft) {
      const a = db.active;
      if (set.done) {
        unlockSound();
        a.lastAt = Date.now();
        let best = stats().best[entry.exId];
        if (best) for (const x of a.exercises) if (x.exId === entry.exId)
          for (const y of x.sets) if (y !== set && C.counts(y)) best = C.raise(entry.type, y, best);
        const record = C.counts(set) && C.beats(entry.type, set, best), xp = C.setXp(entry.type, set);
        a.gain = set.warmup ? 'Warm-up done' : [`+${xp.main} ${C.MUSCLES[entry.primary]}`]
          .concat(entry.secondary.map(m => `+${xp.helper} ${C.MUSCLES[m]}`)).join(', ');
        const more = a.exercises.some(x => x.sets.some(y => !y.done));
        if (more && entry.rest > 0) a.restEnd = Date.now() + entry.rest * 1000; else delete a.restEnd;
        if (record) toast('New personal best: ' + setText(entry.type, set)); else if (!a.restEnd) toast(a.gain);
      } else delete a.restEnd;
    }
    touch();
    row.classList.toggle('done', set.done);
    el.setAttribute('aria-pressed', set.done);
    tick();
  },
  addSet(d) {
    const e = cur().exercises[d.e], l = e.sets[e.sets.length - 1];
    if (e.type === 'cardio') e.sets.push({ weight: null, reps: null, minutes: l ? l.minutes : e.targetReps || null, km: null, done: false, warmup: false });
    else e.sets.push({ weight: l ? l.weight : null, reps: l ? l.reps : e.targetReps || null, done: false, warmup: false });
    redraw();
  },
  dropSet(d) {
    const e = cur().exercises[d.e], drop = () => { e.sets.pop(); redraw(); };
    if (e.sets[e.sets.length - 1].done) ask('Remove a finished set?', 'The last set of ' + e.name + ' is ticked off.', 'Remove set', drop, true); else drop();
  },
  addEx() {
    pickExercise(ex => {
      cur().exercises.push(C.buildEntry(ex, defaults(ex), db.history));
      redraw();
      const all = document.querySelectorAll('.ex');
      all[all.length - 1].scrollIntoView({ block: 'center' });
    });
  },
  exMenu(d) {
    const i = +d.e, e = cur().exercises[i];
    openSheet(`<h2>${esc(e.name)}</h2>${ui.draft ? '' : `<button class="btn" data-act="openEx" data-id="${esc(e.exId)}">See progress</button>
      <label>Rest between sets today, seconds<input id="restIn" data-in="rest" data-e="${i}" inputmode="numeric" value="${e.rest}" maxlength="4"></label>`}
      ${i ? `<button class="btn" data-act="exUp" data-e="${i}">Move up</button>` : ''}<button class="btn bad" data-act="exDel" data-e="${i}">Remove from workout</button><button class="btn" data-act="close">Done</button>`);
  },
  exUp(d) { swapUp(cur().exercises, +d.e); closeSheet(); redraw(); },
  exDel(d) {
    const i = +d.e, e = cur().exercises[i], drop = () => { cur().exercises.splice(i, 1); closeSheet(); redraw(); };
    if (e.sets.some(s => s.done)) ask('Remove ' + e.name + '?', 'Its finished sets will be removed too.', 'Remove exercise', drop, true); else drop();
  },
  finish() {
    const sets = db.active.exercises.flatMap(e => e.sets), done = sets.filter(s => s.done).length, open = sets.length - done;
    if (!done) toast('Tick off at least one set first');
    else ask('Finish workout?', plural(done, 'set') + ' will be saved.' + (open ? ` ${plural(open, 'unticked set')} will be left out.` : ''), 'Finish workout', finishNow);
  },
  discard() { ask('Discard workout?', 'Nothing from this workout will be saved. This cannot be undone.', 'Discard workout', () => { db.active = null; save('active'); go('train'); }, true); },
  restMore() { if (db.active) { db.active.restEnd = Math.max(Date.now(), db.active.restEnd || 0) + 30000; save('active'); tick(); } },
  restSkip() { if (db.active) { delete db.active.restEnd; save('active'); tick(); } },

  /* program */
  openDay(d) { closeSheet(); go('program', { type: 'day', id: d.id }); },
  addDay() {
    const n = { id: uid(), name: 'Day ' + (db.program.length + 1), exercises: [] };
    db.program.push(n); save('program'); go('program', { type: 'day', id: n.id });
  },
  dayUp(d) { swapUp(db.program, +d.i); changed('program'); },
  delDay() {
    const x = day();
    ask('Delete ' + x.name + '?', 'Workouts you already logged are kept.', 'Delete day', () => { db.program = db.program.filter(y => y !== x); save('program'); go('program'); }, true);
  },
  template(d) {
    const t = C.TEMPLATES[d.i];
    onYes = () => {
      for (const [name, list] of t.days) db.program.push({ id: uid(), name, exercises: list.map(([n, sets, reps, rest]) => ({ exId: C.slug(n), sets, reps, rest })) });
      save('program'); go('program'); toast(t.name + ' added');
    };
    openSheet(`<h2>${t.name}</h2>${t.days.map(([n, l]) => `<div><h3>${n}</h3><p class="small dim">${l.map(x => `${x[0]} ${planText({ sets: x[1], reps: x[2] }, findEx(C.slug(x[0])))}`).join(', ')}</p></div>`).join('')}
      <button class="btn main" data-act="yes">${db.program.length ? 'Add these days to my program' : 'Use this template'}</button><button class="btn" data-act="close">Cancel</button>`);
  },
  addPlan() {
    pickExercise(ex => planSheet({ exId: ex.id, ...defaults(ex) }, null));
  },
  planUp(d) { swapUp(day().exercises, +d.i); changed('program'); },
  editPlan(d) { planSheet(day().exercises[d.i], +d.i); },
  savePlan(d) {
    const isNew = d.i === '', exId = isNew ? d.ex : day().exercises[d.i].exId, ex = findEx(exId);
    const [s, r, t] = ['#pSets', '#pReps', '#pRest'].map(q => C.parseNum($(q).value));
    if (!(s >= 1 && s <= 20) || s % 1) return toast('Sets must be a whole number from 1 to 20');
    if (!(r >= 1) || r % 1) return toast('Reps, seconds or minutes must be a whole number above 0');
    if (r > 1440 && ex && ex.type === 'cardio') return toast('Minutes can be at most 1440');
    if (t == null || !(t <= 3600) || t % 1) return toast('Rest must be 0 to 3600 whole seconds');
    const p = { exId, sets: s, reps: r, rest: t };
    if (isNew) { day().exercises.push(p); delete day().cleared; } else Object.assign(day().exercises[d.i], p);
    if (d.today && db.active && ex) {
      db.active.exercises.push(C.buildEntry(ex, p, db.history));
      if (db.active.planned) db.active.planned.push(exId); /* already in the plan, so not offered again later */
      save('active');
    }
    closeSheet(); changed('program');
    if (isNew) toast(d.today ? 'Added to your plan and this workout' : 'Added to your plan');
  },
  delPlan(d) {
    const x = day();
    x.exercises.splice(d.i, 1);
    if (!x.exercises.length) x.cleared = true; /* emptied on purpose, so do not fill it again */
    closeSheet(); changed('program');
  },

  /* exercises */
  pick(d) { const ex = findEx(d.id), f = onPick; onPick = null; closeSheet(); if (ex && f) f(ex); },
  newEx() {
    const name = $('#exSearch').value.trim(), group = $('#exGroup').value, muscles = C.STRENGTH;
    openSheet(`<h2>New exercise</h2><label>Name<input id="nName" maxlength="60" autocomplete="off" value="${esc(name)}"></label>
      <label>Tracked by<select id="nType" data-in="newType"><option value="weight">Weight and reps</option><option value="body">Reps, with optional added weight</option><option value="time">Seconds</option><option value="cardio" ${group === 'cardio' ? 'selected' : ''}>Cardio: minutes, with optional distance</option></select></label>
      <label id="nMainRow" ${group === 'cardio' ? 'hidden' : ''}>Main muscle<select id="nMain">${muscles.map(m => `<option value="${m}" ${m === group ? 'selected' : ''}>${C.MUSCLES[m]}</option>`).join('')}</select></label>
      <p class="small dim">Helper muscles (optional)</p><div class="checks">${muscles.map(m => `<label><input type="checkbox" name="nSec" value="${m}">${C.MUSCLES[m]}</label>`).join('')}</div>
      <button class="btn main" data-act="saveEx">Create exercise</button><button class="btn" data-act="close">Cancel</button>`);
  },
  saveEx() {
    const name = $('#nName').value.trim(), type = $('#nType').value, primary = type === 'cardio' ? 'cardio' : $('#nMain').value;
    if (!name) return toast('Give the exercise a name');
    if (allEx().some(e => e.name.toLowerCase() === name.toLowerCase())) return toast('You already have an exercise with that name');
    const secondary = [...document.querySelectorAll('[name=nSec]:checked')].map(x => x.value).filter(m => m !== primary);
    const ex = { id: 'c-' + uid(), name, type, primary, secondary };
    db.custom.push(ex);
    if (!save('custom')) { db.custom.pop(); return; }
    ACT.pick({ id: ex.id });
  },
  openEx(d) { closeSheet(); go(ui.tab, { type: 'exercise', id: d.id }); },

  /* history */
  openWorkout(d) { go('history', { type: 'workout', id: d.id }); },
  editWorkout(d) { ui.draft = clone(db.history.find(w => w.id === d.id)); ui.dirty = false; go('history', { type: 'edit', id: d.id }); },
  cancelEdit() {
    const id = ui.sub.id, back = () => go('history', { type: 'workout', id });
    if (ui.dirty) ask('Discard your changes?', 'The workout will stay as it was.', 'Discard changes', back, true); else back();
  },
  saveEdit() {
    const w = clone(ui.draft), open = w.exercises.flatMap(e => e.sets).filter(s => !s.done).length;
    keepDone(w);
    if (!w.exercises.length) return toast('Keep at least one ticked set, or delete the workout instead', 4000);
    const apply = () => {
      if (!saveHistory(db.history.map(x => (x.id === w.id ? w : x)))) return;
      fillDays();
      go('history', { type: 'workout', id: w.id }); toast('Changes saved');
    };
    if (open) ask('Save changes?', plural(open, 'unticked set') + ' will be left out.', 'Save changes', apply); else apply();
  },
  delWorkout(d) {
    ask('Delete this workout?', 'Its sets and XP will be removed. This cannot be undone.', 'Delete workout', () => {
      if (saveHistory(db.history.filter(w => w.id !== d.id))) { go('history'); toast('Workout deleted'); }
    }, true);
  },

  /* data */
  settings() { go('hero', { type: 'settings' }); },
  async backup() {
    const data = { app: 'iron-ledger', version: 1, exported: new Date().toISOString(), history: db.history, program: db.program, custom: db.custom, settings: db.settings };
    if (await giveFile('iron-ledger-' + stamp() + '.json', JSON.stringify(data), 'application/json')) {
      db.settings.lastBackup = Date.now(); save('settings'); render(); toast('Backup created');
    }
  },
  async csv() {
    const q = v => '"' + String(v).replace(/"/g, '""') + '"';
    const rows = [['Date', 'Workout', 'Exercise', 'Main muscle', 'Set type', 'Weight (' + unit() + ')', 'Reps', 'Seconds', 'Minutes', 'Distance (' + distUnit() + ')']];
    for (const w of db.history.slice().sort((a, b) => a.start - b.start)) for (const e of w.exercises) for (const s of e.sets) if (s.done)
      rows.push([stamp(w.start), w.name, e.name, C.MUSCLES[e.primary], s.warmup ? 'Warm-up' : 'Working', show(s.weight), e.type === 'time' || s.reps == null ? '' : s.reps, e.type === 'time' ? s.reps : '', s.minutes == null ? '' : round(s.minutes), showKm(s.km)]);
    if (await giveFile('iron-ledger-' + stamp() + '.csv', '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv')) toast('Spreadsheet created');
  },
  restore() {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json'; inp.style.display = 'none';
    document.body.append(inp);
    inp.addEventListener('cancel', () => inp.remove());
    inp.addEventListener('change', async () => {
      const f = inp.files[0];
      inp.remove();
      if (f) restoreText(await f.text().catch(() => ''));
    });
    inp.click();
  }
};

function restoreText(text) {
  let data = null;
  try { data = C.cleanBackup(JSON.parse(text)); } catch (e) { /* handled below */ }
  if (!data) return toast('That file is not a readable Iron Ledger backup. Nothing was changed.', 5000);
  ask('Restore this backup?', `It holds ${plural(data.history.length, 'workout')}. It will replace the ${plural(db.history.length, 'workout')} and the program on this phone.`, 'Replace my data', () => {
    const keys = ['history', 'program', 'custom', 'settings'], old = {};
    keys.forEach(k => { old[k] = db[k]; db[k] = data[k]; });
    cached = null;
    if (!keys.every(save)) { keys.forEach(k => { db[k] = old[k]; }); keys.forEach(save); render(); return; }
    loadTrouble = false;
    fillDays();
    go('hero'); toast('Backup restored');
  }, true);
}
function stamp(t) {
  const d = new Date(t || Date.now());
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
async function giveFile(name, text, type) {
  const file = new File([text], name, { type });
  if (isIOS && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'), url = URL.createObjectURL(file);
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

/* ---------- events ---------- */
function typed(el) {
  const { row, entry, set, e, s } = spot(el), f = el.dataset.in, old = set[f];
  set[f] = fieldRead(f, el.value).v;
  /* A ticked set must stay valid. */
  if (set.done && problem(entry.type, row)) {
    set.done = false;
    row.classList.remove('done');
    row.querySelector('.tick').setAttribute('aria-pressed', 'false');
  }
  /* A new weight carries down to the later sets that still had the same one. */
  if (f === 'weight' && !set.warmup && !ui.draft) for (let i = s + 1; i < entry.sets.length; i++) {
    const t = entry.sets[i];
    if (t.done || t.warmup || t.weight !== old) break;
    t.weight = set.weight;
    $(`#weight-${e}-${i}`).value = el.value;
  }
  touch();
}
const IN = {
  weight: typed, reps: typed, minutes: typed, km: typed,
  newType(el) { $('#nMainRow').hidden = el.value === 'cardio'; },
  dayName(el) { day().name = el.value.trim() || 'Day'; save('program'); },
  goal(el) { db.settings.goal = +el.value; save('settings'); },
  search() { $('#exList').innerHTML = exList($('#exSearch').value, $('#exGroup').value); },
  rest(el) {
    const v = C.parseNum(el.value);
    if (v != null && v <= 3600 && v % 1 === 0) { cur().exercises[el.dataset.e].rest = v; touch(); }
  }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el) ACT[el.dataset.act](el.dataset, el);
});
document.addEventListener('input', e => { const f = IN[e.target.dataset.in]; if (f) f(e.target); });
/* Changing a date keeps the workout's length. The screen is not redrawn, which would close the phone's date picker. */
document.addEventListener('change', e => {
  if (e.target.id === 'dayPick' && ui.draft) {
    const d = db.program.find(x => x.id === e.target.value);
    ui.draft.dayId = d ? d.id : null;
    if (d) ui.draft.name = d.name;
    touch();
  }
  if (e.target.id !== 'when') return;
  const w = cur(), now = ui.draft ? w.start : w.logFor || w.start, t = new Date(e.target.value).getTime();
  if (!(t >= new Date(2000, 0, 1).getTime()) || t > Date.now()) {
    toast(t > Date.now() ? 'Choose a date and time that has already passed' : 'Choose a valid date and time', 4000);
    e.target.value = localTime(now);
    return;
  }
  if (localTime(t) === localTime(now)) return;
  if (ui.draft) { w.end += t - w.start; w.start = t; } else w.logFor = t;
  touch(); tick();
});
/* iOS can leave the page shifted up after its keyboard closes. */
document.addEventListener('focusout', () => setTimeout(() => {
  if (!document.activeElement || !document.activeElement.matches('input, select')) scrollTo(0, 0);
}, 100));
document.addEventListener('focusin', e => {
  if (e.target.matches('.set input')) setTimeout(() => e.target.setSelectionRange(0, 9), 0);
});
document.addEventListener('pointerdown', scrub);
document.addEventListener('pointermove', scrub);

/* ---------- messages, rest timer, sound, screen ---------- */
let toastTimer;
function toast(msg, ms) {
  (sheet.open ? sheet : document.body).append(toastEl); /* an open sheet would cover it */
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), ms || 2600);
}

let audio = null, wasResting = false, restKey = '';
function unlockSound() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; /* do not pause the user's music */
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch (e) { audio = null; }
}
function beep() {
  if (!audio || audio.state !== 'running') return;
  for (const at of [0, 0.22]) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t + 0.2);
  }
}
/* Works from clock time, so the timer is still right after the phone was locked. */
function tick() {
  const a = db.active, box = $('#rest'), el = $('#elapsed');
  if (el && a) el.textContent = a.logFor ? 'Logging for ' + when(a.logFor) : plural(Math.floor((Date.now() - a.start) / 6e4), 'minute') + ' so far';
  const left = a && a.restEnd ? Math.ceil((a.restEnd - Date.now()) / 1000) : null;
  const visible = left != null && left > -90;
  box.hidden = !visible;
  if (!visible) { wasResting = false; restKey = ''; return; }
  const over = left <= 0, key = over + '|' + a.gain;
  if (over && wasResting) beep();
  wasResting = !over;
  if (key !== restKey) {
    restKey = key;
    box.classList.toggle('over', over);
    box.innerHTML = `<span class="clock" role="timer"></span><span class="grow">${over ? 'Rest is over' : esc(a.gain || 'Rest')}</span>
      <button class="btn" data-act="restMore" aria-label="Add 30 seconds">+30</button><button class="btn" data-act="restSkip">${over ? 'Close' : 'Skip'}</button>`;
  }
  box.firstElementChild.textContent = over ? 'Go' : clock(left);
}

let lock = null, locking = false;
async function wake() {
  const want = () => !!db.active && !document.hidden;
  if (!want() && lock) { lock.release().catch(() => {}); lock = null; }
  if (!want() || lock || locking || !navigator.wakeLock) return;
  locking = true;
  try {
    const l = await navigator.wakeLock.request('screen');
    l.addEventListener('release', () => { if (lock === l) lock = null; });
    lock = l;
  } catch (e) { /* low power mode or unsupported: the screen dims as usual */ }
  locking = false;
  if (lock && !want()) { lock.release().catch(() => {}); lock = null; }
}
document.addEventListener('visibilitychange', () => { tick(); wake(); });

document.documentElement.classList.toggle('installed', standalone);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
fillDays(); /* also repairs days logged with earlier versions */
render();
setInterval(tick, 500);
})();
