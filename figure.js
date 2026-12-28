// Connects the 3D stage to the log: colours each muscle by its state and draws the callouts that point at them.
import { today, ui, cfg, clamp } from './store.js';
import { ZONES, nameOf, exercise, muscleState, ago, until, tons, STATES } from './body.js';
import { stage, pickZone, flow } from './flow.js';

/* black room, metal lines. `hot` is the colour a trained muscle takes */
export const METALS = {
  gold: { name: 'Gold', hot: '#DBB04A', css: ['245 215 127', '212 175 55', '153 101 21', '226 184 72'] },
  rose: { name: 'Rose gold', hot: '#E2AB98', rest: '#7D5629', css: ['246 205 184', '212 154 126', '142 79 60', '226 164 136'] },
  platinum: { name: 'Platinum', hot: '#D3D1CA', css: ['242 241 236', '201 200 194', '119 120 122', '222 220 212'] },
  emerald: { name: 'Emerald', hot: '#2DB679', css: ['245 215 127', '212 175 55', '153 101 21', '64 205 142'] }
};
const BRONZE = '#A3673E', CRIMSON = '#B4333B', SLATE = '#2A2A32';
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const ramp = (stops, t) => { t = clamp(t, 0, 1); let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++; const [a, b] = [stops[i], stops[i + 1]]; return mix(a[1], b[1], clamp((t - a[0]) / (b[0] - a[0]), 0, 1)); };
export const HEAT = [[0, '#86A862'], [.35, '#D6AE52'], [.68, '#C9752A'], [1, '#C23A3C']];
export const metalOf = () => METALS[cfg().metal] ? cfg().metal : 'gold';
export const applyTheme = () => { const c = METALS[metalOf()].css, r = document.documentElement; ['--hi', '--mid', '--lo', '--hot'].forEach((n, i) => r.style.setProperty(n, c[i])); r.dataset.metal = metalOf(); };

/** colours for the stage in the current view */
export function paint(mode) {
  const S = muscleState(), { hot, rest = BRONZE } = METALS[metalOf()], out = {}, most = Math.max(1, ...ZONES.map(z => S[z].tons));
  for (const z of ZONES) {
    const o = S[z];
    if (mode === 'fatigue') out[z] = { c: ramp(HEAT, o.fatigue / 1.05), k: 1, g: 0 };
    else if (mode === 'volume') { const t = Math.sqrt(o.tons / most); out[z] = o.tons ? { c: ramp([[0, mix(SLATE, hot, .35)], [.55, mix(SLATE, hot, .8)], [1, hot]], t), k: .25 + .75 * t, g: t > .8 ? (t - .8) * 3 : 0 } : { c: SLATE, k: 0, g: 0 }; }
    else out[z] = { today: { c: hot, k: 1, g: 1 }, trained: { c: hot, k: 1, g: .16 }, helped: { c: mix(SLATE, hot, .72), k: .62, g: .04 }, recovering: { c: rest, k: .84, g: .04 }, strain: { c: CRIMSON, k: 1, g: .42 }, none: { c: SLATE, k: 0, g: 0 } }[o.state];
  }
  return out;
}
/** only the muscles of one exercise: bright for the main work, dimmer for the helpers */
export function liftPaint(n) { const { hot } = METALS[metalOf()], m = exercise(n).m, out = {}; for (const z of ZONES) { const f = m[z] || 0; out[z] = f === 1 ? { c: hot, k: 1, g: .3 } : f >= .5 ? { c: mix(SLATE, hot, .62), k: .7, g: 0 } : f ? { c: mix(SLATE, hot, .36), k: .5, g: 0 } : { c: SLATE, k: 0, g: 0 }; } return out; }
export const feel = f => f < .12 ? 'Fresh' : f < .4 ? 'Light' : f < .75 ? 'Moderate' : 'High';
/** what a label says about a muscle. `short` fits the small callouts beside the figure */
export function noteFor(z, mode, short) {
  const o = muscleState()[z], now = Date.now();
  if (mode === 'fatigue') return o.fatigue < .12 ? 'Fresh' : `${feel(o.fatigue)}, ${Math.round(Math.min(1, o.fatigue) * 100)}%`;
  if (mode === 'volume') return o.tons ? tons(o.tons) + (short ? '' : ' in 7 days') : short ? 'No load' : 'No load in 7 days';
  if (short) return o.state === 'today' ? 'Today' : o.state === 'strain' ? 'Needs rest' : o.state === 'recovering' ? (o.ready > now ? `Ready in ${until(o.ready - now)}` : 'Sore') : o.state === 'helped' ? 'Assisted' : o.state === 'trained' ? ago(o.hours) : 'Untrained';
  return o.state === 'today' ? 'Trained today' : o.state === 'strain' ? (o.ready > now ? `Rest it ${until(o.ready - now)}` : 'Needs rest') : o.state === 'recovering' ? (o.ready > now ? `Ready in ${until(o.ready - now)}` : 'Sore') : o.state === 'helped' ? `Assisted ${ago((now - o.help) / 36e5)}` : o.state === 'trained' ? `Trained ${ago(o.hours)}` : 'Untrained';
}
const WEIGHT = { strain: 5, today: 4, recovering: 3, helped: 2.5, trained: 2, none: 1 };
/** muscles in the order they deserve a label */
export function ranked(mode) {
  const S = muscleState(); const v = z => mode === 'fatigue' ? S[z].fatigue : mode === 'volume' ? S[z].tons : WEIGHT[S[z].state] + S[z].fatigue * .5;
  return [...ZONES].sort((a, b) => v(b) - v(a));
}

