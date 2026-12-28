// Which plates go on the bar, and what one hard set says about your best single.
import { html, useState, Seg, Stepper, NumIn, Icon, cx } from './ui.js';
import * as S from './store.js';
import { oneRep } from './body.js';
const { cfg, setCfg } = S;

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25], BARS = [[20, 'Olympic'], [15, 'Women’s'], [10, 'Short'], [0, 'None']];
/** plates for one side, heaviest first. `left` is what these plates can't make up, both sides together */
export function load(target, bar = 20, have = PLATES) {
  let side = Math.round((target - bar) * 500) / 1000; const out = []; if (side < 0) return { out, made: bar, left: Math.round((target - bar) * 100) / 100 };
  // the fewest plates that come closest: greedy goes wrong when a size is missing, so count it out in 0.25 kg steps
  const u = [...new Set(have)].map(p => Math.round(p * 4)).filter(p => p > 0).sort((a, b) => b - a), N = Math.floor(side * 4 + 1e-6), best = Array(N + 1).fill(Infinity), from = Array(N + 1).fill(0); best[0] = 0;
  for (let i = 1; i <= N; i++) for (const p of u) if (p <= i && best[i - p] + 1 < best[i]) { best[i] = best[i - p] + 1; from[i] = p; }
  let i = N; while (i && best[i] === Infinity) i--; const made = bar + i / 2; while (i) { out.push(from[i] / 4); i -= from[i]; }
  return { out: out.sort((a, b) => b - a), made, left: Math.round((target - made) * 100) / 100 };
}
/** a set to an estimated best single, and what that allows at other rep counts */
export const best = (a, b, r) => Math.round(oneRep({ a: +a || 0, b: +b || 0, r }) * 10) / 10;
export const atReps = (max, reps) => reps <= 1 ? max : max / (1 + reps / 30);
export const round = (v, s = 2.5) => Math.round(v / s) * s;

const H = { 25: 74, 20: 74, 15: 64, 10: 54, 5: 42, 2.5: 34, 1.25: 28 };
const Bar = ({ out, bar }) => html`<div class="bar-pic" role="img" aria-label=${out.length ? `Each side: ${out.join(', ')} kg` : 'Empty bar'}>${bar ? html`<i class="rod"/>` : null}${out.map((p, i) => html`<b key=${i} class=${'num p' + String(p).replace('.', '_')} style=${{ height: H[p] + 'px', width: (p >= 10 ? 24 : 18) + 'px' }}>${p >= 5 ? p : ''}</b>`)}${bar ? html`<i class="tip"/>` : null}</div>`;
export function Plates({ kg }) {
  const c = cfg(), bar = c.bar ?? 20, have = c.plates || PLATES, [v, set] = useState(kg || 60), r = load(+v || 0, bar, have), count = r.out.reduce((m, p) => m.set(p, (m.get(p) || 0) + 1), new Map());
  return html`<div class="grid gap-6"><div class="flex justify-center"><${Stepper} big label="weight on the bar" value=${v} set=${set} step=${2.5} max=${600} unit="kg"/></div><${Bar} out=${r.out} bar=${bar}/>
    ${+v < bar ? html`<p class="note"><${Icon} n="warn" s=${18}/>The bar alone is ${bar} kg</p>` : html`<div aria-live="polite"><p class="text-dim text-sm">On each side</p><p class="text-lg num">${count.size ? [...count].map(([p, n]) => `${n > 1 ? n + ' × ' : ''}${p} kg`).join(' + ') : 'Nothing'}</p>${r.left > 0 ? html`<p class="note mt-3"><${Icon} n="warn" s=${18}/>These plates make ${r.made} kg. ${r.left} kg short</p>` : null}</div>`}
    <div><p class="field-l">Bar</p><${Seg} label="Bar" items=${BARS.map(([k, t]) => [k, k ? `${k} kg` : t])} value=${bar} onPick=${b => setCfg({ bar: b })}/></div>
    <div><p class="field-l">Plates your gym has</p><div class="flex flex-wrap gap-2">${PLATES.map(p => html`<button type="button" key=${p} class="chip num" aria-pressed=${have.includes(p)} onClick=${() => setCfg({ plates: have.includes(p) ? have.filter(x => x !== p) : [...have, p] })}>${p}</button>`)}</div></div></div>`;
}
export function OneRep({ a, b, r, n }) {
  const [v, set] = useState({ a: a || 60, b: b || 8, r: r || 8 }), max = best(v.a, v.b, v.r), reps = [1, 3, 5, 8, 10, 12];
  return html`<div class="grid gap-6">${n ? html`<p class="text-lg">${n}</p>` : null}<div class="flex flex-wrap gap-x-6 gap-y-4"><div><p class="field-l">Weight</p><${Stepper} label="weight" value=${v.a} set=${a => set({ ...v, a })} step=${2.5} max=${600} unit="kg"/></div><div><p class="field-l">Reps</p><${Stepper} label="reps" value=${v.b} set=${b => set({ ...v, b })} max=${30}/></div></div>
    <div><p class="field-l">Effort <small>${v.r >= 10 ? 'nothing left' : v.r === 9 ? '1 rep left' : `${10 - v.r} reps left`}</small></p><${Seg} label="Effort" items=${[6, 7, 8, 9, 10].map(n => [n, n])} value=${v.r} onPick=${r => set({ ...v, r })}/></div>
    <div aria-live="polite"><p class="text-dim">Estimated one-rep max</p><p class="text-[56px] leading-none font-light num">${max || '–'}<span class="text-dim text-xl"> kg</span></p></div>
    ${max ? html`<div><p class="field-l">What that should allow</p><table class="reps"><thead><tr><th>Reps</th><th>Weight</th><th>Of max</th></tr></thead><tbody>${reps.map(k => html`<tr key=${k}><td class="num">${k}</td><td class="num">${round(atReps(max, k))} kg</td><td class="num text-dim">${Math.round(atReps(max, k) / max * 100)}%</td></tr>`)}</tbody></table></div>
      <button type="button" class="btn" onClick=${() => import('./flow.js').then(F => F.openSheet('plates', { kg: round(+v.a) }))}>Plates for ${v.a} kg</button>` : null}
    <p class="fine">Epley’s formula with the reps you had left added in. It is closest for sets of 1 to 10. Don’t test a real max alone</p></div>`;
}
