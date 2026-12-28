// Google Fit, Google Health and the home screen widget. The phone side only exists in the Android version.
import { html, useState, useEffect, Icon, Contours, Panel, Seg, Stepper, NumIn, Days, cx } from './ui.js';
import * as S from './store.js';
import { stage, openSheet, closeSheet, say } from './flow.js';
import { acts, setCount, suggest, gymDays, readiness, hm, muscleState, ZONES } from './body.js';
import { METALS, metalOf, paint } from './figure.js';
const { droid, cfg, setCfg, day, edit, today, shift, clock, hhmm, fitLog, stored } = S;

/* ---- connection ---- */
const none = { ok: false, granted: [], bg: false, fit: false, health: false };
export const link = { st: none, busy: false, err: '', asked: false };
const has = p => link.st.granted.includes(p);
export const linked = () => link.st.granted.some(p => p !== 'READ_HEALTH_DATA_IN_BACKGROUND');
const status = () => { if (droid?.health) try { link.st = { ...none, ...JSON.parse(droid.health()) }; } catch { link.st = none; } };

/** Strata's own entries since a day, the way Health Connect wants them. Corrections come off the last drinks, since nobody drinks less than nothing */
export function outgoing(from) {
  const D = stored(), days = Object.entries(D.days).filter(([k, d]) => k >= from && !d.del), water = [], weight = [], now = Date.now();
  for (const [k, d] of days) {
    const L = (d.water || []).filter(w => w.t && !w.src).sort((a, b) => a.t - b.t).map(w => ({ id: 'w' + w.id, t: w.t, ml: w.ml })); let less = -L.filter(w => w.ml < 0).reduce((s, w) => s + w.ml, 0);
    for (const w of [...L].reverse()) if (w.ml > 0 && less > 0) { const x = Math.min(w.ml, less); w.ml -= x; less -= x; }
    water.push(...L.filter(w => w.ml > 0).map(w => /^wn\d+$/.test(w.id) ? { ...w, id: w.id.slice(1) } : w)); // ones logged from the widget were already sent under their own name
    if (d.weight > 20 && d.weight < 400) weight.push({ id: 'kg' + k, t: Math.min(S.stampOf(k, '08:00'), now - 1000), kg: d.weight });
  }
  const work = Object.values(D.workouts).filter(w => !w.del && !w.from /* came from another app, which shares it itself */ && w.ex && w.end > w.start && w.date >= from && w.end - w.start < 6 * 36e5).map(w => { const run = w.ex.length && w.ex.every(e => e.k === 't'); return { id: 'g' + w.id, t: w.start, e: w.end, n: w.name, ty: run ? /cycl|bike/i.test(w.ex[0].n) ? 5 : /run|tread/i.test(w.ex[0].n) ? 34 : 58 : 45, note: w.ex.map(e => `${e.n}, ${e.sets.filter(s => s.ok).length} sets`).join('\n').slice(0, 900) }; });
  return { from: +new Date(S.stampOf(from, '04:00')), water, work, weight };
}
let full = 0, timer;
/** days 0 only sends. Otherwise it also reads that many days back */
export function sync(days) {
  if (!droid?.healthSync || !linked() || link.busy && days) return; if (days) { link.busy = true; S.bump(); clearTimeout(sync.t); sync.t = setTimeout(() => { if (link.busy) { link.busy = false; link.err = 'That took too long. Try again'; S.bump(); } }, 90000); }
  droid.healthSync(JSON.stringify(outgoing(shift(today(), -29))), days);
}
/** on opening the app: a month the first time and every six hours, the last three days otherwise */
export const refresh = () => { status(); if (!linked()) return; const long = Date.now() - full > 216e5; sync(long ? 30 : 3); };
export const later = () => { if (!droid || !linked()) return; clearTimeout(timer); timer = setTimeout(() => sync(0), 5000); };
if (droid) {
  status();
  window.wlHealth = j => {
    if (!j || j.off || j.error) { link.busy = false; link.err = j?.off ? '' : 'Couldn’t read the health data. Try again'; status(); return S.bump(); }
    if (!j.days) return; clearTimeout(sync.t); link.busy = false; link.err = ''; if (S.gap(j.from, j.to) > 20) full = Date.now(); const first = !fitLog().at; S.takeFit(j);
    if (first && Object.keys(j.days).length) say('Google Fit connected', { icon: 'check' });
  };
  window.wlHealthAsked = j => { link.st = { ...none, ...j }; link.asked = true; if (linked()) { if (S.demo()) S.setDemo(false); full = 0; refresh(); } else S.bump(); };
}
export const wake = () => { if (!droid) return; status(); full ? refresh() : setTimeout(refresh, 900); };

