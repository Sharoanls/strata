// Say it instead of typing it: "bench press 80 kilos 8 reps", "500 ml of water", "rest two minutes".
import { html, useState, useEffect, useRef, Icon, cx } from './ui.js';
import * as S from './store.js';
import { flow, openSheet, closeSheet, say, drink, logSet, startWorkout, finishWorkout, running } from './flow.js';
import { EXERCISES, exercise, kindOf, lastSets, setText } from './body.js';
import { FOODS, search, portion } from './foods.js';
const { cfg, edit, today, uid } = S;

/* ---- numbers said as words ---- */
const ONE = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 }, TEN = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
export function digits(text) {
  const T = text.toLowerCase().replace(/(\d),(\d{3})\b/g, '$1$2').replace(/(\d),(\d)/g, '$1.$2').replace(/([a-z])-([a-z])/g, '$1 $2').replace(/(\d)\s*(kgs?|kilos?|kilograms?|ml|l|reps?|x|×|s|km)\b/g, '$1 $2').replace(/[^\w\s.×]/g, ' ').replace(/\.(?!\d)/g, ' ').split(/\s+/).filter(Boolean), out = [];
  for (let i = 0; i < T.length;) {
    let w = T[i], v = null, j = i; if (w in TEN) { v = TEN[w]; j++; if (ONE[T[j]] > 0 && ONE[T[j]] < 10) v += ONE[T[j++]]; } else if (w in ONE) { v = ONE[w]; j++; }
    if (T[j] === 'hundred' && (v != null || w === 'hundred' || w === 'a')) { v = (v ?? 1) * 100; j++; if (T[j] === 'and') j++; if (T[j] in TEN) { v += TEN[T[j++]]; if (ONE[T[j]] > 0 && ONE[T[j]] < 10) v += ONE[T[j++]]; } else if (T[j] in ONE) v += ONE[T[j++]]; } else if (w === 'hundred') { v = 100; j = i + 1; } else if (w === 'a' && T[i + 1] === 'hundred') { v = 100; j = i + 2; }
    if (v == null && /^\d+(\.\d+)?$/.test(w)) { v = +w; j = i + 1; }
    if (v != null) { if (T[j] === 'point' && (T[j + 1] in ONE || /^\d+$/.test(T[j + 1] || ''))) { v = +`${v}.${T[j + 1] in ONE ? ONE[T[j + 1]] : T[j + 1]}`; j += 2; } else if (T[j] === 'and' && T[j + 1] === 'a' && T[j + 2] === 'half') { v += .5; j += 3; } out.push(String(v)); i = j; } else { out.push(w); i++; }
  }
  return out.join(' ');
}

/* ---- which exercise ---- */
const norm = t => ` ${t.toLowerCase().replace(/[-’']/g, ' ').replace(/\bdb\b/g, 'dumbbell').replace(/\bbb\b/g, 'barbell').replace(/\bohp\b/g, 'overhead press').replace(/\brdls?\b/g, 'romanian deadlift').replace(/\bbench\b(?! (press|dip))/g, 'bench press').replace(/\b(pull|push|chin|sit|step) ?ups?\b/g, '$1 up').replace(/\s+/g, ' ')} `, stem = w => w.replace(/(sse|she|che)s$/, m => m.slice(0, -1)).replace(/([^s])s$/, '$1');
const words = t => norm(t).trim().split(' ').filter(Boolean).map(stem);
export function findEx(text, near = []) {
  const W = new Set(words(text)); let best = null;
  for (const n of [...new Set([...near, ...Object.keys(cfg().custom || {}), ...EXERCISES.map(e => e.n)])]) { const w = words(n), hit = w.filter(x => W.has(x)).length; if (!hit) continue; const all = hit === w.length, pts = (all ? 10 : 0) + hit * 2 - (w.length - hit) * 1.5 + (near.includes(n) ? all ? 1.5 : 3 : 0) + (lastSets(n) ? .5 : 0); if ((all || hit >= Math.max(1, w.length - 1) && (hit > 1 || near.includes(n))) && (!best || pts > best.pts)) best = { n, pts }; }
  return best?.n || null;
}

