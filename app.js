// Puts the screens together, keeps the 3D figure in step with the log, and talks to the phone in the Android version.
import { html, useState, useEffect, useRef, useStore, useWide, Icon, Sheet, calm, cx } from './ui.js';
import * as S from './store.js';
import { flow, stage, goTab, closeSheet, pickZone, openSheet, autoAsk, arrive, stopAsk, pending, say, beep, running, closeLog } from './flow.js';
import { ZONES, MUSCLES, muscleState, nameOf, readiness } from './body.js';
import { paint, Callouts, applyTheme, metalOf } from './figure.js';
import { Island } from './island.js';
import { Dock, Inspector, LogButton, MuscleList, Summary, Loading } from './bodytab.js';
import { Today, DrinkSheet, PlanSheet, HabitSheet } from './today.js';
import { Train, WorkoutSheet, RoutineSheet, Picker, WorksSheet, ExMenu, PainSheet } from './train.js';
import { Health, FeelSheet, SleepSheet, VitalsSheet, CardioSheet, FoodSheet, MeasureSheet, MedSheet, VisitSheet } from './health.js';
import { HowTo } from './howto.js';
import { Plates, OneRep } from './plates.js';
import { CoachSheet } from './coach.js';
import { VoiceSheet } from './voice.js';
import { liftPaint } from './figure.js';
import { hideLift } from './flow.js';
import { gyms, lastSip } from './remind.js';
import { Settings, CopySheet, PasteSheet } from './settings.js';
import { Intro } from './intro.js';
import { JOINTS } from './body.js';
import { FitSheet, StepsSheet, widgetState, portrait, wake, later } from './fit.js';
import { Crew, Mate, CrewWork, Invite, CrewSettings, GoalSheet, NewRules } from './crew.js';
import { Recap } from './recap.js';
import { GymSpot, start as watchPlace } from './place.js';
import { Progress, ProgressNew } from './progress.js';
import * as K from './crewdb.js';
const { ui, setUi, today, cfg, droid, demo } = S, site = window.STRATA_SITE; // the copy friends open: no film
if (site && !ui.seen) S.ui.seen = 1;

const TABS = [['body', 'Body'], ['today', 'Today'], ['train', 'Train'], ['health', 'Health'], ...(K.open() ? [['crew', 'Crew']] : [])];
const SHEETS = {
  settings: ['Settings', Settings], muscles: ['All muscles', MuscleList], drink: ['Add a drink', DrinkSheet], plan: ['Edit', PlanSheet], habits: ['Habits', HabitSheet],
  workout: [s => S.workout(s.id)?.name || 'Workout', WorkoutSheet, s => s.done ? 'Workout saved' : null], routine: [s => s.rid ? 'Edit routine' : 'New routine', s => html`<${RoutineSheet} id=${s.rid}/>`], pick: [s => s.to === 'guide' ? 'Exercise guides' : 'Add exercise', Picker], howto: [s => s.n, HowTo], plates: ['Plate calculator', Plates], onerep: ['One-rep max', OneRep], coach: ['Coach', CoachSheet], voice: ['Log by voice', VoiceSheet], exmenu: [s => S.active()?.ex[s.i]?.n || 'Exercise', ExMenu], pain: [s => JOINTS[s.j], PainSheet, () => 'How much does it hurt today?'],
  feel: ['How do you feel?', FeelSheet], sleep: ['Last night', SleepSheet], vitals: ['Vitals', VitalsSheet], cardio: ['Active minutes today', CardioSheet], food: ['Add food', FoodSheet], measure: ['Measurements', MeasureSheet], med: [s => s.id ? 'Edit' : 'Add to your list', MedSheet], visit: [s => s.id ? 'Edit' : 'New date', VisitSheet],
  copy: ['Export', CopySheet], paste: ['Import', PasteSheet], ask: [s => s.title, s => html`<div class="grid gap-5"><p class="text-dim">${s.text}</p><div class="grid grid-cols-2 gap-2"><button type="button" class="btn" onClick=${closeSheet}>Keep it</button><button type="button" class="btn gold" onClick=${() => { closeSheet(); s.go(); }}>${s.yes}</button></div></div>`],
  works: ['Muscles it trains', WorksSheet],
  mate: [s => K.C.members[s.id]?.name || 'Crew', Mate], crewwork: [s => K.C.works[s.id]?.name || 'Workout', CrewWork, s => { const w = K.C.works[s.id]; return w ? `${K.C.members[w.uid]?.name || ''}, ${S.nice(w.day)}` : null; }], crewinv: ['Invite friends', Invite], crewset: [() => K.C.g?.name || 'Crew', CrewSettings],
  goal: [s => s.kind ? 'Change the challenge' : 'New challenge', GoalSheet], newrules: ['Database rules', NewRules], recap: ['The week’s recap', Recap], gymspot: ['Your gym', GymSpot], progress: ['Compare', Progress], progressnew: ['This month’s photos', ProgressNew],
  fit: ['Google Fit', FitSheet], steps: ['Steps', StepsSheet],
  film: ['The film', () => html`<video class="w-full rounded-xl bg-black" src="assets/clip/film.mp4" controls autoplay playsinline/>`]
};

