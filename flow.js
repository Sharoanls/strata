// What is open right now, and everything the buttons do.
import * as S from './store.js';
import { exercise, kindOf, lastSets, COLS, setCount } from './body.js';
const { today, shift, day, edit, cfg, uid, cl, bump, active, setActive, total } = S;

export const flow = { sheet: null, ask: null, quick: false, toast: null, zone: null, log: null, lift: null, view: today() };
export const stage = { s: null };                                   // the 3D stage, once it has loaded

/* ---- messages in the island, with undo ---- */
let tt;
export function say(text, { icon, undo } = {}) { flow.toast = { text, icon, undo }; clearTimeout(tt); tt = setTimeout(() => { flow.toast = null; bump(); }, undo ? 6000 : 2600); bump(); }
export function undoNow() { const f = flow.toast?.undo; flow.toast = null; clearTimeout(tt); f?.(); bump(); }

/* ---- sheets, tabs, muscles ---- */
export const openSheet = (name, props) => { flow.sheet = { ...props, name }; flow.ask = null; flow.quick = false; bump(); };
export const closeSheet = () => { flow.sheet = null; bump(); };
export const goTab = tab => { flow.quick = false; flow.lift = null; flow.ask = null; flow.sheet = null; if (tab !== 'body') pickZone(null); flow.view = today(); S.setUi({ tab }); scrollTo(0, 0); };
export function pickZone(z) { if (z === flow.zone) return; flow.lift = null; flow.zone = z; flow.log = null; const s = stage.s; if (s?.ready) z ? s.focus(z) : s.unfocus(); if (z && S.ui.tab !== 'body') S.setUi({ tab: 'body' }); flow.sheet = null; bump(); }
/** opens the set logger inside the muscle panel, for one exercise or the usual one */
export const openLog = n => { flow.log = n || true; bump(); };
export const closeLog = () => { flow.log = null; bump(); };
/** the live figure showing only one exercise, until you close it */
export const showLift = n => { if (flow.zone) pickZone(null); flow.sheet = null; flow.quick = false; flow.ask = null; flow.lift = n; S.setUi({ tab: 'body', ...(['wire', 'xray'].includes(S.ui.mode) ? { mode: 'status' } : null) }); scrollTo(0, 0); stage.s?.turn('reset'); bump(); };
export const hideLift = () => { flow.lift = null; bump(); };
export const setView = k => { flow.view = k > today() ? today() : k; bump(); };

/* ---- the daily questions ---- */
export const steps = p => p === 'am' ? ['water', 'plan', 'gym', 'body'] : ['water', 'gym', 'left', 'mood'].filter(s => s !== 'left' || day(today()).plan.some(x => !x.ok)).filter(s => s !== 'gym' || !['yes', 'rest', 'no'].includes(day(today()).gym));
export const pending = () => !day(today())['done_' + S.part()];
export function openAsk(p, list, k = today()) { list ??= steps(p); if (!list.length) list = ['mood']; flow.sheet = null; flow.quick = false; flow.ask = { p, list, i: 0, k }; bump(); }
export function nextAsk() { const a = flow.ask; if (!a) return; if (a.i + 1 < a.list.length) { flow.ask = { ...a, i: a.i + 1 }; return bump(); } flow.ask = null; if (a.p) { edit(today(), d => { d['done_' + a.p] = Date.now(); }); say(a.p === 'am' ? 'You’re set for today' : 'Day saved', { icon: 'check' }); } else bump(); }
export const backAsk = () => { if (flow.ask?.i) { flow.ask = { ...flow.ask, i: flow.ask.i - 1 }; bump(); } };
export const stopAsk = () => { flow.ask = null; flow.quick = false; bump(); };
let asked = '', since = 0;
export const arrive = () => { since = Date.now(); };                // the app just opened: let the figure finish appearing first
const appearing = () => stage.s ? stage.s.scanning : Date.now() - since < 6000;
export function autoAsk() {                                          // once per morning and once per evening
  if (S.ui.tab === 'crew' || S.ui.tab === 'body' && appearing()) return; // signing up or taking a photo is no time for questions
  if (!S.ready() || !flow.in || flow.ask || flow.quick || flow.sheet || flow.zone || active() || !pending()) return; const id = today() + S.part(); if (asked === id) return;
  const f = document.activeElement; if (f && /INPUT|TEXTAREA|SELECT/.test(f.tagName)) return; asked = id; flow.view = today(); openAsk(S.part());
}