/* ---- what was meant ---- */
const num = '(\\d+(?:\\.\\d+)?)', get = (t, re) => { const m = t.match(new RegExp(re)); return m ? +m[1] : null; };
/** turns one sentence into something to save, or null. Nothing is saved here */
export function understand(said) {
  const t = digits(said), run = S.active(), cur = running(); if (!t) return null;
  if (/^(finish|end|stop)\b.*\bworkout/.test(t)) return run ? { kind: 'finish', text: 'Finish ' + run.name } : { kind: 'no', text: 'No workout is running' };
  if (/\b(start|begin)\b/.test(t)) { const r = cfg().routines.map(r => ({ r, hit: words(r.name).filter(w => words(t).includes(w)).length })).sort((a, b) => b.hit - a.hit)[0]; if (r?.hit) return run ? { kind: 'no', text: 'Finish the current workout first' } : { kind: 'start', r: r.r, text: 'Start ' + r.r.name }; }
  if (/^(skip|stop|end)\b.*\brest/.test(t)) return { kind: 'rest', s: 0, text: 'Skip the rest' };
  if (/\brest\b/.test(t)) { const m = get(t, num + ' min') || 0, s = get(t, num + ' s(?:ec|$)') || 0, v = Math.round(m * 60 + s) || get(t, 'rest (?:for )?' + num); if (v) return v > 1800 ? null : { kind: 'rest', s: v, text: `Rest for ${S.mmss(v * 1000)}` }; }
  if (/\b(water|glass|glasses|bottle|drank|drink)\b/.test(t) && !/\b(rep|kg|kilo)/.test(t)) {
    const l = get(t, num + ' (?:l|lit(?:er|re)s?)\\b'), ml = get(t, num + ' (?:ml|mil)'), n = get(t, num + ' (?:glass|bottle|cup)') ?? 1, half = /half (?:a |an )?(?:lit|l\b)/.test(t), quarter = /quarter (?:of a |a )?(?:lit|l\b)/.test(t);
    const v = Math.round(ml ?? (l != null ? l * 1000 : half ? 500 : quarter ? 250 : /bottle/.test(t) ? n * cfg().bottle : /glass|cup/.test(t) ? n * cfg().cup : get(t, num) >= 50 ? get(t, num) : 0)); if (v >= 10 && v <= 5000) return { kind: 'water', ml: v, text: `${v} ml of water` };
  }
  if (/\b(slept|sleep)\b/.test(t)) { const h = get(t, num + ' ?h') ?? get(t, num), v = h != null ? h + (get(t, num + ' min') || 0) / 60 : null; if (v > 0 && v <= 16) return { kind: 'sleep', v: Math.round(v * 100) / 100, text: `Slept ${+v.toFixed(1)} hours` }; }
  if (/\b(i weigh|my weight|body ?weight is|weighed)\b/.test(t)) { const v = get(t, num); if (v >= 25 && v <= 300) return { kind: 'weight', v, text: `Body weight ${v} kg` }; }
  if (/\b(ate|had|eaten|eating)\b/.test(t)) { const q = t.replace(/^.*?\b(ate|had|eaten|eating)\b/, '').replace(/\b(a|an|some|of|and|the|plate|plates|bowl|bowls|piece|pieces|cup|cups|for|breakfast|lunch|dinner|today)\b/g, ' '), n = get(q, num) ?? 1, f = search([...(cfg().foods || []), ...FOODS], q.replace(/[\d.]+/g, ' ').trim())[0]; if (f && n > 0 && n <= 20) { const p = portion(f, n); return { kind: 'food', f: p, text: `${p.n}, ${p.kc} kcal` }; } }
  const near = run ? run.ex.map(e => e.n) : [], n = findEx(t, near) || (/\d/.test(t) ? cur?.ex : null); if (!n) return null;
  const k = kindOf(n), p = lastSets(n)?.at(-1), r = get(t, '(?:rpe|effort) (?:of )?' + num), left = get(t, num + ' (?:reps? )?(?:left|in reserve)'), clean = t.replace(/(?:rpe|effort)(?: of)? \d+(?:\.\d+)?/, ' ').replace(/\d+(?:\.\d+)? (?:reps? )?(?:left|in reserve)/, ' ');
  const rpe = r != null ? S.clamp(r, 1, 10) : left != null ? S.clamp(10 - left, 1, 10) : null, sets = S.clamp(get(clean, num + ' sets?') || 1, 1, 10), q = clean.replace(/\d+(?:\.\d+)? sets?(?: of)?/, ' '), lone = (q.match(/\d+(?:\.\d+)?/g) || []).map(Number); let a, b;
  if (k === 'h') { a = Math.round((get(q, num + ' min') || 0) * 60 + (get(q, num + ' s') || 0)) || lone[0]; b = 0; if (!(a > 0 && a <= 3600)) return null; }
  else if (k === 't') { a = get(q, num + ' min') ?? lone[0]; b = get(q, num + ' (?:km|kilomet)') || 0; if (!(a > 0 && a <= 600)) return null; }
  else {
    a = get(q, num + ' (?:kg|kilo|added)'); if (a == null) { const lb = get(q, num + ' (?:lb|pound)'); if (lb != null) a = Math.round(lb * .4536 * 4) / 4; } b = get(q, num + ' (?:rep|time)');
    if (a == null && b == null) { if (lone.length > 1) [a, b] = lone; else if (lone.length) k === 'b' || run && p ? b = lone[0] : a = lone[0]; } else if (a == null) a = lone.find(x => x !== b); else if (b == null) b = lone.find(x => x !== a);
    a ??= k === 'b' ? 0 : p?.a; if (a == null || !(b > 0)) return { kind: 'ask', n, text: `${n}: say the weight and the reps, like “80 kilos, 8 reps”` }; b = Math.round(b); if (b > 200 || a > 600) return null;
  }
  return { kind: 'set', n, a, b, r: rpe, sets, text: `${n}, ${sets > 1 ? sets + ' sets of ' : ''}${setText({ a, b }, k)}${rpe ? `, effort ${rpe}` : ''}` };
}
export function act(x) {
  const T = today(); if (x.kind === 'set') { const old = S.active() && S.cl(S.active()), id = 'q' + T, was = S.workout(id) && S.cl(S.workout(id)); for (let i = 0; i < x.sets; i++) logSet(x.n, x.a, x.b, x.r); if (x.sets > 1) say(`${x.sets} sets saved`, { icon: 'check', undo: () => old ? S.setActive(old) : was ? S.saveWorkout(was) : S.dropWorkout(id) }); if (S.active()) S.setRest({ until: Date.now() + cfg().rest * 1e3 }); }
  else if (x.kind === 'water') drink(x.ml, 'water', T); else if (x.kind === 'rest') { S.setRest(x.s ? { until: Date.now() + x.s * 1e3 } : null); say(x.s ? x.text : 'Rest skipped', { icon: 'clock' }); }
  else if (x.kind === 'start') startWorkout(x.r.name, x.r.ex); else if (x.kind === 'finish') finishWorkout();
  else if (x.kind === 'sleep' || x.kind === 'weight') { const f = x.kind, was = S.day(T)[f]; edit(T, d => { d[f] = x.v; }); say(x.text, { icon: 'check', undo: () => edit(T, d => { d[f] = was; }) }); }
  else if (x.kind === 'food') { const id = uid(); edit(T, d => d.food.push({ id, t: Date.now(), ...x.f })); say(x.f.n + ' added', { icon: 'check', undo: () => edit(T, d => { d.food = d.food.filter(f => f.id !== id); }) }); }
}