/* ---- pieces for the screens ---- */
const cap = s => s && s[0].toUpperCase() + s.slice(1);
const src = () => { const s = fitLog().src || []; return s.length ? s.join(' and ') : 'Google Fit'; };
export const Via = () => html`<p class="text-dim text-sm mt-2">From ${src()}</p>`;
const n0 = v => Math.round(v).toLocaleString('en');
/** how far you moved today, and what other apps recorded */
export function Moves({ k }) {
  const d = day(k), c = cfg(), v = d.steps, A = acts(k), auto = S.fromFit(k, 'steps'), burn = d.burn || null;
  return html`<${Panel} title="Steps" aside=${auto ? null : html`<button type="button" class="btn-t" onClick=${() => openSheet('steps', { k })}>${v != null ? 'Edit' : 'Log'}</button>`}>
    ${v != null ? html`<div class="flex items-center justify-between gap-4"><div class="min-w-0"><p class="text-[48px] leading-none num font-light">${n0(v)}</p><p class="text-dim mt-2">${v >= c.steps ? 'Goal reached' : `${n0(c.steps - v)} to go`}</p>${d.km || burn || d.out ? html`<p class="text-dim text-sm mt-1">${d.km ? html`<span class="num">${d.km}</span> km` : null}${d.km && burn ? ', ' : ''}${burn ? html`<span class="num">${n0(burn)}</span> kcal burned moving` : null}${d.out ? html`${d.km || burn ? ', ' : ''}<span class="num">${n0(d.out)}</span> kcal burned in all` : null}</p>` : null}</div><${Contours} n=${12} lit=${Math.min(12, Math.floor(v / c.steps * 12 + .01))} fill="climb" seed=${3.4} size=${120} c="shrink-0"/></div>${auto ? html`<${Via}/>` : null}` : html`<p class="text-dim">${linked() ? link.busy ? 'Reading from Google Fit' : 'No steps from Google Fit yet today' : 'Nothing logged yet'}</p>`}
    ${A.length ? html`<ul class="rows mt-3">${A.map(a => html`<li key=${a.id} class="flex items-center gap-3"><${Icon} n=${a.kind === 'lift' ? 'train' : 'health'} s=${20} c="text-gold"/><span class="grow min-w-0"><span class="block">${a.name}</span><small class="text-dim text-[13px]">${clock(hhmm(a.t))}, from ${a.src}</small></span><span class="text-dim text-sm"><span class="num">${a.min}</span> min</span></li>`)}</ul>` : null}
    ${droid && link.st.ok && !linked() ? html`<button type="button" class="btn w-full mt-4" onClick=${() => openSheet('fit')}><${Icon} n="health" s=${20} c="text-gold"/>Connect Google Fit</button>` : null}<//>`;
}
export function StepsSheet({ k }) {
  const [v, set] = useState(day(k).steps ?? null), bad = v != null && v !== '' && !(+v >= 0 && +v <= 200000);
  return html`<div class="grid gap-5"><label><span class="field-l">Steps</span><${NumIn} label="Steps" unit="steps" hold="0" value=${v} set=${set}/></label>${bad ? html`<p class="note warn"><${Icon} n="warn" s=${18}/>Steps should be 0 to 200,000</p>` : null}<button type="button" class="btn gold big" disabled=${bad} onClick=${() => { edit(k, d => { d.steps = v == null || v === '' ? null : Math.round(+v); }); closeSheet(); }}>Save</button></div>`;
}
export function StepsPanel() {
  const [n, set] = useState(7), T = today(), data = Array.from({ length: n }, (_, i) => { const k = shift(T, i - n + 1), d = day(k); return { k, v: d.steps || 0, note: d.km ? `${d.km} km` : '' }; }), some = data.filter(d => d.v); if (!some.length && !linked()) return null;
  return html`<${Panel} title="Steps per day" aside=${html`<${Seg} small label="Period" items=${[[7, '7 days'], [30, '30 days']]} value=${n} onPick=${set}/>`}>${some.length ? html`<${Days} label="Steps per day" data=${data} fmt=${n0} target=${{ v: cfg().steps, label: `Aim ${n0(cfg().steps)}` }} week=${n === 7} h=${148}/><p class="text-dim text-sm mt-3">Average <b class="num text-ink font-medium">${n0(some.reduce((a, d) => a + d.v, 0) / some.length)}</b> on days with steps</p>` : html`<p class="text-dim">No steps in this period</p>`}<//>`;
}

