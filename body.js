// What the log means for the body: muscles, recovery, load, readiness, strength.
// Every score here is a plain estimate from logged numbers, not a medical measurement.
import { cached, cfg, clamp, day, gap, shift, today, workouts, active, lastOf, stampOf, dateOf, fitLog, LIFT } from './store.js';

import { DATA, SHARE } from './exercises.js';

export const HOUR = 36e5;
/* zone: [name, anatomical name, base recovery window in hours, sets that make a hard session, sentence form] */
export const MUSCLES = {
  chest: ['Chest', 'Pectoralis major', 60, 10], fdelt: ['Front delts', 'Anterior deltoid', 48, 8], sdelt: ['Side delts', 'Lateral deltoid', 48, 8], rdelt: ['Rear delts', 'Posterior deltoid', 48, 8],
  biceps: ['Biceps', 'Biceps brachii', 48, 8], triceps: ['Triceps', 'Triceps brachii', 48, 8], forearms: ['Forearms', 'Wrist flexors and extensors', 48, 8],
  abs: ['Abs', 'Rectus abdominis', 48, 8], obliques: ['Obliques', 'External obliques', 48, 8],
  traps: ['Traps', 'Trapezius', 48, 8], lats: ['Lats', 'Latissimus dorsi', 60, 10], midback: ['Mid back', 'Rhomboids and middle traps', 60, 10], lowback: ['Lower back', 'Erector spinae', 72, 6],
  glutes: ['Glutes', 'Gluteus maximus', 72, 10], quads: ['Quads', 'Quadriceps', 72, 10], hams: ['Hamstrings', 'Biceps femoris group', 72, 8], calves: ['Calves', 'Gastrocnemius and soleus', 48, 8]
};
export const ZONES = Object.keys(MUSCLES);
export const nameOf = z => MUSCLES[z]?.[0] || z;
export const JOINTS = { S: 'Shoulders', E: 'Elbows', W: 'Wrists', B: 'Lower back', K: 'Knees', A: 'Ankles' };

/* the library lives in exercises.js: 1 = main muscle, .5 = helps, .25 = helps a little */
export const EXERCISES = Object.entries(DATA).flatMap(([g, t]) => t.split('\n').map(l => { const [n, k, m, j] = l.split('|'); return { g, n, k, m: Object.fromEntries(m.split(' ').filter(Boolean).map(x => { const [z, f] = x.split(':'); return [z, +(f || 1)]; })), j: j || '' }; }));
const BY = Object.fromEntries(EXERCISES.map(e => [e.n, e]));
export const GROUPS = [...new Set(EXERCISES.map(e => e.g))];
export function exercise(n) {
  const own = cfg().customM?.[n]; if (BY[n]) return own ? { ...BY[n], m: own } : BY[n]; const c = cfg().custom?.[n], m = own || {};
  return { g: 'Yours', n, k: c || workouts().flatMap(w => w.ex).find(e => e.n === n)?.k || 's', m, j: '' };
}
export const kindOf = n => exercise(n).k;
export const COLS = { s: ['kg', 'Reps'], b: ['+ kg', 'Reps'], t: ['Min', 'km'], h: ['Sec', ''] };
const library = () => cached('lib', () => EXERCISES.map(e => exercise(e.n)).concat(Object.keys(cfg().custom || {}).filter(n => !BY[n]).map(exercise)));
/** exercises where this muscle does the main work, and those that train it on the way */
const wide = e => Object.values(e.m).filter(f => f === 1).length; // the lifts that aim at one muscle come first
export const forZone = z => library().filter(e => e.m[z] === 1).sort((a, b) => wide(a) - wide(b));
export const alsoFor = z => library().filter(e => e.m[z] < 1 && e.k !== 't').sort((a, b) => b.m[z] - a.m[z]);
export const mains = n => Object.entries(exercise(n).m).filter(([, f]) => f === 1).map(([z]) => z);
export const helpers = n => Object.entries(exercise(n).m).filter(([, f]) => f < 1).sort((a, b) => b[1] - a[1]).map(([z]) => z);

