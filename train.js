// Training: the running workout, routines, weekly sets, strength and joint pain.
import { html, useState, useEffect, Icon, Mark, Panel, Trend, Scale, Seg, cx } from './ui.js';
import * as S from './store.js';
import { flow, say, openSheet, closeSheet, startWorkout, editActive, tickSet, ghost, newEx, finishWorkout, discardWorkout, removeWorkout, pickZone } from './flow.js';
import { EXERCISES, GROUPS, ZONES, JOINTS, COLS, nameOf, exercise, mains, helpers, muscleState, suggest, setCount, volume, tons, minutes, lastSets, setText, strength, trained, records, weekSets, painNow, picks, loadRatio, loadWord } from './body.js';
import { Ticking } from './island.js';
import { Works } from './bodytab.js';
const { today, shift, day, edit, cfg, setCfg, cl, uid, nice, active } = S;


/* ---- running workout ---- */
function SetRow({ x, i, j, s, a }) {
  const c = COLS[x.k], put = (f, v) => editActive(w => { const q = w.ex[i].sets[j]; v = v.replace(',', '.').replace(/[^\d.]/g, ''); q[f] = q.ok ? +v || 0 : v; }), cell = (f, lab) => html`<input class="cell num" id=${`${f}${i}-${j}`} inputmode="decimal" enterkeyhint="next" aria-label=${`${x.n}, set ${j + 1}, ${lab}`} placeholder=${ghost(a, i, j, f) || '0'} value=${s[f] ?? ''} onFocus=${e => e.target.select()} onChange=${e => put(f, e.target.value)}/>`, p = lastSets(x.n, a.id)?.[j];
  return html`<li class=${cx('set', s.ok && 'ok')}><span class="num text-dim w-5">${j + 1}</span>${cell('a', c[0])}${c[1] ? cell('b', c[1]) : html`<span class="cell-x"/>`}${x.k === 't' ? html`<span class="cell-x"/>` : cell('r', 'effort, 1 to 10')}<button type="button" class="tick" role="checkbox" aria-checked=${!!s.ok} aria-label=${`Set ${j + 1} done`} onClick=${() => tickSet(i, j)}><${Icon} n="check" s=${20}/></button></li>`;
}
function Running({ a }) {
  const pain = painNow();
  return html`<div class="page"><header class="page-h"><div class="grow min-w-0"><h1>${a.name}</h1><p><${Ticking} from=${a.start}/> running, <span class="num">${setCount(a)}</span> sets done</p></div><button type="button" class="btn" onClick=${() => openSheet('ask', { title: 'Discard this workout?', text: 'The sets you ticked go with it', yes: 'Discard', go: discardWorkout })}>Discard</button></header>
    ${a.ex.map((x, i) => { const p = lastSets(x.n, a.id), bad = [...exercise(x.n).j].find(j => pain[j]); return html`<section class="panel" key=${i + x.n}><header class="flex items-start gap-2 mb-2"><div class="grow min-w-0"><h2 class="text-lg leading-tight">${x.n}</h2><p class="text-dim text-sm">${p ? 'Last time ' + p.slice(0, 4).map(s => setText(s, x.k)).join(', ') : 'First time'}</p><${Works} n=${x.n}/></div><button type="button" class="ib -mr-2 -mt-1" aria-label=${'Options for ' + x.n} onClick=${() => openSheet('exmenu', { i })}><${Icon} n="dots"/></button></header>
      ${bad && html`<p class=${cx('note mb-3', pain[bad] >= 3 && 'warn')}><${Icon} n="warn" s=${18}/>${JOINTS[bad]} pain logged at ${pain[bad]} of 5. Go lighter or swap it</p>`}
      <div class="set head"><span class="w-5"/><span>${COLS[x.k][0]}</span><span>${COLS[x.k][1]}</span><span>${x.k === 't' ? '' : 'RPE'}</span><span class="w-11"/></div><ul>${x.sets.map((s, j) => html`<${SetRow} key=${j} x=${x} i=${i} j=${j} s=${s} a=${a}/>`)}</ul><button type="button" class="btn-t mt-1" onClick=${() => editActive(w => w.ex[i].sets.push({ a: '', b: '', r: '', ok: false }))}>Add a set</button></section>`; })}
    <button type="button" class="btn w-full" onClick=${() => openSheet('pick', { to: 'workout' })}><${Icon} n="plus"/>Add exercise</button><button type="button" class="btn gold big w-full" onClick=${finishWorkout}>Finish workout</button></div>`;
}
export function ExMenu({ i }) { const x = active()?.ex[i]; if (!x) return null; const act = f => () => { closeSheet(); editActive(f); }; return html`<div class="grid gap-2"><button type="button" class="btn" disabled=${!i} onClick=${act(a => { [a.ex[i - 1], a.ex[i]] = [a.ex[i], a.ex[i - 1]]; })}>Move up</button><button type="button" class="btn" disabled=${x.sets.length < 2} onClick=${act(a => a.ex[i].sets.pop())}>Remove last set</button><button type="button" class="btn" onClick=${() => openSheet('works', { n: x.n })}>Change its muscles</button><button type="button" class="btn" onClick=${() => { const old = cl(active()); closeSheet(); editActive(a => a.ex.splice(i, 1)); say(x.n + ' removed', { icon: 'bin', undo: () => S.setActive(old) }); }}>Remove exercise</button></div>`; }

