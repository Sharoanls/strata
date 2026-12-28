// Fourteen days of made-up numbers so the charts and the figure have something to show before the first entry.
// Built in memory on each load. Nothing here is saved, exported or sent to the account.
export function makeSample(T, shift) {
  let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, near = (m, s) => m + (rnd() + rnd() + rnd() - 1.5) * s;
  const stamp = (k, h, m = 0) => { const [y, mo, d] = k.split('-').map(Number); return +new Date(y, mo - 1, d, h, m); };
  const days = {}, workouts = [];
  const S = (n, k, a, b, sets, r) => ({ n, k, sets: Array.from({ length: sets }, (_, i) => ({ a, b: Math.max(1, b - (i > 1 ? i - 1 : 0)), ok: true, r: Math.min(10, r + (i > 1 ? 1 : 0)) })) });
  const push = u => [S('Bench press', 's', 62.5 + u * 2.5, 8, 4, 8), S('Overhead press', 's', 37.5 + u * 1.25, 8, 3, 8), S('Incline dumbbell press', 's', 22, 10, 3, 8), S('Lateral raise', 's', 9, 14, 3, 9), S('Triceps pushdown', 's', 27.5 + u * 2.5, 12, 3, 8)];
  const pull = u => [S('Pull-up', 'b', 0, 9 + u, 4, 8), S('Barbell row', 's', 55 + u * 2.5, 9, 4, 8), S('Face pull', 's', 20, 15, 3, 7), S('Biceps curl', 's', 25 + u * 1.25, 11, 3, 9)];
  const legs = u => [S('Squat', 's', 85 + u * 5, 6, 4, 8), S('Romanian deadlift', 's', 75 + u * 2.5, 9, 3, 8), S('Leg curl', 's', 40, 12, 3, 8), S('Calf raise', 's', 70, 14, 4, 8)];
  const legsAbs = u => [...legs(u).slice(0, 3), S('Hanging leg raise', 'b', 0, 12 + u, 3, 8)];
  const plan = { 13: ['Push', push(0)], 11: ['Pull', pull(0)], 10: ['Legs', legs(0)], 8: ['Push', push(1)], 6: ['Pull', pull(1)], 5: ['Legs', legsAbs(1)], 3: ['Push', push(2)], 1: ['Pull', pull(2)] };
  const water = [2100, 2500, 1900, 2750, 2500, 1750, 2600, 2250, 2500, 3000, 2100, 2500, 2350];
  for (let i = 13; i >= 0; i--) {
    const k = shift(T, -i), sleep = Math.round(near(i === 4 || i === 9 ? 5.9 : 7.3, .8) * 10) / 10, mins = sleep * 60, late = Math.round(near(20, 40));
    const d = days[k] = {
      sleep, bed: `${late > 30 ? '00' : '23'}:${String((late + 60) % 60).padStart(2, '0')}`, deep: Math.round(mins * near(.18, .05)), rem: Math.round(mins * near(.22, .05)), awk: Math.round(near(1.6, 2)), sq: Math.min(5, Math.max(2, Math.round(sleep - 3.4))), caf: ['13:30', '15:00', '12:15', '16:30'][i % 4],
      hrv: Math.round(near(62 + (sleep - 7) * 6, 7)), rhr: Math.round(near(57 - (sleep - 7) * 2, 2.4)), soreness: [2, 3, 2, 3, 4, 2][i % 6], stress: [2, 2, 3, 1, 4, 2, 3][i % 7], weight: Math.round((74.2 + (13 - i) * .045 + near(0, .5)) * 10) / 10
    };
    if (i) Object.assign(d, { steps: Math.round(near(7600, 2600) + (plan[i] ? 1400 : 0)) }), Object.assign(d, { km: Math.round(d.steps * .00072 * 100) / 100, burn: Math.round(d.steps * .043 + (plan[i] ? 240 : 0)) });
    d.light = Math.max(0, Math.round(mins - d.deep - d.rem));
    { const [h, m] = d.bed.split(':').map(Number), w = (h * 60 + m + mins + 12) % 1440; d.wake = `${String(w / 60 | 0).padStart(2, '0')}:${String(Math.round(w % 60) % 60).padStart(2, '0')}`; }
    if (i % 3 === 1) Object.assign(d, { sys: Math.round(near(118, 5)), dia: Math.round(near(76, 4)), spo2: Math.round(near(97.6, 1)) });
    if (i === 12 || i === 5) Object.assign(d, { bf: i === 12 ? 16.4 : 16.1, waist: i === 12 ? 82.5 : 82, chest: i === 12 ? 101 : 101.5, arm: i === 12 ? 35.5 : 35.8 });
    if (i === 12 || i === 7 || i === 4 || i === 2) Object.assign(d, { z2: { 12: 30, 7: 35, 4: 45, 2: 25 }[i], hiit: i === 4 ? 12 : 0 });
    if (!i) continue;                                                        // today stays open for real answers
    let left = water[i - 1], n = 0; d.water = []; while (left > 0) { const ml = Math.min(left, [250, 500, 250, 300][n % 4]); d.water.push({ id: `s${i}-${n}`, t: stamp(k, 8 + n * 1.5 | 0, 10), ml, ...(n === 3 ? { y: 'soda', na: 63, k: 6 } : n === 5 && i % 2 ? { y: 'ors', na: 520, k: 235 } : null) }); left -= ml; n++; }
    d.food = [['Oats and milk', 14, 48, 8, 7, 320, 8], ['Dal, rice and curd', 24, 92, 14, 11, 590, 13], ['Whey shake', 24, 3, 2, 0, 120, 17, 'Whey'], ['Chicken, roti and salad', 44, 58, 16, 9, 552, 21], ...(i % 2 ? [['Eggs on toast', 19, 28, 14, 3, 314, 10]] : [['Banana and peanut butter', 9, 34, 16, 5, 316, 16]])].map(([n, p, c, f, fi, kc, h, tag], j) => ({ id: `f${i}-${j}`, n, p, c, f, fi, kc, t: stamp(k, h), ...(tag ? { tag } : null) }));
    d.meds = { 'sm-creatine': true, 'sm-d3': i % 4 !== 2, 'sm-omega': i % 3 !== 0 }; d.mood = [4, 3, 4, 5, 3, 4, 2][i % 7]; d.done_am = d.done_pm = 1;
    if (plan[i]) {
      const [name, ex] = plan[i], start = stamp(k, 18, 10), end = start + (52 + i % 4 * 5) * 6e4; let t = start; for (const e of ex) for (const s of e.sets) s.t = t += 18e4;
      d.gym = 'yes'; workouts.push({ id: 'sample-' + i, name, date: k, start, end, ex, sample: true });
    } else d.gym = 'rest';
  }
  days[shift(T, -1)].pain = { E: 2 };
  return { days, workouts, vault: { meds: [{ id: 'sm-creatine', n: 'Creatine', dose: '5 g', w: 'Any time', kind: 'Supplement' }, { id: 'sm-d3', n: 'Vitamin D3', dose: '1000 IU', w: 'Morning', kind: 'Supplement' }, { id: 'sm-omega', n: 'Omega-3', dose: '1 capsule', w: 'Evening', kind: 'Supplement' }], visits: [{ id: 'sm-v1', n: 'Blood test', date: shift(T, 12), note: 'Lipids, vitamin D, B12. Fast for 10 hours' }, { id: 'sm-v2', n: 'Dentist', date: shift(T, 33), note: '' }], notes: '' } };
}
