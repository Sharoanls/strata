// The crew: who went today, the week, the boards and everyone's weights.
import { html, useState, useEffect, useRef, Icon, Panel, Seg, Stepper, Field, Contours, cx } from './ui.js';
import * as S from './store.js';
import * as K from './crewdb.js';
import { openSheet, closeSheet, say } from './flow.js';
import { nameOf, setText } from './body.js';
import { Camera } from './camera.js';
import { RULES } from './rules.js';
const { nice, shift, droid, clock, hhmm } = S;
const kg = n => n >= 10000 ? (n / 1000).toFixed(1) + ' t' : Math.round(n).toLocaleString('en-IN') + ' kg', plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, when = k => { const g = S.gap(k, K.crewDay()); return g === 0 ? 'Today' : g === 1 ? 'Yesterday' : nice(k, { weekday: 'short', day: 'numeric', month: 'short' }); };
const set = (s, k) => setText({ a: s[0], b: s[1] }, k);
async function copy(text, done) { try { await navigator.clipboard.writeText(text); say(done, { icon: 'check' }); return true; } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); say(ok ? done : 'Press and hold to copy', ok ? { icon: 'check' } : {}); return ok; } }
/** runs a request, shows what went wrong under the form */
function useTry() { const [err, setErr] = useState(''), [busy, setBusy] = useState(false); return { err, busy, setErr, go: async f => { setErr(''); setBusy(true); try { await f(); return true; } catch (e) { if (!(e instanceof K.Fail)) console.error(e); setErr(e instanceof K.Fail ? e.message : 'Something went wrong. Try again in a minute'); return false; } finally { setBusy(false); } } }; }
const Err = ({ t }) => t ? html`<p class="note warn" role="alert"><${Icon} n="warn" s=${18}/>${t}</p>` : null;
const Text = ({ label, value, set, ...p }) => html`<label class="block"><span class="field-l">${label}</span><input class="inp" value=${value} onChange=${e => set(e.target.value)} ...${p}/></label>`;

