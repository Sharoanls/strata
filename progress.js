// Monthly progress photos, with that day's weight and measurements. They live on this phone and are never sent anywhere.
import { html, useState, useEffect, Icon, Panel, Seg, NumIn, cx } from './ui.js';
import * as S from './store.js';
import { flow, openSheet, closeSheet, say } from './flow.js';
import { Camera } from './camera.js';
const { today, nice, day, edit, lastOf, bump } = S;

export const SIDES = [['front', 'Front'], ['side', 'Side'], ['back', 'Back']], FIELDS = [['weight', 'Weight', 'kg'], ['bf', 'Body fat', '%'], ['waist', 'Waist', 'cm'], ['chest', 'Chest', 'cm'], ['arm', 'Arm', 'cm']];
/* ---- its own store, away from the crew's ---- */
let boxed; const box = () => boxed ??= new Promise((ok, no) => { const r = indexedDB.open('strata-progress', 1); r.onupgradeneeded = () => r.result.createObjectStore('pics', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const db = async (mode, f) => { const d = await box(); return new Promise((ok, no) => { const t = d.transaction('pics', mode), q = f(t.objectStore('pics')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error || q.error); }); };
let pics = null; const urls = new Map(); const url = p => { if (!urls.has(p.id)) urls.set(p.id, URL.createObjectURL(new Blob([p.img], { type: 'image/jpeg' }))); return urls.get(p.id); };
export const ready = db('readonly', s => s.getAll()).then(L => { pics = L.sort((a, b) => a.t - b.t); bump(); }, e => { console.warn('progress photos', e); pics = []; bump(); });
const month = k => k.slice(0, 7);
/** one set a month: a new photo of the same side replaces the month's old one */
export async function keep(side, img, t) { const k = today(), id = month(k) + '_' + side, p = { id, side, day: k, t, img }; await db('readwrite', s => s.put(p)); urls.delete(id); pics = [...pics.filter(x => x.id !== id), p].sort((a, b) => a.t - b.t); bump(); return p; }
export async function wipe(m) { const L = pics.filter(p => month(p.day) === m); await db('readwrite', s => { let q; for (const p of L) q = s.delete(p.id); return q; }); for (const p of L) urls.delete(p.id); pics = pics.filter(p => !L.includes(p)); bump(); return L; }
export const months = () => [...new Set((pics || []).map(p => month(p.day)))].sort().reverse(), of = m => Object.fromEntries((pics || []).filter(p => month(p.day) === m).map(p => [p.side, p])), due = () => pics && !Object.keys(of(month(today()))).length;
/** what was measured nearest to a photo day, up to two weeks before it */
const sizes = k => Object.fromEntries(FIELDS.map(([f]) => [f, lastOf(f, k, 15)?.v]).filter(([, v]) => v != null));
const name = m => nice(m + '-15', { month: 'long', year: 'numeric' }), dayOfM = m => Object.values(of(m)).map(p => p.day).sort().at(-1);

export function ProgressPanel() {
  const M = months(), now = month(today()); if (!pics) return null;
  return html`<${Panel} title="Progress photos" aside=${M.length ? html`<button type="button" class="btn-t" onClick=${() => openSheet('progress')}>Compare</button>` : null}>
    ${M.length ? html`<ul class="shots">${M.slice(0, 6).map(m => { const p = of(m), s = p.front || p.side || p.back, z = sizes(s.day); return html`<li key=${m}><button type="button" onClick=${() => openSheet('progress', { a: m })}><img src=${url(s)} alt=${`${name(m)}, ${s.side}`}/><b>${nice(m + '-15', { month: 'short', year: 'numeric' })}</b><small class="num">${z.weight != null ? z.weight + ' kg' : ''}</small></button></li>`; })}</ul>` : html`<p class="text-dim">One set a month shows what the scale can’t. The photos stay on this phone</p>`}
    <button type="button" class=${cx('btn w-full mt-4', due() && 'gold')} onClick=${() => openSheet('progressnew')}><${Icon} n="cam" s=${20}/>${due() ? `Take ${nice(today(), { month: 'long' })}’s photos` : `Retake ${nice(today(), { month: 'long' })}’s`}</button><//>`;
}
export function ProgressNew() {
  const T = today(), d = day(T), [v, set] = useState(() => Object.fromEntries(FIELDS.map(([f]) => [f, d[f] ?? null]))), [cam, setCam] = useState(null), m = month(T), have = of(m), prev = months().find(x => x !== m), old = prev ? of(prev) : {}, lim = { weight: [25, 300], bf: [2, 70], waist: [40, 200], chest: [50, 200], arm: [15, 70] }, bad = FIELDS.find(([f]) => v[f] != null && !(+v[f] >= lim[f][0] && +v[f] <= lim[f][1]));
  const save = () => { if (FIELDS.some(([f]) => (v[f] ?? null) !== (d[f] ?? null))) edit(T, e => { for (const [f] of FIELDS) if (v[f] != null) e[f] = +v[f]; else if (e[f] != null) e[f] = null; }); };
  const done = async r => { const s = cam; try { await keep(s, r.img, r.t); setCam(null); say(`${SIDES.find(x => x[0] === s)[1]} photo saved`, { icon: 'check' }); } catch (e) { console.warn(e); setCam(null); say('This phone has no room for the photo'); } };
  return html`<div class="grid gap-6"><p class="text-dim">Same light, same spot, same time of day makes months easy to compare</p>
    <div class="grid grid-cols-3 gap-2">${SIDES.map(([s, t]) => html`<button type="button" key=${s} class="slot" aria-label=${have[s] ? `Retake the ${t.toLowerCase()} photo` : `Take the ${t.toLowerCase()} photo`} onClick=${() => setCam(s)}>${have[s] ? html`<img src=${url(have[s])} alt=""/>` : html`<${Icon} n="cam" s=${26} c="text-gold"/>`}<span>${t}</span></button>`)}</div>
    <div class="grid grid-cols-2 gap-x-3 gap-y-5">${FIELDS.map(([f, t, u]) => html`<label key=${f}><span class="field-l">${t}</span><${NumIn} label=${t} unit=${u} hold=${lastOf(f)?.v ?? '–'} value=${v[f]} set=${x => set({ ...v, [f]: x })}/></label>`)}</div>
    ${bad ? html`<p class="note warn"><${Icon} n="warn" s=${18}/>Check the ${bad[1].toLowerCase()}, it should be ${lim[bad[0]][0]} to ${lim[bad[0]][1]} ${bad[2]}</p>` : null}
    <p class="note"><${Icon} n="body" s=${18}/>Photos stay on this phone. They aren’t shared with your crew or the coach, and they aren’t in the backup file</p>
    <button type="button" class="btn gold big" disabled=${!!bad} onClick=${() => { save(); closeSheet(); say('Saved', { icon: 'check' }); }}>Done</button>
    ${cam && ReactDOM.createPortal(html`<${Camera} title=${SIDES.find(x => x[0] === cam)[1]} yes="Keep it" label=${nice(T, { day: 'numeric', month: 'long', year: 'numeric' })} plain start="environment" timer ghost=${old[cam] && url(old[cam])} onClose=${() => setCam(null)} onPost=${done}/>`, document.body)}</div>`;
}
export function Progress({ a: first }) {
  const M = months(), [a, setA] = useState(first && first !== M[0] ? first : M[1] || M[0]), [b, setB] = useState(M[0]), [side, setSide] = useState('front'); if (!M.length) return html`<p class="text-dim">No photos yet</p>`;
  const A = of(a), B = of(b), za = A && dayOfM(a) ? sizes(dayOfM(a)) : {}, zb = dayOfM(b) ? sizes(dayOfM(b)) : {}, Pic = ({ p, m }) => p ? html`<img src=${url(p)} alt=${`${name(m)}, ${side}`}/>` : html`<span class="none">No ${side} photo</span>`, Sel = ({ v, set, label }) => html`<label class="sel"><select aria-label=${label} value=${v} onChange=${e => set(e.target.value)}>${M.map(m => html`<option key=${m} value=${m}>${nice(m + '-15', { month: 'short', year: 'numeric' })}</option>`)}</select><${Icon} n="left" s=${18} c="-rotate-90"/></label>`;
  const rows = FIELDS.filter(([f]) => za[f] != null || zb[f] != null), save = () => { let n = 0; for (const p of [A[side], B[side]]) if (p && S.droid?.picture) { let s = ''; for (let i = 0; i < p.img.length; i += 32768) s += String.fromCharCode(...p.img.subarray(i, i + 32768)); if (S.droid.picture(`strata-${p.day}-${p.side}.jpg`, btoa(s), false)) n++; } say(n ? 'Saved in Pictures, Strata' : 'The picture couldn’t be saved'); };
  return html`<div class="grid gap-6"><${Seg} label="Side" items=${SIDES} value=${side} onPick=${setSide}/><div class="duo"><div><${Sel} v=${a} set=${setA} label="Earlier month"/><${Pic} p=${A[side]} m=${a}/></div><div><${Sel} v=${b} set=${setB} label="Later month"/><${Pic} p=${B[side]} m=${b}/></div></div>
    ${rows.length ? html`<table class="reps"><thead><tr><th></th><th>${nice(a + '-15', { month: 'short' })}</th><th>${nice(b + '-15', { month: 'short' })}</th><th>Change</th></tr></thead><tbody>${rows.map(([f, t, u]) => { const x = za[f], y = zb[f], c = x != null && y != null ? Math.round((y - x) * 10) / 10 : null; return html`<tr key=${f}><td>${t}</td><td class="num">${x ?? '–'}</td><td class="num">${y ?? '–'}</td><td class="num text-dim">${c == null ? '' : `${c > 0 ? '+' : c < 0 ? '−' : ''}${Math.abs(c)} ${u}`}</td></tr>`; })}</tbody></table>` : html`<p class="text-dim">Add your weight and measurements with the photos and the change shows here</p>`}
    ${S.droid?.picture ? html`<button type="button" class="btn" disabled=${!A[side] && !B[side]} onClick=${save}>Save these two to my gallery</button>` : null}
    <button type="button" class="btn" onClick=${() => openSheet('ask', { title: `Delete ${name(b)}?`, text: 'All of that month’s photos go from this phone. Your measurements stay', yes: 'Delete', go: () => wipe(b).then(L => say('Photos deleted', { icon: 'bin', undo: async () => { for (const p of L) await db('readwrite', s => s.put(p)); pics = [...pics, ...L].sort((x, y) => x.t - y.t); bump(); } })) })}>Delete ${name(b)}</button></div>`;
}