/* ---- choosing an exercise ---- */
/** tap once for main, again for helper, again for off */
function MuscleEdit({ m, set }) {
  return html`<div><p class="text-dim text-sm mb-3">Tap once for a main muscle, twice for a helper, and again to clear it</p><div class="flex flex-wrap gap-2">${ZONES.map(z => { const f = m[z]; return html`<button type="button" key=${z} class=${cx('chip', f && f < 1 && 'half')} aria-pressed=${f === 1} aria-label=${`${nameOf(z)}, ${f === 1 ? 'main' : f ? 'helper' : 'off'}`} onClick=${() => { const o = { ...m }; if (!f) o[z] = 1; else if (f === 1) o[z] = .5; else delete o[z]; set(o); }}>${nameOf(z)}${f && f < 1 ? html`<small>${f === .5 ? 'helps' : 'a little'}</small>` : null}</button>`; })}</div></div>`;
}
export function WorksSheet({ n }) {
  const [m, set] = useState({ ...exercise(n).m }), stock = EXERCISES.find(e => e.n === n), put = o => { const c = { ...cfg().customM }; o ? c[n] = o : delete c[n]; setCfg({ customM: c }); closeSheet(); };
  return html`<div class="grid gap-5"><p class="text-lg">${n}</p><${MuscleEdit} m=${m} set=${set}/><button type="button" class="btn gold big" onClick=${() => { put(m); say(n + ' updated', { icon: 'check' }); }}>Save</button>${stock && cfg().customM?.[n] ? html`<button type="button" class="btn" onClick=${() => put(null)}>Back to the original</button>` : null}</div>`;
}
export function Picker({ to, done }) {
  const [q, set] = useState(''), [own, setOwn] = useState(null), [z, setZ] = useState(null), t = q.trim(), lc = t.toLowerCase().replace(/[-\s]+/g, ' '), pain = painNow(), mine = Object.keys(cfg().custom || {}), all = [...mine, ...EXERCISES.filter(e => !mine.includes(e.n)).map(e => e.n)].map(exercise);
  const text = e => `${e.n} ${e.g} ${[...mains(e.n), ...helpers(e.n)].map(nameOf).join(' ')}`.toLowerCase().replace(/[-\s]+/g, ' '), hit = all.filter(e => (!z || e.m[z]) && (!lc || lc.split(' ').every(w => text(e).includes(w))));
  const take = n => { if (to === 'routine') return done(n); closeSheet(); editActive(a => a.ex.push(newEx(n))); setTimeout(() => scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 60); };
  if (own) return html`<div class="grid gap-5"><p>What does <b class="font-medium">${own.n}</b> train?</p><${MuscleEdit} m=${own.m} set=${m => setOwn({ ...own, m })}/><${Seg} label="Counted by" items=${[['s', 'kg and reps'], ['b', 'Reps'], ['h', 'Seconds'], ['t', 'Minutes']]} value=${own.k} onPick=${k => setOwn({ ...own, k })}/><div class="grid grid-cols-[1fr_2fr] gap-2"><button type="button" class="btn" onClick=${() => setOwn(null)}>Back</button><button type="button" class="btn gold" onClick=${() => { setCfg({ custom: { ...cfg().custom, [own.n]: own.k }, customM: { ...cfg().customM, [own.n]: own.m } }); take(own.n); }}>Add ${own.n}</button></div></div>`;
  const Row = e => { const j = [...e.j].find(j => pain[j]); return html`<li key=${e.n}><button type="button" onClick=${() => take(e.n)}><span class="grow text-left min-w-0"><span class="block">${e.n}</span><${Works} n=${e.n}/></span>${j && html`<span class="text-[#EA8A82] text-[13px]">Loads ${JOINTS[j].toLowerCase()}</span>`}<${Icon} n="plus" s=${18} c="text-gold"/></button></li>`; };
  const parts = z ? [['Main work', hit.filter(e => e.m[z] === 1).sort((a, b) => mains(a.n).length - mains(b.n).length)], ['Also works it', hit.filter(e => e.m[z] < 1).sort((a, b) => b.m[z] - a.m[z])]] : ['Yours', ...GROUPS].map(g => [g, hit.filter(e => e.g === g)]);
  return html`<div><div class="find"><input class="inp" type="search" aria-label="Search exercises" placeholder=${`Search ${all.length} exercises`} value=${q} onChange=${e => set(e.target.value)}/><div class="chips" role="group" aria-label="Filter by muscle"><button type="button" class="chip" aria-pressed=${!z} onClick=${() => setZ(null)}>All</button>${ZONES.map(x => html`<button type="button" key=${x} class="chip" aria-pressed=${z === x} onClick=${() => setZ(z === x ? null : x)}>${nameOf(x)}</button>`)}</div></div>
    ${t && !all.some(e => e.n.toLowerCase() === t.toLowerCase()) && html`<button type="button" class="btn w-full mt-3" onClick=${() => setOwn({ n: t.slice(0, 48), k: 's', m: z ? { [z]: 1 } : {} })}><${Icon} n="plus"/>Add “${t.slice(0, 48)}” as your own</button>`}
    ${parts.map(([g, L]) => L.length ? html`<section key=${g} class="mt-5"><h3 class="field-l">${g} <small class="num">${L.length}</small></h3><ul class="rows">${L.map(Row)}</ul></section>` : null)}</div>`;
}
export function RoutineSheet({ id }) {
  const old = cfg().routines.find(r => r.id === id), [r, set] = useState(() => old ? cl(old) : { name: '', ex: [] }), [pick, setPick] = useState(false);
  if (pick) return html`<div><button type="button" class="btn-t mb-2" onClick=${() => setPick(false)}>Back to the routine</button><${Picker} to="routine" done=${n => { set({ ...r, ex: [...r.ex, n] }); setPick(false); }}/></div>`;
  return html`<div class="grid gap-5"><label class="block"><span class="field-l">Name</span><input class="inp" maxlength="40" placeholder="Upper body" value=${r.name} onChange=${e => set({ ...r, name: e.target.value })}/></label>
    ${r.ex.length ? html`<ul class="rows">${r.ex.map((n, i) => html`<li key=${i + n} class="flex items-center"><span class="grow py-2">${n}</span><button type="button" class="ib" disabled=${!i} aria-label=${`Move ${n} up`} onClick=${() => { const ex = [...r.ex]; [ex[i - 1], ex[i]] = [ex[i], ex[i - 1]]; set({ ...r, ex }); }}><${Icon} n="up" s=${18}/></button><button type="button" class="ib" aria-label=${`Remove ${n}`} onClick=${() => set({ ...r, ex: r.ex.filter((_, q) => q !== i) })}><${Icon} n="x" s=${18}/></button></li>`)}</ul>` : html`<p class="text-dim">No exercises yet</p>`}
    <button type="button" class="btn" onClick=${() => setPick(true)}><${Icon} n="plus"/>Add exercise</button>
    <button type="button" class="btn gold" disabled=${!r.name.trim() || !r.ex.length} onClick=${() => { const R = cfg().routines, o = { id: id || uid(), name: r.name.trim(), ex: r.ex }; setCfg({ routines: id ? R.map(x => x.id === id ? o : x) : [...R, o] }); closeSheet(); }}>Save routine</button>
    ${old && html`<button type="button" class="btn" onClick=${() => { const R = cfg().routines; setCfg({ routines: R.filter(x => x.id !== id) }); closeSheet(); say('Routine deleted', { icon: 'bin', undo: () => setCfg({ routines: R }) }); }}>Delete routine</button>`}</div>`;
}