/* ---- getting in ---- */
const STEPS = [
  ['Make a project', html`Open <a class="link" href="https://console.firebase.google.com" target="_blank" rel="noopener">console.firebase.google.com</a>, sign in with Google and press Add project. Stay on the free Spark plan`],
  ['Turn on sign-in', 'Security, Authentication, Get started. Under Sign-in method, switch on Email/Password and save'],
  ['Make the database', 'Databases & Storage, Firestore, Create database. Pick asia-south1 (Mumbai) and production mode'],
  ['Paste the rules', 'In Firestore, open the Rules tab, replace everything there with these rules and press Publish'],
  ['Copy the set-up text', 'Project settings (the gear), General, Your apps, then the </> icon. Give it any name and register. Copy the firebaseConfig text']
];
function Setup({ back }) {
  const [t, setT] = useState(''), [err, setErr] = useState('');
  return html`<div class="page"><header class="page-h"><div class="grow"><h1>Start a crew</h1><p>One person sets up the free database. Everyone else just opens your link</p></div></header>
    <section class="panel"><ol class="grid gap-5">${STEPS.map(([h, p], i) => html`<li class="fit-step" key=${h}><i class="num">${i + 1}</i><div class="min-w-0"><h2>${h}</h2><p class="text-dim">${p}</p>${i === 3 && html`<button type="button" class="btn mt-3" onClick=${() => copy(RULES, 'Rules copied')}>Copy the rules</button>`}</div></li>`)}</ol></section>
    <section class="panel grid gap-3"><label class="block"><span class="field-l">Set-up text</span><textarea class="inp num text-xs" rows="7" placeholder=${'const firebaseConfig = {\n  apiKey: "…",\n  projectId: "…"\n};'} value=${t} onChange=${e => setT(e.target.value)}/></label><${Err} t=${err}/><button type="button" class="btn gold big" disabled=${!t.trim()} onClick=${() => { if (!K.readSetup(t)) setErr('That text has no apiKey and projectId in it. Copy the whole firebaseConfig block'); }}>Continue</button><button type="button" class="btn" onClick=${back}>Back</button></section></div>`;
}
function Welcome() {
  const [mode, setMode] = useState(''), [t, setT] = useState(''), [err, setErr] = useState(''); if (mode === 'new') return html`<${Setup} back=${() => setMode('')}/>`;
  return html`<div class="page"><header class="page-h"><div class="grow"><h1>Crew</h1><p>See who went to the gym and what they lifted</p></div></header>
    <section class="panel lead"><div class="roll-demo" aria-hidden="true">${[1.2, 2.6, 4.1].map((s, i) => html`<${Contours} key=${s} n=${7} lit=${[5, 3, 6][i]} seed=${s} size=${92}/>`)}</div><h2 class="text-[26px] leading-tight mt-4">Prove it with a photo</h2><p class="text-dim mt-2">A gym day counts only with a picture taken on the spot. Your crew sees your name, gym photos and workouts. Food, sleep, weight and everything else stay on this phone</p></section>
    <section class="panel grid gap-3"><${Text} label="Got an invite link?" value=${t} set=${v => { setT(v); setErr(''); }} placeholder="Paste it here" autocapitalize="off" autocorrect="off" spellcheck="false"/><${Err} t=${err}/><button type="button" class="btn gold big" disabled=${!t.trim()} onClick=${() => { if (!K.readInvite(t)) setErr('That isn’t a crew invite. Copy the whole link'); }}>Join with the link</button><button type="button" class="btn" onClick=${() => setMode('new')}>Start a new crew</button></section></div>`;
}
function Account() {
  const [fresh, setFresh] = useState(true), [mail, setMail] = useState(K.crew().email), [pw, setPw] = useState(''), T = useTry();
  return html`<div class="page"><header class="page-h"><div class="grow"><h1>${fresh ? 'Make an account' : 'Sign in'}</h1><p>${K.net.gone || (fresh ? 'So your crew entries stay yours, on any phone' : 'Your crew and workouts come back')}</p></div></header>
    <form class="panel grid gap-4" onSubmit=${e => { e.preventDefault(); T.go(() => K.enter(mail, pw, fresh)); }}><${Seg} label="Account" items=${[[true, 'New account'], [false, 'Sign in']]} value=${fresh} onPick=${v => { setFresh(v); T.setErr(''); }}/>
      <${Text} label="Email" type="email" autocomplete="email" value=${mail} set=${setMail}/><${Text} label="Password" type="password" autocomplete=${fresh ? 'new-password' : 'current-password'} minlength="6" value=${pw} set=${setPw}/>
      <${Err} t=${T.err}/><button type="submit" class="btn gold big" disabled=${T.busy || !mail.trim() || pw.length < 6}>${T.busy ? 'One moment' : fresh ? 'Create account' : 'Sign in'}</button>${!fresh && html`<button type="button" class="btn-t justify-center" disabled=${!mail.trim()} onClick=${() => T.go(async () => { await K.resetPassword(mail); say('Reset email sent', { icon: 'check' }); })}>Forgot your password?</button>`}
      <p class="fine !mt-0">Your crew never sees your email. Whoever set up the database can. ${fresh ? 'Use a password you don’t use elsewhere' : ''}</p></form><button type="button" class="btn-t justify-center" onClick=${() => { K.forgetSetup(); }}>Use a different crew or project</button></div>`;
}
function Enter() {
  const inv = K.crew().invite, [mode, setMode] = useState(inv ? 'join' : 'new'), [name, setName] = useState(''), [title, setTitle] = useState(''), [goal, setGoal] = useState(4), [code, setCode] = useState(inv), [g, setG] = useState(null), T = useTry();
  useEffect(() => { if (inv) K.peek(inv).then(setG, () => {}); }, [inv]);
  const joining = mode === 'join', ok = name.trim() && (joining ? /^[A-Z0-9]{8}$/.test(code) : title.trim());
  return html`<div class="page"><header class="page-h"><div class="grow"><h1>${g ? `Join ${g.name}` : joining ? 'Join a crew' : 'Name your crew'}</h1><p>${g ? `The target is ${plural(g.goal, 'gym day')} a week` : 'You can change names any time'}</p></div></header>
    <form class="panel grid gap-5" onSubmit=${e => { e.preventDefault(); if (ok) T.go(async () => { joining ? await K.join(code, name.trim()) : await K.create(title.trim(), goal, name.trim()); say('You’re in', { icon: 'check' }); }); }}>
      ${!inv && html`<${Seg} label="Crew" items=${[['new', 'New crew'], ['join', 'I have a code']]} value=${mode} onPick=${m => { setMode(m); T.setErr(''); }}/>`}
      ${!joining && html`<${Text} label="Crew name" maxlength="30" placeholder="Iron Crew" value=${title} set=${setTitle}/>`}${joining && !inv && html`<${Text} label="Crew code" maxlength="8" autocapitalize="characters" value=${code} set=${v => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, ''))}/>`}
      <${Text} label="Your name in the crew" maxlength="24" placeholder="Nickname, gym name, anything" value=${name} set=${setName}/>
      ${!joining && html`<${Field} label="Gym days a week" note="The target for everyone’s streak"><${Stepper} label="Gym days a week" value=${goal} set=${v => v && setGoal(v)} min=${1} max=${7}/><//>`}
      <p class="fine !mt-0">Workouts already in Strata are shared with the crew when you ${joining ? 'join' : 'start'}, and new ones as you finish them</p>
      <${Err} t=${T.err}/><button type="submit" class="btn gold big" disabled=${T.busy || !ok}>${T.busy ? 'One moment' : joining ? 'Join' : 'Start the crew'}</button></form></div>`;
}

/* ---- today ---- */
function Tile({ p, day, seed }) {
  const k = K.went(p.uid, day), src = k && K.photo(p.uid + '_' + day), week = K.daysIn(p.uid, K.monday(day), day);
  return html`<li><button type="button" class=${cx('tile', k && 'on')} onClick=${() => openSheet('mate', { id: p.uid })} aria-label=${`${p.name}, ${k ? 'went to the gym at ' + clock(hhmm(k.shot)) : 'not yet today'}`}>
    <span class="tile-pic">${src ? html`<img src=${src} alt=""/>` : html`<${Contours} n=${7} lit=${week} seed=${seed} size=${104}/>`}</span><span class="tile-n"><b>${p.name}${p.me ? ' (you)' : ''}</b><small>${k ? clock(hhmm(k.shot)) : 'Not yet'}</small></span></button></li>`;
}
/** filled: photo. ring: a workout without a photo. dash: nothing. */
const Cell = ({ uid, day, T }) => { const w = K.went(uid, day), l = !w && K.logged(uid, day); return html`<td class=${cx(day === T && 'now')}><span class=${cx('pip', w ? 'yes' : l ? 'half' : day > T ? 'soon' : 'no')}/><span class="sr-only">${w ? 'went' : l ? 'workout logged, no photo' : day > T ? '' : 'no'}</span></td>`; };
function Week({ P, T }) {
  const [back, setBack] = useState(0), from = shift(K.monday(T), -7 * back), days = Array.from({ length: 7 }, (_, i) => shift(from, i)), goal = K.C.g.goal;
  return html`<${Panel} title=${back === 0 ? 'This week' : back === 1 ? 'Last week' : `Week of ${nice(from, { day: 'numeric', month: 'short' })}`} aside=${html`<div class="flex -mr-2 -my-2"><button type="button" class="ib" aria-label="Week before" onClick=${() => setBack(back + 1)}><${Icon} n="left" s=${18}/></button><button type="button" class="ib" aria-label="Week after" disabled=${!back} onClick=${() => setBack(back - 1)}><${Icon} n="right" s=${18}/></button></div>`}>
    <table class="roll"><thead><tr><th class="sr-only">Name</th>${days.map(d => html`<th key=${d} class=${cx(d === T && 'now')}><span aria-hidden="true">${nice(d, { weekday: 'narrow' })}</span><span class="sr-only">${nice(d)}</span></th>`)}<th class="sr-only">Days</th></tr></thead><tbody>${P.map(p => { const n = K.daysIn(p.uid, from, days[6]); return html`<tr key=${p.uid}><th scope="row">${p.name}</th>${days.map(d => html`<${Cell} key=${d} uid=${p.uid} day=${d} T=${T}/>`)}<td class=${cx('num sum', n >= goal && 'text-hi')}>${n}/${goal}</td></tr>`; })}</tbody></table>
    <p class="fine flex flex-wrap gap-x-4 gap-y-1"><span class="inline-flex items-center gap-2"><i class="pip yes"/>Gym photo</span><span class="inline-flex items-center gap-2"><i class="pip half"/>Workout logged, no photo</span></p><//>`;
}
function Board() {
  const [what, setWhat] = useState('days'), [span, setSpan] = useState('week'), L = K.board(what, span), top = Math.max(1, L[0]?.v || 0), show = v => what === 'kg' ? kg(v) : v;
  return html`<${Panel} title="Leaderboard"><${Seg} small label="Rank by" items=${[['days', 'Gym days'], ['kg', 'Weight lifted'], ['sets', 'Sets']]} value=${what} onPick=${setWhat}/><div class="h-1"/><${Seg} small label="Period" items=${[['week', 'Week'], ['month', 'Month'], ['all', 'All time']]} value=${span} onPick=${setSpan}/>
    <ol class="board">${L.map(p => { const at = 1 + L.filter(q => q.v > p.v).length; return html`<li key=${p.uid}><button type="button" onClick=${() => openSheet('mate', { id: p.uid })}><span class=${cx('num at', at === 1 && p.v > 0 && 'text-hi')}>${p.v ? at : '–'}</span><span class="grow min-w-0"><span class="flex justify-between gap-3"><b>${p.name}</b><span class="num">${show(p.v)}</span></span><i class="track"><em style=${{ width: p.v / top * 100 + '%' }}/></i></span></button></li>`; })}</ol>${what === 'kg' && html`<p class="fine">Weight on the bar times reps. Bodyweight moves count only the weight you added</p>`}<//>`;
}
function Lifts() {
  const L = K.lifts(), [n, setN] = useState(null), cur = L.find(l => l.n === n) || L[0]; if (!cur) return null;
  return html`<${Panel} title="Best lifts"><label class="sel"><select aria-label="Exercise" value=${cur.n} onChange=${e => setN(e.target.value)}>${L.map(l => html`<option key=${l.n} value=${l.n}>${l.n}${l.rank.length > 1 ? ` (${l.rank.length})` : ''}</option>`)}</select><${Icon} n="left" s=${18} c="-rotate-90"/></label>
    <ol class="board mt-2">${cur.rank.map((r, i) => html`<li key=${r.uid}><div><span class=${cx('num at', !i && 'text-hi')}>${i + 1}</span><span class="grow min-w-0"><span class="flex justify-between gap-3"><b>${r.name}</b><span class="num">${set(r.s, cur.k)}</span></span><small>${when(r.day)}</small></span></div></li>`)}</ol><//>`;
}
const Works = ({ L, names, more }) => { const [n, setN] = useState(6); return html`<div><ul class="rows">${L.slice(0, n).map(w => html`<li key=${w.id}><button type="button" onClick=${() => openSheet('crewwork', { id: w.id })}><span class="grow text-left min-w-0"><span class="block truncate">${names ? `${K.C.members[w.uid].name}, ${w.name}` : w.name}</span><small class="block text-dim">${when(w.day)}</small></span><span class="text-dim text-sm text-right shrink-0"><span class="num">${w.sets}</span> sets<br/><span class="num">${kg(w.kg)}</span></span><${Icon} n="right" s=${18} c="text-faint"/></button></li>`)}</ul>${L.length > n ? html`<button type="button" class="btn-t" onClick=${() => setN(n + 12)}>Show more</button>` : null}</div>`; };

