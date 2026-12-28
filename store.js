// Dates, saving and account sync.
// Storage keys and record shapes match the first version of this tracker, so earlier entries load unchanged.
import { makeSample } from './sample.js';

export const pad = n => String(n).padStart(2, '0');
export const keyOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const today = () => keyOf(new Date(Date.now() - 4 * 36e5)); // a day runs from 4 am to 4 am
export const dateOf = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const shift = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); };
export const gap = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5);
export const nice = (k, o = { weekday: 'long', day: 'numeric', month: 'long' }) => dateOf(k).toLocaleDateString('en-GB', o);
export const clock = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + pad(m) : '') + (h < 12 ? ' am' : ' pm'); };
export const hhmm = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
export const stampOf = (k, t) => { const d = dateOf(k), [h, m] = t.split(':').map(Number); d.setHours(h, m, 0, 0); if (h < 4) d.setDate(d.getDate() + 1); return +d; };
export const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1e3)), h = s / 3600 | 0; return h ? h + ':' + pad((s % 3600) / 60 | 0) + ':' + pad(s % 60) : (s / 60 | 0) + ':' + pad(s % 60); };
export const part = () => { const h = new Date().getHours(); return h >= 4 && h < 19 ? 'am' : 'pm'; };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const cl = o => JSON.parse(JSON.stringify(o));
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const litres = ml => String(+(ml / 1000).toFixed(2));
export const droid = window.WLAndroid || null;

export const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};

let D = LS.get('wl-data', {}), dirty = LS.get('wl-dirty', {}), db = null, base = '';
for (const c of ['days', 'workouts', 'meta']) D[c] ??= {};
const fresh = {}, busy = {}, boot = Date.now();
export const status = { saved: true, cloud: 'device' };

/* ---- change tracking: every write raises the version, and derived numbers are cached per version ---- */
let version = 1; const subs = new Set(); let memo = new Map();
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };
export const snapshot = () => version;
export function bump() { version++; memo = new Map(); subs.forEach(f => f()); }
export const cached = (key, f) => { if (!memo.has(key)) memo.set(key, f()); return memo.get(key); };

/* ---- interface state: this device only ---- */
export const ui = Object.assign({ tab: 'body', draft: '', mode: 'status', health: 'recovery' }, LS.get('wl-ui', {}));
if (!['body', 'today', 'train', 'health', 'crew'].includes(ui.tab) || ui.tab === 'crew' && window.claude) ui.tab = 'body';
export function setUi(o) { Object.assign(ui, o); LS.set('wl-ui', ui); bump(); }

/* ---- settings ---- */
export const DEFAULTS = {
  goal: 2500, steps: 8000, glass: 1, cup: 250, bottle: 500, rest: 90, gymDays: 4, sound: false, am: '07:00', pm: '21:00', every: 4, thirst: true, gymTell: true, gymAt: '', nights: false, metal: 'gold', habits: [],
  sleepNeed: 8, bedtime: '23:00', maxHr: 0, protein: 130, carbs: 320, fat: 75, fibre: 30, kcal: 2500, sodium: 2000, potassium: 3500,
  routines: [
    { id: 'push', name: 'Push', ex: ['Bench press', 'Overhead press', 'Incline dumbbell press', 'Lateral raise', 'Triceps pushdown'] },
    { id: 'pull', name: 'Pull', ex: ['Deadlift', 'Pull-up', 'Barbell row', 'Face pull', 'Biceps curl'] },
    { id: 'legs', name: 'Legs', ex: ['Squat', 'Romanian deadlift', 'Leg press', 'Leg curl', 'Calf raise'] },
    { id: 'full', name: 'Full body', ex: ['Squat', 'Bench press', 'Barbell row', 'Overhead press', 'Plank'] },
    { id: 'cardio', name: 'Cardio', ex: ['Treadmill run', 'Cycling'] }]
};
export const cfg = () => cached('cfg', () => Object.assign({}, DEFAULTS, D.meta.settings));
export const setCfg = o => put('meta', 'settings', Object.assign(cl(D.meta.settings || {}), o));

