// The body screen: the figure with its views, and everything about one muscle.
import { html, useState, useEffect, useRef, useWide, Icon, Mark, Seg, Stepper, Scale, Days, cx } from './ui.js';
import * as S from './store.js';
import { flow, stage, openSheet, pickZone, logSet, openLog, closeLog } from './flow.js';
import { MUSCLES, ZONES, JOINTS, STATES, nameOf, alsoFor, helpers, mains, muscleState, forZone, picks, lastSets, kindOf, COLS, oneRep, tonnage, tons, ago, until, setText, readiness, readyWord, loadRatio, loadWord } from './body.js';
import { ranked, noteFor, HEAT } from './figure.js';
const { today, shift, day, edit, ui, setUi, nice, litres, total, cfg } = S;

export const MODES = [['status', 'Status'], ['fatigue', 'Fatigue'], ['volume', 'Volume'], ['wire', 'Wireframe'], ['xray', 'X-ray']];
const VIEWS = [['front', 'Front'], ['back', 'Back'], ['left', 'Left'], ['right', 'Right'], ['reset', 'Reset']];

function Legend({ mode }) {
  if (mode === 'fatigue') return html`<div class="legend"><span>Fresh</span><i class="scale-bar" style=${{ background: `linear-gradient(90deg,${HEAT.map(([t, c]) => `${c} ${t * 100}%`).join(',')})` }}/><span>High fatigue</span></div>`;
  if (mode === 'volume') return html`<div class="legend"><span>0</span><i class="scale-bar vol"/><span>${tons(Math.max(...ZONES.map(z => muscleState()[z].tons)))} in 7 days</span></div>`;
  return html`<div class="legend">${[['trained', 'Trained'], ['helped', 'Assisted'], ['recovering', 'Recovering'], ['strain', 'Fatigued'], ['none', 'None']].map(([s, t]) => html`<span key=${s}><${Mark} s=${s} z=${11}/>${t}</span>`)}</div>`;
}
export function Dock({ progress }) {
  const mode = ui.mode, [auto, setAuto] = useState(true), s = stage.s;
  return html`<div class="dock">${flow.lift ? null : html`<${Legend} mode=${mode}/>`}
    <div class="flex gap-2 items-stretch"><div class="glass dock-box grow min-w-0"><${Seg} small items=${VIEWS} label="Turn the figure" onPick=${v => { s?.turn(v); if (v === 'reset') pickZone(null); }}/></div>
      <button type="button" class="glass ib dock-ib" aria-label=${auto ? 'Stop turning by itself' : 'Turn by itself'} aria-pressed=${auto} onClick=${() => { if (s) { s.auto = !auto; s.idle = 9; s.wake(); } setAuto(!auto); }}><${Icon} n=${auto ? 'spin' : 'still'} s=${20}/></button>
      <button type="button" class="glass ib dock-ib" aria-label="All muscles in a list" onClick=${() => openSheet('muscles')}><${Icon} n="list" s=${20}/></button>
      <button type="button" class="glass ib dock-ib" aria-label="Replay the scan" onClick=${() => { pickZone(null); s?.turn('reset'); s?.replay(); }}><${Icon} n="scan" s=${20}/></button></div>
    <div class="glass dock-box"><${Seg} items=${MODES} value=${mode} label="Overlay" onPick=${m => setUi({ mode: m })}/></div></div>`;
}
export function Loading({ p, error }) { return error ? html`<div class="loading"><p>${error}</p><button type="button" class="btn btn-s mt-3" onClick=${() => openSheet('muscles')}>See the muscles as a list</button></div>` : html`<div class="loading" role="status"><p>Building your figure</p><p class="num text-[28px] font-light text-ink">${Math.round(p * 100)}%</p></div>`; }

/* ---- the short summary beside the figure ---- */
export function Summary() {
  const r = readiness(), w = readyWord(r.score), L = loadRatio(), lw = loadWord(L.ratio), M = muscleState(), n = s => ZONES.filter(z => M[z].state === s).length, T = today(), gold = n('today') + n('trained') + n('helped');
  return html`<div class="grid gap-5"><div><p class="text-dim">${nice(T)}</p><div class="flex items-end gap-4 mt-2"><span class="num text-[72px] leading-[.85] font-light">${r.score ?? '–'}</span><div class="pb-1"><p class="text-lg leading-tight">${w[0]}</p><p class="text-dim text-sm">${w[1]}</p></div></div></div>
    <dl class="facts"><div><dt>Trained this week</dt><dd class="num">${gold + n('recovering') + n('strain')} of 17</dd></div><div><dt>Still recovering</dt><dd class="num">${n('recovering') + n('strain')}</dd></div><div><dt>Load against usual</dt><dd><span class="num">${L.ratio ? L.ratio.toFixed(2) : '–'}</span> <small>${lw ? lw[0] : ''}</small></dd></div><div><dt>Water</dt><dd><span class="num">${litres(total(T))}</span> <small>of ${litres(cfg().goal)} L</small></dd></div></dl></div>`;
}
export function MuscleList() {
  const mode = ['wire', 'xray'].includes(ui.mode) ? 'status' : ui.mode, M = muscleState();
  return html`<ul class="rows">${ranked(mode).map(z => html`<li key=${z}><button type="button" onClick=${() => pickZone(z)}><${Mark} s=${M[z].state} z=${14}/><span class="grow text-left">${nameOf(z)}</span><span class="text-dim text-sm">${noteFor(z, mode)}</span><${Icon} n="right" s=${18} c="text-faint"/></button></li>`)}</ul>`;
}