export function WorkoutSheet({ id, done }) {
  const w = S.workout(id); if (!w) return html`<p class="text-dim">This workout is gone</p>`; const pr = new Set(records(w).map(e => e.n)), zs = [...new Set(w.ex.flatMap(e => Object.entries(exercise(e.n).m).filter(([, f]) => f === 1).map(([z]) => z)))];
  return html`<div class="grid gap-6"><p class="text-dim">${nice(w.date)}${w.sample ? ', sample data' : ''}${w.from ? `, from ${w.from}` : ''}</p><dl class="facts three"><div><dt>Time</dt><dd><span class="num">${Math.round(minutes(w))}</span> <small>min</small></dd></div><div><dt>Sets</dt><dd class="num">${setCount(w)}</dd></div><div><dt>Volume</dt><dd class="num">${tons(volume(w))}</dd></div></dl>
    ${pr.size ? html`<p class="note"><${Icon} n="up" s=${18} c="text-gold"/>New best on ${[...pr].join(', ')}</p>` : null}
    <ul class="grid gap-4">${w.ex.map(e => html`<li key=${e.n}><p>${e.n}</p><p class="text-dim num text-sm">${e.sets.filter(s => s.ok).map(s => setText(s, e.k) + (s.r ? ` @${s.r}` : '')).join('  ·  ')}</p></li>`)}</ul>
    ${zs.length ? html`<button type="button" class="btn gold" onClick=${() => { closeSheet(); pickZone(zs[0]); setTimeout(() => pickZone(null), 2600); }}>See it on the figure</button>` : null}
    <div class="grid grid-cols-2 gap-2"><button type="button" class="btn" disabled=${!!active()} onClick=${() => { closeSheet(); startWorkout(w.name, w.ex.map(x => x.n)); }}>Do it again</button><button type="button" class="btn" onClick=${() => removeWorkout(id)}>Delete</button></div></div>`;
}