/* ---- sample data: made in memory, never saved, never sent to the account ---- */
const made = () => { const T = today(); if (made.k !== T) { made.k = T; made.v = makeSample(T, shift); } return made.v; };
const content = d => d && !d.del && (d.water?.length || d.plan?.length || d.gym || d.sleep != null || d.weight != null || d.food?.length);
const hasReal = () => Object.values(D.workouts).some(w => w.ex && !w.del) || Object.values(D.days).filter(content).length > 1;
export const demo = () => ui.demo ?? !(hasReal() || fit.at);
export const setDemo = on => setUi({ demo: on });
export const settleDemo = () => { if (ui.demo == null && ready()) { ui.demo = !(hasReal() || fit.at); LS.set('wl-ui', ui); } };

/* ---- what Google Fit and other apps know, read from the phone. Kept apart from your own entries, on this device only ---- */
const FIT = () => ({ at: 0, days: {}, acts: [], water: [], src: [] });
let fit = Object.assign(FIT(), LS.get('wl-fit', null));
export const fitLog = () => fit;
export const fromFit = (k, f) => fit.days[k]?.[f] != null && real(k)[f] == null;
/** replaces the days that were read again and keeps the older ones */
export function takeFit(j) {
  const out = d => d < j.from || d > j.to, old = Object.fromEntries(Object.entries(fit.days).filter(([k]) => out(k)));
  const days = cl(j.days || {}); for (const a of j.acts || []) if (LIFT.has(a.ty) && a.e - a.t >= 9e5) (days[a.date] ??= {}).gym = 'yes';
  fit = { at: j.at || Date.now(), days: { ...old, ...days }, acts: [...fit.acts.filter(a => out(a.date)), ...(j.acts || [])], water: [...fit.water.filter(a => out(a.date)), ...(j.water || [])], src: j.src?.length ? j.src : fit.src };
  LS.set('wl-fit', fit); bump();
}
export const dropFit = () => { fit = FIT(); LS.set('wl-fit', fit); bump(); };
export const LIFT = new Set([6, 8, 45, 55]);                       // boot camp, calisthenics, strength training, weightlifting

/* ---- records ---- */
const EMPTY = () => ({ water: [], plan: [], habits: {}, food: [], meds: {}, pain: {}, sore: {} });
const real = k => D.days[k] && !D.days[k].del ? D.days[k] : {};
/* readings that belong together: when one source gives the first, the rest come from it too */
const GROUPS = [['sleep', 'bed', 'wake', 'deep', 'rem', 'light', 'awk'], ['sys', 'dia']];
const lay = (o, top) => { if (!top) return o; for (const g of GROUPS) if (top[g[0]] != null) for (const f of g) delete o[f]; return Object.assign(o, top); };
/** a day as every screen sees it: sample values, then what Google Fit knows, then what you entered. Yours always wins */
export const day = k => cached('day' + k, () => {
  const s = demo() ? made().days[k] : null, f = fit.days[k], r = real(k), o = lay(lay(Object.assign(EMPTY(), s && cl(s)), f), r);
  if (f?.gym && r.gym === 'later') o.gym = f.gym;
  const w = fit.water.filter(x => x.date === k); if (w.length) o.water = [...o.water, ...w];
  if (s) o.sample = Object.keys(s).some(q => !(q in r) && !(f && q in f)); return o;
});
/** change a day. Only the fields that actually change are stored, so sample values around them stay sample values */
export function edit(k, f) {
  const own = d => { d.water = d.water.filter(w => !w.src); return d; }, seen = own(cl(day(k))), next = cl(day(k)), out = cl(real(k)); f(next); own(next);
  for (const q of Object.keys(next)) if (q !== 'sample' && q !== 'u' && JSON.stringify(next[q]) !== JSON.stringify(seen[q])) out[q] = next[q];
  for (const g of GROUPS) if (g.some(q => out[q] !== real(k)[q]) && next[g[0]] != null) for (const q of g) if (next[q] != null) out[q] = next[q];
  put('days', k, out);
}
export const active = () => { const a = D.meta.active; return a && a.id ? a : null; };
export const setActive = a => put('meta', 'active', a || {});
export const workouts = () => cached('wos', () => [...Object.values(D.workouts).filter(w => !w.del && w.ex), ...(demo() ? made().workouts : [])].sort((a, b) => b.start - a.start));
export const workout = id => workouts().find(w => w.id === id);
export const saveWorkout = w => put('workouts', w.id, w);
export const dropWorkout = id => put('workouts', id, { del: 1 });
export const vault = () => cached('vault', () => Object.assign({ meds: [], visits: [], notes: '' }, demo() ? made().vault : null, D.meta.vault));
export const editVault = f => { const v = cl(vault()); f(v); delete v.u; put('meta', 'vault', v); };
export const total = k => Math.max(0, day(k).water.reduce((s, w) => s + w.ml, 0));
export const lastOf = (field, k = today(), n = 120) => { for (let i = 0, x = k; i < n; i++, x = shift(x, -1)) if (day(x)[field] != null) return { k: x, v: day(x)[field] }; return null; };
export const series = (field, n, k = today()) => Array.from({ length: n }, (_, i) => { const x = shift(k, i - n + 1); return { k: x, v: day(x)[field] ?? null }; });