/* ---- one set ---- */
const effort = r => r ? clamp(.5 + (r - 5) * .12, .4, 1.1) : .86;                                     // how much a set counts, from how hard it felt
export const bodyweight = () => lastOf('weight')?.v || 70;
export const tonnage = (n, k, s) => k === 's' ? s.a * s.b : k === 'b' ? (bodyweight() * (SHARE[n] ?? 1) + (+s.a || 0)) * s.b : 0;
/** estimated one-rep max (Epley), counting reps left in the tank when effort was logged */
export function oneRep(s) { const reps = Math.min(15, (+s.b || 0) + (s.r ? Math.max(0, 10 - s.r) : 0)); return !s.a || !s.b ? 0 : reps <= 1 ? +s.a : s.a * (1 + reps / 30); }
export const topScore = (s, k) => k === 's' ? oneRep(s) : k === 'b' ? +s.b || 0 : +s.a || 0;
export const bestOf = e => Math.max(0, ...e.sets.filter(s => s.ok).map(s => topScore(s, e.k)));
export const setText = (s, k) => k === 's' ? `${s.a || 0} kg × ${s.b || 0}` : k === 'b' ? (+s.a ? `+${s.a} kg × ${s.b || 0}` : `${s.b || 0} reps`) : k === 't' ? `${s.a || 0} min` + (+s.b ? `, ${s.b} km` : '') : `${s.a || 0} s`;
export const setCount = w => w.ex.reduce((t, e) => t + e.sets.filter(s => s.ok).length, 0);
export const volume = w => w.ex.reduce((t, e) => t + e.sets.filter(s => s.ok).reduce((x, s) => x + tonnage(e.n, e.k, s), 0), 0);
export const lastSets = (n, not) => { for (const w of workouts()) if (w.id !== not) { const e = w.ex.find(e => e.n === n); if (e?.sets.some(s => s.ok)) return e.sets.filter(s => s.ok); } return null; };
export const tons = kg => kg >= 1000 ? (kg / 1000).toFixed(1) + ' t' : Math.round(kg) + ' kg';

/** what a few sets would cost: the share of one hard session each muscle would use up, and one number for the whole body */
export function strain(n, sets = 3, r = 8) {
  const { m, k } = exercise(n), q = k === 't' ? 0 : effort(r) * sets, by = Object.entries(m).map(([z, f]) => ({ z, add: q * f / MUSCLES[z][3] })).sort((a, b) => b.add - a.add);
  return { by, score: Math.round(100 * (1 - Math.exp(-strain.cost(by) / 1.15))) };
}
/** big muscles and slow ones to recover count for more */
strain.cost = by => by.reduce((t, { z, add }) => t + add * MUSCLES[z][2] / 60 * MUSCLES[z][3] / 8, 0);
export const strainWord = s => s < 30 ? ['Easy to recover from', ''] : s < 55 ? ['Moderate', ''] : s < 75 ? ['Tiring', 'warn'] : ['Very tiring', 'high'];

/* ---- sleep ---- */
export const nightNeed = () => cfg().sleepNeed;
export function sleepScore(d) {
  if (d?.sleep == null) return null;
  const dur = clamp(d.sleep / nightNeed(), 0, 1) * 100, bits = [];
  if (d.rem != null && d.deep != null && d.sleep > 0) { const t = d.sleep * 60; bits.push(clamp((d.deep / t) / .18, 0, 1) * 50 + clamp((d.rem / t) / .22, 0, 1) * 50); }
  if (d.sq) bits.push([20, 45, 65, 85, 100][d.sq - 1]);
  if (d.awk != null) bits.push(clamp(100 - d.awk * 14, 20, 100));
  const q = bits.length ? bits.reduce((a, b) => a + b) / bits.length : null;
  return Math.round(q == null ? dur : dur * .65 + q * .35);
}
export function sleepDebt(n = 7) { let debt = 0, known = 0; for (let i = n - 1; i >= 0; i--) { const s = day(shift(today(), -i)).sleep; if (s == null) continue; known++; debt = Math.max(0, debt + nightNeed() - s); } return { hours: debt, nights: known }; }