function Home() {
  const [cam, setCam] = useState(false), T = K.crewDay(), P = K.people(), me = K.crew().uid, mine = K.went(me, T), n = P.filter(p => K.went(p.uid, T)).length, W = K.worksOf(), str = K.streak(me);
  const post = async r => { const ok = await K.checkIn(r.img, r.t); setCam(false); say(ok ? 'Checked in' : 'Saved. It posts when you’re online', { icon: 'check' }); };
  return html`<div class="page"><header class="page-h"><div class="grow min-w-0"><h1 class="truncate">${K.C.g.name}</h1><p>${n === P.length && n > 1 ? 'Everyone went today' : `${n} of ${P.length} went today`}</p></div><button type="button" class="ib" aria-label="Crew settings" onClick=${() => openSheet('crewset')}><${Icon} n="dots"/></button></header>
    ${K.net.err ? html`<p class="note warn" role="status"><${Icon} n="warn" s=${18}/><span class="grow">${K.net.err}</span><button type="button" class="link shrink-0" onClick=${K.sync}>Retry</button></p>` : null}
    <section class="panel"><ul class="tiles">${P.map((p, i) => html`<${Tile} key=${p.uid} p=${p} day=${T} seed=${1.3 + i * 1.7}/>`)}${P.length < 2 ? html`<li><button type="button" class="tile add" onClick=${() => openSheet('crewinv')}><span class="tile-pic"><${Icon} n="plus" s=${30}/></span><span class="tile-n"><b>Invite a friend</b><small>Send them your link</small></span></button></li>` : null}</ul>
      ${mine ? html`<div class="flex items-center justify-between gap-3 mt-4"><p class="text-dim">${K.C.pend ? 'Waiting for a connection to post your photo' : str ? `${plural(str, 'week')} on target in a row` : `${plural(Math.max(0, K.C.g.goal - K.daysIn(me, K.monday(T), T)), 'day')} to go this week`}</p><button type="button" class="btn-t shrink-0" onClick=${() => setCam(true)}>Retake</button></div>` : html`<button type="button" class="btn gold big w-full mt-4" onClick=${() => setCam(true)}><${Icon} n="cam"/>Check in at the gym</button>`}</section>
    <${Week} P=${P} T=${T}/><${Board}/><${Lifts}/>
    <${Panel} title="Workouts">${W.length ? html`<${Works} L=${W} names/>` : html`<p class="empty">Finished workouts from everyone show up here</p>`}<//>
    ${cam && ReactDOM.createPortal(html`<${Camera} onClose=${() => setCam(false)} onPost=${post}/>`, document.body)}</div>`;
}
export function Crew() {
  const c = K.crew(); useEffect(() => { K.sync(); }, []);
  if (!K.net.ready) return null; if (!c.key) return html`<${Welcome}/>`; if (!c.refresh) return html`<${Account}/>`; if (!c.code) return html`<${Enter}/>`;
  return K.C.g ? html`<${Home}/>` : html`<div class="page"><header class="page-h"><h1>Crew</h1></header><section class="panel">${K.net.err ? html`<div class="grid gap-4"><${Err} t=${K.net.err}/><button type="button" class="btn" onClick=${K.sync}>Try again</button></div>` : html`<p class="empty">Getting your crew</p>`}</section></div>`;
}

