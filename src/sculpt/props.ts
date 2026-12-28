import { cone, ell, box, lathe, noise3 } from './sdf.ts';
import type { Part, Prim } from './sdf.ts';
let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
function rock(name: string, w: number, h: number, n: number): Part {
  const p: Prim[] = [];
  for (let i = 0; i < n; i++) p.push(box('w', [(R() - .5) * w, R() * h * .55, (R() - .5) * w], [w * (.25 + R() * .25), h * (.25 + R() * .3), w * (.25 + R() * .25)], .08 * w, { rot: [(R() - .5) * .7, R() * 6, (R() - .5) * .7], k: .07 * w }));
  return { name, kind: 'stone', cell: Math.max(w, h) / 20, prims: p, noise: [{ amp: .05 * w, freq: 2.4 / w }, { amp: .02 * w, freq: 7 / w }] };
}
function pillar(name: string, broken: boolean): Part { // a natural sounding-stone banded by old bronze
  const p: Prim[] = []; const H = broken ? 1.7 : 6.4;
  for (let y = 0; y < H; y += .85) { const w = 1.0 - y * .045; p.push(box('w', [noise3(y, 1, 1) * .16, y + .4, noise3(y, 5, 1) * .16], [w, .5, w * .92], .2, { rot: [noise3(y, 2, 1) * .12, y * .9, noise3(y, 3, 1) * .12], k: .12 })); }
  if (broken) for (let i = 0; i < 6; i++) { const a = i * 1.1; p.push(box('w', [Math.cos(a) * 1.7, .2, Math.sin(a) * 1.7], [.35 + R() * .3, .3, .35 + R() * .2], .08, { rot: [R(), R() * 6, R()], k: .03 })); }
  return { name, kind: 'stone', cell: .095, prims: p, noise: [{ amp: .07, freq: 1.7 }, { amp: .025, freq: 5 }] };
}
const gate: Prim[] = [-1, 1].flatMap(x => [box('w', [x * 3.1, 2.6, 0], [.42, 2.9, .42], .08, { rot: [0, 0, x * .05] }), box('w', [x * 3.15, .2, 0], [.75, .5, .75], .1)]);
gate.push(box('w', [0, 5.5, 0], [4.4, .3, .42], .1), box('w', [0, 4.55, 0], [3.3, .2, .26], .06), box('w', [0, 5.9, 0], [4.8, .14, .55], .06));
export const PROP_PARTS: Part[] = [
  rock('rockA', 2.2, 1.7, 6), rock('rockB', 1.4, 2.6, 6), rock('rockC', 1.2, .8, 5), pillar('pillar', false), pillar('pillar_broken', true),
  { name: 'gate', kind: 'stone', cell: .09, prims: gate, noise: [{ amp: .035, freq: 2 }, { amp: .015, freq: 6 }] },
  { name: 'greatbell', kind: 'bronze', cell: .07, prims: [lathe('w', [0, 4.2, 0], [Math.PI, 0, 0], [[0, 0], [.4, .05], [.62, .35], [.68, 1.0], [.78, 1.5], [.95, 1.8]], .05), lathe('w', [0, 4.2, 0], [Math.PI, 0, 0], [[.68, .8], [.7, .86]], .06), cone('w', [0, 4.2, 0], [0, 4.6, 0], .1, .1)], noise: [{ amp: .01, freq: 5 }] },
  { name: 'herb', kind: 'leaf', cell: .02, prims: Array.from({ length: 9 }, (_, i) => { const a = i * 2.4; return ell('w', [Math.cos(a) * .16, .16 + (i % 3) * .07, Math.sin(a) * .16], [.05, .012, .17], { rot: [-.7, -a + Math.PI / 2, 0], k: .01 }); }) },
  { name: 'ore', kind: 'bronze', cell: .03, prims: Array.from({ length: 6 }, (_, i) => { const a = i * 1.05; return box('w', [Math.cos(a) * .22, .28, Math.sin(a) * .22], [.1, .4 + (i % 3) * .12, .1], .02, { rot: [Math.sin(a) * .5, a, -Math.cos(a) * .5], k: .02 }); }) },
];