/* ---- saving: this device first, then the account when it is there ---- */
function local() { status.saved = LS.set('wl-data', D); LS.set('wl-dirty', dirty); }
const listeners = new Set(); export const onSave = f => (listeners.add(f), () => listeners.delete(f));
function put(c, id, o) { o.u = Date.now(); D[c][id] = o; dirty[c + '/' + id] = 1; local(); flush(); bump(); listeners.forEach(f => f()); }

let timer;
function flush() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!db) return;
    for (const p of Object.keys(dirty)) {
      const [c, id] = p.split('/'); if (!fresh[c] || busy[p]) continue;
      const o = D[c][id]; if (!o) { delete dirty[p]; continue; }
      busy[p] = 1;
      db.collection(base + c).doc(id).set(cl(o)).then(
        () => { busy[p] = 0; status.cloud = 'account'; if (D[c][id]?.u === o.u) { delete dirty[p]; local(); } else flush(); },
        e => { busy[p] = 0; status.cloud = e?.code === 'quota_exceeded' ? 'full' : 'device'; if (e?.code === 'unavailable') setTimeout(flush, 4000); });
    }
  }, 450);
}
export function mergeDay(a, b) { // a wins; lists are joined by id
  const join = (x = [], y = []) => { const m = new Map(); for (const i of [...y, ...x]) m.set(i.id, i); return [...m.values()]; };
  const o = { ...b, ...a, u: Date.now() };
  for (const f of ['water', 'plan', 'food']) if (a[f] || b[f]) o[f] = join(a[f], b[f]);
  for (const f of ['habits', 'meds', 'pain', 'sore']) if (a[f] || b[f]) o[f] = { ...b[f], ...a[f] };
  return o;
}
function take(c, snap) {
  let changed = false; const cache = snap.metadata?.fromCache;
  for (const s of snap.docs) {
    const r = s.data(), l = D[c][s.id], p = c + '/' + s.id; if (!r || l?.u === r.u) continue;
    if (!l || !dirty[p]) { if (l && cache && l.u > r.u) continue; D[c][s.id] = cl(r); changed = true; }
    else if (c === 'days' && !l.del && !r.del && !snap.metadata?.hasPendingWrites) { D[c][s.id] = mergeDay(l, cl(r)); changed = true; }
    else if (r.u > l.u) { D[c][s.id] = cl(r); delete dirty[p]; changed = true; }
  }
  if (cache === false && !fresh[c]) { fresh[c] = 1; status.cloud = 'account'; flush(); changed = true; }
  if (changed) { local(); settleDemo(); bump(); }
}
/** true once we know what the account holds, or it is clear it won't answer */
export const ready = () => (!connect.on && (!window.claude?.use || Date.now() - boot > 2500)) || (fresh.days && fresh.workouts) || Date.now() - boot > 9000;
export async function connect() {
  if (!window.claude?.use) return;
  try {
    connect.on = true;
    const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); const id = await u?.id();
    if (!d || !id) { connect.on = false; return; }
    db = d; base = 'data/users/' + id + '/lists/';
    for (const c of ['meta', 'workouts', 'days']) db.collection(base + c).onSnapshot(s => take(c, s), () => { status.cloud = 'device'; });
  } catch { connect.on = false; }
}

