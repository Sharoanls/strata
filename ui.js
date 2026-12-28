// Shared pieces: templates, icons, inputs, sheets and charts.
import htm from 'htm';
import { subscribe, snapshot, clamp, nice } from './store.js';

export const { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback, Fragment } = React;
export const html = htm.bind(React.createElement);
export const useStore = () => React.useSyncExternalStore(subscribe, snapshot);
export const cx = (...a) => a.filter(Boolean).join(' ');
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const useWide = () => { const q = '(min-width:1024px)', [w, set] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return w; };

const P = {
  body: '<circle cx="12" cy="4.6" r="2.1"/><path d="M5.6 9.4C7.6 8.5 9.8 8.2 12 8.2s4.4.3 6.4 1.2M9.2 8.5v6.3L8 21M14.8 8.5v6.3L16 21M9.2 14.8h5.6"/>',
  today: '<circle cx="12" cy="12" r="3.7"/><path d="M12 3.5v1.8M12 18.7v1.8M3.5 12h1.8M18.7 12h1.8M6 6l1.3 1.3M16.7 16.7 18 18M6 18l1.3-1.3M16.7 7.3 18 6"/>',
  train: '<path d="M3 10v4M6 7.5v9M18 7.5v9M21 10v4M6 12h12"/>',
  health: '<path d="M3 12.5h4l2.3-6 4.2 11.5 2.5-5.5h5"/>',
  crew: '<circle cx="8.5" cy="8.5" r="2.8"/><path d="M3 19c.3-3.300 2.400-5.300 5.500-5.300s5.200 2 5.500 5.300M15.200 6a2.600 2.600 0 1 1 1.200 5M17 13.900c2.300.4 3.700 2.200 4 4.900"/>',
  cam: '<path d="M4 8.500A1.500 1.500 0 0 1 5.500 7H8l1.300-2h5.400L16 7h2.500A1.500 1.500 0 0 1 20 8.500v9a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 17.500z"/><circle cx="12" cy="12.800" r="3.300"/>',
  flip: '<path d="M19 9a7.500 7.500 0 0 0-13.500-1M5 15a7.500 7.500 0 0 0 13.500 1M5 4v4.500h4.500M19 20v-4.500h-4.500"/>',
  gear: '<path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9"/><circle cx="15.3" cy="7" r="2.2"/><circle cx="8.7" cy="17" r="2.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  left: '<path d="m14.5 6-6 6 6 6"/>', right: '<path d="m9.5 6 6 6-6 6"/>', up: '<path d="m6 14.5 6-6 6 6"/>', dots: '<circle cx="6" cy="12" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="18" cy="12" r=".8"/>',
  scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M4 12h16"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.010M4.5 12h.010M4.5 17.5h.010"/>',
  drop: '<path d="M12 3.8c3.3 3.9 5.3 6.7 5.3 9.5a5.3 5.3 0 0 1-10.6 0c0-2.8 2-5.6 5.3-9.5Z"/>', clock: '<circle cx="12" cy="12.5" r="7.5"/><path d="M12 8.5v4l2.7 1.7"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v3.5M15.5 3.5v3.5"/>', undo: '<path d="M8.5 5 4.5 9l4 4M5 9h8.5a5.5 5.5 0 0 1 0 11H9"/>', bin: '<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7"/>',
  warn: '<path d="M12 4.5 3.5 19h17L12 4.5ZM12 10v4M12 16.6v.010"/>', film: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>', play: '<path d="M8.5 6v12l9.5-6z"/>', moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/>',
  spin: '<path d="M19.5 12a7.5 7.5 0 1 1-2.300-5.400L19.5 9M19.5 4.5V9H15"/>', still: '<circle cx="12" cy="12" r="7.5"/><path d="M10 9.5v5M14 9.5v5"/>',
  mic: '<rect x="9.2" y="3.8" width="5.6" height="10.2" rx="2.8"/><path d="M6 11.5a6 6 0 0 0 12 0M12 17.500v3"/>', info: '<circle cx="12" cy="12" r="7.800"/><path d="M12 11v5M12 8v.010"/>', plate: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/>', coach: '<path d="M4.500 6.500A1.500 1.500 0 0 1 6 5h12a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 18 16h-6l-4.500 3.500V16H6a1.500 1.500 0 0 1-1.500-1.500z"/><path d="M8.500 10.500h7"/>', pin: '<path d="M12 20.500c3.800-4 5.800-7 5.800-9.900a5.800 5.800 0 0 0-11.600 0c0 2.900 2 5.900 5.800 9.900Z"/><circle cx="12" cy="10.500" r="2.200"/>', flag: '<path d="M6 20.500V4.500h11.500l-2.500 4 2.500 4H6"/>', snow: '<path d="M12 4v16M5 8l14 8M19 8 5 16M9.800 5.500 12 7.500l2.200-2M9.800 18.500l2.200-2 2.200 2"/>',
  sound: '<path d="M5 10v4h3l4 3.5v-11L8 10H5ZM15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/>'
};
export const Icon = ({ n, s = 22, c = '' }) => html`<svg class=${'shrink-0 ' + c} width=${s} height=${s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: P[n] }} />`;