/* ---- water ---- */
export const DRINKS = { water: ['Water', 0, 0], soda: ['Soda water', 21, 2], ors: ['Electrolyte drink', 173, 78] }; // sodium and potassium, mg per 100 ml
export function drink(ml, y = 'water', k = flow.view) {
  const before = total(k), id = uid(), [, na, po] = DRINKS[y], goal = cfg().goal; edit(k, d => d.water.push({ id, t: Date.now(), ml, ...(y === 'water' ? null : { y, na: Math.round(na * ml / 100), k: Math.round(po * ml / 100) }) }));
  say(before < goal && before + ml >= goal ? 'Water goal reached' : `Added ${ml} ml`, { icon: 'drop', undo: () => edit(k, d => { d.water = d.water.filter(w => w.id !== id); }) });
}
export const setWater = (ml, k) => { const x = ml - total(k); if (x) edit(k, d => d.water.push({ id: uid(), t: Date.now(), ml: x })); };
export const undrink = (id, k = flow.view) => { const w = day(k).water.find(w => w.id === id); if (!w) return; edit(k, d => { d.water = d.water.filter(x => x.id !== id); }); say(`Removed ${w.ml} ml`, { icon: 'undo', undo: () => edit(k, d => d.water.push(w)) }); };

/* ---- plan ---- */
export function movePlan(id, k) { const p = day(k).plan.find(p => p.id === id); if (!p) return; edit(k, d => { d.plan = d.plan.filter(q => q.id !== id); }); edit(shift(k, 1), d => d.plan.push({ ...p, ok: false })); }
export const tickPlan = (id, k = flow.view) => edit(k, d => { const p = d.plan.find(p => p.id === id); if (p) p.ok = !p.ok; });

/* ---- workouts ---- */
export const newEx = n => { const k = kindOf(n), p = lastSets(n); return { n, k, sets: Array.from({ length: k === 't' ? 1 : p?.length || 3 }, () => ({ a: '', b: '', r: '', ok: false })) }; };
export function startWorkout(name, ex) { if (active()) { say('Finish the current workout first'); return goTab('train'); } const now = Date.now(), k = today(); setActive({ id: 'w' + now, name, date: k, start: now, ex: ex.map(newEx) }); edit(k, d => { d.gym = 'yes'; }); goTab('train'); }
export const editActive = f => { const a = cl(active()); f(a); setActive(a); };
/** what an empty box stands for: the set above it, or the same set last time */
export const ghost = (a, i, j, f) => { for (let x = j - 1; x >= 0; x--) if (a.ex[i].sets[x][f] !== '' && a.ex[i].sets[x][f] != null) return a.ex[i].sets[x][f]; const p = lastSets(a.ex[i].n, a.id); return (p?.[j] || p?.at(-1))?.[f] ?? ''; };
export function tickSet(i, j) {
  const a = cl(active()), x = a.ex[i], s = x.sets[j]; if (s.ok) { s.ok = false; return setActive(a); }
  for (const f of ['a', 'b']) if (s[f] === '') s[f] = ghost(a, i, j, f); if (x.k === 'b' && s.a === '') s.a = 0; if (x.k === 't' && s.b === '') s.b = 0;
  const need = x.k === 's' ? ['a', 'b'] : x.k === 'b' ? ['b'] : ['a'], miss = need.find(f => !(+s[f] > 0) && !(x.k === 's' && f === 'a' && s.a !== '' && +s.a === 0));
  if (miss) { document.getElementById(`${miss}${i}-${j}`)?.focus(); return say('Fill in ' + COLS[x.k][miss === 'a' ? 0 : 1].toLowerCase() + ' first'); }
  s.a = +s.a || 0; s.b = +s.b || 0; if (s.r === '') delete s.r; else s.r = +s.r; s.ok = true; s.t = Date.now(); setActive(a); ripple(x.n); if (x.k !== 't') S.setRest({ until: Date.now() + cfg().rest * 1e3 });
}
export function finishWorkout() {
  const a = cl(active()); a.ex = a.ex.map(x => ({ ...x, sets: x.sets.filter(s => s.ok) })).filter(x => x.sets.length); if (!a.ex.length) return say('Tick at least one set first');
  const last = Math.max(...a.ex.flatMap(x => x.sets.map(s => s.t || 0))); a.end = Date.now() - last > 18e5 ? last : Date.now(); delete a.u; S.saveWorkout(a); setActive(null); S.setRest(null); edit(a.date, d => { d.gym = 'yes'; }); openSheet('workout', { id: a.id, done: true });
}
export function discardWorkout() { const a = active(); setActive(null); S.setRest(null); say('Workout discarded', { icon: 'bin', undo: () => setActive(cl(a)) }); }
export function removeWorkout(id) { const w = S.workout(id); if (!w) return; if (w.sample) return say('Sample workouts go when you clear the sample data'); S.dropWorkout(id); closeSheet(); say('Workout deleted', { icon: 'bin', undo: () => S.saveWorkout(cl(w)) }); }