function Demo() { return demo() && ui.tab !== 'crew' ? html`<div class="demo"><span>Sample data, so you can see it working</span><button type="button" onClick=${() => { S.setDemo(false); say('Sample data cleared', { icon: 'bin', undo: () => S.setDemo(true) }); }}>Clear</button></div>` : null; }

/** one broken screen never takes the others down */
class Guard extends React.Component {
  state = { bad: null }; static getDerivedStateFromError(bad) { return { bad }; }
  componentDidCatch(e) { console.error(e); }
  render() { return this.state.bad ? html`<div class="grid gap-4 p-2"><p>This part hit a problem. Your entries are safe</p><button type="button" class="btn" onClick=${() => this.setState({ bad: null })}>Try again</button></div>` : this.props.children; }
}

function App() {
  useStore(); const wide = useWide(), canvas = useRef(), hud = useRef(), calls = useRef(), dock = useRef(), [load, setLoad] = useState(0), [err, setErr] = useState(null), [intro, setIntro] = useState(() => !ui.seen), tab = ui.tab, zone = flow.zone, sheet = flow.sheet, bodyOn = wide || tab === 'body';
  flow.in = !intro;

  /* the stage: made once, taken down with the app */
  useEffect(() => {
    let dead = false, s, ro; const fail = m => { if (!dead) setErr(m); };
    (async () => {
      if (/[?&]flat\b/.test(location.search)) return fail('The 3D figure is off for now because this phone ran short of memory. Everything else works');
      try {
        const { Stage } = await import('./stage.js'); if (dead) return;
        s = new Stage(canvas.current, { metal: metalOf(), reduced: calm(), wheel: () => flow.in, onHover: z => { canvas.current.title = z > 0 ? nameOf(ZONES[z - 1]) : ''; }, onPick: z => { if (z < 0) pickZone(null); else if (z > 0) pickZone(ZONES[z - 1]); }, onFrame: () => calls.current?.frame(s) });
        calls.current = new Callouts(hud.current); const fit = () => { const r = canvas.current.getBoundingClientRect(); s.resize(r.width, r.height); }; ro = new ResizeObserver(fit); ro.observe(canvas.current); fit(); s.start();
        await s.load('./', p => !dead && setLoad(p)); if (dead) return; stage.s = s; s.set('status', paint('status')); if (flow.in) { s.replay(); } else s.hide(); setLoad(1); S.bump();
      } catch (e) { console.warn(e); fail(/webgl/i.test(String(e)) ? 'This browser has 3D turned off, so the figure can’t show. Everything else works' : 'The figure didn’t load. Check your connection and reopen the page'); }
    })();
    return () => { dead = true; ro?.disconnect(); calls.current?.dispose(); s?.dispose(); stage.s = null; };
  }, []);

  /* colours, view and labels follow the log */
  const mode = ui.mode, look = mode === 'wire' || mode === 'xray' ? mode : null, colour = look ? 'status' : mode, minute = Math.floor(Date.now() / 6e4);
  useEffect(() => { const s = stage.s; if (!s?.ready) return; s.set(colour, flow.lift ? liftPaint(flow.lift) : paint(colour)); calls.current?.set(colour); }, [flow.lift, S.snapshot(), colour, load, minute]);
  useEffect(() => { const s = stage.s; if (s?.ready && (s.view || null) !== look) s.look(look); }, [look, load]);
  useEffect(() => { applyTheme(); const s = stage.s; if (s && s.metalName !== metalOf()) s.metal(metalOf()); }, [metalOf(), load]);
  /* where the figure stands, and when it may rest */
  useEffect(() => {
    const s = stage.s; if (!s || intro) return; const place = () => {
      s.pinned = false; const side = S.clamp(innerWidth * .34, 400, 480) + 16; if (wide) { s.free = [100, innerWidth - side]; s.inset(76, 150); s.shiftT = (side - 100) / 2 / innerWidth; } else if (innerHeight <= 520 && innerWidth >= 640) { s.free = [0, innerWidth - 372]; s.shiftT = 372 / 2 / innerWidth; s.inset(54, 12); } else { s.free = null; s.shiftT = 0; const under = Math.max(0, s.h - innerHeight); s.inset(62 + (parseFloat(getComputedStyle(document.querySelector('.corners')).top) - 7 || 0), under + (zone ? innerHeight * .60 : (dock.current?.offsetHeight || 170) + 66)); }
      s.paused = !bodyOn || !!(sheet && !wide); s.wake();
    }; place(); addEventListener('resize', place); return () => removeEventListener('resize', place);
  }, [intro, wide, tab, !!zone, !!sheet, load]);
  useEffect(() => { if (calls.current) calls.current.hidden = !!zone || !!flow.lift || !bodyOn || !!sheet && !wide; }, [zone, flow.lift, bodyOn, sheet, load, wide]);

  /* the clock: ends rest, turns the day over, asks the questions */
  useEffect(() => {
    let was = today() + S.part(), min = 0; const tick = () => {
      if (S.rest && Date.now() >= S.rest.until) { S.setRest(null); if (!document.hidden) { navigator.vibrate?.([180, 90, 180]); beep(); } flow.quick = false; say('Rest over, next set', { icon: 'train' }); }
      const m = Math.floor(Date.now() / 6e4); if (m !== min) { min = m; const now = today() + S.part(); if (now !== was) { was = now; flow.view = today(); } S.settleDemo(); if (!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) S.bump(); autoAsk(); }
    }; const t = setInterval(tick, 500); return () => clearInterval(t);
  }, []);
  useEffect(() => { if (intro) return; arrive(); let n = 0; const t = setInterval(() => { S.settleDemo(); autoAsk(); if (++n > 24) clearInterval(t); }, 700); return () => clearInterval(t); }, [intro]);
  useEffect(() => { const k = e => { if (e.key !== 'Escape') return; if (flow.sheet) closeSheet(); else if (flow.ask || flow.quick) stopAsk(); else if (flow.log) closeLog(); else if (flow.zone) pickZone(null); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);

  const enter = () => { if (!ui.seen) S.ui.seen = 1; setUi({ seen: 1, tab: 'body' }); setIntro(false); scrollTo(0, 0); const s = stage.s; if (s?.ready) { s.paused = false; s.yawT = null; s.auto = !calm(); s.idle = 0; if (s.scan < 9 || s.scanning) s.replay(); } };
  const replay = () => { pickZone(null); setUi({ tab: 'body' }); scrollTo(0, 0); stage.s?.look(null); setIntro(true); };
  const def = sheet && SHEETS[sheet.name], Body = def?.[1], title = def && (typeof def[0] === 'function' ? def[0](sheet) : def[0]);
  const r = readiness().score, Page = { today: Today, train: Train, health: Health, crew: Crew }[tab];

  return html`<div class=${cx('app', intro && 'in-intro', !bodyOn && 'reading', wide && 'wide')} data-tab=${tab}>
    <canvas ref=${canvas} class="stage" role="img" aria-label="Your body in 3D. Drag to turn it, tap a muscle for details. All muscles are also in a list"/><div class="veil" aria-hidden="true"/><div class="fade" aria-hidden="true"/><div ref=${hud} class="hud" hidden=${intro || !bodyOn}/>
    ${intro ? html`<${Intro} onEnter=${enter} loaded=${load} error=${err}/>` : html`<div class="shell">
      ${bodyOn && (load < 1 || err) ? html`<${Loading} p=${load} error=${err}/>` : null}
      <div class="corners"><button type="button" class="corner" aria-label=${`Readiness ${r ?? 'not scored yet'}`} onClick=${() => { goTab('health'); setUi({ health: 'recovery' }); }}><svg class="rg" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19.5"/>${r != null && html`<circle class="on" cx="22" cy="22" r="19.5" pathLength="100" stroke-dasharray=${`${r} 100`}/>`}</svg><span class="num">${r ?? '–'}</span></button><button type="button" class="corner" aria-label="Settings" onClick=${() => openSheet('settings')}><${Icon} n="gear" s=${20}/></button></div>
      ${bodyOn && !(zone && !wide) ? html`<div class="dock-w" ref=${dock}>${flow.lift ? html`<div class="lift glass"><button type="button" class="grow min-w-0 text-left" onClick=${() => { const n = flow.lift; hideLift(); openSheet('howto', { n }); }}><b class="block font-medium truncate">${flow.lift}</b><small class="text-dim">Bright is the main work, dim is helping</small></button><button type="button" class="ib" aria-label="Show my own muscles again" onClick=${hideLift}><${Icon} n="x"/></button></div>` : !wide && tab === 'body' ? html`<${Demo}/>` : null}<${Dock}/></div>` : null}
      ${wide ? html`<aside class="side glass" key=${tab + (zone || '')}>${tab === 'body' ? zone ? html`<div class="page"><header class="page-h"><div class="grow"><h1>${nameOf(zone)}</h1><p>${MUSCLES[zone][1]}</p></div><button type="button" class="ib" aria-label="Close" onClick=${() => pickZone(null)}><${Icon} n="x"/></button></header><${LogButton}/><${Inspector} z=${zone}/></div>` : html`<div class="page"><${Demo}/><${Summary}/><h2 class="mt-3">Muscles</h2><${MuscleList}/></div>` : html`<${Demo}/><${Guard}><${Page}/><//>`}</aside>` : tab !== 'body' ? html`<main key=${tab}><${Demo}/><${Guard}><${Page}/><//></main>` : null}
      <nav class="glass" aria-label="Sections">${TABS.map(([id, t]) => html`<button type="button" key=${id} aria-current=${tab === id ? 'page' : null} onClick=${() => goTab(id)}><${Icon} n=${id}/><span>${t}</span></button>`)}</nav></div>`}
    ${zone && !wide && !intro && !sheet ? html`<${Sheet} peek key=${zone} title=${nameOf(zone)} sub=${MUSCLES[zone][1]} foot=${flow.log ? null : html`<${LogButton}/>`} onClose=${() => pickZone(null)}><${Guard}><${Inspector} z=${zone}/><//><//>` : null}
    ${def ? html`<div class="scrim on" onClick=${closeSheet}/><${Sheet} key=${sheet.name + (sheet.id || sheet.j || sheet.i || '')} title=${title} sub=${def[2]?.(sheet)} tall=${['settings', 'pick', 'howto', 'food', 'muscles'].includes(sheet.name)} big=${sheet.name === 'film'} onClose=${closeSheet}><${Guard}><${Body} ...${sheet} replay=${replay}/><//><//>` : null}
    ${!intro && html`<div class=${cx('scrim top', (flow.ask || flow.quick) && 'on')} onClick=${stopAsk}/><${Island}/>`}</div>`;
}

/* ---- Android version: notifications, the phone's own island, back button ---- */
if (droid) {
  let t; const send = () => { clearTimeout(t); t = setTimeout(() => { const T = today(), c = cfg(), d = S.day(T); droid.sync(JSON.stringify({ day: T, am: c.am, pm: c.pm, doneAm: !!d.done_am, donePm: !!d.done_pm, every: c.every, nights: c.nights, ate: Math.round(d.food.reduce((t, f) => t + (+f.kc || 0), 0)), cup: c.cup, goal: c.goal, total: S.total(T), rest: S.rest ? S.rest.until : 0, sip: lastSip(), thirst: !!c.thirst, gyms: gyms(), work: running(), ...widgetState(), plan: [T, S.shift(T, 1)].flatMap(k => S.day(k).plan.filter(p => p.t && !p.ok).map(p => ({ at: S.stampOf(k, p.t), n: p.n }))) })); }, 80); };
  const drain = () => { let l = []; try { l = JSON.parse(droid.takePending()); } catch { /* nothing waiting */ } for (const w of l) if ('rest' in w) { if (S.active()) S.setRest(w.rest > Date.now() ? { until: w.rest } : null); } else S.edit(S.keyOf(new Date(w.t - 4 * 36e5)), d => { if (w.ml) d.water.push({ id: 'n' + w.t, t: w.t, ml: w.ml }); else if (w.tick) { const p = d.plan.find(p => p.id === w.tick); if (p) p.ok = w.ok; } else if ('gym' in w) d.gym = w.gym || null; }); };
  S.onSave(() => { send(); later(); }); drain(); send(); wake(); S.subscribe(() => { send(); portrait(); });
  window.wlResume = () => { drain(); wake(); flow.view = today(); S.bump(); setTimeout(autoAsk, 350); };
  window.wlBack = () => { if (flow.sheet) { closeSheet(); return true; } if (flow.ask || flow.quick) { stopAsk(); return true; } if (flow.log) { closeLog(); return true; } if (flow.lift) { hideLift(); return true; } if (flow.zone) { pickZone(null); return true; } if (ui.tab !== 'body') { goTab('body'); return true; } return false; };
  window.wlInset = (top, bottom) => { const s = document.documentElement.style; s.setProperty('--sat', top + 'px'); s.setProperty('--sab', bottom + 'px'); dispatchEvent(new Event('resize')); /* the row of buttons starts under the status bar: inside it, Android keeps the taps for itself */ };
} else document.addEventListener('visibilitychange', () => { if (!document.hidden) { flow.view = today(); S.bump(); setTimeout(autoAsk, 400); } });

applyTheme(); ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`); S.connect(); S.settleDemo(); K.start(); watchPlace();