/* ---- log a set ---- */
/** which muscles a lift trains, main ones first */
export const Works = ({ n }) => { const m = mains(n), h = helpers(n); return m.length + h.length ? html`<span class="works">${m.map(z => html`<b key=${z}>${nameOf(z)}</b>`)}${h.map(z => html`<i key=${z}>${nameOf(z)}</i>`)}</span>` : null; };
export function LogSet({ z, start, onDone }) {
  const list = forZone(z), also = alsoFor(z), first = start || (() => { const L = list.map(e => [e, S.workouts().find(w => w.ex.some(x => x.n === e.n))?.start || 0]).sort((a, b) => b[1] - a[1]); return L[0]?.[0].n; })();
  const fill = n => { const p = lastSets(n)?.at(-1), k = kindOf(n); return { n, k, a: p?.a ?? (k === 's' ? 20 : k === 'h' ? 30 : 0), b: p?.b ?? (k === 'h' ? 0 : 10), r: p?.r ?? 8 }; };
  const [v, set] = useState(() => fill(first)), e1 = v.k === 's' ? oneRep(v) : 0, bad = picks(z).avoid.find(e => e.n === v.n), run = S.active(), w = run || S.workout('q' + today()), now = w?.ex.find(e => e.n === v.n)?.sets.filter(s => s.ok) || [];
  return html`<div class="grid gap-5"><label class="block"><span class="field-l">Exercise</span><span class="sel"><select value=${v.n} onChange=${e => set(fill(e.target.value))}><optgroup label=${'Main work for ' + nameOf(z)}>${list.map(e => html`<option key=${e.n} value=${e.n}>${e.n}</option>`)}</optgroup>${also.length ? html`<optgroup label="Also works it">${also.map(e => html`<option key=${e.n} value=${e.n}>${e.n}</option>`)}</optgroup>` : null}</select><${Icon} n="left" s=${18} c="-rotate-90"/></span><${Works} n=${v.n}/></label>
    ${bad && html`<p class=${cx('note', bad.v >= 3 && 'warn')}><${Icon} n="warn" s=${18}/>This loads your ${JOINTS[bad.hit].toLowerCase()}, which you rated ${bad.v} of 5 for pain</p>`}
    <div class="flex flex-wrap gap-x-6 gap-y-4">${v.k !== 'h' && html`<div><p class="field-l">${v.k === 'b' ? 'Added weight' : 'Weight'}</p><${Stepper} label="weight" value=${v.a} set=${a => set({ ...v, a })} step=${2.5} max=${600} unit="kg"/></div>`}<div><p class="field-l">${v.k === 'h' ? 'Held for' : 'Reps'}</p><${Stepper} label=${v.k === 'h' ? 'seconds' : 'reps'} value=${v.k === 'h' ? v.a : v.b} set=${x => set(v.k === 'h' ? { ...v, a: x } : { ...v, b: x })} step=${v.k === 'h' ? 5 : 1} max=${v.k === 'h' ? 1800 : 200} unit=${v.k === 'h' ? 's' : ''}/></div></div>
    <div><p class="field-l">Effort <small>RPE ${v.r}, ${v.r >= 10 ? 'nothing left' : v.r === 9 ? '1 rep left' : `${10 - v.r} reps left`}</small></p><${Seg} label="Effort" items=${[6, 7, 8, 9, 10].map(n => [n, n])} value=${v.r} onPick=${r => set({ ...v, r })}/></div>
    ${v.k !== 'h' && html`<dl class="facts three">${v.k === 's' && html`<div><dt>Est. one-rep max</dt><dd><span class="num">${e1 ? e1.toFixed(1) : '–'}</span> <small>kg</small></dd></div>`}<div><dt>This set</dt><dd class="num">${tons(tonnage(v.n, v.k, { a: +v.a || 0, b: +v.b || 0 }))}</dd></div><div><dt>Sets today</dt><dd class="num">${now.length}</dd></div></dl>`}
    ${now.length ? html`<p class="text-dim text-sm">Today: ${now.map(s => setText(s, v.k)).join(', ')}</p>` : null}
    <div class="grid grid-cols-[1fr_2fr] gap-2"><button type="button" class="btn" onClick=${onDone}>Back</button><button type="button" class="btn gold" disabled=${v.k === 'h' ? !v.a : !v.b} onClick=${() => logSet(v.n, v.a, v.k === 'h' ? 0 : v.b, v.r)}>Save set</button></div></div>`;
}

