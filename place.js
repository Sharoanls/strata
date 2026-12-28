// Your gym's spot. It is kept on this phone; the crew only ever sees that a check-in was made there.
import { html, useState, useEffect, Icon, Seg, Switch, Field, cx } from './ui.js';
import * as S from './store.js';
import { flow, closeSheet, say, openSheet, goTab } from './flow.js';
const { LS, bump } = S;

let gym = LS.get('wl-gym', null); const keep = g => { gym = g; g ? LS.set('wl-gym', g) : localStorage.removeItem('wl-gym'); bump(); };
export const spot = () => gym;
export const WHY = { off: S.droid ? 'Location is off for Strata. Open Phone settings, Apps, Strata, Permissions and allow it' : 'Location is off for this site. Allow it in your browser’s settings', none: 'This phone can’t find its place right now. Check that location is on and try near a window' };
/** one look at where the phone is, only while a screen asks for it */
export const locate = (wait = 15e3, age = 0) => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok({ lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy) }), e => no(e.code === 1 ? 'off' : 'none'), { enableHighAccuracy: true, timeout: wait, maximumAge: age }) : no('none'));
export function metres(a, b) { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2; return 12742e3 * Math.asin(Math.min(1, Math.sqrt(x))); }
export const far = m => m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 9500 ? 1 : 0)} km`;
/** phones are off by some metres indoors, so up to 100 m of doubt counts in your favour */
export const judge = p => { const m = metres(gym, p); return { at: m - Math.min(100, p.acc) <= gym.r, m, acc: p.acc, vague: p.acc > 500 }; };
export async function atGym(wait) { if (!gym) return null; try { const j = judge(await locate(wait)); if (j.vague && !j.at) return { why: WHY.none }; if (j.at && !gym.ok) keep({ ...gym, ok: 1 }); return j; } catch (e) { return { why: WHY[e] }; } }

/* ---- noticing that you are there, when Strata opens ---- */
export const here = { on: false }; let last = 0;
export async function look() {
  if (!gym?.ok || gym.quiet || document.hidden || S.active() || ['yes', 'rest'].includes(S.day(S.today()).gym)) { if (here.on) { here.on = false; bump(); } return; }
  if (Date.now() - last < 6e5) return; last = Date.now(); const r = await atGym(12e3); here.on = !!r?.at; if (here.on) bump();
}
export function start() { setTimeout(look, 5000); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(look, 1500); }); }
/** marks today as a gym day once the phone is really there */
export async function checkInHere() {
  const T = S.today(); say('Finding you', { icon: 'pin' }); const r = await atGym(); if (!r) return openSheet('gymspot'); if (r.why) return openSheet('gymspot', { why: r.why });
  if (!r.at) return say(`You’re ${far(r.m)} from your gym`, { icon: 'pin' }); const was = S.day(T).gym; S.edit(T, d => { d.gym = 'yes'; }); here.on = false; navigator.vibrate?.(30); say('At the gym. Day counted', { icon: 'check', undo: () => S.edit(T, d => { d.gym = was; }) });
}

export function GymSpot({ why }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(why || ''), [now, setNow] = useState(null), g = gym;
  const setHere = async () => { setErr(''); setBusy(true); try { const p = await locate(2e4, 0); if (p.acc > 250) setErr(`Your phone is only sure to within ${far(p.acc)}. Turn on precise location, or step near a window and try again`); else { keep({ r: 150, quiet: false, ...gym, ...p, ok: 1, at: Date.now() }); setNow(null); say('Gym saved on this phone', { icon: 'pin' }); } } catch (e) { setErr(WHY[e]); } setBusy(false); };
  const test = async () => { setErr(''); setBusy(true); const r = await atGym(); setBusy(false); r?.why ? setErr(r.why) : setNow(r); };
  return html`<div class="grid gap-6"><p>${g ? 'Check-ins made here get an “At the gym” mark' : 'Stand in your gym and save the spot once. After that, a check-in made there gets an “At the gym” mark'}</p>
    <p class="note"><${Icon} n="pin" s=${18}/>The spot stays on this phone. Your crew only sees the mark. Strata looks at your location while it’s open, never in the background</p>
    ${err ? html`<p class="note warn" role="alert"><${Icon} n="warn" s=${18}/>${err}</p>` : null}
    ${g ? html`<div class="grid gap-4"><p class="flex items-center gap-2"><${Icon} n="check" s=${20} c="text-gold"/>Saved ${S.nice(S.keyOf(new Date(g.at)), { day: 'numeric', month: 'long' })}</p><div><p class="field-l">How close counts</p><${Seg} label="How close counts" items=${[[75, '75 m'], [150, '150 m'], [300, '300 m']]} value=${g.r} onPick=${r => keep({ ...g, r })}/></div>
      <${Field} label="Notice when I’m there" note="Checks when you open Strata"><${Switch} label="Notice when I’m there" on=${!g.quiet} set=${v => keep({ ...g, quiet: !v })}/><//>
      ${now ? html`<p aria-live="polite">${now.at ? 'You’re at your gym right now' : `You’re ${far(now.m)} away right now`}</p>` : null}
      <button type="button" class="btn" disabled=${busy} onClick=${test}>${busy ? 'Finding you' : 'Try it now'}</button><div class="grid grid-cols-2 gap-2"><button type="button" class="btn" disabled=${busy} onClick=${setHere}>Move it here</button><button type="button" class="btn" onClick=${() => { const old = gym; keep(null); say('Gym location removed', { icon: 'bin', undo: () => keep(old) }); }}>Remove it</button></div></div>`
      : html`<button type="button" class="btn gold big" disabled=${busy} onClick=${setHere}><${Icon} n="pin"/>${busy ? 'Finding you' : 'I’m at my gym now'}</button>`}</div>`;
}