/* ---- settings ---- */
const READS = [['READ_STEPS', 'steps'], ['READ_EXERCISE', 'activities'], ['READ_SLEEP', 'sleep'], ['READ_HEART_RATE', 'heart rate'], ['READ_TOTAL_CALORIES_BURNED', 'calories burned'], ['READ_RESTING_HEART_RATE', 'resting pulse'], ['READ_HEART_RATE_VARIABILITY', 'heart rate variability'], ['READ_WEIGHT', 'weight'], ['READ_BODY_FAT', 'body fat'], ['READ_BLOOD_PRESSURE', 'blood pressure'], ['READ_OXYGEN_SATURATION', 'blood oxygen'], ['READ_VO2_MAX', 'VO₂ max'], ['READ_HYDRATION', 'water']], SENDS = [['WRITE_HYDRATION', 'water'], ['WRITE_EXERCISE', 'workouts'], ['WRITE_WEIGHT', 'weight']];
const words = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
const Step = ({ n, t, children }) => html`<li class="fit-step"><i class="num" aria-hidden="true">${n}</i><div class="grow min-w-0"><p>${t}</p>${children}</div></li>`;
export function FitSheet() {
  const f = fitLog(), on = linked(), ago = f.at ? Math.round((Date.now() - f.at) / 6e4) : null, [open, setOpen] = useState(false), kept = Object.keys(f.days).length, fresh = ['READ_HEART_RATE', 'READ_TOTAL_CALORIES_BURNED'].filter(p => !has(p));
  useEffect(() => { status(); S.bump(); }, []);
  if (!droid) return html`<div class="grid gap-4"><p>A web page isn’t allowed to read Google Fit. The Strata Android app can, so connect it there</p><p class="text-dim">To see that data here too, open Settings in the app, tap Export JSON, then import the file here</p></div>`;
  if (!link.st.ok) return html`<p class="note"><${Icon} n="warn" s=${18}/>This needs Android 14 or newer, where Health Connect is built in</p>`;
  const how = html`<${Step} n="1" t="Let Google Fit share"><p class="text-dim text-sm mt-1">In Google Fit, open Profile, then Settings, and turn on “Sync Fit with Health Connect”. If you use Google Health instead, connect Health Connect in its settings</p><button type="button" class="btn mt-3" onClick=${() => droid.openFit()}>${link.st.fit ? 'Open Google Fit' : link.st.health ? 'Open Google Health' : 'Get Google Health'}</button><//>`;
  if (!on) return html`<div class="grid gap-5"><p class="text-dim">Steps, sleep, heart rate, calories, weight and activities come in. The water, workouts and weight you log go back out. It runs through Health Connect, Android’s own store for health data</p><ol class="grid gap-5">${how}<${Step} n="2" t="Let Strata read and write"><p class="text-dim text-sm mt-1">Choose “Allow all”, or only the parts you want</p><button type="button" class="btn gold mt-3" onClick=${() => droid.healthAsk()}>Connect Google Fit</button>${link.asked ? html`<p class="note mt-3"><${Icon} n="warn" s=${18}/><span>Nothing was allowed. If Android doesn’t ask again, use <button type="button" class="underline" onClick=${() => droid.healthManage()}>its settings</button></span></p>` : null}<//></ol><p class="fine">Values you type yourself are never replaced</p></div>`;
  return html`<div class="grid gap-5"><div class="flex items-center gap-3"><${Icon} n=${link.busy ? 'spin' : 'check'} c=${cx('text-gold', link.busy && 'animate-spin')}/><p class="grow">${link.busy ? 'Syncing' : ago == null ? 'Connected' : ago < 1 ? 'Synced just now' : ago < 60 ? `Synced ${ago} min ago` : `Synced at ${clock(hhmm(f.at))}`}</p><button type="button" class="btn" disabled=${link.busy} onClick=${() => { full = 0; refresh(); }}>Sync now</button></div>
    ${link.err ? html`<p class="note warn" role="alert"><${Icon} n="warn" s=${18}/>${link.err}</p>` : null}
    <dl class="grid gap-4"><div><dt class="text-dim text-sm">Comes in</dt><dd>${cap(words(READS.filter(([p]) => has(p)).map(r => r[1]))) || 'Nothing yet'}</dd></div><div><dt class="text-dim text-sm">Goes out</dt><dd>${cap(words(SENDS.filter(([p]) => has(p)).map(r => r[1]))) || 'Nothing yet'}</dd></div>${f.src?.length ? html`<div><dt class="text-dim text-sm">Steps are from</dt><dd>${src()}</dd></div>` : null}</dl>
    ${f.at && !kept && !link.busy ? html`<div class="note block"><p>Connected, but no app has shared anything yet</p><ol class="mt-3">${how}</ol></div>` : null}
    ${has('READ_STEPS') && !link.st.bg ? html`<p class="note"><${Icon} n="warn" s=${18}/>The widget’s steps update when you open Strata. To keep them fresh, turn on “Access data in the background” for Strata</p>` : null}
    ${fresh.length ? html`<div class="note block"><p>Strata can now read your ${words(fresh.map(p => READS.find(r => r[0] === p)[1]))} too</p><button type="button" class="btn mt-3" onClick=${() => droid.healthAsk()}>Allow it</button></div>` : null}
    <button type="button" class="btn" onClick=${() => droid.healthManage()}>Choose what’s shared</button><p class="fine">Values you type yourself are never replaced. If two apps record the same steps, Health Connect counts them once</p></div>`;
}
export function FitSection() {
  const on = linked(), f = fitLog(); return html`<section><h3 class="sec">Google Fit</h3><button type="button" class="fit-row" onClick=${() => openSheet('fit')}><${Icon} n="health" c="text-gold"/><span class="grow text-left min-w-0"><span class="block">${on ? 'Connected' : droid ? 'Connect Google Fit' : 'Works in the Android app'}</span><small>${on ? link.busy ? 'Syncing' : f.at ? `Last synced ${clock(hhmm(f.at))}` : 'Tap to sync' : 'Steps, sleep, heart rate and calories'}</small></span><${Icon} n="right" s=${18} c="text-faint"/></button></section>`;
}
export function WidgetSection() {
  const [msg, set] = useState(''), kinds = [['Small', '2 by 2'], ['Wide', '4 by 2'], ['Large', '4 by 4']];
  if (!droid?.addWidget) return null;
  return html`<section><h3 class="sec">Home screen widget</h3><div class="grid grid-cols-3 gap-2">${kinds.map(([t, s], i) => html`<button type="button" key=${t} class="wpick" onClick=${() => set(droid.addWidget(i) ? '' : 'Your home screen didn’t accept that. Touch and hold an empty spot on it, open Widgets, and look for Strata')}><i class=${'w' + i} aria-hidden="true"/><span>${t}</span><small class="num">${s}</small></button>`)}</div>${msg ? html`<p class="note mt-3" role="status"><${Icon} n="warn" s=${18}/>${msg}</p>` : null}
    <p class="field-l mt-5">Glass</p><${Seg} label="Glass" items=${[[0, 'Clear'], [1, 'Smoked'], [2, 'Solid']]} value=${cfg().glass} onPick=${v => setCfg({ glass: v })}/><p class="text-dim text-sm mt-3">Tap the gold button on it to log a glass of water, or Gym to mark today done. It works without opening Strata</p></section>`;
}

