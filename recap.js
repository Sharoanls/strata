// The Sunday recap: the crew's week on one card, and the same card as a picture to share.
import { html, useState, Icon, Contours, cx } from './ui.js';
import * as S from './store.js';
import * as K from './crewdb.js';
import { say } from './flow.js';
const kg = n => n >= 10000 ? (n / 1000).toFixed(1) + ' t' : Math.round(n).toLocaleString('en-IN') + ' kg', short = k => S.nice(k, { day: 'numeric', month: 'short' }), list = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L.at(-1);
export const span = w => `${short(w)} to ${short(S.shift(w, 6))}`;
export const goalText = g => g.kind === 'all' ? `Everyone on target, ${g.sum} of ${g.goal}` : g.kind === 'kg' ? `${kg(g.sum)} of ${kg(g.goal)}` : `${g.sum} of ${g.goal} ${K.KINDS[g.kind][1]}`;
/** the lines on the card, the same ones on screen and in the picture */
export function lines(r) {
  const T = K.C.g.goal, L = [], n = r.hit.length, on = K.crewDay() <= r.to; // the week is still running, so nothing is missed yet
  L.push(n === r.P.length && n > 1 ? 'Everyone reached the target' : n ? `${list(r.hit.map(p => p.name))} reached ${T} days` : on ? `Nobody is at ${T} days yet` : `Nobody reached ${T} days this time`);
  if (r.P.length > 1 && r.top?.kg) L.push(`${r.top.name} lifted the most, ${kg(r.top.kg)}`); for (const b of r.best) L.push(`New best: ${b.name}, ${b.n} ${b.s[0]} kg × ${b.s[1]}`); for (const p of r.P.filter(p => p.iced)) L.push(`${p.name} used a streak freeze`);
  for (const g of r.goals) L.push(`Challenge ${g.done ? 'done' : on ? 'so far' : 'missed'}: ${goalText(g)}`); return L;
}
export function Recap({ week }) {
  const r = K.recap(week), L = lines(r), [busy, setBusy] = useState(false);
  const share = async () => { setBusy(true); try { await send(draw(r, L)); } catch (e) { if (e?.name !== 'AbortError') { console.warn(e); say('That didn’t work. Take a screenshot instead'); } } setBusy(false); };
  return html`<div class="grid gap-6"><p class="text-dim -mt-2">${span(week)}</p><div class="flex items-center justify-between gap-4"><div><p class="text-[72px] leading-[.9] font-light num">${r.days}</p><p class="text-dim">gym days together</p></div><${Contours} n=${12} lit=${Math.round(Math.min(1, r.days / Math.max(1, r.P.length * K.C.g.goal)) * 12)} seed=${3} size=${132} c="shrink-0"/></div>
    <dl class="facts"><div><dt>Lifted</dt><dd class="num">${kg(r.kg)}</dd></div><div><dt>Sets</dt><dd class="num">${r.sets}</dd></div></dl>
    <ul class="grid gap-2">${L.map(t => html`<li key=${t} class="flex gap-2"><${Icon} n=${/missed|so far|Nobody/.test(t) ? 'right' : /freeze/.test(t) ? 'snow' : 'check'} s=${18} c="text-gold mt-[3px]"/><span>${t}</span></li>`)}</ul>
    <ol class="board">${r.P.map(p => html`<li key=${p.uid}><div><span class="grow min-w-0"><span class="flex justify-between gap-3"><b>${p.name}</b><span><span class="num">${p.days}</span> <small class="text-dim">${p.days === 1 ? 'day' : 'days'}</small></span></span><small>${kg(p.kg)}, ${p.streak ? `${p.streak} ${p.streak === 1 ? 'week' : 'weeks'} in a row` : 'no streak yet'}</small></span></div></li>`)}</ol>
    <button type="button" class="btn gold big" disabled=${busy} onClick=${share}>Share as a picture</button><p class="fine !mt-0">The picture has names and numbers, no gym photos</p></div>`;
}
/** 1080 by 1350, black and gold, with the contour lines behind */
export function draw(r, L) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), css = n => `rgb(${getComputedStyle(document.documentElement).getPropertyValue(n).trim().split(/\s+/).join(',')})`, hi = css('--hi'), mid = css('--mid'), F = (w, s, f = '"Space Grotesk", sans-serif') => { g.font = `${w} ${s}px ${f}`; }; c.width = 1080; c.height = 1350; g.fillStyle = '#08080A'; g.fillRect(0, 0, 1080, 1350);
  g.strokeStyle = mid; g.lineWidth = 2; for (let i = 0; i < 16; i++) { g.globalAlpha = .1 + .025 * (16 - i); g.beginPath(); for (let j = 0; j <= 120; j++) { const t = j / 120 * Math.PI * 2, R = (60 + i * 44) * (1 + .1 * Math.sin(2 * t + i * .2) + .06 * Math.sin(3 * t - i * .16)), x = 860 + Math.cos(t) * R, y = 330 + Math.sin(t) * R * .92; j ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.globalAlpha = 1;
  const fit = (t, x, y, w) => { while (g.measureText(t).width > w && t.length > 4) t = t.slice(0, -2).trimEnd() + '…'; g.fillText(t, x, y); }; g.fillStyle = hi; F(500, 58); fit(K.C.g.name, 72, 130, 900); g.fillStyle = '#B9B0A0'; F(400, 34); g.fillText(span(r.w), 72, 184);
  g.fillStyle = '#F4EDDD'; F(300, 250, '"Chivo Mono", monospace'); g.fillText(String(r.days), 60, 440); g.fillStyle = '#B9B0A0'; F(400, 38); g.fillText('gym days together', 72, 502); g.fillStyle = '#F4EDDD'; F(400, 38); g.fillText(`${kg(r.kg)} lifted, ${r.sets} ${r.sets === 1 ? 'set' : 'sets'}`, 72, 560);
  let y = 650; F(400, 34); for (const t of L.slice(0, 6)) { g.fillStyle = hi; g.fillRect(72, y - 17, 14, 4); g.fillStyle = '#F4EDDD'; fit(t, 106, y, 900); y += 54; } y = Math.max(y + 24, 900); const P = r.P.slice(0, 5), top = Math.max(1, ...r.P.map(p => p.days));
  for (const p of P) { g.fillStyle = '#F4EDDD'; F(500, 34); fit(p.name, 72, y, 640); g.textAlign = 'right'; F(400, 34, '"Chivo Mono", monospace'); g.fillText(`${p.days}`, 1008, y); g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(72, y + 18, 936, 8); g.fillStyle = mid; g.fillRect(72, y + 18, 936 * p.days / top, 8); y += 76; }
  g.fillStyle = '#B9B0A0'; F(400, 28); g.fillText('Strata', 72, 1310); return c;
}
async function send(c) {
  const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .92)), name = `strata-recap-${S.today()}.jpg`; if (S.droid?.picture) return S.droid.picture(name, c.toDataURL('image/jpeg', .92).split(',')[1], true) ? null : say('The picture couldn’t be saved');
  const f = new File([b], name, { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say('Picture saved', { icon: 'check' });
}