/* ---- status marks: shape as well as colour, so they read without colour vision ---- */
export const Mark = ({ s, z = 12 }) => html`<svg width=${z} height=${z} viewBox="0 0 12 12" class="shrink-0" aria-hidden="true">${
  s === 'today' ? html`<${Fragment}><circle cx="6" cy="6" r="5.4" fill="none" stroke="rgb(var(--hot))" stroke-width="1"/><circle cx="6" cy="6" r="3.2" fill="rgb(var(--hot))"/></${Fragment}>`
  : s === 'trained' ? html`<circle cx="6" cy="6" r="4.4" fill="rgb(var(--hot))"/>`
  : s === 'helped' ? html`<${Fragment}><circle cx="6" cy="6" r="4.2" fill="none" stroke="rgb(var(--hot))" stroke-width="1.3"/><circle cx="6" cy="6" r="1.7" fill="rgb(var(--hot))"/></${Fragment}>`
  : s === 'recovering' ? html`<${Fragment}><circle cx="6" cy="6" r="4.2" fill="none" stroke="#C08040" stroke-width="1.4"/><path d="M6 1.8a4.2 4.2 0 0 1 0 8.4z" fill="#C08040"/></${Fragment}>`
  : s === 'strain' ? html`<path d="M6 1 11.4 10.6H.6z" fill="#DB5A5A"/>`
  : html`<circle cx="6" cy="6" r="4" fill="none" stroke="#7A7780" stroke-width="1.3"/>`}</svg>`;

/* ---- inputs ---- */
export const Seg = ({ items, value, onPick, label, small }) => html`<div class=${cx('seg', small && 'seg-s')} role="group" aria-label=${label}>${items.map(([id, text, aria]) => html`<button key=${id} type="button" aria-pressed=${value === id} aria-label=${aria} onClick=${() => onPick(id)}>${text}</button>`)}</div>`;
export const Scale = ({ words, value, onPick, label }) => html`<div class="scale" role="group" aria-label=${label}>${words.map((w, i) => html`<button key=${w} type="button" aria-pressed=${value === i + 1} onClick=${() => onPick(value === i + 1 ? null : i + 1)}>${w}</button>`)}</div>`;
/** number with minus and plus; the number itself can be typed over */
export function Stepper({ value, set, step = 1, min = 0, max = 1e4, unit, label, hold = '–', big }) {
  const [txt, setTxt] = useState(null), dp = String(step).split('.')[1]?.length || 0;
  const to = v => set(+clamp(v, min, max).toFixed(Math.max(dp, 2))), nudge = d => { setTxt(null); to((value ?? (d > 0 ? min - step : min)) + d * step); };
  return html`<div class=${cx('stepper', big && 'stepper-l')}><button type="button" aria-label=${'Less ' + label} onClick=${() => nudge(-1)}><${Icon} n="minus" s=${20}/></button>
    <label><input class="num" inputmode="decimal" aria-label=${label} placeholder=${hold} value=${txt ?? (value ?? '')} size="4" onFocus=${e => e.target.select()} onChange=${e => { const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); setTxt(t); if (t === '') set(null); else if (!isNaN(+t) && +t <= max) set(+t); }} onBlur=${() => { setTxt(null); if (value != null) to(value); }}/>${unit && html`<span>${unit}</span>`}</label>
    <button type="button" aria-label=${'More ' + label} onClick=${() => nudge(1)}><${Icon} n="plus" s=${20}/></button></div>`;
}
export const Field = ({ label, note, children }) => html`<div class="field"><div class="field-l">${label}${note && html`<small>${note}</small>`}</div>${children}</div>`;
export const TimeIn = ({ value, set, label }) => html`<input class="inp num" type="time" aria-label=${label} value=${value || ''} onChange=${e => set(e.target.value || null)}/>`;
export const NumIn = ({ value, set, label, unit, hold }) => html`<label class="inp inp-u"><input class="num" inputmode="decimal" aria-label=${label} placeholder=${hold} value=${value ?? ''} onChange=${e => { const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); set(t === '' ? null : t.endsWith('.') ? t : +t); }}/>${unit && html`<span>${unit}</span>`}</label>`;
export const Switch = ({ on, set, label }) => html`<button type="button" role="switch" aria-checked=${!!on} aria-label=${label} class="switch" onClick=${() => set(!on)}><i/></button>`;
export const Panel = ({ title, aside, children, c = '' }) => html`<section class=${'panel ' + c}>${title && html`<header class="panel-h"><h2>${title}</h2>${aside}</header>`}${children}</section>`;