/* ---- the microphone: Android's own voice typing in the app, the browser's on the website ---- */
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition; let hear;
export const canHear = () => !!(S.droid?.listen ? S.droid.canListen() : Rec);
window.wlHeard = o => { const f = hear; hear = null; f?.(o); };
function listen(cb) {
  if (S.droid?.listen) { hear = cb; S.droid.listen(); return () => { hear = null; }; }
  const r = new Rec(); let got = false; r.lang = /^en/i.test(navigator.language) ? navigator.language : 'en-IN'; r.maxAlternatives = 3; r.onresult = e => { got = true; cb({ text: [...e.results[0]].map(a => a.transcript) }); }; r.onerror = e => { got = true; cb({ error: e.error }); }; r.onend = () => { if (!got) cb({ text: [] }); }; r.start(); return () => { got = true; r.abort(); };
}
export function VoiceSheet({ go }) {
  const [t, set] = useState(''), [on, setOn] = useState(false), [msg, setMsg] = useState(null), stop = useRef(), x = t.trim() ? understand(t) : null, ok = x && !['no', 'ask'].includes(x.kind), run = running();
  const start = () => { setMsg(null); setOn(true); try { stop.current = listen(o => { setOn(false); if (o.error) return setMsg(o.error === 'not-allowed' ? 'The microphone is turned off for this page. You can type it instead' : o.error === 'none' ? 'This phone has no voice typing. You can type it instead' : 'That didn’t work. Try again or type it'); const L = o.text || []; if (!L.length) return setMsg('Nothing heard. Try again'); set(L.find(s => { const u = understand(s); return u && !['no', 'ask'].includes(u.kind); }) || L[0]); }); } catch { setOn(false); setMsg('That didn’t work. Try again or type it'); } };
  useEffect(() => { if (go && canHear()) start(); return () => stop.current?.(); }, []);
  const save = () => { const u = x; closeSheet(); act(u); };
  return html`<div class="grid gap-5">${canHear() ? html`<button type="button" class=${cx('btn big', !ok && 'gold', on && 'hearing')} onClick=${on ? () => { stop.current?.(); setOn(false); } : start}><${Icon} n="mic"/>${on ? 'Listening' : t ? 'Say it again' : 'Tap and speak'}</button>` : null}
    <form onSubmit=${e => { e.preventDefault(); if (ok) save(); }}><label><span class="field-l">${canHear() ? 'Or type it' : 'Type it like you’d say it'}</span><input class="inp" enterkeyhint="done" placeholder="Bench press 80 kilos 8 reps" maxlength="160" value=${t} onChange=${e => set(e.target.value)}/></label></form>
    <div aria-live="polite">${msg ? html`<p class="note"><${Icon} n="warn" s=${18}/>${msg}</p>` : x ? html`<div class="note block"><p class="text-dim text-sm">${ok ? 'This will be saved' : 'Not saved yet'}</p><p class="text-lg leading-snug">${x.text}</p></div>` : t.trim() ? html`<p class="note"><${Icon} n="warn" s=${18}/>I didn’t get that. Name the exercise, the weight and the reps</p>` : null}</div>
    ${ok ? html`<button type="button" class="btn gold big" onClick=${save}>${x.kind === 'start' ? 'Start' : x.kind === 'finish' ? 'Finish' : x.kind === 'rest' ? 'OK' : 'Save'}</button>` : null}
    <div class="text-dim text-sm"><p class="mb-1">You can say</p><ul class="grid gap-1">${[run ? '80 kilos, 8 reps, effort 9' : 'Bench press 80 kilos 8 reps', '3 sets of 12 pull-ups', '500 ml of water', 'Rest two minutes', `Start ${cfg().routines[0]?.name || 'push'}`, 'I slept seven and a half hours', 'Ate two idli'].map(s => html`<li key=${s}>“${s}”</li>`)}</ul></div>
    <p class="fine">${S.droid ? 'Your phone’s voice typing turns speech into text. Strata only gets the text' : 'Your browser turns speech into text, and may send the sound to its maker to do it. Strata only keeps the text'}</p></div>`;
}