/* ---- one muscle ---- */
function Options({ title, list, few = 6 }) {
  const [all, setAll] = useState(false), at = Object.fromEntries(S.workouts().slice(0, 40).flatMap((w, i) => w.ex.map(e => [e.n, 40 - i])).reverse()), L = [...list].sort((a, b) => (at[b.n] || 0) - (at[a.n] || 0)); if (!L.length) return null;
  return html`<div><p class="field-l">${title}</p><ul class="rows">${L.slice(0, all ? 99 : few).map(e => { const p = lastSets(e.n)?.at(-1); return html`<li key=${e.n}><button type="button" onClick=${() => openLog(e.n)}><span class="grow text-left">${e.n}</span><span class="text-dim text-sm num">${p ? setText(p, e.k) : ''}</span><${Icon} n="plus" s=${18} c="text-gold"/></button></li>`; })}</ul>${L.length > few ? html`<button type="button" class="btn-t mt-1" onClick=${() => setAll(!all)}>${all ? 'Show fewer' : `Show all ${L.length}`}</button>` : null}</div>`;
}
export function Inspector({ z }) {
  const o = muscleState()[z], [name, latin] = MUSCLES[z], [word, long] = STATES[o.state], T = today(), now = Date.now(), P = picks(z), d14 = Array.from({ length: 14 }, (_, i) => { const k = shift(T, i - 13); return { k, v: o.days[k] || 0 }; }), left = o.ready - now, sore = day(T).sore?.[z] || 0;
  if (flow.log) return html`<${LogSet} key=${z + flow.log} z=${z} start=${flow.log === true ? null : flow.log} onDone=${closeLog}/>`;
  return html`<div class="grid gap-6"><div class="flex items-center gap-2.5"><${Mark} s=${o.state} z=${18}/><div><p class="text-lg leading-tight">${word}</p><p class="text-dim text-sm">${o.state === 'strain' && sore >= 3 ? 'You marked it very sore' : long}</p></div></div>
    ${o.by.length ? html`<p class="text-dim text-sm -mt-3">Helped in ${o.by.slice(0, 4).join(', ')}${o.by.length > 4 ? ` and ${o.by.length - 4} more` : ''} this week</p>` : null}
    <dl class="facts three"><div><dt>Last trained</dt><dd><span class="num">${o.hours == null ? '–' : o.hours < 48 ? Math.round(o.hours) : Math.round(o.hours / 24)}</span> <small>${o.hours == null ? 'never' : o.hours < 48 ? 'h ago' : 'days ago'}</small></dd></div><div><dt>Sets, 7 days</dt><dd class="num">${Math.round(o.sets * 2) / 2}</dd></div><div><dt>Load, 7 days</dt><dd class="num">${tons(o.tons)}</dd></div></dl>
    ${left > 0 && html`<div><div class="flex justify-between text-sm mb-2"><span>Ready in <b class="num font-medium">${until(left)}</b></span><span class="text-dim">${new Date(o.ready).toLocaleDateString('en-GB', { weekday: 'long' })}, ${S.clock(S.hhmm(Math.round(o.ready / 36e5) * 36e5))}</span></div><div class="meter bronze"><i style=${{ transform: `scaleX(${Math.max(.02, 1 - left / (o.span * 36e5))})` }}/></div></div>`}
    ${o.pain.length ? html`<div class=${cx('note block', o.pain.some(p => p.v >= 3) && 'warn')}><p class="flex gap-2"><${Icon} n="warn" s=${18}/><span>${o.pain.map(p => `${JOINTS[p.j]} ${p.v} of 5`).join(', ')}. ${o.pain.some(p => p.v >= 4) ? 'Leave these out until it settles' : 'Go lighter on these or swap them'}</span></p><p class="mt-1 text-dim">${P.avoid.map(e => e.n).join(', ')}</p></div>` : null}
    <div><p class="field-l">Sets per day, last 14 days</p><${Days} label=${`${name} sets per day`} data=${d14} fmt=${v => `${Math.round(v * 2) / 2} sets`} h=${96}/></div>
    <dl class="facts"><div><dt>Best lift</dt><dd>${o.best ? html`<span class="num">${o.best.k === 's' ? o.best.v.toFixed(1) : o.best.v}</span> <small>${o.best.k === 's' ? 'kg est. max' : 'reps'}</small>` : html`<span class="num">–</span>`}</dd><dd class="sub">${o.best ? `${o.best.n}, ${nice(o.best.date, { day: 'numeric', month: 'short' })}` : 'Shows after your first weighted set'}</dd></div></dl>
    <div><p class="field-l mb-2">How sore is it?</p><${Scale} label=${name + ' soreness'} words=${['None', 'Bit', 'Sore', 'Very']} value=${sore + (day(T).sore && z in day(T).sore ? 1 : 0) || null} onPick=${v => edit(T, d => { d.sore = { ...d.sore, [z]: v ? v - 1 : 0 }; })}/></div>
    <${Options} title=${P.avoid.length ? 'Good options right now' : 'Main work'} list=${P.ok.length ? P.ok : P.avoid}/><${Options} title="Also works it" list=${alsoFor(z)} few=${4}/></div>`;
}
export const LogButton = () => flow.log ? null : html`<button type="button" class="btn gold big w-full" onClick=${() => openLog()}><${Icon} n="plus"/>Log set</button>`;
