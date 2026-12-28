// The crew's shared database: accounts, sending your workouts and check-ins, reading everyone else's.
// Talks to Firebase over plain HTTPS. Only what is written here ever leaves the phone: name, check-in photos and workouts.
import * as S from './store.js';
import { exercise, setCount } from './body.js';
const { LS, pad, bump } = S;

const AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts:', TOKEN = 'https://securetoken.googleapis.com/v1/token', DB = 'https://firestore.googleapis.com/v1/';
export const KEEP = 30;                                              // days a check-in photo is kept
let me = Object.assign({ key: '', project: '', site: '', invite: '', code: '', uid: '', email: '', refresh: '', sent: {}, atC: '', atW: '', clean: {} }, LS.get('wl-crew', null));
const empty = () => ({ g: null, members: {}, checks: {}, works: {}, pend: null });
export let C = empty();
export const net = { busy: false, err: '', at: 0, ready: false, gone: '' };
export const crew = () => me;
const keep = o => { Object.assign(me, o); LS.set('wl-crew', me); bump(); };
/** the claude.ai copy can't reach an outside database, so the crew lives in the app and on your own site */
export const open = () => !window.claude;

/* ---- a small store on the phone, big enough for photos and years of workouts ---- */
const box = () => new Promise((ok, no) => { const r = indexedDB.open('strata-crew', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let boxed; const kv = async (mode, f) => { try { const d = await (boxed ??= box()); return await new Promise((ok, no) => { const q = f(d.transaction('kv', mode).objectStore('kv')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); } catch (e) { console.warn('crew store', e); } };
const load = k => kv('readonly', s => s.get(k)), store = (k, v) => kv('readwrite', s => s.put(v, k)), drop = k => kv('readwrite', s => s.delete(k)), saveC = () => store('crew', C);
export const loaded = load('crew').then(c => { if (c && me.code && c.g?.code === me.code) C = { ...empty(), ...c }; net.ready = true; bump(); });

/* ---- plain values to Firestore's typed ones and back ---- */
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const enc = x => typeof x === 'string' ? { stringValue: x } : typeof x === 'boolean' ? { booleanValue: x } : x instanceof Uint8Array ? { bytesValue: b64(x) } : Array.isArray(x) ? { arrayValue: { values: x.map(enc) } } : Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
const dec = v => 'integerValue' in v ? +v.integerValue : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : Object.values(v)[0];
const plain = d => Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, dec(v)]));
const root = () => `projects/${me.project}/databases/(default)/documents`, inCrew = p => `groups/${me.code}/${p}`;
const put = (p, o) => ({ update: { name: `${root()}/${p}`, fields: Object.fromEntries(Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => [k, enc(v)])) }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] });
const del = p => ({ delete: `${root()}/${p}` });