/* ---- what the widget needs ---- */
export function widgetState() {
  const T = today(), d = day(T), r = readiness(T), real = !S.demo(), rgb = s => { const [a, b, c] = s.split(' ').map(Number); return a << 16 | b << 8 | c; };
  return { gym: d.gym || '', week: real ? gymDays(T) : +(d.gym === 'yes'), gymDays: cfg().gymDays, ready: real ? r.score ?? -1 : -1, sleep: real && d.sleep != null ? hm(d.sleep) : '', stepGoal: cfg().steps, glass: cfg().glass, theme: METALS[metalOf()].css.map(rgb), todo: S.sortPlan(d.plan).map(p => ({ id: p.id, n: p.n, at: p.t ? S.stampOf(T, p.t) : 0, ok: !!p.ok })) };
}
/** a cut-out of the figure for the widget, sent when its colours change and it stands still */
let shown = null, wait;
export function portrait(tries = 0) {
  if (!droid?.figure) return; clearTimeout(wait); wait = setTimeout(() => {
    const sig = metalOf() + JSON.stringify(paint('status')); if (sig === shown) return; const c = stage.s?.snap?.(); if (!c) { if (tries < 40) portrait(tries + 1); return; }
    const u = c.toDataURL('image/png'); if (droid.figure(u.slice(u.indexOf(',') + 1))) shown = sig;
  }, tries ? 3000 : 2500);
}
