// Today: water, schedule, gym, habits and supplements, and how the day went.
import { html, useState, useRef, Icon, Contours, Panel, Scale, Stepper, TimeIn, Field, cx } from './ui.js';
import * as S from './store.js';
import { flow, setView, openAsk, pending, steps, drink, undrink, DRINKS, openSheet, closeSheet, tickPlan, movePlan, goTab, startWorkout, say } from './flow.js';
import { suggest, setCount, volume, tons, minutes, gymDays } from './body.js';
import { Preview } from './island.js';
import { Moves } from './fit.js';
import { spot, checkInHere } from './place.js';
const { today, shift, day, edit, cfg, litres, total, clock, nice, vault } = S;

function Water({ k }) {
  const c = cfg(), t = total(k), n = Math.min(14, Math.max(4, Math.ceil(c.goal / c.cup))), left = c.goal - t, list = [...day(k).water].filter(w => w.ml).sort((a, b) => b.t - a.t), [all, setAll] = useState(false);
  const na = day(k).water.reduce((s, w) => s + (w.na || 0), 0), po = day(k).water.reduce((s, w) => s + (w.k || 0), 0);
  return html`<${Panel} title="Water"><div class="flex items-center justify-between gap-4"><div class="min-w-0"><p class="text-[56px] leading-none"><span class="num font-light">${litres(t)}</span><span class="text-dim text-xl"> L</span></p><p class="text-dim mt-2">${left > 0 ? `${litres(left)} L to go, about ${Math.ceil(left / c.cup)} glasses` : 'Goal reached'}</p>${na || po ? html`<p class="text-dim text-sm mt-1"><span class="num">${na}</span> mg sodium, <span class="num">${po}</span> mg potassium from drinks</p>` : null}</div><${Contours} n=${n} lit=${Math.min(n, Math.floor(t / c.cup + .01))} seed=${2} size=${132} c="shrink-0"/></div>
    <p class="text-faint text-[13px] mt-1">Each line is one ${c.cup} ml glass</p>
    <div class="grid grid-cols-2 gap-2 mt-4"><button type="button" class="btn" onClick=${() => drink(c.cup, 'water', k)}><${Icon} n="drop" s=${18} c="text-gold"/>${c.cup} ml</button><button type="button" class="btn" onClick=${() => drink(c.bottle, 'water', k)}><${Icon} n="drop" s=${18} c="text-gold"/>${c.bottle} ml</button><button type="button" class="btn" onClick=${() => drink(300, 'soda', k)}>Soda water, 300</button><button type="button" class="btn" onClick=${() => drink(300, 'ors', k)}>Electrolytes, 300</button></div>
    <button type="button" class="btn-t mt-1" onClick=${() => openSheet('drink', { k })}>Another amount</button>
    ${list.length ? html`<ul class="rows mt-2">${list.slice(0, all ? 40 : 3).map(w => html`<li key=${w.id} class="flex items-center gap-3"><span class="num text-dim text-sm w-[74px]">${clock(S.hhmm(w.t))}</span><span class="grow">${w.ml > 0 ? '' : '−'}<span class="num">${Math.abs(w.ml)}</span> ml${w.y ? `, ${DRINKS[w.y][0].toLowerCase()}` : ''}${w.src ? html`<small class="text-dim"> from ${w.src}</small>` : null}</span>${w.src ? null : html`<button type="button" class="ib" aria-label=${`Remove ${w.ml} ml`} onClick=${() => undrink(w.id, k)}><${Icon} n="x" s=${18}/></button>`}</li>`)}</ul>${list.length > 3 ? html`<button type="button" class="btn-t" onClick=${() => setAll(!all)}>${all ? 'Show fewer' : `Show all ${list.length}`}</button>` : null}` : null}<//>`;
}
export function DrinkSheet({ k }) {
  const [ml, set] = useState(350), [y, setY] = useState('water');
  return html`<div class="grid gap-5"><${Scale} label="Drink" words=${Object.values(DRINKS).map(d => d[0])} value=${Object.keys(DRINKS).indexOf(y) + 1} onPick=${i => i && setY(Object.keys(DRINKS)[i - 1])}/><div class="flex justify-center"><${Stepper} big label="millilitres" value=${ml} set=${set} step=${50} min=${10} max=${5000} unit="ml"/></div>${y !== 'water' && ml ? html`<p class="text-dim text-sm text-center">About ${Math.round(DRINKS[y][1] * ml / 100)} mg sodium and ${Math.round(DRINKS[y][2] * ml / 100)} mg potassium. Check your pack, brands differ</p>` : null}<button type="button" class="btn gold" disabled=${!ml} onClick=${() => { closeSheet(); drink(ml, y, k); }}>Add ${ml || 0} ml</button></div>`;
}