/* ---- muscles ---- */
export function muscleState(now = Date.now()) {
  return cached('mus' + (now / 6e5 | 0), () => {
    const T = today(), out = {};
    for (const z of ZONES) out[z] = { z, sets: 0, tons: 0, last: 0, ready: 0, fatigue: 0, today: false, days: {}, best: null, sessions: 0, main: 0, help: 0, by: [], due: 0 };
    const nights = Array.from({ length: 5 }, (_, i) => sleepScore(day(shift(T, -i)))).filter(x => x != null);
    const slept = nights.length ? nights.slice(0, 3).reduce((a, b) => a + b) / Math.min(3, nights.length) : 80;
    const slow = clamp(1 + (80 - slept) / 100 * .6, .92, 1.25);                                         // short nights stretch recovery
    const a = active(), list = a ? [a, ...workouts()] : workouts();
    for (const w of list) {
      const end = w.end || Math.max(w.start, ...w.ex.flatMap(e => e.sets.map(s => s.t || 0))), age = (now - end) / HOUR; const per = {};
      for (const e of w.ex) {
        const m = exercise(e.n).m;
        for (const s of e.sets) if (s.ok) for (const z in m) {
          const p = per[z] ??= { n: 0, eff: 0, tons: 0, main: 0, by: new Set() }, f = m[z]; if (f < 1) p.by.add(e.n); p.n += f; if (f === 1) p.main++; p.eff += effort(s.r) * f; p.tons += tonnage(e.n, e.k, s) * f;
          if (f === 1 && (e.k === 's' || e.k === 'b')) { const v = topScore(s, e.k), b = out[z].best; if (v && (!b || (e.k === 's') > (b.k === 's') || (b.k === e.k && v > b.v))) out[z].best = { n: e.n, k: e.k, v, s, date: w.date }; }
        }
      }
      for (const z in per) {
        const o = out[z], p = per[z], [, , base, cap] = MUSCLES[z]; if (age < 168 && p.by.size) for (const n of p.by) if (!o.by.includes(n)) o.by.push(n);
        if (!p.main && p.n >= .5) o.help = Math.max(o.help, end); if (p.main) o.main = Math.max(o.main, end);
        if (!p.main && p.n < 1) { // one set of helping is noted, but asks for no recovery
          if (age < 168) { o.sets += p.n; o.tons += p.tons; o.days[w.date] = (o.days[w.date] || 0) + p.n; } continue; }
        const hard = p.eff / cap, span = clamp(base * (.72 + .4 * hard) * slow, 36, 96), done = clamp(age / span, 0, 1);
        o.sessions++; if (end > o.last) { o.last = end; o.lastDate = w.date; }
        if (gap(w.date, T) < 14) o.days[w.date] = (o.days[w.date] || 0) + p.n;
        if (age < 168) { o.sets += p.n; o.tons += p.tons; }
        if (done < 1) { o.fatigue += hard * Math.pow(1 - done, 1.15); o.ready = Math.max(o.ready, end + span * HOUR); if (!o.span || end >= o.from) { o.span = span; o.from = end; } if (p.main) o.due = Math.max(o.due, end + span * HOUR); }
        if (w.date === T && p.main) o.today = true;
      }
    }
    const pain = painNow(), d = day(T);
    for (const z of ZONES) {
      const o = out[z], sore = d.sore?.[z] || 0; o.sore = sore; o.raw = o.fatigue; o.fatigue = clamp(Math.max(o.fatigue, sore * .3), 0, 1.4);
      o.hours = o.last ? (now - o.last) / HOUR : null; o.pain = Object.entries(pain).filter(([j]) => forZone(z).some(e => e.j.includes(j))).map(([j, v]) => ({ j, v }));
      o.state = o.raw > 1.02 || o.sets > 24 || sore >= 3 ? 'strain' : o.today ? 'today' : o.due > now || sore === 2 ? 'recovering' : o.help > o.main && now - o.help < 168 * HOUR ? 'helped' : o.hours != null && o.hours < 168 ? 'trained' : 'none';
    }
    return out;
  });
}
export const STATES = {
  today: ['Trained', 'Trained today'], helped: ['Assisted', 'Worked as a helper in other lifts'], trained: ['Trained', 'Recovered and ready to go again'], recovering: ['Recovering', 'Not ready for heavy work yet'], strain: ['Fatigued', 'More work than it has recovered from'], none: ['Untrained', 'No sessions in the last 7 days']
};

