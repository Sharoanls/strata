// The opening clip, tied to the scroll position.
// Its frames come as picture sheets: one request brings several frames, and scrubbing never waits on a video decoder.
export const FRAMES = 240;
const SETS = {
  p: { pre: 'p', cols: 4, rows: 2, w: 480, h: 720, x0: 400 },   // the middle of the picture, for upright screens
  w: { pre: 'w', cols: 2, rows: 2, w: 1280, h: 720, x0: 0 }     // the whole picture
};
const MAN = { top: 77, floor: 617 };                            // hair and floor under the feet in the last frame, in clip pixels

export class Film {
  constructor(canvas, base, onload = () => {}) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.base = base; this.onload = onload; this.maps = new Map(); this.want = 0; this.shown = -1;
  }
  size(w, h, dpr = Math.min(devicePixelRatio || 1, 2)) {
    const id = w / h < .665 || this.only ? 'p' : 'w', S = SETS[id];
    if (id !== this.id) { this.id = id; this.S = S; this.n = Math.ceil(FRAMES / (S.cols * S.rows)); this.blobs = new Array(this.n); this.got = 0; this.run = (this.run || 0) + 1; this.maps.forEach(m => m.close?.()); this.maps.clear(); this.fetch(this.run); }
    const d = Math.min(dpr, 1840 / h); this.w = w; this.h = h; this.d = d; this.c.width = Math.round(w * d); this.c.height = Math.round(h * d);
    // fill the screen, but never crop the man's head or feet on very wide windows
    this.k = Math.min(Math.max(w / S.w, h / S.h), h / 604); this.ox = (w - S.w * this.k) / 2; this.oy = (h - S.h * this.k) / 2; if (this.oy + MAN.top * this.k < 12) this.oy = 12 - MAN.top * this.k; this.shown = -1; this.draw(this.want);
  }
  /** screen heights of the man in the final frame, so the 3D figure can stand in the same place */
  get man() { return [this.oy + MAN.top * this.k, this.oy + MAN.floor * this.k]; }
  /** the sheet under the current frame first, then outwards from there */
  async fetch(run) {
    const per = this.S.cols * this.S.rows;
    const next = () => { const at = Math.floor(this.want / per); for (let d = 0; d < this.n; d++) for (const i of [at + d, at - d]) if (i >= 0 && i < this.n && !this.blobs[i]) return i; return -1; };
    const work = async once => {
      for (let i; run === this.run && !this.dead && (i = next()) >= 0;) {
        this.blobs[i] = 'busy';
        try {
          const r = await fetch(`${this.base}${this.S.pre}${String(i).padStart(2, '0')}.webp`); if (!r.ok) throw new Error(r.status);
          const b = await r.blob(); if (run !== this.run) return; this.blobs[i] = b; this.got++; this.onload(this.got / this.n);
          if (this.shown < 0 || Math.abs(Math.floor(this.want / per) - i) < 2) this.draw(this.want, true);
        } catch { this.blobs[i] = null; this.miss = (this.miss || 0) + 1; if (this.miss > 12) return; await new Promise(r => setTimeout(r, 900)); }
        if (once) return;
      }
    };
    await work(true);                                             // one sheet alone, so something shows at once
    await Promise.all([work(), work(), work()]);
  }
  async map(i) {
    if (this.maps.has(i) || i < 0 || i >= this.n || !(this.blobs[i] instanceof Blob)) return; const run = this.run; this.maps.set(i, null);
    try { const m = await createImageBitmap(this.blobs[i]); if (run !== this.run || this.dead) return m.close(); this.maps.set(i, m); this.draw(this.want, true); } catch { this.maps.delete(i); }
    const at = Math.floor(this.want / (this.S.cols * this.S.rows)), keep = this.id === 'p' ? 7 : 6;
    if (this.maps.size > keep) for (const j of [...this.maps.keys()].sort((a, b) => Math.abs(b - at) - Math.abs(a - at)).slice(0, this.maps.size - keep)) if (Math.abs(j - at) > 2) { this.maps.get(j)?.close(); this.maps.delete(j); }
  }
  draw(f, again) {
    this.want = f; if (!this.S) return; const { cols, rows, w, h } = this.S, per = cols * rows, i = Math.max(0, Math.min(FRAMES - 1, Math.round(f))), s = Math.floor(i / per), dir = f >= (this.was ?? 0) ? 1 : -1; this.was = f;
    for (const j of [s, s + dir, s + 2 * dir, s - dir]) this.map(j);
    let m = this.maps.get(s), at = i;
    if (!m) { let best = 1e9; for (const [j, b] of this.maps) if (b) { const near = j < s ? j * per + per - 1 : j * per, d = Math.abs(near - i); if (d < best) { best = d; m = b; at = Math.min(near, FRAMES - 1); } } }
    if (!m || (at === this.shown && !again)) return; if (at === this.shown && this.drawn === m) return;
    const q = at % per, x = this.x, d = this.d; x.imageSmoothingQuality = 'high'; x.drawImage(m, (q % cols) * w, Math.floor(q / cols) * h, w, h, this.ox * d, this.oy * d, w * this.k * d, h * this.k * d);
    if (this.ox > 1) for (const side of [0, 1]) { const e = side ? (this.w - this.ox) * d : this.ox * d, g = x.createLinearGradient(e, 0, side ? e - 120 * d : e + 120 * d, 0); g.addColorStop(0, '#08080A'); g.addColorStop(1, 'rgba(8,8,10,0)'); x.fillStyle = g; x.fillRect(side ? e - 120 * d : 0, 0, (this.ox + 120) * d, this.c.height); }
    this.shown = at; this.drawn = m;
  }
  dispose() { this.dead = true; this.run = -1; this.maps.forEach(m => m?.close?.()); this.maps.clear(); this.blobs = []; }
}
