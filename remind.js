// When to speak up: water that has fallen behind its pace, and the time you usually go to the gym.
import * as S from './store.js';
import { suggest, gymDays } from './body.js';
const { cfg, today, shift, day, total, stampOf } = S;
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; }, mid = a => { const b = [...a].sort((x, y) => x - y), i = b.length >> 1; return b.length % 2 ? b[i] : (b[i - 1] + b[i]) / 2; };

/** how much water should be in by now, the same line the phone uses */
export function pace(at = Date.now()) { const c = cfg(), am = mins(c.am), end = Math.max(am + 360, mins(c.pm) - 60), d = new Date(at); let m = d.getHours() * 60 + d.getMinutes(); if (m < 240) m += 1440; return c.goal * S.clamp((m - am) / (end - am), 0, 1); }
/** ml behind, once it is worth a glass and nothing was drunk in the last hour */
export function behind() { const c = cfg(), T = today(), low = pace() - total(T), sip = lastSip(); return c.thirst && pace() < c.goal && low >= c.cup * 1.5 && total(T) < c.goal && Date.now() - sip > 36e5 ? Math.round(low / 50) * 50 : 0; }
export const lastSip = () => Math.max(0, ...day(today()).water.filter(w => w.ml > 0).map(w => w.t || 0));

/** your usual start on a weekday, learned from the last 8 weeks. Quick logs don't count, they have no real start */
export function usual(wd) {
  const c = cfg(); if (c.gymAt) return mins(c.gymAt); const from = shift(today(), -56), W = S.workouts().filter(w => w.date >= from && !w.id.startsWith('q') && w.start), t = w => { const d = new Date(w.start), m = d.getHours() * 60 + d.getMinutes(); return m < 240 ? m + 1440 : m; }, on = W.filter(w => new Date(w.date + 'T12:00').getDay() === wd);
  if (on.length >= 2) return Math.round(mid(on.map(t)) / 5) * 5; return W.length >= 4 && on.length ? Math.round(mid(W.map(t)) / 5) * 5 : null; // a weekday you never train stays quiet
}
export const hm = m => S.pad(Math.floor(m / 60) % 24) + ':' + S.pad(m % 60);
/** gym times for the next few days, so the phone can remind you without the app open */
export function gyms() {
  const c = cfg(), T = today(); if (!c.gymTell) return []; const n = gymDays(T), sug = suggest(), out = [];
  for (let i = 0; i < 4; i++) { const k = shift(T, i), wd = new Date(k + 'T12:00').getDay(), m = usual(wd), g = day(k).gym; if (m == null || g === 'yes' || g === 'rest') continue; const same = S.gap(monday(T), k) < 7, left = c.gymDays - (same ? n : 0); if (left <= 0) continue;
    const d = new Date(k + 'T00:00'); d.setMinutes(m); out.push({ at: +d, n: `${i === 0 && sug ? sug.r.name + ' is the freshest today. ' : ''}${same ? `${n} of ${c.gymDays} days this week` : 'A new week starts'}` }); }
  return out;
}
const monday = k => shift(k, -((new Date(k + 'T12:00').getDay() + 6) % 7));
/** the next gym time if it is close, for the island */
export function soon() { if (S.active()) return null; const g = gyms()[0], d = g ? g.at - Date.now() : 1e12; return d < 45 * 6e4 && d > -30 * 6e4 ? { ...g, min: Math.round(d / 6e4) } : null; }