/* ---- pain ---- */
export function PainSheet({ j }) {
  const T = today(), v = painNow()[j] || 0, set = n => { edit(T, d => { d.pain = { ...d.pain, [j]: n }; }); }, hits = EXERCISES.filter(e => e.j.includes(j)).map(e => e.n);
  return html`<div class="grid gap-5"><${Scale} label=${JOINTS[j] + ' pain'} words=${['None', '1', '2', '3', '4', '5']} value=${v + 1} onPick=${n => set(n ? n - 1 : 0)}/><p class="text-dim text-sm">1 is a niggle, 5 is sharp enough to stop you. The rating counts for three days</p>
    ${v ? html`<div><p class="field-l">${v >= 4 ? 'Leave these out until it settles' : v >= 3 ? 'Swap or lighten these' : 'Watch these'}</p><p>${hits.join(', ')}</p></div>` : null}
    ${v >= 4 ? html`<p class="note warn"><${Icon} n="warn" s=${18}/>If it lasts more than a week, or there is swelling, numbness or it gives way, see a doctor or physio</p>` : null}<button type="button" class="btn gold" onClick=${closeSheet}>Done</button></div>`;
}

function Weekly() {
  const rows = weekSets().sort((a, b) => b.n - a.n), M = muscleState(), top = Math.max(24, ...rows.map(r => r.n)), [all, setAll] = useState(false);
  return html`<${Panel} title="Sets per muscle, last 7 days"><p class="text-dim text-sm -mt-1 mb-4">Most people grow well on 10 to 20. A helper muscle counts as half a set</p><ul class="bars"><li class="axis" aria-hidden="true"><span/><div><i style=${{ left: 10 / top * 100 + '%', width: 10 / top * 100 + '%' }}/><b style=${{ left: 10 / top * 100 + '%' }}>10</b><b style=${{ left: 20 / top * 100 + '%' }}>20</b></div><span/></li>
    ${rows.slice(0, all ? 17 : 8).map(r => html`<li key=${r.z}><button type="button" onClick=${() => pickZone(r.z)}><span>${nameOf(r.z)}</span><div><i class=${cx('band')} style=${{ left: 10 / top * 100 + '%', width: 10 / top * 100 + '%' }}/><em style=${{ width: r.n / top * 100 + '%' }}/></div><span class="num">${r.n}</span></button></li>`)}</ul><button type="button" class="btn-t mt-2" onClick=${() => setAll(!all)}>${all ? 'Show fewer' : 'Show all 17'}</button><//>`;
}
function Strength() {
  const list = trained().filter(n => strength(n).length).sort((a, b) => (exercise(b).k === 's') - (exercise(a).k === 's') || strength(b).length - strength(a).length), [n, set] = useState(null), cur = n && list.includes(n) ? n : list[0]; if (!cur) return null; const k = exercise(cur).k, p = strength(cur);
  return html`<${Panel} title="Strength"><label class="sel"><select aria-label="Exercise" value=${cur} onChange=${e => set(e.target.value)}>${list.map(x => html`<option key=${x}>${x}</option>`)}</select><${Icon} n="left" s=${18} c="-rotate-90"/></label><p class="text-dim text-sm mt-3">${{ s: 'Estimated one-rep max', b: 'Most reps in a set', t: 'Longest session', h: 'Longest hold' }[k]}</p><${Trend} key=${cur} label=${cur} line=${p} fmt=${v => ({ s: `${v} kg`, b: `${v} reps`, t: `${v} min`, h: `${v} s` })[k]} tick=${v => v}/><//>`;
}