/* ---- pain: the latest check-in from the last three days counts ---- */
export function painNow() {
  return cached('pain', () => { const o = {}; for (let i = 0; i < 3; i++) for (const [j, v] of Object.entries(day(shift(today(), -i)).pain || {})) if (!(j in o)) o[j] = v; for (const j in o) if (!o[j]) delete o[j]; return o; });
}
/** exercises for a zone, split by whether they load a joint that hurts */
export function picks(z) {
  const p = painNow(), ok = [], avoid = [];
  for (const e of forZone(z)) { const hit = [...e.j].filter(j => p[j]).sort((a, b) => p[b] - p[a])[0]; hit ? avoid.push({ ...e, hit, v: p[hit] }) : ok.push(e); }
  return { ok, avoid };
}

/* ---- load ---- */
const rpeOf = w => { const r = w.ex.flatMap(e => e.sets.filter(s => s.ok && s.r).map(s => s.r)); return r.length ? r.reduce((a, b) => a + b) / r.length : 7.5; };
export const minutes = w => w.end && w.end > w.start ? clamp((w.end - w.start) / 6e4, 1, 240) : setCount(w) * 3;
export const cardioMin = k => cached('cm' + k, () => workouts().filter(w => w.date === k).flatMap(w => w.ex).filter(e => e.k === 't').reduce((t, e) => t + e.sets.filter(s => s.ok).reduce((x, s) => x + (+s.a || 0), 0), 0));
/* ---- activities other apps recorded. One that overlaps a Strata workout, or a longer twin from a second app, is the same session ---- */
const TYPES = { 1: 'Badminton', 2: 'Baseball', 3: 'Basketball', 4: 'Cycling', 5: 'Stationary bike', 6: 'Boot camp', 7: 'Boxing', 8: 'Calisthenics', 9: 'Cricket', 10: 'Dancing', 11: 'Class', 18: 'Gymnastics', 20: 'HIIT', 21: 'Hike', 24: 'Martial arts', 27: 'Pilates', 29: 'Climbing', 31: 'Rowing', 33: 'Run', 34: 'Treadmill run', 41: 'Football', 43: 'Squash', 44: 'Stairs', 45: 'Strength training', 46: 'Stretching', 48: 'Swim', 49: 'Swim', 50: 'Table tennis', 51: 'Tennis', 52: 'Volleyball', 53: 'Walk', 55: 'Weightlifting', 57: 'Yoga', 59: 'Stair machine', 60: 'Elliptical', 61: 'Rowing machine' };
const CARDIO = new Set([4, 5, 10, 21, 31, 33, 34, 44, 48, 49, 59, 60, 61]), HARD = new Set([7, 20, 43]), GENTLE = new Set([17, 27, 46, 53, 57]);
export const acts = k => cached('acts' + k, () => {
  const both = (a, b) => Math.min(a.e, b.e) - Math.max(a.t, b.t) > .5 * Math.min(a.e - a.t, b.e - b.t), W = workouts().filter(w => w.end).map(w => ({ t: w.start, e: w.end })), out = [];
  for (const a of fitLog().acts.filter(a => a.date === k && a.e > a.t).sort((a, b) => b.e - b.t - (a.e - a.t))) if (!W.some(w => both(a, w)) && !out.some(o => both(a, o))) out.push(a);
  return out.sort((a, b) => a.t - b.t).map(a => ({ ...a, name: a.n || TYPES[a.ty] || 'Activity', min: Math.max(1, Math.round((a.e - a.t) / 6e4)), kind: LIFT.has(a.ty) ? 'lift' : CARDIO.has(a.ty) ? 'easy' : HARD.has(a.ty) ? 'hard' : GENTLE.has(a.ty) ? 'gentle' : 'other' }));
});
const actMin = (k, kind) => acts(k).reduce((t, a) => t + (a.kind === kind ? a.min : 0), 0);
export const easyMin = k => Math.max(day(k).z2 || 0, actMin(k, 'easy')) + cardioMin(k);
export const hardMin = k => Math.max(day(k).hiit || 0, actMin(k, 'hard'));
export const dayLoad = k => cached('dl' + k, () => { const d = day(k); return workouts().filter(w => w.date === k).reduce((t, w) => t + rpeOf(w) * minutes(w), 0) + Math.max(d.z2 || 0, actMin(k, 'easy')) * 3.5 + hardMin(k) * 8 + actMin(k, 'lift') * 5.5 + actMin(k, 'other') * 4 + actMin(k, 'gentle') * 1.5; });
export function loadRatio() {
  return cached('acwr', () => {
    const T = today(); let first = null; for (let i = 27; i >= 0; i--) if (dayLoad(shift(T, -i))) { first = i; break; }
    if (first == null || first < 6) return { days: first == null ? 0 : first + 1, ratio: null };
    const L = Array.from({ length: first + 1 }, (_, i) => dayLoad(shift(T, i - first))), seed = L.slice(0, 7).reduce((a, b) => a + b) / Math.min(7, L.length); let ac = seed, ch = seed; const line = [];
    L.forEach((x, i) => { ac += (x - ac) * .25; ch += (x - ch) * (2 / 29); line.push({ k: shift(T, i - first), v: ch ? ac / ch : null }); });
    const ratio = ch ? ac / ch : null; return { days: first + 1, ratio, acute: ac * 7, chronic: ch * 7, line };
  });
}
export const loadWord = r => r == null ? null : r < .8 ? ['Below your usual', 'There is room to add work this week', 'low'] : r <= 1.3 ? ['Steady', 'This week is in line with your last month', 'ok'] : r <= 1.5 ? ['Climbing fast', 'Hold the volume where it is for a few days', 'warn'] : ['Overreaching', 'Take a deload: cut sets by about half this week', 'high'];

