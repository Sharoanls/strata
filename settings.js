// Settings: theme, targets, reminders and data.
import { html, useState, useEffect, useRef, Icon, Seg, Stepper, Switch, Field, TimeIn, NumIn, cx } from './ui.js';
import * as S from './store.js';
import { flow, stage, openSheet, closeSheet, say, saveFile, morningLink, beep } from './flow.js';
import { METALS, applyTheme, metalOf } from './figure.js';
import { FitSection, WidgetSection } from './fit.js';
const { cfg, setCfg, droid, demo, setDemo } = S;

const set = f => v => v != null && setCfg({ [f]: v });
export const exportNow = async () => { const r = await saveFile(`strata-${S.today()}.json`, S.backup()); r ? say(r, { icon: 'check' }) : openSheet('copy'); };

export function DataBar() {
  const file = useRef(), [err, setErr] = useState('');
  const load = async f => { setErr(''); if (!f) return; try { const n = S.restore(await f.text()); S.setDemo(false); say(`Restored ${n} entries`, { icon: 'check' }); } catch (e) { setErr(e.message); } };
  return html`<div><div class="grid grid-cols-2 gap-2">${demo() ? html`<button type="button" class="btn gold col-span-2" onClick=${() => { setDemo(false); say('Sample data cleared', { icon: 'bin', undo: () => setDemo(true) }); }}>Clear Demo Data</button>` : html`<button type="button" class="btn col-span-2" onClick=${() => { setDemo(true); say('Sample data showing', { undo: () => setDemo(false) }); }}>Show sample data</button>`}<button type="button" class="btn" onClick=${exportNow}>Export JSON</button><button type="button" class="btn" onClick=${() => file.current.click()}>Import JSON</button></div><input ref=${file} type="file" accept=".json,application/json" class="sr-only" tabindex="-1" aria-label="Backup file" onChange=${e => { load(e.target.files[0]); e.target.value = ''; }}/>
    ${err && html`<p class="note warn mt-3" role="alert"><${Icon} n="warn" s=${18}/>${err}</p>`}<button type="button" class="btn-t mt-1" onClick=${() => openSheet('paste')}>Paste a backup instead</button></div>`;
}
export function CopySheet() { const t = useRef(), text = S.backup(); return html`<div class="grid gap-4"><p class="text-dim">Copy this text and keep it somewhere safe</p><textarea class="inp num text-xs" rows="9" readonly ref=${t} value=${text} aria-label="Backup text"/><button type="button" class="btn gold" onClick=${async () => { t.current.select(); try { await navigator.clipboard.writeText(text); say('Copied', { icon: 'check' }); } catch { say('Press and hold to copy'); } }}>Copy</button></div>`; }
export function PasteSheet() { const [t, setT] = useState(''), [err, setErr] = useState(''); return html`<div class="grid gap-4"><p class="text-dim">Days in the backup are added to what you already have</p><textarea class="inp num text-xs" rows="8" aria-label="Backup text" value=${t} onChange=${e => setT(e.target.value)}/>${err && html`<p class="note warn" role="alert"><${Icon} n="warn" s=${18}/>${err}</p>`}<button type="button" class="btn gold" disabled=${!t.trim()} onClick=${() => { try { const n = S.restore(t); setDemo(false); closeSheet(); say(`Restored ${n} entries`, { icon: 'check' }); } catch (e) { setErr(e.message); } }}>Restore</button></div>`; }