/* ---- sheet: slides up on a phone, sits over the side panel on a computer ---- */
export function Sheet({ title, sub, onClose, children, foot, tall, peek, big }) {
  const box = useRef(), drag = useRef(null);
  useEffect(() => { const back = document.activeElement; box.current?.focus({ preventScroll: true }); return () => back?.isConnected && back.focus?.({ preventScroll: true }); }, []);
  const start = e => { if (matchMedia('(min-width:1024px)').matches || e.target.closest('button')) return; drag.current = { y: e.clientY, d: 0 }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => { const g = drag.current; if (!g) return; g.d = Math.max(0, e.clientY - g.y); box.current.style.transition = 'none'; box.current.style.transform = `translateY(${g.d}px)`; };
  const end = () => { const g = drag.current; if (!g) return; drag.current = null; box.current.style.transition = ''; box.current.style.transform = ''; if (g.d > 90) onClose(); };
  return html`<div class=${cx('sheet', tall && 'sheet-t', peek && 'sheet-p', big && 'sheet-x')} role="dialog" aria-modal=${peek ? null : 'true'} aria-label=${title} tabindex="-1" ref=${box}>
    <header class="sheet-h" onPointerDown=${start} onPointerMove=${move} onPointerUp=${end} onPointerCancel=${end}><i class="grab"/><div class="min-w-0 grow"><h2>${title}</h2>${sub && html`<p>${sub}</p>`}</div><button type="button" class="ib" aria-label="Close" onClick=${onClose}><${Icon} n="x"/></button></header>
    <div class="sheet-b">${children}</div>${foot && html`<footer class="sheet-f">${foot}</footer>`}</div>`;
}

/* ---- contour gauge: every line is one step of the total, like height lines on a map ---- */
const ringPath = (i, n, seed) => {
  const q = (i + 1) / n, a = .05 + .11 * q, pts = [], N = 56, ox = (1 - q) * 7 * Math.sin(seed), oy = (1 - q) * 7 * Math.cos(seed * 1.7);
  for (let j = 0; j < N; j++) { const t = j / N * Math.PI * 2, f = Math.sin(2 * t + seed + q * .9) * .55 + Math.sin(3 * t - seed * 2.1 + q * 1.6) * .33 + Math.sin(5 * t + seed * .7) * .14, r = 46 * q * (1 + a * f) * (.93 - .06 * Math.cos(2 * t)); pts.push([50 + ox + Math.cos(t) * r, 50 + oy + Math.sin(t) * r * .92]); }
  let d = ''; for (let j = 0; j < N; j++) { const [x0, y0] = pts[j], [x1, y1] = pts[(j + 1) % N]; d += (j ? 'Q' : `M${((pts[N - 1][0] + x0) / 2).toFixed(1)} ${((pts[N - 1][1] + y0) / 2).toFixed(1)}Q`) + `${x0.toFixed(1)} ${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2).toFixed(1)}`; }
  return d + 'Z';
};
/** n lines, `lit` of them on. fill="up" lights from the middle out (a lake filling), "climb" from the outside in (a hill climbed) */
export function Contours({ n = 10, lit = 0, seed = 1, fill = 'up', size = 132, c = '' }) {
  const paths = useMemo(() => Array.from({ length: n }, (_, i) => ringPath(i, n, seed)), [n, seed]), on = i => fill === 'up' ? i < lit : i >= n - lit, edge = fill === 'up' ? lit - 1 : n - lit;
  return html`<svg class=${'contours ' + c} width=${size} height=${size} viewBox="0 0 100 100" aria-hidden="true">${paths.map((d, i) => html`<path key=${i} d=${d} class=${cx(on(i) && 'on', i === edge && lit > 0 && 'edge')} style=${{ transitionDelay: on(i) ? Math.abs(i - edge) * 12 + 'ms' : '0ms' }}/>`)}</svg>`;
}
export const Meter = ({ v, max, label, tone }) => html`<div class=${cx('meter', tone)} role="meter" aria-label=${label} aria-valuenow=${Math.round(v)} aria-valuemin="0" aria-valuemax=${Math.round(max)}><i style=${{ transform: `scaleX(${clamp(v / max, 0, 1)})` }}/></div>`;

/* ---- charts ---- */
const useWidth = () => { const r = useRef(), [w, set] = useState(320); useLayoutEffect(() => { const o = new ResizeObserver(([e]) => set(Math.max(120, Math.round(e.contentRect.width)))); o.observe(r.current); return () => o.disconnect(); }, []); return [r, w]; };
const short = k => nice(k, { day: 'numeric', month: 'short' });
const step = (lo, hi, n = 3) => { const s = (hi - lo) / n || 1, p = 10 ** Math.floor(Math.log10(s)), m = [1, 2, 2.5, 5, 10].find(x => x * p >= s - 1e-9) * p; return m; };
const Table = ({ cap, rows, fmt }) => html`<table class="sr-only"><caption>${cap}</caption><tbody>${rows.filter(r => r.v != null).map(r => html`<tr key=${r.k}><th scope="row">${nice(r.k)}</th><td>${fmt(r.v)}</td></tr>`)}</tbody></table>`;
const pointer = (n, x0, x1, set) => ({ onPointerMove: e => { const b = e.currentTarget.getBoundingClientRect(); set(clamp(Math.round((e.clientX - b.left - x0) / (x1 - x0) * (n - 1)), 0, n - 1)); }, onPointerDown: e => { const b = e.currentTarget.getBoundingClientRect(); set(clamp(Math.round((e.clientX - b.left - x0) / (x1 - x0) * (n - 1)), 0, n - 1)); }, onPointerLeave: () => set(null) });
/** one measure over time. `line` is drawn; `dots` are the raw readings behind a rolling average */
export function Trend({ label, line, dots, fmt = v => v, tick, target, band, h = 132, lo, hi }) {
  const [ref, w] = useWidth(), [at, setAt] = useState(null), all = [...line, ...(dots || [])].map(p => p.v).filter(v => v != null);
  if (all.length < 2) return html`<div ref=${ref} class="empty">Two entries draw the line</div>`;
  let a = lo ?? Math.min(...all, target?.v ?? 1e9), b = hi ?? Math.max(...all, target?.v ?? -1e9); if (b - a < 1e-6) { a -= 1; b += 1; } const g = step(a, b); a = lo ?? Math.floor(a / g) * g; b = hi ?? Math.ceil(b / g) * g;
  const tf = tick || fmt, L = 8 + Math.max(...[a, b].map(v => String(tf(v)).length)) * 7.2, R = w - 10, T = 10, B = h - 22, n = line.length, X = i => L + (n < 2 ? 0 : i / (n - 1) * (R - L)), Y = v => B - (v - a) / (b - a) * (B - T);
  const path = pts => { let d = '', pen = false; pts.forEach((p, i) => { if (p.v == null) return; d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1); pen = true; }); return d; };
  const src = dots || line, i = at ?? src.findLastIndex(p => p.v != null), near = src[i]?.v != null ? i : null, end = line.findLastIndex(p => p.v != null), ticks = []; for (let v = Math.ceil(a / g) * g; v <= b + 1e-9; v += g) ticks.push(+v.toFixed(4));
  const read = near != null ? html`<b class="num">${fmt(src[near].v)}</b> <span>${short(src[near].k)}${dots && line[near]?.v != null ? html`, 7-day average ${fmt(line[near].v)}` : ''}</span>` : html`<span>${at != null ? short(src[at].k) + ', nothing logged' : ''}</span>`;
  return html`<figure ref=${ref} class="chart"><figcaption><span class="sr-only">${label}. </span>${read}</figcaption>
    <svg width=${w} height=${h} role="img" aria-label=${label} ...${pointer(n, L, R, setAt)}>
      ${ticks.map(v => html`<g key=${v}><line class="grid" x1=${L} x2=${R} y1=${Y(v)} y2=${Y(v)}/><text class="tick" x=${L - 6} y=${Y(v) + 4} text-anchor="end">${tf(v)}</text></g>`)}
      ${band && html`<rect class="band" x=${L} width=${R - L} y=${Y(band[1])} height=${Math.max(0, Y(band[0]) - Y(band[1]))}/>`}
      ${target && html`<g><line class="ref" x1=${L} x2=${R} y1=${Y(target.v)} y2=${Y(target.v)}/><text class="tick" x=${R} y=${Y(target.v) - 5} text-anchor="end">${target.label}</text></g>`}
      ${dots && dots.map((p, j) => p.v != null && html`<circle key=${j} class="dot" cx=${X(j)} cy=${Y(p.v)} r="2"/>`)}
      <path class="line" d=${path(line)}/>
      ${at != null && html`<line class="cross" x1=${X(at)} x2=${X(at)} y1=${T} y2=${B}/>`}
      ${end >= 0 && html`<circle class="end" cx=${X(at != null && line[at]?.v != null ? at : end)} cy=${Y(line[at != null && line[at]?.v != null ? at : end].v)} r="4"/>`}
      <text class="tick" x=${L} y=${h - 4}>${short(line[0].k)}</text><text class="tick" x=${R} y=${h - 4} text-anchor="end">${short(line[n - 1].k)}</text>
    </svg><${Table} cap=${label} rows=${src} fmt=${fmt}/></figure>`;
}
/** a bar per day. `parts` stacks shares of one total, darkest at the bottom */
export function Days({ label, data, fmt = v => v, target, h = 132, parts, week }) {
  const [ref, w] = useWidth(), [at, setAt] = useState(null), top = Math.max(target?.v || 0, ...data.map(d => d.v || 0)) * 1.08 || 1, n = data.length, L = 4, R = w - 4, T = 12, B = h - 20, slot = (R - L) / n, bw = Math.min(24, Math.max(3, slot - (n > 20 ? 2 : 6))), Y = v => B - v / top * (B - T);
  const i = at ?? data.findLastIndex(d => d.v), d = data[i];
  return html`<figure ref=${ref} class="chart"><figcaption><span class="sr-only">${label}. </span>${d && (d.v ? html`<b class="num">${fmt(d.v)}</b> <span>${short(d.k)}${d.note ? ', ' + d.note : ''}</span>` : html`<span>${short(d.k)}, nothing logged</span>`)}</figcaption>
    <svg width=${w} height=${h} role="img" aria-label=${label} ...${pointer(n, L + slot / 2, R - slot / 2, setAt)}>
      <line class="grid" x1=${L} x2=${R} y1=${B + .5} y2=${B + .5}/>
      ${data.map((d, j) => { const x = L + slot * j + (slot - bw) / 2; if (!d.v) return html`<rect key=${d.k} class="stub" x=${x} y=${B - 2} width=${bw} height="2"/>`;
        if (parts && d.parts) { let y = B; return html`<g key=${d.k} class=${cx('bar', at === j && 'hot')}>${d.parts.map((v, q) => { if (!v) return null; const hh = v / top * (B - T), yy = y - hh; y = yy; return html`<rect key=${q} class=${'part p' + q} x=${x} y=${yy + (q < d.parts.length - 1 ? 0 : 0)} width=${bw} height=${Math.max(1, hh - (q ? 2 : 0))} rx="1.5"/>`; })}</g>`; }
        const y = Y(d.v), r = Math.min(4, bw / 2, B - y); return html`<path key=${d.k} class=${cx('bar one', at === j && 'hot')} d=${`M${x} ${B}V${y + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${B}Z`}/>`; })}
      ${target && html`<g><line class="ref" x1=${L} x2=${R} y1=${Y(target.v)} y2=${Y(target.v)}/><text class="tick halo" x=${R} y=${Y(target.v) - 5} text-anchor="end">${target.label}</text></g>`}
      ${data.map((d, j) => (week || j === 0 || j === n - 1) && html`<text key=${d.k} class="tick" x=${week ? L + slot * (j + .5) : j ? R : L} y=${h - 4} text-anchor=${week ? 'middle' : j ? 'end' : 'start'}>${week ? nice(d.k, { weekday: 'short' }) : short(d.k)}</text>`)}
    </svg><${Table} cap=${label} rows=${data} fmt=${fmt}/></figure>`;
}