/* ---- one person ---- */
export function Mate({ id }) {
  const m = K.C.members[id], T = K.crewDay(); if (!m) return html`<p class="text-dim">Not in the crew any more</p>`;
  const W = K.worksOf(id), M = K.muscles(id), top = Math.max(10, ...M.map(x => x.n)), from = shift(K.monday(T), -28), cells = Array.from({ length: 35 }, (_, i) => shift(from, i)), pics = cells.filter(d => K.went(id, d)).reverse().slice(0, 12), all = Object.values(K.C.checks).filter(k => k.uid === id && !k.gone).length, [big, setBig] = useState(null);
  return html`<div class="grid gap-7"><dl class="facts three"><div><dt>Gym days</dt><dd class="num">${all}</dd></div><div><dt>Weeks on target</dt><dd class="num">${K.streak(id)}</dd></div><div><dt>Lifted</dt><dd class="num">${kg(W.reduce((t, w) => t + w.kg, 0))}</dd></div></dl>
    <section><h3 class="sec">Last 5 weeks</h3><div class="cal" role="img" aria-label=${`${cells.filter(d => K.went(id, d)).length} gym days in the last 5 weeks`}>${cells.map(d => html`<span key=${d} class=${cx('day num', K.went(id, d) ? 'yes' : K.logged(id, d) ? 'half' : d > T && 'soon', d === T && 'now')}>${+d.slice(8)}</span>`)}</div></section>
    ${pics.length ? html`<section><h3 class="sec">Gym photos</h3><div class="pics">${pics.map(d => { const s = K.photo(id + '_' + d); return html`<button type="button" key=${d} aria-label=${`Photo from ${nice(d)}`} onClick=${() => s && setBig(big === d ? null : d)} class=${cx(big === d && 'big')}>${s ? html`<img src=${s} alt=""/>` : html`<span/>`}</button>`; })}</div></section>` : null}
    ${M.length ? html`<section><h3 class="sec">Muscles, last 7 days</h3><ul class="bars">${M.map(r => html`<li key=${r.z} class="axis2"><span>${nameOf(r.z)}</span><div><em style=${{ width: r.n / top * 100 + '%' }}/></div><span class="num">${r.n}</span></li>`)}</ul><p class="fine">Sets. A helper muscle counts as half</p></section>` : null}
    <section><h3 class="sec">Workouts</h3>${W.length ? html`<${Works} L=${W}/>` : html`<p class="text-dim">None logged yet</p>`}</section></div>`;
}
export function CrewWork({ id }) {
  const w = K.C.works[id]; if (!w) return html`<p class="text-dim">This workout is gone</p>`; const min = Math.round((w.end - w.start) / 6e4);
  return html`<div class="grid gap-6"><dl class="facts three"><div><dt>Time</dt><dd>${min > 0 && min < 400 ? html`<span class="num">${min}</span> <small>min</small>` : '–'}</dd></div><div><dt>Sets</dt><dd class="num">${w.sets}</dd></div><div><dt>Lifted</dt><dd class="num">${kg(w.kg)}</dd></div></dl>
    <ul class="grid gap-4">${w.ex.map((e, i) => html`<li key=${i}><p>${e.n}</p><p class="text-dim num text-sm">${e.s.map(s => set(s, e.k) + (s[2] ? ` @${s[2]}` : '')).join('  ·  ')}</p></li>`)}</ul></div>`;
}

