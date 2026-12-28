// ドウガネ (銅鐘獣): a front-heavy burrow-beast that grows bronze bells and strikes them with its own tail.
import { cone, ell, box, lathe, chain, mirror, noise3 } from './sdf.ts';
import type { BoneDef, Part, Prim, V3 } from './sdf.ts';

export const BEAST_BONES: BoneDef[] = [
  ['root', null, 0, 0, 0], ['hips', 'root', 0, 2.2, -1.4], ['spine', 'hips', 0, 2.35, -.5], ['chest', 'spine', 0, 2.55, .5],
  ['neck', 'chest', 0, 2.6, 1.45], ['head', 'neck', 0, 2.5, 2.25], ['jaw', 'head', 0, 2.22, 2.45],
  ['tail1', 'hips', 0, 2.15, -2.1], ['tail2', 'tail1', 0, 2.1, -2.75], ['tail3', 'tail2', 0, 2.05, -3.4], ['tail4', 'tail3', 0, 2.0, -4.05], ['tail5', 'tail4', 0, 1.97, -4.7],
  ...(['L', 'R'] as const).flatMap((s): BoneDef[] => { const x = s === 'L' ? 1 : -1; return [
    ['arm' + s, 'chest', .82 * x, 2.45, .85], ['fore' + s, 'arm' + s, 1.18 * x, 1.45, .5], ['hand' + s, 'fore' + s, 1.2 * x, .42, .95],
    ['thigh' + s, 'hips', .62 * x, 2.05, -1.45], ['shin' + s, 'thigh' + s, .86 * x, 1.3, -.98], ['foot' + s, 'shin' + s, .82 * x, .5, -1.72],
    ['bellB' + s, 'chest', .72 * x, 3.25, .1]]; }),
  ['bellA', 'chest', 0, 3.5, .55], ['bellC', 'hips', 0, 2.92, -1.25],
];

const hide: Prim[] = [
  ell('chest', [0, 2.62, .62], [1.0, 1.05, 1.2], { fur: .55 }), ell('chest', [0, 3.0, .45], [.72, .7, .95], { fur: .9, k: .4 }),
  ell('spine', [0, 2.35, -.35], [.86, .86, 1.2], { fur: .25, k: .4 }), ell('spine', [0, 1.95, -.2], [.66, .62, 1.25], { fur: .3, k: .35 }),
  ell('hips', [0, 2.22, -1.45], [.74, .78, .85], { fur: .2, k: .4 }),
  cone('neck', [0, 2.7, 1.2], [0, 2.5, 2.1], .78, .52, { fur: 1, k: .4 }), ell('neck', [0, 2.1, 1.7], [.42, .5, .55], { fur: 1, k: .35 }),
  cone('head', [0, 2.52, 2.25], [0, 2.22, 3.0], .46, .3, { k: .22 }), ell('head', [0, 2.12, 3.08], [.3, .2, .26], { k: .16 }),
  ...mirror([ell('head', [.27, 2.36, 2.5], [.22, .24, .34], { k: .16 }), ell('head', [.13, 2.2, 3.26], [.1, .08, .08], { k: .06 }),
    ell('head', [.14, 2.2, 3.35], [.045, .035, .05], { k: .03, sub: true })]),
  cone('jaw', [0, 2.1, 2.45], [0, 1.94, 3.05], .25, .15, { k: .1 }), ell('jaw', [0, 1.9, 2.7], [.2, .15, .35], { fur: .9, k: .15 }),
  cone('tail1', [0, 2.2, -1.9], [0, 2.1, -2.75], .5, .4, { k: .3, fur: .15 }), cone('tail2', [0, 2.1, -2.75], [0, 2.05, -3.4], .4, .31), cone('tail3', [0, 2.05, -3.4], [0, 2, -4.05], .31, .24), cone('tail4', [0, 2, -4.05], [0, 1.97, -4.7], .24, .19), cone('tail5', [0, 1.97, -4.7], [0, 1.95, -5.1], .19, .17),
  ...mirror([
    ell('armL', [.82, 2.45, .82], [.46, .8, .62], { rot: [.1, 0, -.18], fur: .5, k: .3 }), cone('armL', [.95, 2.25, .78], [1.18, 1.45, .5], .46, .33, { k: .25, fur: .3 }),
    ell('armL', [1.12, 1.85, .38], [.26, .46, .27], { k: .2 }),
    cone('foreL', [1.18, 1.45, .5], [1.2, .55, .9], .36, .3, { k: .16 }), ell('foreL', [1.26, 1.12, .78], [.3, .46, .3], { k: .18, rot: [.4, 0, 0] }),
    cone('handL', [1.2, .42, .92], [1.22, .3, 1.25], .36, .31, { k: .2 }),
    ...[-1, 0, 1].map(i => cone('handL', [1.22 + i * .2, .3, 1.2], [1.22 + i * .32, .17, 1.68 - Math.abs(i) * .12], .2, .15, { k: .07 })),
    ell('thighL', [.68, 1.95, -1.35], [.44, .72, .6], { k: .3, fur: .25, rot: [-.35, 0, 0] }), cone('thighL', [.7, 2, -1.4], [.86, 1.3, -.98], .42, .27, { k: .2 }),
    cone('shinL', [.86, 1.3, -.98], [.82, .5, -1.72], .27, .16, { k: .12 }), ell('shinL', [.85, 1.02, -1.36], [.19, .34, .22], { k: .14, rot: [.75, 0, 0] }),
    cone('footL', [.82, .5, -1.72], [.83, .2, -1.45], .17, .2, { k: .1 }),
    ...[-1, 0, 1].map(i => cone('footL', [.83 + i * .1, .2, -1.45], [.83 + i * .2, .12, -1.08 - Math.abs(i) * .06], .15, .11, { k: .05 }))]),
];

