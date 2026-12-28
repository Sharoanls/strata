// The island at the top: a small black pill that shows what matters now and opens up to ask the daily questions.
import { html, useState, useEffect, useLayoutEffect, useRef, Icon, Stepper, Scale, Contours, cx } from './ui.js';
import * as S from './store.js';
import { flow, pending, steps, openAsk, nextAsk, backAsk, stopAsk, undoNow, drink, setWater, tickPlan, movePlan, goTab, startWorkout, running, tickSet, openSheet } from './flow.js';
import { suggest, gymDays } from './body.js';
import { behind, soon } from './remind.js';
import * as K from './crewdb.js';
import { here, checkInHere } from './place.js';
const { today, shift, day, edit, cfg, litres, total, clock, mmss, nice } = S;

const Rings = ({ f }) => html`<${Contours} n=${4} lit=${Math.round(Math.min(1, f) * 4)} seed=${2} size=${22} c="fat"/>`;
/** text that counts without re-rendering the app */
export function Ticking({ to, from }) { const r = useRef(); useEffect(() => { const f = () => { if (r.current) r.current.textContent = mmss(to ? to - Date.now() : Date.now() - from); }; f(); const t = setInterval(f, 250); return () => clearInterval(t); }, [to, from]); return html`<span class="num" ref=${r}/>`; }

function Bar({ icon, left, tag, right, label, tone }) { return html`<button type="button" class="isl-bar" aria-label=${label} onClick=${() => { if (S.rest || S.active() || !pending()) { flow.quick = true; S.bump(); } else openAsk(S.part()); }}><span class="l">${icon}<span class="truncate">${left}</span>${tag && html`<span class="num text-dim shrink-0">${tag}</span>`}</span><i/><span class=${cx('r', tone)}>${right}</span></button>`; }

function Quick() {
  const T = today(), c = cfg(), t = total(T), np = S.nextPlan(), run = running(), sug = !run && suggest();
  return html`<div class="isl-body"><div class="isl-top"><span>${nice(T, { weekday: 'long', day: 'numeric', month: 'short' })}</span><button type="button" class="ib" aria-label="Close" onClick=${stopAsk}><${Icon} n="x"/></button></div>
    ${run?.ex ? html`<div class="mb-5"><p class="text-dim text-sm">${S.rest ? 'Up next' : 'Now'}</p><p class="text-lg leading-snug">${run.ex}</p><p class="text-dim">Set <span class="num">${run.set}</span> of <span class="num">${run.of}</span>${run.aim ? html`, <span class="num">${run.aim}</span>` : ''}</p><div class="grid grid-cols-[1fr_auto] gap-2 mt-3"><button type="button" class=${cx('btn', !S.rest && 'gold')} onClick=${() => { tickSet(run.i, run.j); }}><${Icon} n="check"/>Set done</button><button type="button" class="btn" aria-label="Log by voice" onClick=${() => openSheet('voice', { go: 1 })}><${Icon} n="mic"/></button></div></div>` : null}
    ${S.rest && html`<div class="flex items-center justify-between gap-3 mb-5"><button type="button" class="btn" onClick=${() => S.setRest({ until: Math.max(Date.now() + 1e3, S.rest.until - 15e3) })}>−15 s</button><div class="text-center text-[40px] leading-none font-light"><${Ticking} to=${S.rest.until}/></div><button type="button" class="btn" onClick=${() => S.setRest({ until: S.rest.until + 15e3 })}>+15 s</button></div><button type="button" class="btn gold w-full mb-5" onClick=${() => { flow.quick = false; S.setRest(null); }}>Skip rest</button>`}
    <p class="text-dim text-sm">Water</p><p class="mt-0.5 mb-3 text-[26px] leading-tight"><span class="num">${litres(t)}</span> <span class="text-dim text-base">of ${litres(c.goal)} L</span></p>
    <div class="grid grid-cols-2 gap-2"><button type="button" class="btn" onClick=${() => { flow.quick = false; drink(c.cup, 'water', T); }}>+${c.cup} ml</button><button type="button" class="btn" onClick=${() => { flow.quick = false; drink(c.bottle, 'water', T); }}>+${c.bottle} ml</button></div>
    ${np && html`<p class="text-dim text-sm mt-5">Next, ${clock(np.t)}</p><p class="text-lg leading-snug">${np.n}</p>`}
    <div class="grid gap-2 mt-5"><button type="button" class="btn gold" onClick=${() => run || !sug ? goTab('train') : startWorkout(sug.r.name, sug.r.ex)}><${Icon} n="train"/>${run ? 'Back to ' + run.name : sug ? 'Start ' + sug.r.name : 'Start a workout'}</button>
    ${run ? null : html`<button type="button" class="btn" onClick=${() => openSheet('voice', { go: 1 })}><${Icon} n="mic"/>Log by voice</button>`}
    <button type="button" class="btn" onClick=${() => openAsk(S.part(), S.part() === 'am' ? steps('am') : null)}>${pending() ? 'Answer today’s questions' : 'Go through the questions again'}</button></div></div>`;
}