export function Train() {
  const a = active(); if (a) return html`<${Running} a=${a}/>`;
  const sug = suggest(), R = cfg().routines, W = S.workouts(), pain = painNow(), [n, more] = useState(5), L = loadRatio(), lw = loadWord(L.ratio), resting = sug && sug.tired.length > sug.zs.length / 2;
  return html`<div class="page"><header class="page-h"><div class="grow"><h1>Train</h1><p>${W[0] ? `Last session ${gapWord(W[0].date)}` : 'No sessions yet'}</p></div></header>
    ${sug && html`<section class="panel lead"><p class="text-dim">${resting ? 'Closest to ready' : 'Freshest today'}</p><h2 class="text-[32px] leading-tight">${sug.r.name}</h2><p class="text-dim mt-1">${sug.why}</p>${lw && lw[2] === 'high' ? html`<p class="note warn mt-3"><${Icon} n="warn" s=${18}/>${lw[1]}</p>` : null}<button type="button" class="btn gold big w-full mt-5" onClick=${() => startWorkout(sug.r.name, sug.r.ex)}>Start ${sug.r.name}</button><button type="button" class="btn w-full mt-2" onClick=${() => { startWorkout('Workout', []); openSheet('pick', { to: 'workout' }); }}>Start empty</button></section>`}
    <${Panel} title="Routines" aside=${html`<button type="button" class="btn-t" onClick=${() => openSheet('routine', {})}>New</button>`}><ul class="rows">${R.map(r => html`<li key=${r.id} class="flex items-center gap-1"><button type="button" class="grow min-w-0" onClick=${() => openSheet('routine', { rid: r.id })}><span class="grow text-left min-w-0"><span class="block">${r.name}</span><small class="block text-dim text-[13px] truncate">${r.ex.join(', ')}</small></span></button><button type="button" class="btn btn-s shrink-0" onClick=${() => startWorkout(r.name, r.ex)}>Start</button></li>`)}</ul><//>
    <${Panel} title="Joint check-in"><p class="text-dim text-sm -mt-1 mb-3">Tap one that hurts. Exercises that load it get a warning</p><div class="grid grid-cols-3 gap-2">${Object.entries(JOINTS).map(([j, t]) => html`<button type="button" key=${j} class=${cx('joint', pain[j] && 'on')} onClick=${() => openSheet('pain', { j })}><span>${t}</span><span class="num">${pain[j] ? `${pain[j]} of 5` : 'Fine'}</span></button>`)}</div><//>
    <${Weekly}/><${Strength}/>
    ${W.length ? html`<${Panel} title="History"><ul class="rows">${W.slice(0, n).map(w => html`<li key=${w.id}><button type="button" onClick=${() => openSheet('workout', { id: w.id })}><span class="grow text-left"><span class="block">${w.name}</span><small class="block text-dim text-[13px]">${nice(w.date, { weekday: 'short', day: 'numeric', month: 'short' })}${w.sample ? ', sample' : ''}</small></span><span class="text-dim text-sm"><span class="num">${setCount(w)}</span> sets, <span class="num">${tons(volume(w))}</span></span><${Icon} n="right" s=${18} c="text-faint"/></button></li>`)}</ul>${W.length > n ? html`<button type="button" class="btn-t mt-1" onClick=${() => more(n + 10)}>Show more</button>` : null}<//>` : null}</div>`;
}
const gapWord = k => { const g = S.gap(k, today()); return g === 0 ? 'today' : g === 1 ? 'yesterday' : `${g} days ago`; };