/* ---- inviting and settings ---- */
export function Invite() {
  const c = K.crew(), [site, setSite] = useState(c.site), [edit, setEdit] = useState(!c.site), [err, setErr] = useState(''), link = K.inviteLink(), text = `Join ${K.C.g?.name} on Strata: ${link}`;
  useEffect(() => { if (!c.site && !droid && location.protocol === 'https:') { K.setSite(location.origin + location.pathname); setEdit(false); } }, []);
  if (edit) return html`<div class="grid gap-4"><p class="text-dim">Friends open Strata as a website, so put yours online first. Then paste its address here</p><${Text} label="Your website’s address" placeholder="https://yourname.github.io/strata/" autocapitalize="off" autocorrect="off" spellcheck="false" value=${site} set=${v => { setSite(v); setErr(''); }}/><${Err} t=${err}/><button type="button" class="btn gold" onClick=${() => K.setSite(site) ? setEdit(false) : setErr('That isn’t a web address. It starts with https://')}>Make the invite link</button></div>`;
  return html`<div class="grid gap-4"><p>Anyone with this link can join and see the crew’s photos and workouts, so send it only to friends</p><p class="inp num text-xs break-all">${link}</p><button type="button" class="btn gold big" onClick=${async () => { if (droid?.share) return droid.share(text); if (navigator.share) return navigator.share({ text }).catch(() => {}); copy(text, 'Link copied'); }}>Share the link</button><button type="button" class="btn" onClick=${() => copy(link, 'Link copied')}>Copy it</button><button type="button" class="btn-t justify-center" onClick=${() => { setSite(c.site); setEdit(true); }}>Change the website address</button></div>`;
}
export function CrewSettings() {
  const g = K.C.g, me = K.crew().uid; if (!g) return null; const lead = g.owner === me, T = K.crewDay(), [name, setName] = useState(K.C.members[me]?.name || ''), [title, setTitle] = useState(g.name), [goal, setGoal] = useState(g.goal), A = useTry(), B = useTry(), X = useTry(), D = useTry();
  return html`<div class="grid gap-8"><section class="grid gap-3"><${Text} label="Your name in the crew" maxlength="24" value=${name} set=${setName}/><${Err} t=${A.err}/><button type="button" class="btn" disabled=${A.busy || !name.trim() || name.trim() === K.C.members[me]?.name} onClick=${async () => { if (await A.go(() => K.rename(name.trim()))) say('Name changed', { icon: 'check' }); }}>Save name</button></section>
    <button type="button" class="btn gold" onClick=${() => openSheet('crewinv')}><${Icon} n="plus"/>Invite friends</button>
    ${lead ? html`<section class="grid gap-3"><${Text} label="Crew name" maxlength="30" value=${title} set=${setTitle}/><${Field} label="Gym days a week" note="The target for everyone’s streak"><${Stepper} label="Gym days a week" value=${goal} set=${v => v && setGoal(v)} min=${1} max=${7}/><//><${Err} t=${B.err}/><button type="button" class="btn" disabled=${B.busy || !title.trim() || title.trim() === g.name && goal === g.goal} onClick=${async () => { if (await B.go(() => K.setCrew({ name: title.trim(), goal }))) say('Crew updated', { icon: 'check' }); }}>Save crew</button></section>
      ${K.people().length > 1 ? html`<section><h3 class="sec">Members</h3><ul class="rows">${K.people().filter(p => !p.me).map(p => html`<li key=${p.uid} class="flex items-center min-h-[54px]"><span class="grow">${p.name}</span><button type="button" class="btn btn-s" onClick=${() => openSheet('ask', { title: `Remove ${p.name}?`, text: 'They lose access to the crew and can’t rejoin with the link', yes: 'Remove', go: () => K.remove(p.uid).then(() => say(p.name + ' removed'), e => say(e.message)) })}>Remove</button></li>`)}</ul></section>` : null}` : null}
    ${K.went(me, T) ? html`<section class="grid gap-3"><h3 class="sec !mb-0">Today’s check-in</h3><${Err} t=${X.err}/><button type="button" class="btn" disabled=${X.busy} onClick=${async () => { if (await X.go(K.takeBack)) say('Check-in removed'); }}>Remove my photo and check-in</button></section>` : null}
    <section class="grid gap-3"><h3 class="sec !mb-0">Your data</h3><p class="text-dim text-sm">Your crew sees your name, gym photos and workouts. Photos are deleted after ${K.KEEP} days, and the gym day stays</p><${Err} t=${D.err}/><button type="button" class="btn" onClick=${() => { K.signOut(); closeSheet(); }}>Sign out on this phone</button><button type="button" class="btn" disabled=${D.busy} onClick=${() => openSheet('ask', { title: 'Leave the crew?', text: 'Your photos, gym days and workouts are deleted from the crew for everyone. Your own log in Strata stays', yes: 'Leave', go: () => K.leave().then(() => say('You left the crew'), e => say(e.message)) })}>Leave and delete my crew data</button></section></div>`;
}