/* ---- callouts: labels in the free corners, a thin line to the muscle ---- */
const NS = 'http://www.w3.org/2000/svg';
export class Callouts {
  constructor(root) { this.root = root; this.svg = document.createElementNS(NS, 'svg'); this.svg.setAttribute('aria-hidden', 'true'); root.append(this.svg); this.live = new Map(); this.items = []; this.t = 0; }
  set(mode) { this.items = ranked(mode).map(z => ({ z, text: noteFor(z, mode, true), state: muscleState()[z].state })); for (const [z, l] of this.live) { const i = this.items.find(i => i.z === z); this.fill(l, i); } this.t = 0; }
  fill(l, i) { const s = i.text; if (l.txt !== s) { l.txt = s; l.el.lastChild.textContent = s; } l.el.dataset.s = i.state; }
  slots(s) {
    const w = s.w, h = s.h, wide = !!s.free, [x0, x1] = s.free || [0, w], lw = wide ? (x1 - x0 > 760 ? 160 : 118) : Math.min(108, Math.round((w - 150) / 2.05)), y = m => s.scanY(m), px = y(0) - y(1), cx = w / 2 + (s.shiftPx || 0), out = [];
    const reach = Math.min(px * .74, 330), L = wide ? Math.max(x0 + 8, cx - reach - lw) : 10, R = wide ? Math.min(x1 - 12 - lw, cx + reach) : w - 10 - lw;
    const rows = wide ? [1.62, 1.36, 1.08, .74, .42] : px > 230 ? [1.76, 1.5, .60, .34] : px > 170 ? [1.70, .52] : []; let above = -99;
    for (const m of rows) { const top = Math.max(y(m) - 20, above + 50); above = top; for (const side of [-1, 1]) out.push({ id: side + ':' + m, side, x: side < 0 ? L : R, y: top, up: m > 1 || wide && m > .8, lw }); }
    return out;
  }
  frame(s) {
    const now = s.clock, off = !s.ready || s.scanning || s.zoomT > 1.15 || s.pinned || !this.items.length || this.hidden;
    if (off) { if (this.live.size) this.clear(); return; }
    if (now - this.t > .3 || !this.t) { this.t = now || .001; this.assign(s); }
    for (const [z, l] of this.live) {
      if (Math.abs(l.ty - l.y) > .3) { l.y += (l.ty - l.y) * (now - l.born < .4 ? 1 : .3); this.place(l); }
      const a = this.spot(s, z, l.side); l.f = a.f; const x0 = l.side < 0 ? l.x + l.lw : l.x, y0 = l.y + 20, x1 = x0 - l.side * 10;
      l.line.setAttribute('points', `${x0.toFixed(1)},${y0.toFixed(1)} ${x1.toFixed(1)},${y0.toFixed(1)} ${a.x.toFixed(1)},${a.y.toFixed(1)}`); l.dot.setAttribute('cx', a.x.toFixed(1)); l.dot.setAttribute('cy', a.y.toFixed(1));
    }
  }
  spot(s, z, side) { const a = s.anchor(z, 1), b = s.anchor(z, -1), cx = s.w / 2 + (s.shiftPx || 0), A = Math.sign(a.x - cx) === side ? a : b, B = A === a ? b : a; return A.f > .12 || A.f >= B.f - .1 ? A : B; }
  assign(s) {
    const slots = this.slots(s), taken = new Set();
    for (const [z, l] of [...this.live]) { const q = slots.find(q => q.id === l.slot); if (!q || this.spot(s, z, l.side).f < .05) { this.drop(z); continue; } l.x = q.x; l.ty = q.y; l.lw = q.lw; this.place(l); taken.add(l.slot); }
    const max = s.free ? 8 : slots.length > 4 ? 6 : 4;
    for (const i of this.items) {
      if (this.live.size >= max) break; if (this.live.has(i.z)) continue; const a = s.anchor(i.z, 1), b = s.anchor(i.z, -1), up = s.anch[i.z].p[1] > 1; if (Math.max(a.f, b.f) < .3) continue;
      const cx = s.w / 2 + (s.shiftPx || 0), free = slots.filter(q => !taken.has(q.id) && q.up === up && [a, b].some(p => p.f > .3 && Math.sign(p.x - cx) === q.side)); if (!free.length) continue;
      const q = free.sort((p, r) => Math.abs(p.y - a.y) - Math.abs(r.y - a.y))[0]; taken.add(q.id); this.add(i, q);
    }
    // the higher muscle takes the higher label, so the lines on one side never cross
    for (const side of [-1, 1]) for (const up of [true, false]) {
      const set = [...this.live].filter(([z, l]) => l.side === side && slots.find(q => q.id === l.slot)?.up === up), at = set.map(([, l]) => slots.find(q => q.id === l.slot)).sort((a, b) => a.y - b.y);
      set.sort(([a, l], [b, m]) => this.spot(s, a, l.side).y - this.spot(s, b, m.side).y).forEach(([, l], i) => { l.slot = at[i].id; l.ty = at[i].y; });
    }
  }
  place(l) { l.el.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`; l.el.style.width = l.lw + 'px'; }
  add(i, q) {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'callout'; el.dataset.side = q.side; const b = document.createElement('b'), t = document.createElement('span'); b.textContent = nameOf(i.z); el.append(b, t); el.onclick = () => pickZone(i.z);
    const line = document.createElementNS(NS, 'polyline'), dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '2.5'); this.svg.append(line, dot); this.root.append(el);
    const l = { el, line, dot, born: this.t, slot: q.id, side: q.side, x: q.x, y: q.y, ty: q.y, lw: q.lw }; this.fill(l, i); this.place(l); this.live.set(i.z, l); requestAnimationFrame(() => { for (const n of [el, line, dot]) n.classList.add('on'); });
  }
  drop(z) { const l = this.live.get(z); this.live.delete(z); for (const n of [l.el, l.line, l.dot]) n.classList.remove('on'); setTimeout(() => { for (const n of [l.el, l.line, l.dot]) n.remove(); }, 260); }
  clear() { for (const z of [...this.live.keys()]) this.drop(z); }
  dispose() { this.live.clear(); this.root.replaceChildren(); }
}