function Plan({ k }) {
  const d = day(k), P = S.sortPlan(d.plan), T = today(), isT = k === T, now = Date.now(), [txt, set] = useState(''), box = useRef(), live = isT ? P.filter(p => p.t && !p.ok && S.stampOf(k, p.t) <= now && (p.e ? S.stampOf(k, p.e) > now : now - S.stampOf(k, p.t) < 36e5)).pop()?.id : null;
  const add = () => { if (!txt.trim()) return box.current.focus(); edit(k, e => e.plan.push(...S.parse(txt))); set(''); };
  return html`<${Panel} title="Schedule" aside=${P.length ? html`<span class="text-dim text-sm num">${P.filter(p => p.ok).length}/${P.length} done</span>` : null}>
    ${P.length ? html`<ul class="plan">${P.map(p => html`<li key=${p.id} class=${cx(p.ok && 'done', p.id === live && 'live')}><button type="button" class="tick" role="checkbox" aria-checked=${!!p.ok} aria-label=${p.n} onClick=${() => tickPlan(p.id, k)}><${Icon} n="check" s=${18}/></button><button type="button" class="what" onClick=${() => openSheet('plan', { id: p.id, k })}><span class="num">${p.t ? clock(p.t) + (p.e ? ' – ' + clock(p.e) : '') : 'Any time'}</span><span>${p.n}</span></button></li>`)}</ul>` : html`<p class="text-dim">Nothing on it yet</p>`}
    <form class="mt-4" onSubmit=${e => { e.preventDefault(); add(); }}><div class="flex gap-2"><input ref=${box} class="inp grow min-w-0" aria-label="Add to schedule" placeholder="Lab 2-4pm" value=${txt} onChange=${e => set(e.target.value)} enterkeyhint="done"/><button type="submit" class="btn">Add</button></div><${Preview} text=${txt}/></form><//>`;
}
export function PlanSheet({ id, k }) {
  const p = day(k).plan.find(p => p.id === id), [v, set] = useState(() => p && { ...p }); if (!p || !v) return html`<p class="text-dim">This item is gone</p>`;
  return html`<div class="grid gap-5"><label class="block"><span class="field-l">What</span><input class="inp" maxlength="120" value=${v.n} onChange=${e => set({ ...v, n: e.target.value })}/></label><div class="grid grid-cols-2 gap-3"><label><span class="field-l">From</span><${TimeIn} label="From" value=${v.t} set=${t => set({ ...v, t })}/></label><label><span class="field-l">To</span><${TimeIn} label="To" value=${v.e} set=${e => set({ ...v, e })}/></label></div>
    <button type="button" class="btn gold" disabled=${!v.n.trim()} onClick=${() => { edit(k, d => { const q = d.plan.find(q => q.id === id); Object.assign(q, { n: v.n.trim(), t: v.t || null, e: v.t ? v.e || null : null }); }); closeSheet(); }}>Save</button>
    <div class="grid grid-cols-2 gap-2"><button type="button" class="btn" onClick=${() => { movePlan(id, k); closeSheet(); say('Moved to ' + nice(shift(k, 1), { weekday: 'long' }), { icon: 'cal' }); }}>Move to next day</button><button type="button" class="btn" onClick=${() => { edit(k, d => { d.plan = d.plan.filter(q => q.id !== id); }); closeSheet(); say('Deleted', { icon: 'bin', undo: () => edit(k, d => d.plan.push(S.cl(p))) }); }}>Delete</button></div></div>`;
}