// overlapping scutes laid over the flanks, pangolin-like but cast as metal
const scutes: Prim[] = [];
for (let r = 2; r < 9; r++) for (let q = 0; q < 4; q++) {
  const z = .95 - r * .36, th = .62 + q * .36 + (r % 2) * .18, f = (z + 2) / 3, w = .86 + .2 * Math.sin(f * 2.6), cy = 2.28 + .3 * f;
  if (th > 1.85) continue;
  const x = Math.sin(th) * w * 1.0, y = cy + Math.cos(th) * w * .98, bone = z > .1 ? 'chest' : z > -.95 ? 'spine' : 'hips';
  scutes.push(ell(bone, [x, y, z], [.23, .045, .31], { rot: [-.42, 0, -th], k: .002 }));
}
for (let i = 0; i < 9; i++) { const z = -2.05 - i * .33, r = .47 - i * .033, bone = 'tail' + Math.min(5, 1 + Math.floor((-2.1 - z + .05) / .65 + .02)); for (const th of [.35, 1.05]) scutes.push(ell(bone === 'tail0' ? 'tail1' : bone, [Math.sin(th) * r, 2.17 - i * .024 + Math.cos(th) * r, z], [.19 - i * .008, .04, .25], { rot: [-.36, 0, -th], k: .002 })); }
for (let i = 0; i < 4; i++) { // flared bracer bands
  const u = .1 + i * .23, r = .37 - i * .012; scutes.push(lathe('foreL', [1.18 + u * .04, 1.45 - u * .92, .52 + u * .4], [-.42, 0, .02], [[r + .075, -.11], [r + .02, .02], [r - .02, .15]], .028, { k: .004 }));
  if (i < 3) scutes.push(lathe('shinL', [.86 - u * .04, 1.22 - u * .75, -1.05 - u * .68], [.74, 0, 0], [[.27 - i * .03, -.09], [.22 - i * .03, .1]], .024, { k: .004 }));
}
for (let i = 0; i < 3; i++) scutes.push(ell('armL', [1.16 + i * .06, 2.72 - i * .36, .84 - i * .04], [.12, .32, .38], { rot: [.05, 0, .32 - i * .1], k: .012 }), ell('thighL', [1.0 + i * .03, 2.3 - i * .3, -1.4 + i * .1], [.1, .26, .3], { rot: [-.2, 0, .3 - i * .1], k: .012 }));

const horn: Prim[] = mirror([
  ...chain('head', [[.36, 2.26, 2.52], [.62, 2.02, 2.72], [.7, 1.8, 3.08], [.58, 1.72, 3.44], [.4, 1.82, 3.7]], .135, .02),
  ...chain('head', [[.38, 2.62, 2.2], [.68, 2.82, 2.0], [.98, 2.86, 2.08], [1.16, 2.74, 2.34]], .12, .022),
  ...[-1, 0, 1].flatMap(i => chain('handL', [[1.22 + i * .32, .2, 1.64 - Math.abs(i) * .12], [1.22 + i * .36, .18, 1.86 - Math.abs(i) * .12], [1.22 + i * .37, .04, 2.04 - Math.abs(i) * .12]], .105, .02)),
  ...[-1, 0, 1].flatMap(i => chain('footL', [[.83 + i * .2, .13, -1.08], [.83 + i * .22, .1, -.92], [.83 + i * .22, .02, -.82]], .07, .015)),
  ...[0, 1, 2].map(i => cone('jaw', [.13 - i * .01, 2.0, 2.98 - i * .13], [.15 - i * .01, 2.14, 3.0 - i * .13], .03, .008, { k: .01 })),
]);