/* ---- the questions ---- */
export const Preview = ({ text }) => { const p = S.parse(text).slice(0, 8); return p.length ? html`<ul class="mt-3 grid gap-1.5" aria-live="polite">${p.map((x, i) => html`<li key=${i} class="flex gap-3 text-[15px]"><span class="num text-gold shrink-0 w-[96px]">${x.t ? clock(x.t) + (x.e ? '–' + clock(x.e) : '') : 'Any time'}</span><span class="min-w-0 break-words">${x.n}</span></li>`)}</ul>` : null; };
function AskWater({ k }) {
  const c = cfg(), [v, set] = useState(() => total(k));
  return html`<h2 tabindex="-1">How much water have you drunk today?</h2>
    <div class="flex items-center gap-4 my-4"><${Contours} n=${Math.min(14, Math.max(4, Math.ceil(c.goal / c.cup)))} lit=${Math.min(14, Math.floor(v / c.cup + .01))} seed=${2} size=${104}/><div class="min-w-0 grow"><p class="text-[40px] leading-none"><span class="num font-light">${litres(v)}</span><span class="text-dim text-lg"> L</span></p><p class="text-dim text-sm mt-1">${+(v / c.cup).toFixed(1)} glasses of ${c.cup} ml</p></div></div>
    <div class="grid grid-cols-3 gap-2 mb-3"><button type="button" class="btn" disabled=${v <= 0} onClick=${() => set(Math.max(0, v - c.cup))}>−1 glass</button><button type="button" class="btn" onClick=${() => set(Math.min(1e4, v + c.cup))}>+1 glass</button><button type="button" class="btn" onClick=${() => set(Math.min(1e4, v + c.bottle))}>+1 bottle</button></div>
    <button type="button" class="btn gold w-full" onClick=${() => { setWater(v, k); nextAsk(); }}>${v ? `Save ${litres(v)} L` : 'None yet'}</button>`;
}
function AskPlan({ k }) {
  const [t, set] = useState(S.ui.draft || ''), d = day(k), y = day(shift(k, -1)).plan.filter(p => !p.ok && !d.plan.some(z => z.n === p.n)), wk = shift(k, -7), lw = day(wk).plan.filter(p => !d.plan.some(z => z.n === p.n));
  return html`<h2 tabindex="-1">What’s today’s schedule?</h2>
    <textarea class="inp mt-4" rows="3" aria-label="Today’s schedule" placeholder="9am class, 2-4pm lab, gym at 6" value=${t} onChange=${e => { set(e.target.value); S.ui.draft = e.target.value; }}/><${Preview} text=${t}/>
    ${(y.length || lw.length) ? html`<div class="flex flex-wrap gap-2 mt-3">${y.length ? html`<button type="button" class="btn btn-s" onClick=${() => y.forEach(p => movePlan(p.id, shift(k, -1)))}>Bring ${y.length} from yesterday</button>` : ''}${lw.length ? html`<button type="button" class="btn btn-s" onClick=${() => edit(k, e => lw.forEach(p => e.plan.push({ ...S.cl(p), id: S.uid(), ok: false })))}>Same as last ${nice(wk, { weekday: 'long' })}</button>` : ''}</div>` : null}
    ${d.plan.length ? html`<p class="text-dim text-sm mt-3">${d.plan.length} already on today’s schedule</p>` : null}
    <button type="button" class="btn gold w-full mt-4" onClick=${() => { if (t.trim()) edit(k, e => e.plan.push(...S.parse(t))); S.setUi({ draft: '' }); nextAsk(); }}>${t.trim() ? 'Add to schedule' : d.plan.length ? 'Keep it as it is' : 'Nothing planned'}</button>`;
}
function AskGym({ k, p }) {
  const set = v => { edit(k, d => { d.gym = v; }); nextAsk(); }, n = gymDays(k);
  return html`<h2 tabindex="-1">Did you go to the gym today?</h2><p class="text-dim text-[15px] mt-1">${n ? `${n} of ${cfg().gymDays} days so far this week` : `Your week starts at 0 of ${cfg().gymDays} days`}</p>
    <div class="grid gap-2 mt-4"><button type="button" class="btn big" onClick=${() => set('yes')}><${Icon} n="check"/>Yes, I went</button>${p === 'pm' ? html`<button type="button" class="btn big" onClick=${() => set('no')}>No, I missed it</button>` : html`<button type="button" class="btn big" onClick=${() => set('later')}>Not yet, going later</button>`}<button type="button" class="btn big" onClick=${() => set('rest')}>It’s a rest day</button></div>`;
}
function AskBody({ k }) {
  const d = day(k), [v, set] = useState(() => ({ sleep: d.sleep ?? 7, soreness: d.soreness ?? null, stress: d.stress ?? null }));
  return html`<h2 tabindex="-1">How did you sleep, and how do you feel?</h2>
    <div class="mt-4 grid gap-4"><div class="flex items-center justify-between gap-3"><span>Sleep</span><${Stepper} label="hours of sleep" value=${v.sleep} set=${x => set({ ...v, sleep: x })} step=${.5} max=${16} unit="h"/></div>
    <div><p class="mb-2">Soreness</p><${Scale} label="Soreness" words=${['None', 'Slight', 'Some', 'Sore', 'Very']} value=${v.soreness} onPick=${x => set({ ...v, soreness: x })}/></div><div><p class="mb-2">Stress</p><${Scale} label="Stress" words=${['Calm', 'Low', 'Some', 'High', 'Very']} value=${v.stress} onPick=${x => set({ ...v, stress: x })}/></div></div>
    <div class="grid grid-cols-[1fr_2fr] gap-2 mt-5"><button type="button" class="btn" onClick=${nextAsk}>Skip</button><button type="button" class="btn gold" onClick=${() => { edit(k, e => { for (const f in v) if (v[f] != null) e[f] = v[f]; }); nextAsk(); }}>Save</button></div>`;
}
function AskLeft({ k }) {
  const left = S.sortPlan(day(k).plan).filter(p => !p.ok); useEffect(() => { if (!left.length) nextAsk(); }, [left.length]);
  return html`<h2 tabindex="-1">Did these get done?</h2><ul class="grid gap-2 my-4">${left.slice(0, 5).map(p => html`<li key=${p.id} class="flex items-center gap-2"><span class="grow min-w-0 break-words">${p.n}</span><button type="button" class="btn btn-s" onClick=${() => tickPlan(p.id, k)}>Done</button><button type="button" class="btn btn-s" onClick=${() => movePlan(p.id, k)}>Tomorrow</button></li>`)}</ul><button type="button" class="btn gold w-full" onClick=${nextAsk}>Leave the rest</button>`;
}
function AskMood({ k }) {
  const d = day(k), [m, set] = useState(d.mood ?? null), [n, note] = useState(d.note || '');
  return html`<h2 tabindex="-1">How was the day?</h2><div class="my-4"><${Scale} label="Mood" words=${['Rough', 'Low', 'Okay', 'Good', 'Great']} value=${m} onPick=${set}/></div><textarea class="inp" rows="2" aria-label="Note" placeholder="One line about today, if you like" value=${n} onChange=${e => note(e.target.value)}/><button type="button" class="btn gold w-full mt-4" onClick=${() => { edit(k, e => { if (m) e.mood = m; if (n.trim() || e.note) e.note = n.trim(); }); nextAsk(); }}>Finish the day</button>`;
}
const Q = { water: AskWater, plan: AskPlan, gym: AskGym, body: AskBody, left: AskLeft, mood: AskMood };
function Ask() {
  const a = flow.ask, C = Q[a.list[a.i]], n = a.list.length;
  return html`<div class="isl-body"><div class="isl-top">${a.i ? html`<button type="button" class="ib -ml-2" aria-label="Back" onClick=${backAsk}><${Icon} n="left"/></button>` : html`<span/>`}<span class="dots" aria-label=${`Question ${a.i + 1} of ${n}`}>${a.list.map((_, i) => html`<i key=${i} class=${i <= a.i ? 'on' : ''}/>`)}</span><button type="button" class="ib" aria-label="Answer later" onClick=${stopAsk}><${Icon} n="x"/></button></div><${C} key=${a.list[a.i] + a.k} k=${a.k} p=${a.p}/></div>`;
}