function Gym({ k }) {
  const g = day(k).gym, W = S.workouts().filter(w => w.date === k), sug = suggest(), isT = k === today(), n = gymDays(k);
  const near = isT && g !== 'yes' ? html`<button type="button" class="btn w-full mt-3" onClick=${() => spot() ? checkInHere() : openSheet('gymspot')}><${Icon} n="pin" s=${20} c="text-gold"/>${spot() ? 'Check in by location' : 'Set up check-in by location'}</button>` : null;
  return html`<${Panel} title=${isT ? 'Did you go to the gym today?' : 'Did you go to the gym?'}><p class="text-dim text-sm -mt-2.5 mb-4">${n} of ${cfg().gymDays} days this week</p>
    <${Scale} label="Gym" words=${isT ? ['Yes', 'Later', 'Rest day', 'No'] : ['Yes', 'Rest day', 'No']} value=${(isT ? ['yes', 'later', 'rest', 'no'] : ['yes', 'rest', 'no']).indexOf(g) + 1 || null} onPick=${i => edit(k, d => { d.gym = i ? (isT ? ['yes', 'later', 'rest', 'no'] : ['yes', 'rest', 'no'])[i - 1] : null; })}/>
    ${near}${W.length ? html`<ul class="rows mt-3">${W.map(w => html`<li key=${w.id}><button type="button" onClick=${() => openSheet('workout', { id: w.id })}><${Icon} n="train" s=${20} c="text-gold"/><span class="grow text-left">${w.name}</span><span class="text-dim text-sm"><span class="num">${setCount(w)}</span> sets, <span class="num">${tons(volume(w))}</span></span><${Icon} n="right" s=${18} c="text-faint"/></button></li>`)}</ul>` : isT && sug && g !== 'rest' ? html`<button type="button" class="btn w-full mt-3" onClick=${() => S.active() ? goTab('train') : startWorkout(sug.r.name, sug.r.ex)}><${Icon} n="train" s=${20} c="text-gold"/>${S.active() ? 'Back to ' + S.active().name : 'Start ' + sug.r.name}</button>` : null}<//>`;
}