const crest: Prim[] = [ // anvil-like brow plate
  ell('head', [0, 2.8, 2.45], [.36, .1, .5], { rot: [.42, 0, 0], k: .05 }), ell('head', [0, 2.52, 2.86], [.27, .085, .34], { rot: [.5, 0, 0], k: .05 }), box('head', [0, 2.92, 2.42], [.055, .1, .42], .04, { rot: [.42, 0, 0], k: .1 }),
  ...mirror([ell('head', [.27, 2.68, 2.5], [.16, .07, .36], { rot: [.4, 0, -.6], k: .04 }), ell('head', [.3, 2.5, 2.78], [.1, .05, .15], { rot: [.4, .2, -.7], k: .04 })]),
];
const bellP = (s: number): [number, number][] => ([[.0, -.1], [.16, -.06], [.3, .1], [.33, .3], [.35, .52], [.41, .74], [.54, .92], [.6, .95]] as [number, number][]).map(([r, y]) => [r * s, y * s]);
const BELLS: [string, V3, V3, number][] = [['bellA', [0, 3.42, .5], [-.3, 0, 0], 1.25], ['bellBL', [.66, 3.12, .02], [-.42, 0, -.62], .88], ['bellBR', [-.66, 3.12, .02], [-.42, 0, .62], .88], ['bellC', [0, 2.86, -1.22], [-.62, 0, 0], .82]];
const at = (o: V3, rot: V3, y: number): V3 => { const ny = Math.cos(rot[0]) * y, nz = Math.sin(rot[0]) * y; return [o[0] - Math.sin(rot[2]) * ny, o[1] + Math.cos(rot[2]) * ny, o[2] + nz]; };
function bell([bone, o, rot, s]: typeof BELLS[number], broken: boolean): Part {
  const ps: Prim[] = [lathe(bone, o, rot, bellP(s), .034 * s)];
  for (const [r, y] of [[.33, .3], [.355, .5], [.6, .95]]) ps.push(lathe(bone, o, rot, [[(r + .012) * s, y * s - .012], [(r + .012) * s, y * s + .012]], .04 * s, { k: .02 }));
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const c = Math.cos(rot[2]), q = Math.cos(a) * .37 * s, w = Math.sin(a) * .37 * s, y = .4 * s; const b = at(o, rot, y); ps.push(ell(bone, [b[0] + q * c, b[1] + q * Math.sin(rot[2]) + w * Math.sin(rot[0]) * -1, b[2] + w * Math.cos(rot[0])], [.035 * s, .035 * s, .035 * s], { k: .02 })); }
  if (broken) for (let i = 0; i < 7; i++) { const a = i * 2.399, p = at(o, rot, s * (.85 + .12 * noise3(i * 3.3, 1, 2))); ps.push(ell(bone, [p[0] + Math.cos(a) * .4 * s, p[1], p[2] + Math.sin(a) * .4 * s], [.34 * s, .36 * s, .34 * s], { sub: true, k: .02 })); }
  return { name: bone + (broken ? '_broken' : ''), tag: bone, kind: 'bronze', cell: .03, prims: ps, noise: [{ amp: .006, freq: 9 }] };
}
const cores: Prim[] = BELLS.map(([b, o, rot, s]) => ell(b, at(o, rot, .3 * s), [.2 * s, .3 * s, .2 * s], { glow: 1, k: .01 }));
cores.push(...mirror([ell('head', [.33, 2.48, 2.72], [.05, .045, .06], { glow: 1, k: .01 }), ell('head', [.40, 2.44, 2.76], [.06, .05, .08], { glow: 1, k: .01 })]));

export const BEAST_PARTS: Part[] = [
  { name: 'hide', kind: 'hide', cell: .046, prims: hide, noise: [{ amp: .025, freq: 3.2 }, { amp: .012, freq: 8 }], skinSharp: .3 },
  { name: 'scutes', kind: 'bronze', cell: .031, prims: mirror(scutes), noise: [{ amp: .008, freq: 7 }], skinSharp: .06 },
  { name: 'horn', kind: 'horn', cell: .028, prims: horn, noise: [{ amp: .005, freq: 14 }], skinSharp: .06 },
  { name: 'crest', tag: 'crest', kind: 'bronze', cell: .026, prims: crest, noise: [{ amp: .008, freq: 6 }], skinSharp: .06 },
  { name: 'clapper', tag: 'clapper', kind: 'bronze', cell: .024, prims: [ell('tail5', [0, 1.95, -5.35], [.4, .4, .52], { k: .05 }), ...[-5.0, -5.3, -5.6].map((z, i) => lathe('tail5', [0, 1.95, z], [Math.PI / 2, 0, 0], [[[.3, .42, .36][i], -.03], [[.3, .42, .36][i], .03]], .045, { k: .03 })), ell('tail5', [0, 1.95, -5.86], [.16, .16, .16], { k: .1 })], noise: [{ amp: .008, freq: 6 }] },
  ...BELLS.flatMap(b => [bell(b, false), bell(b, true)]),
  { name: 'cores', tag: 'cores', kind: 'glow', cell: .034, prims: cores, skinSharp: .03 },
];
