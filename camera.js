// The check-in camera. It only opens the live camera: there is no way in from the gallery.
import { html, useState, useEffect, useRef, Icon } from './ui.js';
import { crew, crewDay, C } from './crewdb.js';
import { nice, hhmm, clock } from './store.js';

const EDGE = 960, MAX = 190e3;
const why = e => e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? ['Camera access is off', window.WLAndroid ? 'Open Phone settings, Apps, Strata, Permissions and allow the camera' : 'Allow the camera for this site in your browser’s settings, then try again'] : e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError' ? ['No camera found', 'Check-ins need a phone with a camera'] : e?.name === 'NotReadableError' ? ['The camera is busy', 'Close the other app that is using it and try again'] : ['The camera didn’t open', 'Close Strata, open it again and retry'];

/** the frame on screen, with the crew name, person and time printed into it */
function shoot(video, name) {
  const w = video.videoWidth, h = video.videoHeight, r = 3 / 4, cw = Math.min(w, h * r), ch = cw / r, H = Math.min(EDGE, Math.round(ch)), W = Math.round(H * r), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), t = Date.now();
  c.width = W; c.height = H; g.drawImage(video, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, W, H);
  const px = g.getImageData(0, 0, W, H).data; let sum = 0, sq = 0, n = 0; for (let i = 0; i < px.length; i += 4 * 97) { const l = (px[i] * 3 + px[i + 1] * 6 + px[i + 2]) / 10; sum += l; sq += l * l; n++; } const mean = sum / n, flat = Math.sqrt(Math.max(0, sq / n - mean * mean));
  if (mean < 14 || flat < 5) return { bad: 'Too dark to see anything. Find some light and try again' };
  const s = W / 720, f = g.createLinearGradient(0, H - 150 * s, 0, H); f.addColorStop(0, 'rgba(8,8,10,0)'); f.addColorStop(1, 'rgba(8,8,10,.82)'); g.fillStyle = f; g.fillRect(0, H - 150 * s, W, 150 * s);
  g.textBaseline = 'alphabetic'; g.fillStyle = '#F5D77F'; g.font = `500 ${34 * s}px "Space Grotesk", sans-serif`; g.fillText(name, 26 * s, H - 58 * s, W - 52 * s); g.fillStyle = '#F4EDDD'; g.font = `400 ${23 * s}px "Space Grotesk", sans-serif`; g.fillText(`${nice(crewDay(t), { weekday: 'short', day: 'numeric', month: 'short' })}, ${clock(hhmm(t))}`, 26 * s, H - 24 * s, W - 52 * s);
  let q = .82, url; do { url = c.toDataURL('image/jpeg', q); q -= .1; } while (url.length * .75 > MAX && q > .3);
  return { url, t, img: Uint8Array.from(atob(url.split(',')[1]), x => x.charCodeAt(0)) };
}

export function Camera({ onClose, onPost }) {
  const video = useRef(), stream = useRef(), box = useRef(), [face, setFace] = useState('user'), [on, setOn] = useState(false), [err, setErr] = useState(null), [shot, setShot] = useState(null), [msg, setMsg] = useState(''), [tries, retry] = useState(0), [busy, setBusy] = useState(false);
  const stop = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; };
  useEffect(() => { const back = document.activeElement; box.current.focus(); return () => back?.isConnected && back.focus?.({ preventScroll: true }); }, []);
  useEffect(() => {
    if (shot) return stop(); let dead = false; setOn(false); setErr(null);
    (async () => { try { if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotFoundError' }); const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: face, width: { ideal: 1280 }, height: { ideal: 960 } } }); if (dead) return s.getTracks().forEach(t => t.stop()); stream.current = s; const v = video.current; v.srcObject = s; await v.play().catch(() => {}); if (!dead) setOn(true); } catch (e) { if (!dead) setErr(why(e)); } })();
    return () => { dead = true; stop(); };
  }, [face, !!shot, tries]);
  useEffect(() => { const f = () => document.hidden ? stop() : !shot && retry(n => n + 1); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, [!!shot]);
  const name = C.members[crew().uid]?.name || '', take = () => { const r = shoot(video.current, name); if (r.bad) return setMsg(r.bad); setMsg(''); navigator.vibrate?.(30); setShot(r); };
  return html`<div class="cam" role="dialog" aria-modal="true" aria-label="Gym check-in camera" tabindex="-1" ref=${box}>
    <header><button type="button" class="ib" aria-label="Close" onClick=${onClose}><${Icon} n="x"/></button><p>${shot ? 'Post this?' : 'You, at the gym'}</p>${!shot && !err ? html`<button type="button" class="ib" aria-label="Switch camera" onClick=${() => setFace(face === 'user' ? 'environment' : 'user')}><${Icon} n="flip"/></button>` : html`<span class="w-11"/>`}</header>
    <div class="cam-view">${shot ? html`<img src=${shot.url} alt="Your check-in photo"/>` : err ? html`<div class="cam-err"><h2>${err[0]}</h2><p>${err[1]}</p><button type="button" class="btn mt-4" onClick=${() => retry(tries + 1)}>Try again</button></div>` : html`<video ref=${video} class=${face === 'user' ? 'mirror' : ''} playsinline muted autoplay/>${!on && html`<p class="cam-err text-dim">Opening the camera</p>`}`}</div>
    <footer>${msg && html`<p class="note warn" role="alert"><${Icon} n="warn" s=${18}/>${msg}</p>`}${shot ? html`<div class="grid grid-cols-2 gap-2"><button type="button" class="btn big" disabled=${busy} onClick=${() => setShot(null)}>Retake</button><button type="button" class="btn gold big" disabled=${busy} onClick=${() => { setBusy(true); onPost(shot); }}>${busy ? 'Posting' : 'Check in'}</button></div>` : html`<button type="button" class="shutter" aria-label="Take the photo" disabled=${!on} onClick=${take}><i/></button>`}</footer></div>`;
}