/** one set logged from the figure: joins the running workout, or today's quick log */
export function logSet(n, a, b, r) {
  const k = kindOf(n), t = Date.now(), set = { a: +a || 0, b: +b || 0, ok: true, t, ...(r ? { r } : null) }, T = today();
  const add = w => { let e = w.ex.find(e => e.n === n); if (!e) w.ex.push(e = { n, k, sets: [] }); const open = e.sets.findIndex(s => !s.ok); open >= 0 ? e.sets[open] = set : e.sets.push(set); };
  let back; const run = active();
  if (run) { const old = cl(run); editActive(add); back = () => setActive(old); }
  else { const id = 'q' + T, was = S.workout(id), w = was ? cl(was) : { id, name: 'Quick log', date: T, start: t, ex: [] }; delete w.u; add(w); w.end = t; S.saveWorkout(w); back = () => was ? S.saveWorkout(cl(was)) : S.dropWorkout(id); }
  if (!day(T).gym || day(T).gym === 'later') edit(T, d => { d.gym = 'yes'; });
  ripple(n); say('Set saved', { icon: 'check', undo: back });
}
export function ripple(n) { const s = stage.s; if (!s?.ready) return; for (const [z, f] of Object.entries(exercise(n).m)) if (f === 1) s.pulse(z); }
/** the running workout in one line: the exercise you are on, which set of how many, and what to lift */
export function running() {
  const a = active(); if (!a) return null; const out = { name: a.name, start: a.start, sets: setCount(a) }, open = a.ex.map((x, i) => ({ x, i, j: x.sets.findIndex(s => !s.ok), t: Math.max(0, ...x.sets.map(s => s.ok ? s.t || 0 : 0)) })).filter(e => e.j >= 0); out.total = a.ex.reduce((n, x) => n + x.sets.length, 0);
  const cur = open.sort((p, q) => q.t - p.t || p.i - q.i)[0]; if (!cur) return out; const { x, i, j } = cur, g = f => { const v = x.sets[j][f]; return v !== '' && v != null ? +v : +ghost(a, i, j, f) || 0; }, A = g('a'), B = g('b');
  return { ...out, ex: x.n, set: x.sets.filter(s => s.ok).length + 1, of: x.sets.length, i, j, aim: x.k === 's' ? A && B ? `${A} kg × ${B}` : '' : x.k === 'b' ? B ? `${B} reps` : '' : x.k === 'h' && A ? `${A} s` : '' };
}

/* ---- files ---- */
export async function saveFile(name, text) {
  if (S.droid) return S.droid.save(name, text) ? 'Saved in Downloads' : null;
  try { const d = await window.claude?.use?.('downloads'); if (d) { await d.save({ filename: name, data: text }); return 'Backup saved'; } } catch { return null; }
  if (window.claude) return null;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'Backup saved';
}
let ac; export function beep() { if (!cfg().sound) return; try { ac ??= new AudioContext(); for (const t of [0, .18]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = t ? 988 : 740; g.gain.setValueAtTime(.18, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + t + .16); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .17); } } catch { /* no sound */ } }
/** a Google Calendar event that repeats every morning, since a web page can't wake the phone by itself */
export const morningLink = () => { const k = shift(keyNow(), 1).replace(/-/g, ''), [h, m] = cfg().am.split(':').map(Number), t = x => S.pad((x / 60 | 0) % 24) + S.pad(x % 60) + '00', s = h * 60 + m; return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Morning check-in: water, schedule, gym') + '&recur=RRULE:FREQ=DAILY&dates=' + k + 'T' + t(s) + '/' + k + 'T' + t(s + 5) + '&details=' + encodeURIComponent('Open Strata and answer today’s questions.' + (window.WL_URL ? ' ' + window.WL_URL : '')); };
const keyNow = () => S.keyOf(new Date());