/* ---- readiness ---- */
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
export const baseline = (f, k = today()) => { const v = []; for (let i = 1; i <= 30; i++) { const x = day(shift(k, -i))[f]; if (x != null) v.push(x); } return v.length >= 3 ? mean(v) : null; };
/** how tired the hardest-worked muscles are right now, 0 fresh to 100 spent. Needs a logged workout */
export const bodyFatigue = () => cached('bf', () => { if (!workouts().length && !active()) return null; const S = muscleState(), f = ZONES.map(z => Math.min(1, S[z].fatigue)).sort((a, b) => b - a).slice(0, 6); return Math.round(mean(f) * 100); });
export function readiness(k = today()) {
  return cached('rd' + k, () => {
    const d = day(k), parts = [], add = (id, label, w, s, note) => s != null && parts.push({ id, label, w, s: Math.round(clamp(s, 0, 100)), note });
    const hb = baseline('hrv', k), rb = baseline('rhr', k), lb = baseline('hrLo', k), ss = sleepScore(d);
    add('sleep', 'Sleep', 35, ss, d.sleep != null ? hm(d.sleep) + ' of ' + hm(nightNeed()) : '');
    if (d.hrv && hb) add('hrv', 'Heart rate variability', 20, 72 + (d.hrv / hb - 1) * 200, `${d.hrv} ms, usual ${Math.round(hb)}`);
    if (d.rhr && rb) add('rhr', 'Resting heart rate', 15, 75 - (d.rhr - rb) * 7, `${d.rhr} bpm, usual ${Math.round(rb)}`);
    else if (d.hrLo && lb) add('rhr', 'Lowest heart rate', 15, 75 - (d.hrLo - lb) * 7, `${d.hrLo} bpm, usual ${Math.round(lb)}`); // for watches that don't share a resting pulse
    const ft = k === today() ? bodyFatigue() : null; if (ft != null) add('fatigue', 'Muscle fatigue', 15, 100 - ft * .8, ft < 15 ? 'Fresh' : ft < 40 ? 'Light' : ft < 70 ? 'Moderate' : 'High');
    if (d.soreness) add('sore', 'Soreness', 10, [100, 80, 55, 30, 10][d.soreness - 1], ['None', 'Slight', 'Noticeable', 'Sore', 'Very sore'][d.soreness - 1]);
    if (d.stress) add('stress', 'Stress', 5, [100, 82, 60, 35, 15][d.stress - 1], ['Calm', 'Low', 'Some', 'High', 'Very high'][d.stress - 1]);
    const w = parts.reduce((t, p) => t + p.w, 0); if (w < 35) return { score: null, parts };
    return { score: Math.round(parts.reduce((t, p) => t + p.s * p.w, 0) / w), parts };
  });
}
export const readyWord = s => s == null ? ['No score yet', 'Log last night’s sleep to get one'] : s >= 80 ? ['Go hard', 'A good day for heavy work'] : s >= 60 ? ['Train as planned', 'Nothing stands out'] : s >= 40 ? ['Keep it light', 'Fewer sets, more in reserve'] : ['Rest today', 'Your numbers are well under your usual'];
export const hm = h => { const m = Math.round(h * 60); return (m / 60 | 0) + ' h' + (m % 60 ? ' ' + m % 60 + ' m' : ''); };
export const ago = h => h == null ? 'never' : h < 1 ? 'just now' : h < 48 ? Math.round(h) + ' h ago' : Math.round(h / 24) + ' days ago';
export const until = ms => { const h = ms / HOUR; return h <= 0 ? 'now' : h < 1 ? Math.ceil(h * 60) + ' min' : Math.round(h) + ' h'; };