export function Island() {
  const inner = useRef(), [h, setH] = useState(38), T = today(), c = cfg(), t = total(T), run = running(), np = S.nextPlan(), mins = np ? Math.round((S.stampOf(T, np.t) - Date.now()) / 6e4) : 1e9;
  let mode, w, body; const f = t / c.goal, gym = !run && soon(), dry = behind();
  if (flow.ask) { mode = 'ask' + flow.ask.list[flow.ask.i]; w = 0; body = html`<${Ask}/>`; }
  else if (flow.quick) { mode = 'quick'; w = 0; body = html`<${Quick}/>`; }
  else if (flow.toast) { mode = 'toast'; w = flow.toast.undo ? 290 : 250; body = html`<div class="isl-bar"><span class="l">${flow.toast.icon && html`<${Icon} n=${flow.toast.icon} s=${18} c="text-gold"/>`}<span class="truncate">${flow.toast.text}</span></span><i/>${flow.toast.undo ? html`<button type="button" class="undo" onClick=${undoNow}>Undo</button>` : html`<span/>`}</div>`; }
  else if (S.rest) { mode = 'rest'; w = run?.ex ? 262 : 204; body = html`<${Bar} label="Rest timer" icon=${html`<${Icon} n="clock" s=${18} c="text-gold"/>`} left=${run?.ex || 'Rest'} tag=${run?.ex && `${run.set}/${run.of}`} right=${html`<${Ticking} to=${S.rest.until}/>`} tone="hot"/>`; }
  else if (run) { mode = 'work'; w = run.ex ? 262 : 220; body = html`<${Bar} label="Workout running" icon=${html`<${Icon} n="train" s=${18} c="text-gold"/>`} left=${run.ex || run.name} tag=${run.ex && `${run.set}/${run.of}`} right=${html`<${Ticking} from=${run.start}/>`} tone="hot"/>`; }
  else if (pending() && S.ready()) { mode = 'pend'; w = 226; body = html`<${Bar} label="Answer today’s questions" icon=${html`<${Rings} f=${f}/>`} left="Check in" right=${steps(S.part()).length + ' left'} tone="hot"/>`; }
  else if (np && mins <= 60) { mode = 'next'; w = 236; body = html`<${Bar} label=${'Next: ' + np.n} icon=${html`<${Icon} n="cal" s=${18} c="text-gold"/>`} left=${np.n} right=${mins < 1 ? 'now' : mins + ' min'} tone="hot"/>`; }
  else if (here.on && !run) { mode = 'here'; w = 262; body = html`<button type="button" class="isl-bar" aria-label="You’re at the gym. Check in" onClick=${() => { here.on = false; K.crew().code ? goTab('crew') : checkInHere(); }}><span class="l"><${Icon} n="pin" s=${18} c="text-gold"/><span class="truncate">At the gym</span></span><i/><span class="r hot">Check in</span></button>`; }
  else if (gym) { mode = 'gym'; w = 236; body = html`<${Bar} label="Your usual gym time" icon=${html`<${Icon} n="train" s=${18} c="text-gold"/>`} left="Gym time" right=${gym.min > 0 ? gym.min + ' min' : 'now'} tone="hot"/>`; }
  else if (dry) { mode = 'dry'; w = 236; body = html`<${Bar} label="Water is behind" icon=${html`<${Rings} f=${f}/>`} left="Water" right=${html`${litres(dry)} L behind`} tone="hot"/>`; }
  else { mode = 'idle'; w = 196; body = html`<${Bar} label="Quick actions" icon=${html`<${Rings} f=${f}/>`} left=${html`<span class="num">${litres(t)}</span> L`} right=${np ? clock(np.t) : Math.round(f * 100) + '%'}/>`; }
  if (w) w = Math.min(w, innerWidth - 124); // never over the round buttons on either side
  const open = !!(flow.ask || flow.quick);
  useLayoutEffect(() => { const o = new ResizeObserver(() => inner.current && setH(inner.current.offsetHeight)); o.observe(inner.current); return () => o.disconnect(); }, []);
  useEffect(() => { if (open) { const id = setTimeout(() => inner.current?.querySelector('h2')?.focus({ preventScroll: true }), 40); return () => clearTimeout(id); } }, [mode]);
  return html`<div id="isl" class=${cx(open && 'open', mode === 'toast' && 'toast')} style=${{ width: w ? w + 'px' : 'var(--iw)', height: h + 'px' }} role=${open ? 'dialog' : null} aria-label=${open ? 'Today' : null}><div ref=${inner} class="isl-in" style=${{ width: w ? w + 'px' : 'var(--iw)' }}><div key=${mode} class="isl-sw">${body}</div></div></div><p class="sr-only" role="status">${flow.toast?.text || ''}</p>`;
}