/* ---- requests ---- */
const WORDS = {
  EMAIL_EXISTS: 'That email already has an account. Choose Sign in instead', INVALID_LOGIN_CREDENTIALS: 'Wrong email or password', INVALID_PASSWORD: 'Wrong email or password', EMAIL_NOT_FOUND: 'Wrong email or password', INVALID_EMAIL: 'That doesn’t look like an email address',
  WEAK_PASSWORD: 'Use at least 6 characters', TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes', USER_DISABLED: 'This account was switched off by the crew’s owner',
  OPERATION_NOT_ALLOWED: 'Email sign-in is off in Firebase. Turn it on under Authentication, Sign-in method', CONFIGURATION_NOT_FOUND: 'Authentication isn’t set up yet. Open it in Firebase and press Get started',
  offline: 'No connection. This will go through when you’re back online', denied: 'The database refused this. Check that the rules were pasted and published', nodb: 'There is no database yet. Create one under Firestore in Firebase', full: 'Today’s free limit is used up. It resets overnight', badkey: 'Firebase doesn’t recognise this project. Paste the set-up text again'
};
export class Fail extends Error { constructor(id, raw) { super(WORDS[id] || 'Something went wrong. Try again in a minute'); this.id = id; this.raw = raw; } }
async function ask(url, body, head = {}, method = 'POST') {
  let r; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25e3);
  try { r = await fetch(url, { method, headers: { ...(body && { 'Content-Type': 'application/json' }), ...head }, body: body && JSON.stringify(body), signal: stop.signal }); } catch { throw new Fail('offline'); } finally { clearTimeout(t); }
  const j = await r.json().catch(() => ({})); if (r.ok) return j;
  const e = (Array.isArray(j) ? j[0] : j).error || {}, m = String(e.message || ''), id = m.split(/[ :]/)[0];
  throw new Fail(/api key not valid|API_KEY_INVALID/i.test(m) ? 'badkey' : WORDS[id] ? id : r.status === 403 ? 'denied' : r.status === 404 ? /database \S+ does not exist/i.test(m) ? 'nodb' : 'missing' : r.status === 429 ? 'full' : r.status === 401 ? 'token' : 'other', m);
}
let tok = { v: '', until: 0 };
const signed = j => { tok = { v: j.idToken || j.id_token, until: Date.now() + (+(j.expiresIn || j.expires_in) - 120) * 1e3 }; keep({ uid: j.localId || j.user_id, refresh: j.refreshToken || j.refresh_token }); };
async function token() {
  if (tok.v && Date.now() < tok.until) return tok.v; if (!me.refresh) throw new Fail('token');
  try { signed(await ask(`${TOKEN}?key=${me.key}`, { grant_type: 'refresh_token', refresh_token: me.refresh })); } catch (e) { if (e.id !== 'offline' && /TOKEN_EXPIRED|USER_NOT_FOUND|INVALID_REFRESH|USER_DISABLED/.test(e.raw || '')) { keep({ refresh: '' }); net.gone = 'Sign in again to see your crew'; } throw e; }
  return tok.v;
}
const fs = async (p, body, method) => ask(DB + root() + p, body, { Authorization: 'Bearer ' + await token() }, method);
const commit = (...writes) => fs(':commit', { writes });
const get = async p => { try { return plain(await fs('/' + p, null, 'GET')); } catch (e) { if (e.id === 'missing') return null; throw e; } };
async function since(coll, at) {
  const from = at && new Date(Date.parse(at) - 8e3).toISOString();   // a short look back, in case two people saved in the same moment
  const r = await fs('/groups/' + me.code + ':runQuery', { structuredQuery: { from: [{ collectionId: coll }], ...(from && { where: { fieldFilter: { field: { fieldPath: 'at' }, op: 'GREATER_THAN', value: { timestampValue: from } } } }) } });
  return r.filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), ...plain(x.document) }));
}
const last = (a, L) => L.reduce((m, x) => !m || Date.parse(x.at) > Date.parse(m) ? x.at : m, a);