/** the same times the phone works out: from the morning question on, leaving out the ones beside it and the evening one */
export function checkTimes(c) {
  const m = t => { const [h, x] = t.split(':').map(Number); return h * 60 + x; }, am = m(c.am), pm = m(c.pm), out = [];
  for (let t = am + c.every * 60; t < am + 1440 - 45; t += c.every * 60) { const d = t % 1440; if (Math.abs(d - pm) < 45 || !c.nights && (d < am || d > 1350)) continue; out.push(S.clock(String(d / 60 | 0).padStart(2, '0') + ':' + String(d % 60).padStart(2, '0'))); }
  return out;
}
export function Settings({ replay }) {
  const c = cfg(), num = (label, f, step, min, max, unit, note) => html`<${Field} label=${label} note=${note}><${Stepper} label=${label} value=${c[f] || null} set=${set(f)} step=${step} min=${min} max=${max} unit=${unit}/><//>`;
  const saved = S.status.saved ? { account: 'Saved to your Claude account and this device', device: droid ? 'Saved on this phone' : 'Saved on this device', full: 'Your account storage is full. Saved on this device' }[S.status.cloud] : 'This browser isn’t keeping data. Export a copy before you leave';
  return html`<div class="grid gap-8">
    <section><h3 class="sec">Theme</h3><div class="grid grid-cols-2 gap-2">${Object.entries(METALS).map(([id, m]) => html`<button type="button" key=${id} class="swatch" aria-pressed=${metalOf() === id} onClick=${() => { setCfg({ metal: id }); applyTheme(); stage.s?.metal(id); }}><i style=${{ background: `linear-gradient(100deg, rgb(${m.css[2]}), rgb(${m.css[1]}) 45%, rgb(${m.css[0]}))` }}/><b style=${{ background: m.hot }}/>${m.name}</button>`)}</div></section>
    <section><h3 class="sec">Daily questions</h3><${Field} label="Morning"><${TimeIn} label="Morning time" value=${c.am} set=${v => v && setCfg({ am: v })}/><//><${Field} label="Evening"><${TimeIn} label="Evening time" value=${c.pm} set=${v => v && setCfg({ pm: v })}/><//>
      ${droid ? html`<p class="field-l mt-5">Check-in notification every</p><${Seg} label="Check-in notification every" items=${[[0, 'Off'], [2, '2 h'], [3, '3 h'], [4, '4 h'], [6, '6 h']]} value=${c.every} onPick=${v => setCfg({ every: v })}/>${c.every ? html`<p class="text-dim text-sm mt-3">${checkTimes(c).join(', ')}. Shows water left, gym, food and what’s next, with buttons to log a glass or the gym</p><${Field} label="Through the night too"><${Switch} label="Through the night too" on=${c.nights} set=${v => setCfg({ nights: v })}/><//>` : null}<button type="button" class="btn w-full mt-3" onClick=${() => { if (droid.checkNow) droid.checkNow(); }}>Send one now</button><p class="text-dim text-sm mt-3">If they come late, open Phone settings and allow Strata to run in the background and start by itself</p><div class="grid grid-cols-2 gap-2 mt-3"><button type="button" class="btn" onClick=${() => droid.test()}>Test the island</button><button type="button" class="btn" onClick=${() => droid.openSettings()}>Phone settings</button></div>` : html`<p class="text-dim text-sm mt-2 mb-3">A web page can’t wake your phone. This adds a daily calendar reminder that can</p><a class="btn w-full" href=${morningLink()} target="_blank" rel="noopener"><${Icon} n="cal"/>Remind me with Google Calendar</a>`}</section>
    <section><h3 class="sec">Water</h3>${num('Daily goal', 'goal', 250, 500, 8000, 'ml')}${num('Glass', 'cup', 50, 50, 1000, 'ml')}${num('Bottle', 'bottle', 50, 100, 3000, 'ml')}</section>
    <${FitSection}/>
    <${WidgetSection}/>
    <section><h3 class="sec">Food targets</h3>${num('Calories', 'kcal', 50, 1200, 8000, 'kcal')}${num('Protein', 'protein', 5, 20, 400, 'g', '1.6 to 2.2 g per kg suits most lifters')}${num('Carbs', 'carbs', 10, 0, 1000, 'g')}${num('Fat', 'fat', 5, 10, 300, 'g')}${num('Fibre', 'fibre', 1, 5, 100, 'g')}${num('Sodium limit', 'sodium', 100, 500, 6000, 'mg')}${num('Potassium', 'potassium', 100, 500, 6000, 'mg')}</section>
    <section><h3 class="sec">Sleep and training</h3>${num('Sleep you need', 'sleepNeed', .5, 5, 12, 'h')}<${Field} label="Bedtime"><${TimeIn} label="Bedtime" value=${c.bedtime} set=${v => v && setCfg({ bedtime: v })}/><//>${num('Steps a day', 'steps', 500, 1000, 50000)}${num('Gym days a week', 'gymDays', 1, 1, 7)}${num('Rest between sets', 'rest', 15, 15, 600, 's')}${num('Max heart rate', 'maxHr', 1, 100, 230, 'bpm', 'Used to estimate VO₂ max')}<${Field} label="Sound when rest ends"><${Switch} label="Sound when rest ends" on=${c.sound} set=${v => { setCfg({ sound: v }); if (v) beep(); }}/><//></section>
    <section><h3 class="sec">Your data</h3><p class="text-dim text-sm mb-3">${saved}</p><${DataBar}/></section>
    ${window.STRATA_SITE ? null : html`<section><h3 class="sec">Opening film</h3><div class="grid grid-cols-2 gap-2"><button type="button" class="btn" onClick=${() => { closeSheet(); replay(); }}>Scroll through it</button><button type="button" class="btn" onClick=${() => openSheet('film')}><${Icon} n="play" s=${18}/>With sound</button></div></section>`}
    <p class="fine">Readiness, recovery and load are estimates from what you log. They are not medical advice. Body mesh from MakeHuman (CC0). Fonts: Space Grotesk and Chivo Mono (OFL)</p></div>`;
}