function Checks({ k }) {
  const d = day(k), H = cfg().habits, M = vault().meds; if (!H.length && !M.length) return html`<${Panel} title="Habits and supplements"><p class="text-dim">Add the things you want to tick off each day</p><div class="grid grid-cols-2 gap-2 mt-4"><button type="button" class="btn" onClick=${() => openSheet('habits')}>Add a habit</button><button type="button" class="btn" onClick=${() => openSheet('med')}>Add a supplement</button></div><//>`;
  const Row = ({ on, n, sub, go }) => html`<li><button type="button" class="check-row" role="checkbox" aria-checked=${!!on} onClick=${go}><i class="tick"><${Icon} n="check" s=${18}/></i><span class="grow text-left">${n}</span><span class="text-dim text-sm">${sub}</span></button></li>`;
  const streak = id => { let n = 0, x = k; if (!day(x).habits[id]) x = shift(x, -1); while (day(x).habits[id] && n < 400) { n++; x = shift(x, -1); } return n > 1 ? `${n} days in a row` : ''; };
  return html`<${Panel} title="Habits and supplements" aside=${html`<button type="button" class="btn-t" onClick=${() => openSheet('habits')}>Edit habits</button>`}><ul class="checks">${H.map(h => html`<${Row} key=${h.id} on=${d.habits[h.id]} n=${h.n} sub=${streak(h.id)} go=${() => edit(k, e => { e.habits[h.id] = !e.habits[h.id]; })}/>`)}${M.map(m => html`<${Row} key=${m.id} on=${d.meds[m.id]} n=${m.n} sub=${[m.dose, m.w].filter(Boolean).join(', ')} go=${() => edit(k, e => { e.meds[m.id] = !e.meds[m.id]; })}/>`)}</ul><//>`;
}
export function HabitSheet() {
  const [t, set] = useState(''), H = cfg().habits, add = n => { n = n.trim(); if (!n) return; S.setCfg({ habits: [...cfg().habits, { id: S.uid(), n }] }); set(''); }, sug = ['Stretch 10 minutes', 'Read 20 minutes', 'Study 1 hour', 'No junk food', 'Sleep before midnight'].filter(n => !H.some(h => h.n === n)).slice(0, 4);
  return html`<div class="grid gap-5">${H.length ? html`<ul class="rows">${H.map(h => html`<li key=${h.id} class="flex items-center"><span class="grow py-3">${h.n}</span><button type="button" class="ib" aria-label=${'Remove ' + h.n} onClick=${() => { const old = cfg().habits; S.setCfg({ habits: old.filter(x => x.id !== h.id) }); say('Habit removed', { icon: 'bin', undo: () => S.setCfg({ habits: old }) }); }}><${Icon} n="x" s=${18}/></button></li>`)}</ul>` : null}<form class="flex gap-2" onSubmit=${e => { e.preventDefault(); add(t); }}><input class="inp grow min-w-0" aria-label="New habit" placeholder="New habit" maxlength="60" value=${t} onChange=${e => set(e.target.value)}/><button type="submit" class="btn">Add</button></form>${sug.length ? html`<div class="flex flex-wrap gap-2">${sug.map(n => html`<button type="button" key=${n} class="btn btn-s" onClick=${() => add(n)}>${n}</button>`)}</div>` : null}</div>`;
}

function Evening({ k }) {
  const d = day(k), [n, note] = useState(d.note || ''), t = useRef();
  return html`<${Panel} title="How was the day?"><${Scale} label="Mood" words=${['Rough', 'Low', 'Okay', 'Good', 'Great']} value=${d.mood ?? null} onPick=${m => edit(k, e => { e.mood = m; })}/><textarea class="inp mt-3" rows="2" aria-label="Note" placeholder="A line about the day" value=${n} onChange=${e => { const v = e.target.value; note(v); clearTimeout(t.current); t.current = setTimeout(() => edit(k, x => { x.note = v; }), 500); }}/><//>`;
}

export function Today() {
  const k = flow.view, T = today(), isT = k === T, p = S.part();
  return html`<div class="page"><header class="page-h"><div class="grow min-w-0"><h1>${isT ? 'Today' : nice(k, { weekday: 'long' })}</h1><p>${nice(k, { weekday: isT ? 'long' : undefined, day: 'numeric', month: 'long' })}${day(k).sample && !isT ? ', sample data' : ''}</p></div><button type="button" class="ib" aria-label="Day before" onClick=${() => setView(shift(k, -1))}><${Icon} n="left"/></button><button type="button" class="ib" aria-label="Day after" disabled=${isT} onClick=${() => setView(shift(k, 1))}><${Icon} n="right"/></button></header>
    ${isT && pending() && html`<button type="button" class="btn gold w-full big" onClick=${() => openAsk(p)}>${p === 'am' ? 'Answer this morning’s questions' : 'Close out the day'}<span class="num opacity-70">${steps(p).length}</span></button>`}
    <${Water} key=${'w' + k} k=${k}/><${Moves} key=${'m' + k} k=${k}/><${Plan} key=${'p' + k} k=${k}/><${Gym} k=${k}/><${Checks} k=${k}/><${Evening} key=${'e' + k} k=${k}/></div>`;
}