/* ---- set-up text and invites ---- */
export function readSetup(text) {
  const f = k => text.match(new RegExp(`["']?${k}["']?\\s*[:=]\\s*["']([^"']+)["']`))?.[1]; const key = f('apiKey'), project = f('projectId');
  if (!key || !project) return false; keep({ key: key.trim(), project: project.trim() }); return true;
}
const pack = o => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const inviteLink = () => me.site ? me.site.replace(/#.*$/, '') + '#crew=' + pack([me.key, me.project, me.code]) : '';
export function readInvite(text) {
  const m = String(text).match(/(https:\/\/[^\s#]+)?#crew=([\w-]+)/); if (!m) return false;
  try { const [key, project, code] = JSON.parse(atob(m[2].replace(/-/g, '+').replace(/_/g, '/'))); if (!/^[\w-]{10,}$/.test(key) || !/^[a-z0-9-]{4,40}$/.test(project) || !/^[A-Z0-9]{8}$/.test(code)) return false;
    if (me.code) return me.code === code; if (project !== me.project) { tok = { v: '', until: 0 }; keep({ uid: '', refresh: '', email: '' }); } keep({ key, project, invite: code, site: m[1] || me.site }); return true; } catch { return false; }
}
export const setSite = u => { u = u.trim(); if (u && !/^https?:\/\//.test(u)) u = 'https://' + u; if (!/^https:\/\/[^\s/]+\.[^\s]+$/.test(u)) return false; keep({ site: u.replace(/#.*$/, '').replace(/index\.html$/, '').replace(/([^/])$/, '$1/') }); return true; };
export const forgetSetup = () => { tok = { v: '', until: 0 }; keep({ key: '', project: '', invite: '', uid: '', refresh: '', email: '' }); };

/* ---- account ---- */
export async function enter(email, password, fresh) {
  signed(await ask(`${AUTH}${fresh ? 'signUp' : 'signInWithPassword'}?key=${me.key}`, { email: email.trim(), password, returnSecureToken: true })); net.gone = ''; keep({ email: email.trim() });
  if (!fresh) { const u = await get('users/' + me.uid); if (u?.code && (!me.invite || me.invite === u.code) && await get(`groups/${u.code}/members/${me.uid}`)) { begin(u.code); await sync(); } }
}
export const resetPassword = email => ask(`${AUTH}sendOobCode?key=${me.key}`, { requestType: 'PASSWORD_RESET', email: email.trim() });
export const signOut = () => { tok = { v: '', until: 0 }; C = empty(); drop('crew'); shots.clear(); keep({ uid: '', refresh: '', email: '', invite: me.code || me.invite, code: '', sent: {}, atC: '', atW: '', clean: {} }); };
function begin(code) { C = empty(); keep({ code, invite: '', sent: {}, atC: '', atW: '', clean: {} }); }

/* ---- joining and running a crew ---- */
const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map(x => LET[x % 32]).join('');
export const peek = code => get('groups/' + code);
export async function create(name, goal, mine) {
  const code = newCode(); await commit(put('groups/' + code, { name, goal, owner: me.uid, tz: -new Date().getTimezoneOffset(), out: [] }), put(`groups/${code}/members/${me.uid}`, { name: mine })); await note(code); begin(code); await sync();
}
const note = code => fs(':commit', { writes: [{ update: { name: `${root()}/users/${me.uid}`, fields: { code: enc(code) } } }] });
export async function join(code, mine) {
  const g = await peek(code); if (!g) throw Object.assign(new Fail('other'), { message: 'No crew has that code. Ask for the link again' }); if (g.out?.includes(me.uid)) throw Object.assign(new Fail('other'), { message: 'You were removed from this crew' });
  await commit(put(`groups/${code}/members/${me.uid}`, { name: mine })); await note(code); begin(code); await sync();
}
export const rename = async name => { await commit(put(inCrew('members/' + me.uid), { name })); C.members[me.uid] = { ...C.members[me.uid], name }; saveC(); bump(); };
const group = o => { const { code, at, ...g } = C.g; return put('groups/' + me.code, { ...g, ...o }); };
export const setCrew = async o => { await commit(group(o)); Object.assign(C.g, o); saveC(); bump(); };
export const remove = async uid => { const out = [...new Set([...(C.g.out || []), uid])]; await commit(group({ out }), del(inCrew('members/' + uid))); C.g.out = out; delete C.members[uid]; saveC(); bump(); };
/** takes everything of yours out of the crew, then the account itself */
export async function leave() {
  const mine = [...Object.keys(C.checks).filter(k => C.checks[k].uid === me.uid).flatMap(k => ['photos/' + k, 'checkins/' + k]), ...Object.keys(C.works).filter(k => C.works[k].uid === me.uid).map(k => 'workouts/' + k), ...Object.keys(me.sent).map(k => `workouts/${me.uid}_${k}`)];
  const all = [...new Set(mine)]; for (let i = 0; i < all.length; i += 100) await commit(...all.slice(i, i + 100).map(p => del(inCrew(p))));
  await commit(del(inCrew('members/' + me.uid)), del('users/' + me.uid)); await ask(`${AUTH}delete?key=${me.key}`, { idToken: await token() }).catch(() => {}); // an old sign-in may not delete itself; nothing is left in it
  signOut(); keep({ invite: '' });
}

/* ---- what goes out ---- */
const lifted = w => w.ex.reduce((t, e) => t + (e.k === 's' || e.k === 'b' ? e.sets.reduce((x, s) => x + (s.ok ? (+s.a || 0) * (+s.b || 0) : 0), 0) : 0), 0); // weight on the bar only, so nobody can work out your body weight
const asDoc = w => ({ uid: me.uid, day: w.date, name: String(w.name || 'Workout').slice(0, 80), start: Math.round(w.start), end: Math.round(w.end || w.start), sets: setCount(w), kg: Math.round(lifted(w) * 10) / 10, ex: JSON.stringify(w.ex.map(e => ({ n: e.n, k: e.k, m: exercise(e.n).m, s: e.sets.filter(s => s.ok).map(s => [+s.a || 0, +s.b || 0, ...(s.r ? [s.r] : [])]) })).filter(e => e.s.length)) });
async function push() {
  const W = S.stored().workouts, todo = Object.entries(W).filter(([id, w]) => /^[\w-]{1,60}$/.test(id) && !w.sample && (w.del ? me.sent[id] && me.sent[id] !== 'gone' : w.ex && me.sent[id] !== w.u));
  for (let i = 0; i < todo.length; i += 20) { const L = todo.slice(i, i + 20); await commit(...L.map(([id, w]) => put(inCrew(`workouts/${me.uid}_${id}`), w.del ? { uid: me.uid, gone: true } : asDoc(w)))); keep({ sent: { ...me.sent, ...Object.fromEntries(L.map(([id, w]) => [id, w.del ? 'gone' : w.u])) } }); }
}
/** the crew's own calendar day, so a check-in counts for the same day on every phone */
export const crewDay = (t = Date.now()) => { const d = new Date(t + ((C.g?.tz ?? -new Date().getTimezoneOffset()) - 240) * 6e4); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
async function sendPend() {
  const p = C.pend; if (!p) return; const id = me.uid + '_' + p.day;
  if (p.day !== crewDay()) { C.pend = null; saveC(); net.err = 'Yesterday’s photo never got a connection, so it couldn’t count'; return; }
  await commit(put(inCrew('photos/' + id), { uid: me.uid, day: p.day, img: p.img }), put(inCrew('checkins/' + id), { uid: me.uid, day: p.day, shot: p.shot }));
  C.checks[id] = { uid: me.uid, day: p.day, shot: p.shot }; C.pend = null; await store('p:' + id + ':' + p.shot, p.img); saveC();
}
export async function checkIn(img, shot) { const day = crewDay(shot); C.pend = { img, shot, day }; saveC(); if (S.day(day).gym !== 'yes') S.edit(day, d => { d.gym = 'yes'; }); bump(); await sync(); return !C.pend; }
export async function takeBack() { const day = crewDay(), id = me.uid + '_' + day; if (C.pend) { C.pend = null; saveC(); bump(); if (!C.checks[id]) return; } await commit(put(inCrew('checkins/' + id), { uid: me.uid, day, shot: C.checks[id].shot, gone: true }), del(inCrew('photos/' + id))); C.checks[id].gone = true; saveC(); bump(); }

/* ---- what comes in ---- */
async function pull() {
  const g = await get('groups/' + me.code); if (!g) throw new Fail('denied'); C.g = { ...g, code: me.code };
  const [M, K, W] = await Promise.all([since('members'), since('checkins', me.atC), since('workouts', me.atW)]);
  C.members = Object.fromEntries(M.map(m => [m.id, { name: m.name }])); for (const { id, at, ...k } of K) C.checks[id] = k;
  for (const { id, at, ...w } of W) { if (w.gone) { delete C.works[id]; continue; } try { C.works[id] = { ...w, ex: JSON.parse(w.ex) }; } catch { /* unreadable entry */ } }
  await saveC(); keep({ atC: last(me.atC, K), atW: last(me.atW, W) }); mine();
}
/** signed in on a new phone: your own workouts come back into the log */
function mine() {
  const have = S.stored().workouts, sent = { ...me.sent }; let n = 0;
  for (const [id, w] of Object.entries(C.works)) { const k = id.slice(me.uid.length + 1); if (w.uid !== me.uid || have[k]) continue; const o = { id: k, name: w.name, date: w.day, start: w.start, end: w.end, ex: w.ex.map(e => ({ n: e.n, k: e.k, sets: e.s.map(([a, b, r]) => ({ a, b, ok: true, ...(r && { r }) })) })) }; S.saveWorkout(o); sent[k] = S.stored().workouts[k].u; n++; }
  if (n) keep({ sent });
}
/** photos older than a month go. Each phone clears its own */
async function clean() {
  const cut = S.shift(crewDay(), -KEEP), old = Object.keys(C.checks).filter(k => C.checks[k].uid === me.uid && C.checks[k].day < cut && !me.clean[k]).slice(0, 40); if (!old.length) return;
  await commit(...old.map(k => del(inCrew('photos/' + k)))); keep({ clean: { ...me.clean, ...Object.fromEntries(old.map(k => [k, 1])) } });
}
let run = null;
export function sync() {
  if (!open() || !me.code || !me.refresh) return Promise.resolve();
  return run ??= (async () => {
    await loaded; net.busy = true; net.err = ''; bump();
    try { await sendPend(); await push(); await pull(); await clean(); net.at = Date.now(); }
    catch (e) {
      if (e.id === 'denied' && await get(`groups/${me.code}/members/${me.uid}`).then(m => !m, () => false)) { net.gone = 'You’re no longer in this crew'; const c = me.code; C = empty(); drop('crew'); shots.clear(); keep({ code: '', invite: '', sent: {}, atC: '', atW: '' }); console.info('left', c); }
      else net.err = e instanceof Fail ? e.message : 'Something went wrong. Try again in a minute'; if (!(e instanceof Fail)) console.error(e);
    } finally { net.busy = false; run = null; bump(); }
  })();
}
let wait; const soon = () => { clearTimeout(wait); wait = setTimeout(sync, 2500); };
export function start() {
  if (!open()) return; if (/#crew=/.test(location.hash) && readInvite(location.href)) S.setUi({ tab: 'crew', seen: 1 });
  S.onSave(() => { if (me.code && Object.entries(S.stored().workouts).some(([id, w]) => !w.sample && (w.del ? me.sent[id] && me.sent[id] !== 'gone' : w.ex && me.sent[id] !== w.u))) soon(); });
  addEventListener('online', sync); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  setInterval(() => { if (!document.hidden && S.ui.tab === 'crew' && Date.now() - net.at > 4e4) sync(); }, 5e3); sync();
}

/* ---- photos, fetched when they are looked at ---- */
const shots = new Map();
export function photo(id) {
  const k = C.checks[id], p = C.pend && id === me.uid + '_' + C.pend.day ? C.pend : null; if (!p && (!k || k.gone)) return null; const tag = 'p:' + id + ':' + (p || k).shot; if (shots.has(tag)) return shots.get(tag);
  shots.set(tag, ''); (async () => {
    let u = p?.img || await load(tag); if (!u) try { const d = await fs('/' + inCrew('photos/' + id), null, 'GET'), s = atob(d.fields.img.bytesValue.replace(/-/g, '+').replace(/_/g, '/')); u = Uint8Array.from(s, c => c.charCodeAt(0)); store(tag, u); } catch (e) { if (e.id !== 'missing') setTimeout(() => { if (!shots.get(tag)) shots.delete(tag); }, 15e3); return; }
    shots.set(tag, URL.createObjectURL(new Blob([u], { type: 'image/jpeg' }))); bump();
  })(); return '';
}

/* ---- the numbers ---- */
export const people = () => Object.entries(C.members).map(([uid, m]) => ({ uid, name: m.name, me: uid === me.uid })).sort((a, b) => b.me - a.me || a.name.localeCompare(b.name));
export const went = (uid, day) => { const id = uid + '_' + day, k = C.checks[id]; return k && !k.gone ? k : uid === me.uid && C.pend?.day === day ? C.pend : null; };
export const worksOf = uid => Object.entries(C.works).filter(([, w]) => (!uid || w.uid === uid) && C.members[w.uid]).map(([id, w]) => ({ id, ...w })).sort((a, b) => b.start - a.start);
export const logged = (uid, day) => S.cached('cl', () => new Set(worksOf().map(w => w.uid + w.day))).has(uid + day);
export const monday = k => S.shift(k, -((S.dateOf(k).getDay() + 6) % 7));
export const daysIn = (uid, from, to) => { let n = 0; for (let k = from; k <= to; k = S.shift(k, 1)) if (went(uid, k)) n++; return n; };
/** weeks in a row that reached the crew's target. This week joins once it gets there */
export function streak(uid) { const T = crewDay(), goal = C.g?.goal || 4; let w = monday(T), n = daysIn(uid, w, T) >= goal ? 1 : 0; for (let i = 0; i < 520; i++) { w = S.shift(w, -7); if (daysIn(uid, w, S.shift(w, 6)) < goal) break; n++; } return n; }
export const SPAN = { week: k => monday(k), month: k => k.slice(0, 8) + '01', all: () => '2000-01-01' };
export function board(what, span) {
  const T = crewDay(), from = SPAN[span](T); return people().map(p => ({ ...p, v: what === 'days' ? Object.values(C.checks).filter(k => k.uid === p.uid && !k.gone && k.day >= from).length + (p.me && C.pend && !C.checks[p.uid + '_' + C.pend.day] ? 1 : 0) : worksOf(p.uid).filter(w => w.day >= from).reduce((t, w) => t + (what === 'kg' ? w.kg : w.sets), 0) })).sort((a, b) => b.v - a.v);
}
const score = (s, k) => k === 's' ? s[0] * 1e4 + s[1] : k === 'b' ? s[1] * 1e4 + s[0] : s[0];
/** every exercise someone logged, with each person's best set */
export const lifts = () => S.cached('lifts', () => {
  const o = {}; for (const w of worksOf()) for (const e of w.ex) { const L = o[e.n] ??= { n: e.n, k: e.k, by: {}, c: 0 }; L.c++; for (const s of e.s) { const b = L.by[w.uid]; if (e.k === L.k && (!b || score(s, e.k) > score(b.s, e.k))) L.by[w.uid] = { s, day: w.day }; } }
  return Object.values(o).filter(L => Object.keys(L.by).length).sort((a, b) => Object.keys(b.by).length - Object.keys(a.by).length || (b.k === 's') - (a.k === 's') || b.c - a.c).map(L => ({ ...L, rank: Object.entries(L.by).map(([uid, b]) => ({ uid, name: C.members[uid].name, ...b, v: L.k === 's' ? b.s[0] : L.k === 'b' ? b.s[1] : b.s[0] })).sort((a, b) => score(b.s, L.k) - score(a.s, L.k)) }));
});
/** sets per muscle in the last seven days, counted the way the figure counts them */
export function muscles(uid) { const from = S.shift(crewDay(), -6), o = {}; for (const w of worksOf(uid)) if (w.day >= from) for (const e of w.ex) for (const [z, f] of Object.entries(e.m || {})) o[z] = (o[z] || 0) + f * e.s.length; return Object.entries(o).map(([z, n]) => ({ z, n: Math.round(n * 10) / 10 })).sort((a, b) => b.n - a.n); }