/* ---- which routine fits today ---- */
export function suggest() {
  return cached('sug', () => {
    const S = muscleState(), R = cfg().routines.map(r => {
      const zs = [...new Set(r.ex.flatMap(n => Object.entries(exercise(n).m).filter(([, f]) => f === 1).map(([z]) => z)))]; if (!zs.length) return null;
      const rest = zs.map(z => S[z].state === 'strain' ? -1 : S[z].ready > Date.now() ? 0 : Math.min(1.6, (S[z].hours ?? 240) / 120)); const tired = zs.filter(z => S[z].ready > Date.now());
      return { r, zs, tired, score: mean(rest) - tired.length * .08 };
    }).filter(Boolean).sort((a, b) => b.score - a.score);
    const top = R[0]; if (!top) return null;
    const long = [...top.zs].sort((a, b) => (S[b].hours ?? 1e4) - (S[a].hours ?? 1e4))[0], h = S[long].hours;
    return { ...top, why: top.tired.length > top.zs.length / 2 ? 'Everything is still recovering. A rest day fits better' : h == null ? nameOf(long) + ' has no sessions logged yet' : `${nameOf(long)} last trained ${ago(h)}` };
  });
}
export const weekSets = () => { const S = muscleState(); return ZONES.map(z => ({ z, n: Math.round(S[z].sets * 2) / 2 })); };
export const strength = n => workouts().filter(w => w.ex.some(e => e.n === n)).reverse().map(w => ({ k: w.date, v: Math.round(bestOf(w.ex.find(e => e.n === n)) * 10) / 10 })).filter(p => p.v);
export const trained = () => [...new Set(workouts().flatMap(w => w.ex.map(e => e.n)))];
/** records beaten in a workout, compared with everything before it */
export const records = w => w.ex.filter(e => { const b = bestOf(e); if (!b) return false; const o = workouts().filter(x => x.id !== w.id && x.start < w.start).flatMap(x => x.ex).filter(x => x.n === e.n); return o.length && b > Math.max(...o.map(bestOf)) + .01; });
/** rolling average that ignores empty days */
export const smooth = (pts, n = 7) => pts.map((p, i) => { const v = pts.slice(Math.max(0, i - n + 1), i + 1).map(q => q.v).filter(x => x != null); return { k: p.k, v: v.length ? mean(v) : null }; });
export const weekOf = k => shift(k, -((dateOf(k).getDay() + 6) % 7));
export const gymDays = (k = today()) => { const m = weekOf(k); let n = 0; for (let i = 0; i < 7; i++) { const x = shift(m, i); if (day(x).gym === 'yes' || workouts().some(w => w.date === x)) n++; } return n; };
export const vo2 = () => { const r = lastOf('rhr')?.v, m = cfg().maxHr, own = lastOf('vo2'); return own ? { v: own.v, est: false, k: own.k } : r && m ? { v: Math.round(15.3 * m / r * 10) / 10, est: true } : null; };
export const cutoff = () => { const [h, m] = cfg().bedtime.split(':').map(Number), t = (h * 60 + m - 9 * 60 + 1440) % 1440; return String(t / 60 | 0).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
export const planGap = (k, t) => Math.round((stampOf(k, t) - Date.now()) / 6e4);