/* ---- backup ---- */
export const backup = () => JSON.stringify({ app: 'strata', v: 2, saved: new Date().toISOString(), D, ...(fit.at ? { fit } : null) }, null, 1);
export function restore(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error('That file isn’t readable JSON'); }
  if (!['strata', 'waterline'].includes(j.app) || !j.D) throw new Error('That isn’t a backup from this tracker');
  let n = 0;
  for (const [id, o] of Object.entries(j.D.days || {})) if (/^\d{4}-\d\d-\d\d$/.test(id) && o && !o.del) { put('days', id, D.days[id] && !D.days[id].del ? mergeDay(cl(D.days[id]), o) : o); n++; }
  for (const [id, o] of Object.entries(j.D.workouts || {})) if (/^[\w-]+$/.test(id) && o?.ex && (!D.workouts[id] || D.workouts[id].del)) { put('workouts', id, o); n++; }
  if (j.fit?.at && !droid) { const f = j.fit, ks = Object.keys(f.days || {}).sort(); if (ks.length) takeFit({ ...f, from: ks[0], to: ks.at(-1) }); }
  for (const m of ['settings', 'vault']) if (j.D.meta?.[m]) put('meta', m, j.D.meta[m]);
  return n;
}
/** what is stored right now, without any sample data. Used by the backup check */
export const stored = () => D;

/* ---- plan text to timed items: "9am class, 2-4pm lab, gym at 6" ---- */
export function parse(txt) {
  const T = '(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm)?';
  const to24 = (h, m, x) => { h = +h; if (h > 24 || +m > 59) return null; if (x) h = h % 12 + (/pm/i.test(x) ? 12 : 0); else if (h >= 1 && h <= 6) h += 12; return pad(h % 24) + ':' + (m || '00'); };
  return txt.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean).map(s => {
    let t = null, e = null, m;
    if (m = s.match(new RegExp('(?:\\b(?:at|from)\\s+)?\\b' + T + '\\s*(?:-|–|to)\\s*' + T + '(?![\\w])', 'i'))) {
      let x = m[3]; const y = m[6]; if (!x && y) { x = y; if (+m[1] % 12 > +m[4] % 12) x = /pm/i.test(y) ? 'am' : 'pm'; }
      t = to24(m[1], m[2], x); e = to24(m[4], m[5], y || (x && +m[4] % 12 < +m[1] % 12 ? (/am/i.test(x) ? 'pm' : 'am') : x));
    } else if ((m = s.match(/(?:\bat\s+|@\s*)?\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b/i)) || (m = s.match(/(?:\bat\s+|@\s*)(\d{1,2})(?:[:.](\d{2}))?\b/i))) t = to24(m[1], m[2], m[3]);
    else if (m = s.match(/\b(\d{1,2}):(\d{2})\b/)) t = +m[1] < 24 && +m[2] < 60 ? pad(+m[1]) + ':' + m[2] : null;
    let n = t && m ? s.replace(m[0], ' ') : s; n = n.replace(/\s+/g, ' ').trim().replace(/^[-–:]\s*|\s+(at|from)$/i, '') || 'Busy';
    return { id: uid(), t, e: t ? e : null, n: (n[0].toUpperCase() + n.slice(1)).slice(0, 120), ok: false };
  });
}
export const sortPlan = p => [...p].sort((a, b) => (a.t ? (a.t < '04:00' ? '3' : '1') + a.t : '2') < (b.t ? (b.t < '04:00' ? '3' : '1') + b.t : '2') ? -1 : 1);
export const nextPlan = () => { const k = today(), n = Date.now(); return sortPlan(day(k).plan).find(p => !p.ok && p.t && stampOf(k, p.t) > n - 6e4); };

/* ---- rest timer ---- */
export let rest = LS.get('wl-rest', null);
export function setRest(v) { rest = v; LS.set('wl-rest', v); bump(); listeners.forEach(f => f()); }
