// The opening: the clip follows the scroll, then a gold scan rises and leaves the 3D figure standing where the man stood.
import { html, useState, useEffect, useRef, Icon, calm, cx } from './ui.js';
import { clamp, bump } from './store.js';
import { stage, openSheet } from './flow.js';
import { Film, FRAMES } from './film.js';

const FILM = .79, SCAN = [.81, .945];        // share of the scroll given to the clip, then to the scan
const LINES = [
  [.0, .085, 'h1'],
  [.20, .335, 'Train a muscle and it lights up'],
  [.365, .48, 'Skip it for a week and it goes dark'],
  [.61, .755, 'Every morning it asks about your water, your schedule and the gym'],
  [.80, .925, 'Now the same scan, on you']
];
export function Intro({ onEnter, loaded, error }) {
  const bad = useRef(); bad.current = error; const track = useRef(), cv = useRef(), wrap = useRef(), caps = useRef([]), end = useRef(), edge = useRef(), st = useRef({ p: 0, f: 0 }), [near, setNear] = useState(false), [up, setUp] = useState(0);
  useEffect(() => {
    const film = new Film(cv.current, 'assets/clip/', setUp), S = st.current; film.only = !!window.WLAndroid; let raf, last = 0, done = false; S.film = film;
    const size = () => { const r = wrap.current.getBoundingClientRect(); film.size(r.width, r.height); if (stage.s) { stage.s.pinned = true; stage.s.fit(...film.man); } };
    size(); addEventListener('resize', size);
    const read = () => { const h = track.current.offsetHeight - innerHeight; S.p = h > 0 ? clamp(scrollY / h, 0, 1) : 0; };
    const frame = now => {
      raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1e3 || .016); last = now; read(); const k = calm() ? 1 : 1 - Math.exp(-dt * 11); S.f += (S.p - S.f) * k; if (Math.abs(S.p - S.f) < 1e-4) S.f = S.p; const p = S.f, s = stage.s;
      film.draw(clamp(p / FILM, 0, 1) * (FRAMES - 1));
      if (s?.ready) {
        if (!S.set) { S.set = 1; s.pinned = true; s.auto = false; s.yaw = 0; s.vy = 0; s.pitch = s.pitchT = .03; s.fit(...film.man); }
        const q = clamp((p - SCAN[0]) / (SCAN[1] - SCAN[0]), 0, 1); s.paused = q <= 0; const h = -.12 + q * 2.0; if (q > 0) s.scrub(q >= 1 ? 9 : h);
        const y = q <= 0 ? film.h + 40 : q >= 1 ? -40 : s.scanY(h); cv.current.style.clipPath = `inset(0 0 ${Math.max(0, film.h - y).toFixed(1)}px 0)`; cv.current.style.visibility = q >= 1 ? 'hidden' : ''; edge.current.style.transform = `translateY(${y.toFixed(1)}px)`; edge.current.style.opacity = q > 0 && q < 1 ? 1 : 0;
      }
      LINES.forEach(([a, b], i) => { const e = caps.current[i]; if (!e) return; const fade = .022, wait = i === LINES.length - 1 && !s?.ready && !bad.current, o = i === 0 ? clamp((b - p) / fade, 0, 1) : wait ? clamp((p - a) / fade, 0, 1) : clamp(Math.min((p - a) / fade, (b - p) / fade), 0, 1); e.style.opacity = o; e.style.transform = `translateY(${(1 - o) * (p < (a + b) / 2 ? 14 : -14)}px)`; e.style.visibility = o > .01 ? '' : 'hidden'; });
      const o = s?.ready || bad.current ? clamp((p - .955) / .03, 0, 1) : 0; end.current.style.opacity = o; end.current.style.visibility = o > .02 ? '' : 'hidden'; const n = o > .5; if (n !== done) { done = n; setNear(n); }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); film.dispose(); };
  }, []);
  useEffect(() => { const s = stage.s; if (s?.ready && st.current.film) { s.pinned = true; s.fit(...st.current.film.man); s.scrub(-.12); } }, [loaded >= 1]);
  return html`<div class="intro" ref=${track}><div class="intro-v" ref=${wrap}><canvas ref=${cv} class="intro-film" role="img" aria-label="A muscular man turns on a lit podium in a black and gold room while his muscles light up"/><div class="scan-edge" ref=${edge} aria-hidden="true"/></div>
    <div class="intro-ui"><header><span class="brand">Strata</span><button type="button" class="btn-t" onClick=${onEnter}>Skip to the tracker</button></header>
      ${LINES.map(([a, b, t], i) => html`<div key=${i} class="cap" ref=${e => { caps.current[i] = e; }}>${t === 'h1' ? html`<h1>Every set leaves a mark</h1><p>A daily log of water, schedule and training, kept on a sculpture of you</p><div class="flex items-center gap-5 mt-5"><span class="cue"><i/>Scroll</span><button type="button" class="btn-t" onClick=${() => openSheet('film')}><${Icon} n="play" s=${16}/>Play with sound</button></div>` : html`<p class="line">${t}</p>${i === 4 && loaded < 1 ? html`<p class="text-dim mt-2">${error || html`Casting your figure, <span class="num">${Math.round(loaded * 100)}%</span>`}</p>` : null}`}</div>`)}
      <div class="cap" ref=${end}><p class="line">${error ? 'Your log is ready' : 'This one is you'}</p><button type="button" class="btn gold big mt-4" tabindex=${near ? 0 : -1} onClick=${onEnter}>Start today’s log</button></div></div>${up === 0 ? html`<p class="intro-load num" role="status">Loading</p>` : null}</div>`;
}
